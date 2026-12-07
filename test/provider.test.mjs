import test from 'node:test';
import assert from 'node:assert/strict';
import {parseEndpoint,parseProfile,modelStatus,handleModel,startupProfiles} from '../server/provider.mjs';

const note=JSON.stringify({advice:'分清证据与判断。',candidate:'据此可以提出有待验证的意见。'});
const remote=parseProfile({id:'writing',name:'写作模型',model:'deepseek-flash',baseUrl:'https://api.deepseek.com',apiKey:'fixture-value',jsonMode:true});
const local=parseProfile({id:'local',name:'本机模型',model:'fixture:1b',baseUrl:'http://127.0.0.1:11434/v1',noKey:true});
const req=value=>new Request('http://127.0.0.1:39187/api/model/generate',{method:'POST',body:JSON.stringify(value)});

test('preset-compatible address, unsafe URL rejection, and credential binding',()=>{
 assert.equal(parseEndpoint('https://api.moonshot.cn/v1').endpoint,'https://api.moonshot.cn/v1/chat/completions');
 assert.equal(parseEndpoint('https://api.moonshot.cn/v1/chat/completions').baseUrl,'https://api.moonshot.cn/v1');
 assert.equal(parseEndpoint('http://127.0.0.1:11434/v1').local,true);
 for(const x of ['https://a:b@example.org/v1','http://1.2.3.4/v1','https://example.org/?key=oops','https://example.org/v1#frag','http://127.0.0.1:39187/v1','file:///demo'])assert.equal(parseEndpoint(x),null);
 for(const x of ['https://127.0.0.1/v1','https://backend.local/v1','http://127.0.0.1:11434/v1','https://1.2.3.4/v1'])assert.equal(parseEndpoint(x,'hosted'),null);
 const args={id:remote.id,name:remote.name,model:remote.model,baseUrl:remote.baseUrl};
 assert.equal(parseProfile(args,{previous:remote}).key,remote.key);
 assert.throws(()=>parseProfile({...args,baseUrl:'https://new-provider.example.org/v1'},{previous:remote}),/API Key/);
 assert(!JSON.stringify(modelStatus('local',[remote,local])).includes('fixture-value'));
 assert(!JSON.stringify(modelStatus('hosted',[remote])).includes('api.deepseek.com'));
});

test('independent providers route to the selected target and do not leak keys',async()=>{
 let seen=0;
 const fetcher=async (url,options)=>{
  const payload=JSON.parse(options.body);seen++;
  assert.equal(options.redirect,'error');
  if(url===local.endpoint){assert.equal(payload.model,local.model);assert(!options.headers.authorization);assert(!payload.response_format);assert(!payload.thinking);}
  else{assert.equal(url,remote.endpoint);assert.equal(options.headers.authorization,'Bearer '+remote.key);assert.equal(payload.thinking.type,'disabled');if(payload.max_tokens>100)assert.equal(payload.response_format.type,'json_object');}
  const message={content:payload.max_tokens>100?(url===local.endpoint?'```json\n'+note+'\n```':note):'OK'};
  return Response.json({choices:[{message,finish_reason:'stop'}],usage:{completion_tokens:8}});
 };
 for(const profile of [remote,local]){
  const result=await(await handleModel(req({profile:profile.id,format:'note',prompt:'提供写作建议；测试数据。',endpoint:'https://ignored.invalid',apiKey:'not-used'}),{profiles:[remote,local],operation:'generate',fetcher})).json();
  assert.equal(result.output,note);assert.equal(result.model,profile.model);
  const smoke=await(await handleModel(req({profile:profile.id}),{profiles:[remote,local],operation:'test',fetcher})).json();assert(smoke.ok);assert(!smoke.output);
 }
 assert.equal(seen,4);
 const denial=await handleModel(req({profile:'absent',prompt:'test'}),{profiles:[remote,local],operation:'generate',fetcher});assert.equal(denial.status,400);assert.equal(seen,4);
 const upstream=await handleModel(req({profile:remote.id,prompt:'test'}),{profiles:[remote],operation:'generate',fetcher:async()=>Response.json({secret:'should-not-leak'},{status:401})});assert.equal(upstream.status,401);assert(!(await upstream.text()).includes('should-not-leak'));
});

test('failed structure, reserved endpoints, and legacy provider fallback',async()=>{
 const fetcher=async()=>Response.json({choices:[{message:{content:'没有生成 JSON。'},finish_reason:'stop'}]});
 const bad=await handleModel(req({profile:remote.id,format:'note',prompt:'test'}),{profiles:[remote],operation:'generate',fetcher});assert.equal(bad.status,502);
 assert.equal((await handleModel(req({profile:remote.id,prompt:'x'.repeat(60001)}),{profiles:[remote],operation:'generate',fetcher})).status,400);
 assert.equal(startupProfiles({MODEL_PROFILES_JSON:'[{"name":"wrong","baseUrl":"https://localhost/v1","model":"a","apiKey":"fake"}]'}).length,0);
 assert.equal(startupProfiles({DEEPSEEK_API_KEY:'fixture-value'}).length,2);
 const fromEnv=startupProfiles({MODEL_PROFILES_JSON:JSON.stringify([{name:'审核',model:'model-a',apiKey:'fixture-value',baseUrl:'https://model.example.org/v1'},{name:'初稿',model:'model-b',apiKey:'fixture-two',baseUrl:'https://other.example.org/api'}])});
 assert.deepEqual(fromEnv.map(p=>p.model),['model-a','model-b']);
});

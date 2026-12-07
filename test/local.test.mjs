import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createLocalServer} from '../desktop/local.mjs';

test('loopback model settings: add, persist, test, edit safely and remove',async()=>{
 let saved=null,calls=0;
 const fakeVault={available:true,get:async()=>saved,legacy:async()=>'',set:async x=>{saved=x;}};
 const server=await createLocalServer({vault:fakeVault,fetcher:async (url,o)=>{
   calls++;assert.equal(url,'https://provider.example.org/v1/chat/completions');assert.equal(o.headers.authorization,'Bearer fixture-key');
   const payload=JSON.parse(o.body);assert.equal(payload.model,'fixture/model');assert(payload.messages.at(-1).content.includes('connection'));
   return Response.json({choices:[{message:{content:'OK'},finish_reason:'stop'}]});
 }});
 server.listen(0,'127.0.0.1');await once(server,'listening');const root='http://127.0.0.1:'+server.address().port;
 const post=(path,body,origin=root)=>fetch(root+path,{method:'POST',headers:{origin,'content-type':'application/json','x-gongbi-request':'1'},body:JSON.stringify(body)});
 try{
  assert.equal(await (await fetch(root+'/_gongbi-health')).text(),'GONGBI_LOCAL_V21');
  assert.equal((await fetch(root+'/demo.mjs')).status,200);
  const value={name:'云端示例',baseUrl:'https://provider.example.org/v1',model:'fixture/model',apiKey:'fixture-key',remember:true};
  assert.equal((await post('/api/model/profiles',value,'https://cross-origin.invalid')).status,403);
  const savedProfile=await(await post('/api/model/profiles',value)).json();assert.equal(savedProfile.profiles.length,1);
  const x=savedProfile.profiles[0];assert.equal(x.source,'saved');assert(saved.includes('fixture-key'));assert(!JSON.stringify(savedProfile).includes('fixture-key'));
  const y=await(await post('/api/model/test',{profile:x.id})).json();assert(y.ok);assert.equal(calls,1);
  assert.equal((await post('/api/model/profiles',{...value,id:x.id,apiKey:'',baseUrl:'https://new.example.org/v1'})).status,400);
  const local=await(await post('/api/model/profiles',{name:'Ollama',baseUrl:'http://127.0.0.1:11434/v1',model:'local:1b',noKey:true})).json();assert.equal(local.profiles.length,2);
  const removal=await(await post('/api/model/profiles',{id:x.id,remove:true})).json();assert.equal(removal.profiles.length,1);assert.equal(saved,'[]');
  assert.equal((await post('/api/model/test',{profile:x.id})).status,400);assert.equal(calls,1);
 }finally{server.close();server.closeAllConnections();await once(server,'close');}
});

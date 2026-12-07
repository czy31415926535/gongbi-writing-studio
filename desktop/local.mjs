import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {Readable} from 'node:stream';
import {readFile,mkdir,writeFile,rename,unlink} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {HEALTH_MARK,MAX_PROFILES,responseJSON,modelStatus,gate,boundedJSON,handleModel,parseProfile,profileJSON,readStored,startupProfiles} from '../server/provider.mjs';

const ASSETS={'/':'index.html','/index.html':'index.html','/api.mjs':'api.mjs','/app.mjs':'app.mjs','/core.mjs':'core.mjs','/demo.mjs':'demo.mjs','/style.css':'style.css','/mark.svg':'mark.svg'};
const TYPES={html:'text/html',css:'text/css',mjs:'text/javascript',svg:'image/svg+xml'};
function dpapi(operation,input){return new Promise((ok,bad)=>{
 const exe=fileURLToPath(new URL('./GongbiVault.exe',import.meta.url));
 const child=spawn(exe,[operation],{stdio:['pipe','pipe','ignore'],windowsHide:true});
 let output='';const timer=setTimeout(()=>{child.kill();bad(new Error('vault unavailable'));},10000);
 child.stdout.setEncoding('utf8');child.stdout.on('data',d=>{output+=d;if(output.length>100000)child.kill();});
 child.on('error',()=>{clearTimeout(timer);bad(new Error('vault unavailable'));});child.stdin.on('error',()=>{});
 child.on('close',code=>{clearTimeout(timer);if(code===0&&output.trim())ok(output.trim());else bad(new Error('vault unavailable'));});child.stdin.end(input);
 });}
export function windowsVault(){
 const dir=process.env.LOCALAPPDATA?join(process.env.LOCALAPPDATA,'Gongbi'):'';
 const dest=dir?join(dir,'model-profiles.dpapi'):'';
 const legacy=dir?join(dir,'deepseek-key.dpapi'):'';
 return {
 available:process.platform==='win32'&&Boolean(dest)&&existsSync(new URL('./GongbiVault.exe',import.meta.url)),
 async get(){if(!this.available)return null;try{return await dpapi('decrypt',await readFile(dest,'utf8'));}catch(e){return e.code==='ENOENT'?null:'';}},
 async legacy(){if(!this.available)return '';try{return await dpapi('decrypt',await readFile(legacy,'utf8'));}catch{return '';}},
 async set(value){if(!this.available)throw new Error('vault unavailable');const enc=await dpapi('encrypt',value);if(!/^[a-f0-9]{70,}$/i.test(enc))throw new Error('vault result invalid');await mkdir(dir,{recursive:true});const tmp=join(dir,`new-${randomUUID()}.dpapi`);try{await writeFile(tmp,enc,{flag:'wx',mode:0o600});await rename(tmp,dest);}finally{await unlink(tmp).catch(()=>{});}}
 };
}
export async function createLocalServer({environment={},vault=windowsVault(),fetcher=fetch,webDir=new URL('../web/',import.meta.url),onStop=null}={}){
 const config=await vault.get();
 const fromEnv=startupProfiles(environment,'local');
 let profiles=config===null?startupProfiles({DEEPSEEK_API_KEY:await vault.legacy?.()},'local').map(p=>({...p,source:'saved'})):readStored(config);
 profiles=[...fromEnv,...profiles.filter(p=>!fromEnv.some(x=>x.id===p.id))].slice(0,MAX_PROFILES);
 let active=false,configuring=false;
 const status=()=>modelStatus('local',profiles,{canRemember:vault.available});
 async function commitProfiles(next){
   if(vault.available&&(next.some(p=>p.source==='saved')||profiles.some(p=>p.source==='saved'))){await vault.set(JSON.stringify(next.filter(p=>p.source==='saved').map(profileJSON)));}
   profiles=next;
 }
 return http.createServer({requestTimeout:75000,headersTimeout:10000},async (req,out)=>{
   let shutting=false,finish=false;
   const respond=async res=>{if(out.destroyed)return;out.writeHead(res.status,Object.fromEntries(res.headers));out.end(req.method==='HEAD'?null:Buffer.from(await res.arrayBuffer()));};
   try{
    const p=req.socket.localPort, host=`127.0.0.1:${p}`, origin=`http://${host}`;
    if(req.headers.host!==host||!req.url?.startsWith('/')||req.url.startsWith('//')){await respond(responseJSON({error:'仅在本机回环地址运行。'},403));return;}
    const url=new URL(req.url,origin),path=url.pathname;
    if(path==='/_gongbi-health'&&req.method==='GET'){await respond(new Response(HEALTH_MARK,{headers:{'cache-control':'no-store','content-type':'text/plain'}}));return;}
    if(path.startsWith('/api/model/')||path==='/api/local/stop'){
     if(path==='/api/model/status'){await respond(req.method==='GET'?responseJSON(status()):responseJSON({error:'仅支持 GET。'},405));return;}
     let abort=new AbortController();out.on('close',()=>{if(!out.writableEnded)abort.abort();});
     const request=new Request(url,{method:req.method,headers:req.headers,signal:abort.signal,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
     const reject=gate(request,origin);if(reject){await respond(reject);return;}
     if(path==='/api/model/profiles'){
       const {data,error}=await boundedJSON(request,4096);if(error){await respond(responseJSON({error},400));return;}
       if(configuring){await respond(responseJSON({error:'正在保存另一条配置。'},409));return;}
       configuring=true;
       try{
         const same=profiles.find(p=>p.id===data.id);
         if(same?.source==='environment'){await respond(responseJSON({error:'环境变量提供的模型为只读配置。'},403));return;}
         let next;
         if(data.remove===true){if(!same){await respond(responseJSON({error:'未找到该配置。'},404));return;}next=profiles.filter(p=>p.id!==same.id);}
         else{
           if(!same&&profiles.length>=MAX_PROFILES){await respond(responseJSON({error:'当前最多保留 10 条模型配置。'},409));return;}
           if(data.remember===true&&!vault.available){await respond(responseJSON({error:'当前没有可用的 Windows 加密存储；可以仅在本次运行使用。'},400));return;}
           let p;try{p=parseProfile({...data,id:same?.id??randomUUID()},{previous:same,source:data.remember===true?'saved':'session'});}catch(e){await respond(responseJSON({error:e.message},400));return;}
           next=same?profiles.map(x=>x.id===p.id?p:x):[...profiles,p];
         }
         try{await commitProfiles(next);}catch{await respond(responseJSON({error:'Windows 无法更新加密配置，原设置保持不变。'},500));return;}
         await respond(responseJSON(status()));return;
       }finally{configuring=false;}
     }
     if(path==='/api/local/stop'){
       if(!onStop){await respond(responseJSON({error:'当前预览不支持退出。'},403));return;}
       shutting=true;await respond(responseJSON({ok:true}));return;
     }
     const operation={'/api/model/test':'test','/api/model/generate':'generate'}[path];if(!operation){await respond(responseJSON({error:'未找到接口。'},404));return;}
     if(active){await respond(responseJSON({error:'已有一个任务正在运行，请等待后再试。'},429));return;}
     active=true;try{await respond(await handleModel(request,{profiles,operation,fetcher}));}finally{active=false;}return;
    }
    if(!['GET','HEAD'].includes(req.method)){await respond(new Response('Method Not Allowed',{status:405}));return;}
    if(!Object.hasOwn(ASSETS,path)){await respond(new Response('Not Found',{status:404}));return;}
    const file=ASSETS[path],bytes=await readFile(new URL(file,webDir));
    out.writeHead(200,{'content-type':`${TYPES[file.split('.').at(-1)]}; charset=utf-8`,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-ancestors 'none'"});
    out.end(req.method==='HEAD'?null:bytes);finish=true;
   }catch{if(!finish&&!out.headersSent&&!out.destroyed)await respond(responseJSON({error:'共笔本地服务暂不可用。'},500));}
   finally{if(shutting)setTimeout(()=>onStop(),250).unref();}
 });
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
 const i=process.argv.indexOf('--port',2),port=i<0?39187:Number(process.argv[i+1]);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('无效的本机端口。');
 const server=await createLocalServer({environment:process.env,onStop:()=>{server.close();server.closeAllConnections();}});
 server.on('error',err=>{console.error(`共笔无法启动 (${err.code??'错误'}).`);process.exitCode=1;});
 server.listen(port,'127.0.0.1',()=>console.log(`GONGBI_LOCAL http://127.0.0.1:${port}/`));
}

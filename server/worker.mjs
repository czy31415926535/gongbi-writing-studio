/* ASSETS and Provider are compiled into the single-file Sites Worker. */
export default {async fetch(req,env){
 const {pathname}=new URL(req.url);
 if(pathname.startsWith('/api/model/')){
   const identity=req.headers.get('oai-authenticated-user-id');
   if(!identity)return responseJSON({error:'请使用有访问权限的 ChatGPT 账号登录此站。'},401);
   const profiles=startupProfiles(env);
   if(pathname==='/api/model/status')return req.method==='GET'?responseJSON(modelStatus('hosted',profiles)):responseJSON({error:'仅支持 GET。'},405);
   const operation={'/api/model/generate':'generate','/api/model/test':'test'}[pathname];
   if(!operation)return responseJSON({error:'未找到接口。'},404);
   const reject=gate(req,env.MODEL_APP_ORIGIN||new URL(req.url).origin);
   return reject??await handleModel(req,{profiles,operation});
 }
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method Not Allowed',{status:405});
 const item=ASSETS[pathname];if(!Array.isArray(item))return new Response('Not Found',{status:404});
 return new Response(req.method==='HEAD'?null:item[1],{headers:{'content-type':item[0],'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'"}});
}};

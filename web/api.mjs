const off={mode:'offline',configured:false,profiles:[]};
export const presets={
 custom:{name:'自定义兼容接口',baseUrl:'',model:'',jsonMode:false},
 deepseek:{name:'DeepSeek Flash',baseUrl:'https://api.deepseek.com',model:'deepseek-flash',jsonMode:true},
 qwen:{name:'通义千问',baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen-plus',jsonMode:false},
 kimi:{name:'Kimi',baseUrl:'https://api.moonshot.cn/v1',model:'kimi-k3.1-pro',jsonMode:false},
 openrouter:{name:'OpenRouter',baseUrl:'https://openrouter.ai/api/v1',model:'',jsonMode:false},
 ollama:{name:'Ollama（本机）',baseUrl:'http://127.0.0.1:11434/v1',model:'',noKey:true,jsonMode:false}
};
export async function readModelStatus(){
 if(!['http:','https:'].includes(location.protocol))return off;
 try{const r=await fetch('/api/model/status',{headers:{accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});if(!r.ok)return off;const j=await r.json();return ['local','hosted'].includes(j?.mode)?j:off;}catch{return off;}
}
export async function modelCall(route,value={},signal){
 const r=await fetch('/api/'+route,{method:'POST',redirect:'error',cache:'no-store',signal,headers:{'content-type':'application/json','x-gongbi-request':'1','accept':'application/json'},body:JSON.stringify(value)});
 const payload=await r.json().catch(()=>({}));if(!r.ok||payload.error)throw new Error(payload.error||'模型接口暂不可用。');return payload;
}

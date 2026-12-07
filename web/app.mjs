import {STAGES,CHECKS,SOURCE_KINDS,TASKS,uid,date,newProject,locate,meaningful,isCurrent,snapshot,restore,acceptNote,citationAudit,httpUrl,brief,stageBrief,scaffold,importResult,markdown,processDoc,compare,normalizeProject} from './core.mjs';
import {demoProject} from './demo.mjs';
import {readModelStatus,modelCall,presets} from './api.mjs';

const $=(x,root=document)=>root.querySelector(x), $$=(x,root=document)=>[...root.querySelectorAll(x)];
const e=(s='')=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={book:'M4 19V5c3-1 5-1 8 1v14c-3-2-5-2-8-1Zm8-13c3-2 5-2 8-1v14c-3-1-5-1-8 1',plus:'M12 5v14M5 12h14',check:'m5 12 4 4L19 6',clock:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',down:'m6 9 6 6 6-6',file:'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8Zm0 0v5h5M8 13h8m-8 4h6',search:'M15.5 15.5 20 20m-2.5-9a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z',note:'M20 4H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4v3l4-3h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1ZM7 9h10m-10 4h6',pen:'m13 7 4 4M4 20l4.5-1L20 7.5 16.5 4 5 15.5 4 20Z',spark:'M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Zm7 14v6m-3-3h6',link:'M10 13a3.5 3.5 0 0 0 5 0l3.5-3.5a3.5 3.5 0 0 0-5-5L12 6m0 12-1.5 1.5a3.5 3.5 0 0 1-5-5L9 11a3.5 3.5 0 0 1 5 0',stack:'m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5',list:'M9 5h11M9 12h11M9 19h11M4 5h1m-1 7h1m-1 7h1',archive:'M4 8h16v12H4V8Zm-1-5h18v5H3V3Zm6 9h6',shield:'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Zm-3-11 2 2 4-4',box:'M4 4h16v16H4zm4 5h8m-8 4h8',close:'m6 6 12 12M18 6 6 18',target:'M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M9 12h6m-3-3v6',copy:'M8 8h12v12H8zm-4 8V4h12',panel:'M3 5h18v14H3zm12 0v14',menu:'M4 6h16M4 12h16M4 18h16',info:'M12 11v5m0-8h.01m9 4a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'};
const ico=(n,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]??icons.file}"/></svg>`;
const dt=x=>{try{return new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(x));}catch{return '时间未知';}};
const selOpt=(v,text,active)=>`<option value="${e(v)}"${String(v)===String(active)?' selected':''}>${e(text)}</option>`;
const button=(label,action,style='quiet',symbol='',attrs='')=>`<button type="button" class="btn ${style}" data-a="${action}" ${attrs}>${symbol?ico(symbol,16):''}${label}</button>`;
const badge=(text,type='')=>`<span class="badge ${type}">${e(text)}</span>`;
const label=(text,el)=>`<label class="field"><span>${e(text)}</span>${el}</label>`;
const input=(n,val='',ph='',opts='')=>`<input name="${n}" value="${e(val)}" placeholder="${e(ph)}" ${opts}>`;
const area=(n,val='',ph='',rows=3,opts='')=>`<textarea name="${n}" rows="${rows}" placeholder="${e(ph)}" ${opts}>${e(val)}</textarea>`;
const select=(n,options)=>`<select name="${n}">${options}</select>`;
const empty=(icon,title,desc,actions='')=>`<div class="empty"><div class="empty-icon">${ico(icon,24)}</div><strong>${title}</strong><p>${desc}</p>${actions}</div>`;
const row=(x,y)=>`<div class="split">${x}${y}</div>`;
const mono=t=>`<span class="eyebrow">${e(t)}</span>`;
const card=(s)=>`<section class="card">${s}</section>`;
const format=x=>e(x).replace(/\r?\n/g,'<br>');
const cut=(s,n=96)=>s.length>n?s.slice(0,n)+'…':s;
const sKey='gongbi.studio.v1';
let store, recovered=false, storageFault=false;
try{const raw=localStorage.getItem(sKey);if(raw)store=JSON.parse(raw);if(store&&(!Array.isArray(store.projects)||!store.projects.length||!store.projects.every(x=>x?.sections?.length)))throw Error();}catch{recovered=true;store=null;}
if(!store){const d=demoProject();store={active:d.id,projects:[d]};}
let p=store.projects.find(x=>x.id===store.active)??store.projects[0];
let stage=5, cid=p.sections[p.demo?Math.min(p.sections.length-1,1):0].id, side='notes', nid=p.notes[0]?.id??'', sourceQuery='',sourceKind='', sourceFilter='', vid='', vleft='', vcid='', focusAnchor=null, leftOpen=false, rightOpen=false, editing=null, dialogSubmit=null;
let api={mode:'offline',configured:false,profiles:[]},requestInFlight=null,preferredModel='';
const ch=()=>p.sections.find(x=>x.id===cid)??p.sections[0];
const notesOf=()=>p.notes.filter(x=>x.section===ch().id).slice().reverse();
const shownNote=()=>notesOf().find(n=>n.id===nid)??notesOf()[0];
const titleDescriptions=['让 AI 一次只问一个开放问题，把你的判断和经验保留下来。','区分作者原话、模型提炼和最终立场。只有你确认的观点才进入写作提示词。','用最强反例挑战你的判断，并记录你的回应和修正。','建立可检索的原始资料库，说明来源究竟支持哪条论断。','把已确认的观点串成论证链，再为每个章节明确任务。','选中正文进行定向修订。候选稿与意见留在右栏，采纳之前不会写入正文。','把语言润色和事实、逻辑、引用核查分开。审校确认由作者完成。','把正文、提示词、访谈、观点演变与版本记录一起带走。'];
const stageShort=['问题与原话','作者确认','反例与回应','资料与来源','论点与提纲','正文与圈点','事实与引用','成果与过程'];

let toastTimer;
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200);}
function save(){try{store.active=p.id;localStorage.setItem(sKey,JSON.stringify(store));storageFault=false;}catch{storageFault=true;}const t=$('#save-state');if(t){t.classList.toggle('bad',storageFault);t.innerHTML=storageFault?`${ico('info',15)} 未存盘，请备份`:`${ico('check',15)} 本机已保存`;}}
function invalidate(){p.checks=CHECKS.map(()=>false);p.done=p.done.filter(x=>x<6);}
function saveLog(name,text,result=''){const l={id:uid(),name,text,result,at:date()};p.logs.push(l);save();return l;}
function filesafe(s){return s.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,90)||'共笔';}
function download(name,content,mime='text/plain;charset=utf-8'){const u=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function draftStatus(){return isCurrent(p)?'已存为版本':'有新改动';}

function header(){
 return `<header class="top"><button class="icon-btn nav-toggle" data-a="toggle-nav" aria-label="显示阶段导航">${ico('menu')}</button><div class="brand"><img src="./mark.svg" width="37" height="37" alt=""><div><strong>共笔</strong><span>GONGBI STUDIO</span></div><small>2.1</small></div><div class="top-divider"></div><label class="project-select" title="切换写作项目">${ico('book',17)}<select id="project" aria-label="切换写作项目">${store.projects.map(x=>selOpt(x.id,x.name,p.id)).join('')}</select>${ico('down',14)}</label><div class="top-actions"><span id="save-state" class="save-state"></span>${button('接入模型','model-settings','outline','spark')}${button('新建项目','new-project','outline','plus')}${button('归档','archive','quiet','archive')}</div></header>`;
}
function sidebar(){return `<nav class="left ${leftOpen?'open':''}" aria-label="项目阶段"><div class="left-head">${mono('写作流程')}<span class="tiny">${p.done.length} / 8 已确认</span></div><div class="meter" aria-hidden="true"><i style="width:${p.done.length*12.5}%"></i></div><div class="stages">${STAGES.map((s,i)=>`<button data-a="stage" data-i="${i}" class="stage ${i===stage?'active':''}" ${i===stage?'aria-current="step"':''}><span class="stage-num ${p.done.includes(i)?'completed':''}">${p.done.includes(i)?ico('check',14):String(i+1).padStart(2,'0')}</span><span><strong>${s}</strong><small>${stageShort[i]}</small></span>${i===stage?'<b></b>':''}</button>`).join('')}</div><div class="left-bottom">${mono('项目资源')}<button class="nav-link ${stage===3?'nav-current':''}" data-a="stage" data-i="3">${ico('search',17)} 原始资料库 <span>${p.sources.length}</span></button><button class="nav-link ${stage===8?'nav-current':''}" data-a="versions">${ico('stack',17)} 版本历史 <span>${p.versions.length}</span></button><div class="nav-footer">${ico('shield',15)} 草稿仅保存在此浏览器</div></div></nav>`;}
function wHead(kicker,title,desc,actions=''){return `<div class="workspace-head"><div>${mono(kicker)}<h1>${title}</h1><p>${desc}</p></div><div class="head-actions">${actions}</div></div>`;}
function endStage(){return `<div class="stage-footer"><p>${p.done.includes(stage)?`${ico('check',16)} 此阶段已由你确认`:'进度标记不会代替事实核验。'}</p>${button(p.done.includes(stage)?'撤回阶段确认':'确认本阶段','stage-done','outline','check')}${stage<7?button('下一阶段','stage-next','primary'):''}</div>`;}
function chapterPicker(){return `<section class="chap-nav" aria-label="章节导航"><div class="chap-tabs">${p.sections.map((x,i)=>`<button class="chap-tab ${x.id===ch().id?'chosen':''}" data-a="chapter" data-id="${e(x.id)}" ${x.id===ch().id?'aria-current="true"':''}><small>${String(i+1).padStart(2,'0')}</small>${e(x.title.split('｜')[0])}</button>`).join('')}</div>${button('章节','section-add','plain','plus')}</section>`;}
function writing(){
 const c=ch(), n=shownNote(), audits=citationAudit(p), nCount=notesOf().filter(x=>x.status==='待处理').length;
 const pNo=p.sections.findIndex(s=>s.id===c.id)+1;
 return wHead('写作工作台 / 协同写作',e(p.name),`${p.demo?'示例项目 · ':''}${e(p.kind)} <span class="sep"></span> ${meaningful(p.sections.map(x=>x.text).join(''))} 字 <span class="sep"></span> <span id="version-state">${draftStatus()}</span>`,button('版本历史','versions','outline','clock')+button('保存版本','snapshot','primary','stack'))+
  chapterPicker()+`<div class="paper"><div class="paper-top"><div class="paper-kind">${ico('file',16)} 正文编辑器</div><div class="paper-actions">${button('插入引用','cite','plain','link')}${button('整节圈点','whole','plain','target')}${button('圈点选段','annotate','tinted','pen')}</div></div><div class="paper-body">${mono('章节 '+String(pNo).padStart(2,'0')+' / '+String(p.sections.length).padStart(2,'0'))}<h2>${e(c.title)}</h2>${c.role?`<p class="chapter-role">${e(c.role)}</p>`:''}<label class="sr" for="body-text">章节正文</label><textarea id="body-text" spellcheck="false" class="draft" placeholder="在这里写下初稿，或用「整节圈点」圈住已有文本。空白章节可直接从提纲起草。">${e(c.text)}</textarea>${!c.text?`<div class="paper-empty-actions">${button('按提纲起草','blank-draft','outline','spark')}</div>`:''}<div class="paper-foot"><span id="word-count">${meaningful(c.text)} 字</span><span>${nCount?`${nCount} 条待处理圈点`:'可用鼠标或键盘选中文字'}</span></div></div></div>`+
  `<section class="under-card"><div class="sec-title"><span class="under-icon">${ico('link',19)}</span><div><h3>证据与写作边界</h3><p>${audits.length?`正文引用 ${audits.length} 条；${audits.filter(x=>!x.ok).length} 条待核验`:'正文尚无引用，事实性陈述请补充可定位的来源。'}</p></div></div>${button('打开资料库','sources','outline','search')}</section>`+
  `<div class="write-foot">${p.done.includes(5)?'本阶段已确认':'完成各章节后，可确认协同写作阶段。'} ${button(p.done.includes(5)?'撤回确认':'确认本阶段','stage-done','plain','check')}</div>`;
}
function notesPanel(){
 const ns=notesOf(),n=shownNote();
 if(!n)return `<div class="right-inner">${empty('target','为一段文字添加圈点','先选中正文，再点击「圈点选段」。你可以留下作者意见、生成结构草稿，或把任务交给 ChatGPT。',button('圈点选段','annotate','tinted','pen'))}</div>`;
 const c=ch(),aligned=!!locate(c.text,n);
 const choice=ns.length>1?`<label class="sr" for="note-picker">圈点列表</label><select class="note-picker" id="note-picker">${ns.map((x,i)=>selOpt(x.id,`${ns.length-i}. ${x.task} · ${x.status}`,n.id)).join('')}</select>`:'';
 return `<div class="right-inner">${choice}<div class="annotation-head"><div>${mono('SELECTION NOTE')}<h2>段落圈点</h2></div>${badge(n.status,n.status==='待处理'?'amber':n.status==='已采纳'?'green':'')}</div><button class="quote" data-a="jump" data-id="${e(n.id)}"><span>${ico('target',15)} 原文选段${!aligned?' · 当前未对齐':''}</span><q>${e(cut(n.quote,160))}</q></button><div class="note-section"><div class="note-label">${ico('pen',15)}<strong>作者意见</strong>${n.status==='待处理'?button('编辑','note-edit','plain','',`data-id="${e(n.id)}"`):''}</div><div class="note-text">${n.ask?format(n.ask):'<span class="muted">尚未填写作者意见。</span>'}</div></div>`+
 `<div class="suggestions"><div class="note-label">${ico('spark',16)}<strong>写作建议</strong>${badge(n.method||n.task,'blue')}</div>${n.advice?`<div class="note-text">${format(n.advice)}</div>`:'<p class="muted">可生成结构草稿，或请模型给出建议。</p>'}${n.candidate?`<div class="candidate"><small>候选正文 · ${n.status==='已采纳'?'已编入':n.status==='已搁置'?'未编入':'未写入'}</small><p>${format(n.candidate)}</p></div>`:''}${n.status==='待处理'?`<div class="note-actions">${n.candidate&&aligned?button('采纳替换','accept','primary','check',`data-id="${e(n.id)}"`):''}${button('继续改','note-edit','outline','pen',`data-id="${e(n.id)}"`)}${button('搁置','discard','plain','',`data-id="${e(n.id)}"`)}</div>`:''}</div>${n.status==='待处理'?`<div class="note-handoff">${button('用模型生成／润色','note-handoff','outline','spark',`data-id="${e(n.id)}"`)}<small>选择已经接入的模型，或手动回填其他模型的结果。</small></div>`:''}</div>`;
}
function writeSide(){const audits=citationAudit(p); return `<aside class="right ${rightOpen?'open':''}" aria-label="写作侧栏"><div class="right-head"><button class="r-tab ${side==='notes'?'selected':''}" data-a="note-tab" aria-pressed="${side==='notes'}">${ico('note',17)} 圈点 <span>${notesOf().length}</span></button><button class="r-tab ${side==='audit'?'selected':''}" data-a="audit-tab" aria-pressed="${side==='audit'}">${ico('shield',17)} 引用核验</button><button class="icon-btn r-close" data-a="toggle-right" aria-label="关闭圈点侧栏">${ico('close',16)}</button></div>${side==='notes'?notesPanel():`<div class="right-inner"><h2>正文引用</h2><p class="muted">核验记录不等于模型给分。回到原资料检查页码与支撑关系。</p>${audits.length?audits.map(a=>`<div class="audit-item"><div><strong>〔${a.id}〕 ${e(a.source?.title??'来源缺失')}</strong><p>${e(a.source?.locator??'请补录资料')}</p></div>${badge(a.ok?'已核验':'待核查',a.ok?'green':'amber')}</div>`).join(''):empty('shield','还没有引用','在正文中用「插入引用」连接到已有资料。')}${button('打开资料库','sources','outline','search')}${button('独立审校','stage','outline','shield','data-i="6"')}</div>`}</aside>`;}

function pageHead(){return wHead('流程 '+String(stage+1).padStart(2,'0')+' / '+e(p.kind),STAGES[stage],titleDescriptions[stage],stage<7?button('准备模型提示词','stage-ai','outline','spark'):'');}
function flow(){
 if(stage===3)return sources();if(stage===8)return versions();
 const basics={
  0:`<div class="guide-card"><span class="guide-icon">${ico('note',24)}</span><div><h2>从开放问题开始</h2><p>先问「你怎么看、为什么」，再用情境追问；保留你当时是如何回答的。</p></div>${button('记录一轮访谈','interview','primary','plus')}</div>`+(p.interviews.length?p.interviews.map(x=>card(`<div class="record-top">${badge(x.by||'访谈记录','blue')}<small>${dt(x.at)}</small></div><h3>${e(x.q)}</h3><p>${x.a?format(x.a):'尚未回答'}</p><div class="record-actions">${button('整理成观点卡','idea','tinted','plus',`data-from="${e(x.id)}"`)}${button('编辑问答','interview','outline','pen',`data-id="${e(x.id)}"`)}</div>`)).join(''):card(empty('note','还没有访谈','自己写下第一问，或把阶段提示词复制到模型中。'))),
  1:`<div class="section-banner"><div><h2>作者观点卡</h2><p>AI 的推论不会自动盖过你的原话。</p></div>${button('新增观点','idea','primary','plus')}</div>`+(p.ideas.length?p.ideas.map(x=>card(`<div class="record-top">${badge(x.status,x.status==='已确认'?'green':x.status==='待确认'?'amber':'')}<small>观点归属 · 作者</small></div><h3>${e(x.claim)}</h3><div class="inset"><small>原话／来源记录</small><p>${format(x.original||'未填写')}</p></div>${x.history?.length?`<details><summary>查看 ${x.history.length} 条历史记录</summary>${x.history.map(h=>`<p>${e(h.status)} · ${e(h.claim)}</p>`).join('')}</details>`:''}<div class="record-actions">${button('确认／修订观点','idea','outline','pen',`data-id="${e(x.id)}"`)}${button('加入压力测试','test','tinted','plus',`data-from="${e(x.id)}"`)}</div>`)).join(''):card(empty('note','还没有观点卡','先记录访谈，或直接写下你的判断。'))),
  2:`<div class="section-banner"><div><h2>反例与条件</h2><p>记录什么足以让你改变、收窄或坚持观点。</p></div>${button('新增压力测试','test','primary','plus')}</div>`+(p.tests.length?p.tests.map(x=>card(`<div class="record-top">${badge(x.status,x.status==='已回应'?'green':'amber')}</div><h3>${e(x.q)}</h3>${x.idea?`<p class="muted">关联观点：${e(p.ideas.find(i=>i.id===x.idea)?.claim??'未定位')}</p>`:''}<p>${format(x.a||'待回应')}</p><div class="record-actions">${button('补充回应','test','outline','pen',`data-id="${e(x.id)}"`)}</div>`)).join(''):card(empty('shield','还没有压力测试','尝试找一个真正会改变结论的反例。'))),
  4:`<div class="section-banner"><div><h2>中心论点</h2><p>用一句话回答你的研究问题。</p></div>${button('编辑论证链','plan','outline','pen')}</div>`+card(`<h3>${e(p.thesis||'待明确中心论点')}</h3><p>${format(p.plan||'待补充论证链')}</p><div class="source-foot">${p.ideas.filter(x=>x.status==='已确认').length} 条已确认观点 · ${p.maps.length} 条证据映射</div>`)+`<div class="section-banner"><div><h2>章节提纲</h2><p>给每节一项清楚的论证任务。</p></div>${button('新增章节','section-add','primary','plus')}</div>`+p.sections.map((c,i)=>card(`<div class="record-top">${badge('章节 '+(i+1),'blue')}<small>${meaningful(c.text)} 字</small></div><h3>${e(c.title)}</h3><p>${e(c.role||'未写章节任务。')}</p><div class="record-actions">${button('进入正文','write-chapter','tinted','pen',`data-id="${e(c.id)}"`)}${button('编辑章节','section-edit','outline','',`data-id="${e(c.id)}"`)}${i?button('上移','section-move','plain','',`data-id="${e(c.id)}" data-d="-1"`):''}${i<p.sections.length-1?button('下移','section-move','plain','',`data-id="${e(c.id)}" data-d="1"`):''}</div>`)).join(''),
  6:auditPage(),7:archivePage()
 };
 return pageHead()+`<div class="flow-page">${basics[stage]??''}${endStage()}</div>`;
}
function sources(){return pageHead()+`<div class="flow-page"><div class="section-banner"><div><h2>资料库</h2><p>检索你收集的原著、文献、政策及摘录。</p></div><div class="record-actions">${button('导入 TXT / MD','source-import','outline','file')}${button('新增资料','source-add','primary','plus')}</div></div><div class="source-controls"><label class="source-search">${ico('search')}<input id="source-query" aria-label="搜索资料库" placeholder="搜索标题、作者、页码或摘录" value="${e(sourceQuery)}"></label><select id="source-kind" aria-label="按类型筛选"><option value="">全部类型</option>${SOURCE_KINDS.map(k=>selOpt(k,k,sourceKind)).join('')}</select><select id="source-filter" aria-label="按核验状态筛选">${['','已核验','待核验'].map(k=>selOpt(k,k||'全部状态',sourceFilter)).join('')}</select></div><div id="external-search">${externalSearch()}</div><div id="sources-list">${sourceList()}</div><div class="section-banner"><div><h2>证据映射</h2><p>写清一条来源支持什么，也写清它不能推出什么。</p></div>${button('添加映射','map','outline','plus')}</div>${p.maps.length?p.maps.map(x=>card(`<div class="record-top">${badge(x.source,'blue')}<small>${e(p.sources.find(s=>s.id===x.source)?.title??'来源未定位')}</small></div><h3>${e(x.claim)}</h3><p>${e(x.limit||'待补充适用边界')}</p><div class="record-actions">${button('修改映射','map','outline','pen',`data-id="${e(x.id)}"`)}</div>`)).join(''):card(empty('link','暂无映射','把原著、论文或数据与一条具体论断连接起来。'))}${endStage()}</div>`;}
function externalSearch(){const q=encodeURIComponent(sourceQuery.trim()||p.name);return `<div class="external"><span>站外检索</span><a href="https://scholar.google.com/scholar?q=${q}" target="_blank" rel="noopener noreferrer">Google Scholar</a><a href="https://www.gutenberg.org/ebooks/search/?query=${q}" target="_blank" rel="noopener noreferrer">Project Gutenberg</a><a href="https://search.crossref.org/?q=${q}" target="_blank" rel="noopener noreferrer">Crossref</a></div>`;}
function sourceList(){const q=sourceQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);const ss=p.sources.filter(s=>(!sourceKind||s.kind===sourceKind)&&(!sourceFilter||(s.verified?'已核验':'待核验')===sourceFilter)&&q.every(term=>[s.id,s.title,s.author,s.locator,s.excerpt,s.url].join('\n').toLowerCase().includes(term)));return ss.length?ss.map(s=>card(`<div class="record-top"><div class="record-badges">${badge(s.id,'blue')}${badge(s.kind||'资料')}${badge(s.verified?'已核验':'待核验',s.verified?'green':'amber')}</div></div><h3>${e(s.title)}</h3><p class="muted">${e([s.author,s.locator].filter(Boolean).join(' · ')||'未填写作者与定位')}</p>${s.excerpt?`<details ${s.excerpt.length<200?'open':''}><summary>摘录与内容说明</summary><p class="source-excerpt">${format(s.excerpt)}</p></details>`:''}<div class="record-actions">${httpUrl(s.url)?`<a class="btn outline" href="${e(httpUrl(s.url))}" target="_blank" rel="noopener noreferrer">${ico('link',16)} 打开来源</a>`:''}${button('查看／编辑资料','source-edit','outline','pen',`data-id="${e(s.id)}"`)}</div>`)).join(''):card(empty('search',p.sources.length?'没有匹配的资料':'资料库为空',p.sources.length?'试试清除筛选，或换一个关键词。':'添加原文链接、章节页码和自己的摘录，也可以导入文本文件。'));}
function auditPage(){const a=citationAudit(p), stale=a.filter(x=>!x.ok).length;return `<div class="guide-card"><span class="guide-icon">${ico('shield',24)}</span><div><h2>先润色，再独立核验</h2><p>用圈点限定润色范围。任何正文改动都需要重新确认以下检查项。</p></div>${button('回到写作','stage','outline','pen','data-i="5"')}</div>`+card(`<h3>作者审校清单</h3>${CHECKS.map((x,i)=>`<label class="check-row"><input type="checkbox" data-check="${i}" ${p.checks[i]?'checked':''}><span><strong>${x[0]}</strong><small>${x[1]}</small></span></label>`).join('')}<div class="source-foot">${a.length?`引用 ${a.length} 条，${stale} 条未通过出处校验。`:'当前正文没有引用标记。'} ${button('进入资料库','sources','plain','search')}</div>`)+card(`<h3>独立核验记录</h3><p>${format(p.auditNote||'记下核查依据、未解决问题，或粘贴另一模型的审校意见。')}</p><div class="record-actions">${button('编辑核验记录','audit-note','outline','pen')}</div>`);}
function archivePage(){return `<div class="guide-card"><span class="guide-icon">${ico('archive',24)}</span><div><h2>成果与协作过程分开保存</h2><p>建议留一份项目 JSON。它包含全文、历史版本、资料、圈点与已记录的提示词，换浏览器可导入。</p></div></div><div class="archive-grid">${card(`${ico('file',24)}<h3>文章正文</h3><p>下载当前正文及引用来源（Markdown）。</p>${button('导出正文','out-md','outline','archive')}`)}${card(`${ico('note',24)}<h3>过程附录</h3><p>下载访谈、观点演变、压力测试、圈点决定与实际保存的提示词。</p>${button('导出过程附录','out-process','outline','archive')}`)}${card(`${ico('box',24)}<h3>项目备份</h3><p>保留全文及版本快照。导入会另建副本，不覆盖当前项目。</p><div class="record-actions">${button('备份 JSON','out-project','outline','archive')}${button('导入备份','in-project','outline','plus')}</div>`)}</div><div class="section-banner"><div><h2>提示词档案</h2><p>在站内保存过的任务包会列在这里；外部聊天不会自动同步。</p></div>${button('补录提示词','log-add','outline','plus')}</div>${p.logs.length?p.logs.slice().reverse().map(x=>card(`<div class="record-top">${badge('提示词','blue')}<small>${dt(x.at)}</small></div><h3>${e(x.name)}</h3><details><summary>查看提示词与回填结果</summary><p class="source-excerpt">${format(x.text)}</p>${x.result?`<div class="inset"><small>模型回填</small><p class="source-excerpt">${format(x.result)}</p></div>`:''}</details>`)).join(''):card(empty('archive','暂无提示词记录','可在各阶段生成任务包，或手动补录已有提示词。'))}`;}
function versions(){
 const v=p.versions.find(x=>x.id===vid)??p.versions.at(-1), a=p.versions.find(x=>x.id===vleft);
 const scope=[...new Map([...(a?.sections??p.sections),...(v?.sections??[])].map(c=>[c.id,c])).values()];const section=scope.find(x=>x.id===vcid)??scope[0];
 const old=v?.sections.find(x=>x.id===section?.id), newer=(a?.sections??p.sections).find(x=>x.id===section?.id);
 const rows=compare([old?.title,old?.text].filter(Boolean).join('\n\n'),[newer?.title,newer?.text].filter(Boolean).join('\n\n'));
 return wHead('项目资源 / 快照','版本历史','保留每一份关键稿件。对比改动，或从旧版本恢复；恢复不会删掉历史。',button('回到写作','stage','outline','pen','data-i="5"')+button('保存当前版本','snapshot','primary','stack'))+`<div class="flow-page"><div class="versions-grid"><div class="version-list">${p.versions.length?p.versions.slice().reverse().map(x=>`<button class="version-row ${x.id===v?.id?'chosen':''}" data-a="select-version" data-id="${e(x.id)}"><strong>${e(x.name)}</strong><small>${dt(x.at)} · ${e(x.reason)}</small></button>`).join(''):card(empty('clock','暂无版本','点击「保存当前版本」保留一个快照。'))}</div>${v?card(`<div class="record-top">${badge('比较视图','blue')}${button('恢复此版本','restore','outline','clock',`data-id="${e(v.id)}"`)}</div><h3>${e(v.name)}</h3><div class="compare-tools">${label('对比对象',select('vleft',selOpt('','当前正文',vleft)+p.versions.filter(x=>x.id!==v.id).map(x=>selOpt(x.id,x.name,vleft)).join('')))}${label('章节',select('vcid',scope.map(x=>selOpt(x.id,x.title,section?.id)).join('')))}</div><div class="diff-key"><span>− 此版本有</span><span>＋ 对比版本新增</span></div><div class="diff">${rows.map(([op,line])=>`<div class="${op}"><span>${op==='del'?'−':op==='add'?'＋':' '}</span><p>${e(line)||'&nbsp;'}</p></div>`).join('')}</div>`):''}</div></div>`;}

function render(){
 $('#shell').innerHTML=header()+`<div class="layout ${stage===5?'writing-layout':''}">${sidebar()}<main id="main" tabindex="-1">${stage===5?writing():flow()}</main>${stage===5?writeSide():''}</div>${stage===5?`<button class="float-btn" data-a="toggle-right" aria-label="打开圈点侧栏">${ico('note',20)} 圈点</button>`:''}<div class="mobile-shade ${leftOpen||rightOpen?'visible':''}" data-a="close-panels"></div>`;
 save();const draft=$('#body-text');if(draft){resize(draft);if(focusAnchor?.id===ch().id){draft.focus();draft.setSelectionRange(focusAnchor.start,focusAnchor.end);focusAnchor=null;}}
}
function resize(x){x.style.height='0px';x.style.height=Math.max(175,x.scrollHeight)+'px';}
function updateRight(){const a=$('.right');if(a){a.outerHTML=writeSide();}}
function go(i){stage=i;leftOpen=false;rightOpen=false;editing=null;nid='';render();window.scrollTo(0,0);}
function switchProject(id){p=store.projects.find(x=>x.id===id)??p;cid=p.sections[Math.min(p.demo?1:0,p.sections.length-1)].id;sourceQuery=sourceKind=sourceFilter=vid=vleft=vcid='';go(5);}

function modal(title,body,submit,submitLabel='保存',extras=''){
 const d=$('#dialog');d.innerHTML=`<form id="modal-form"><div class="modal-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" type="button" data-a="close-dialog" aria-label="关闭对话框">${ico('close',19)}</button></div><div class="modal-body">${body}</div><div class="modal-footer">${extras}<button type="button" class="btn outline" data-a="close-dialog">取消</button>${submit?`<button type="submit" class="btn primary">${submitLabel}</button>`:''}</div></form>`;dialogSubmit=submit;if(!d.open)d.showModal();$('.modal-body',d).scrollTop=0;}
const closeModal=()=>{requestInFlight?.abort();requestInFlight=null;const d=$('#dialog');if(d.open)d.close();dialogSubmit=null;};
const idFor=f=>f?.dataset.id??'';
function saveAnd(msg){closeModal();render();toast(msg);}
function getAnchor(all=false){const x=$('#body-text'),c=ch();if(!x)return null;const a=all?0:x.selectionStart,b=all?x.value.length:x.selectionEnd;
 if(b<=a||!x.value.slice(a,b).trim()){toast(all?'本章还没有正文，可用「按提纲起草」。':'请先用鼠标或键盘在正文选一段文字。');return null;}
 return {id:uid(),section:c.id,start:a,end:b,base:x.value,quote:x.value.slice(a,b),status:'待处理',at:date(),refs:[],task:'展开论证',ask:'',advice:'',candidate:'',method:''};}
function listRefs(n){return p.sources.length?`<fieldset class="refs"><legend>带入参考来源（可选）</legend>${p.sources.map(s=>`<label><input type="checkbox" name="refs" value="${e(s.id)}" ${n.refs?.includes(s.id)?'checked':''}> <span>${e(s.id+' · '+s.title)} <small>${s.verified?'已核验':'仅作线索'}</small></span></label>`).join('')}</fieldset>`:'<p class="muted">尚未录入资料。生成任务会要求模型不要虚构出处。</p>';}
function noteDialog(n,isNew){
 modal(isNew?'圈点选段':'编辑圈点',`<div class="modal-quote">${format(cut(n.quote,560))}</div>${label('圈点任务',select('task',TASKS.map(x=>selOpt(x,x,n.task)).join('')))}${label('你的意见',area('ask',n.ask,'例如：补一个反例，但不要改变我的判断。',2,'maxlength="4000"'))}${label('侧栏建议',area('advice',n.advice,'可填写自己的意见，也可留空等待模型回填。',2,'maxlength="15000"'))}${label('候选正文',area('candidate',n.candidate,'先留空，或手动写下候选稿；保存不会改正文。',3,'maxlength="40000"'))}${listRefs(n)}`,(f,mode)=>{
   const before=p.notes.some(x=>x.id===n.id); Object.assign(n,{task:f.get('task'),ask:f.get('ask').trim(),advice:f.get('advice').trim(),candidate:f.get('candidate').trim(),refs:f.getAll('refs')});
   if(mode==='scaffold')Object.assign(n,scaffold(p,n,n.task,n.ask),{method:'规则草稿'});
   if(!before)p.notes.push(n);nid=n.id;side='notes';rightOpen=true;save();
   if(mode==='model'){closeModal();render();modelDialog(n);return;}
   saveAnd(mode==='scaffold'?'已生成结构草稿，正文没有改动。':'圈点已保存，正文没有改动。');
 },'保存圈点','<button class="btn tinted" type="submit" name="mode" value="scaffold">生成结构草稿</button><button class="btn outline" type="submit" name="mode" value="model">用模型生成</button>');
}
async function modelDialog(n=null){
 api=await readModelStatus();
 const name=n?`圈点 · ${n.task}`:STAGES[stage];const prompt=n?brief(p,n,n.task,n.ask):stageBrief(p,stage);let log=null,lastOutput='',usedModel='';
 const sendUI=api.configured?`<div class="model-engine"><div><strong>模型直连</strong><p>点击生成才会把下方提示词发送给你选择的模型服务，可能消耗 API 额度。</p></div>${label('模型',select('model-profile',api.profiles.map(x=>selOpt(x.id,x.name+' · '+x.model,preferredModel)).join('')))}${button('用所选模型生成','api-generate','primary','spark','id="run-model"')}${button('取消生成','api-cancel','plain','','id="cancel-model" hidden')}</div>`:
 `<div class="hint">${ico('info',18)}<p>还没有可用的模型配置。可先接入模型，或手动复制提示词再粘贴结果。</p>${button('接入模型','model-settings','outline','')}</div>`;
 modal(n?'为选段生成建议':'准备阶段提示词',`${sendUI}${label('可编辑的提示词',area('prompt',prompt,'',8,'id="model-prompt" required'))}<div class="model-actions">${button('复制提示词并记录','copy-model','tinted','copy')}<a class="btn outline" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">打开 ChatGPT</a><span id="api-run-status" class="api-run-status" role="status"></span></div>${label('模型结果（可手动修改或回填）',area('result','',n?'意见和候选正文会分开显示。':'可修改模型回答，再保存到档案。',5,'id="model-result" maxlength="120000"'))}`,(f)=>{
   const v=f.get('prompt').trim(),raw=f.get('result').trim();if(!v){toast('提示词不能为空。');return;}
   if(log&&log.text===v){log.result=raw;save();}else{log=saveLog(name+(usedModel&&raw?' · '+usedModel:''),v,raw);}
   if(n&&raw){const x=importResult(raw);n.advice=x.advice||n.advice;n.candidate=n.task==='只给意见'?'':x.candidate;n.method=usedModel?(raw===lastOutput?'模型生成':'模型 + 人工'):'模型回填';nid=n.id;side='notes';rightOpen=true;}
   saveAnd(raw?(n?'候选和意见已回填，尚未写入正文。':'模型结果已归档。'):'提示词已归档。');
 },'保存并归档');
 editing={copy:async()=>{const x=$('#model-prompt');const v=x.value.trim();if(!v){toast('提示词不能为空。');return;}try{await navigator.clipboard.writeText(v);}catch{x.focus();x.select();toast('浏览器限制剪贴板权限，请复制已选文本。');return;}if(!log||log.text!==v)log=saveLog(name,v);toast('已复制并归档；请粘贴到你选择的模型。');},generate:async()=>{
  if(requestInFlight)return;const form=$('#modal-form'),target=$('#model-result'),run=$('#run-model'),cancel=$('#cancel-model'),status=$('#api-run-status'),v=$('#model-prompt').value.trim();
  if(!v){status.textContent='提示词不能为空。';return;}if(v.length>60000){status.textContent='超过 6 万字符，请先删减提示词。';return;}
  let ctl=new AbortController();requestInFlight=ctl;run.disabled=true;cancel.hidden=false;const sub=form.querySelector('button[type=submit]');sub.disabled=true;status.textContent='正在等待模型回复…';
  try{preferredModel=form.elements['model-profile'].value;const q=await modelCall('model/generate',{profile:preferredModel,prompt:v,format:n?'note':'text'},ctl.signal);
    if(ctl.signal.aborted||!target.isConnected)return;
    target.value=q.output;lastOutput=q.output.trim();usedModel=q.model;log=saveLog(name+' · '+q.model,v,q.output);
    status.textContent=q.usage.output==null?'已生成；请检查结果后保存。':`已生成（${q.usage.output} 输出 tokens）；正文未改动。`;
  }catch(err){if(status.isConnected)status.textContent=ctl.signal.aborted?'已取消，未写入结果。':err.message;}
  finally{if(requestInFlight===ctl)requestInFlight=null;run.disabled=false;cancel.hidden=true;sub.disabled=false;}
 }};
}
async function modelSettings(){
 requestInFlight?.abort();requestInFlight=null;api=await readModelStatus();
 const list=api.profiles.map(p=>`<div class="api-profile"><div><strong>${e(p.name)}</strong><small>${e(p.model)}${p.baseUrl?` · ${e(p.baseUrl)}`:''}</small></div>${p.source?badge(p.source==='saved'?'本机加密':p.source==='environment'?'环境配置':'本次运行') :''}<div class="record-actions">${button('测试连接','api-test','tinted','link',`data-id="${e(p.id)}"`)}${api.mode==='local'&&p.source!=='environment'?button('编辑','model-profile','outline','pen',`data-id="${e(p.id)}"`)+button('移除','model-remove','plain','',`data-id="${e(p.id)}"`):''}</div></div>`).join('');
 const hosted='<div class="hint">'+ico('info',18)+'<p>线上版由站点管理员通过生产环境 Secret <code>MODEL_PROFILES_JSON</code> 配置多个模型，部署后生效。当前页面不接收原始密钥。</p></div>';
 const local='<p class="muted">接入方式：可选预设，也可自填兼容 Chat Completions 的 Base URL 和 Model ID。密钥不会进入文章、备份或浏览器存储。</p>';
 const offline='<p class="muted">请通过 Windows 启动器打开本地工作台，或打开已配置模型的私人站点。直接打开单文件 HTML 仍可离线写作。</p>';
 modal('接入模型',`<div class="api-setting-state"><div><strong>${api.mode==='local'?'本机模型配置':api.mode==='hosted'?'私人站点模型':'离线工作台'}</strong><p>每次生成可以选择不同模型。不会自动发送文章。</p></div>${badge(api.profiles.length?api.profiles.length+' 个模型已配置':'尚未配置',api.profiles.length?'green':'amber')}</div>${api.mode==='local'?local:api.mode==='hosted'?hosted:offline}${list}<p id="api-settings-status" class="api-run-status" role="status"></p>`,null,'',api.mode==='local'?button('添加模型','model-profile','primary','plus')+button('退出本地服务','local-stop','quiet',''):'');
}
function profileDialog(p=null){
 const chosen=presets.custom;const fields=`${p?'':label('服务预设',select('preset',Object.entries(presets).map(([id,v])=>selOpt(id,v.name,'custom')).join('')))}${label('显示名称',input('name',p?.name??'','如：写作模型','required maxlength="70"'))}${label('Base URL',input('baseUrl',p?.baseUrl??chosen.baseUrl,'如：https://服务域名/v1','required maxlength="360" autocomplete="off"'))}${label('Model ID',input('model',p?.model??'','服务商提供的精确模型编号','required maxlength="140"'))}${label('API Key',input('key','',p&&!p.noKey?'留空保留当前地址的 Key':'不会写入草稿或备份','type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="512"'))}`;
 const check=(name,chosen,title,hint)=>`<label class="check-row"><input type="checkbox" name="${name}" ${chosen?'checked':''}><span><strong>${title}</strong><small>${hint}</small></span></label>`;
 modal(p?'编辑模型配置':'添加模型',`${fields}${check('noKey',p?.noKey,'本机服务无需 Key','只用于 localhost、127.0.0.1 或 [::1]。')}${check('jsonMode',p?.jsonMode,'使用服务商的 JSON 模式','模型不支持 response_format 时保持关闭；圈点仍会在提示词中要求结构化输出。')}${api.canRemember?check('remember',p?.source==='saved','在此 Windows 账户中记住','启用后由 Windows 加密保存；仅本次运行无需勾选。'):''}<p id="profile-status" class="api-run-status" role="status"></p>`,async f=>{
   const form=$('#modal-form'),stat=$('#profile-status'),saveBtn=form.querySelector('button[type=submit]');
   const apiKey=f.get('key').trim();form.elements.key.value='';saveBtn.disabled=true;
   const profile={id:p?.id,name:f.get('name'),baseUrl:f.get('baseUrl'),model:f.get('model'),apiKey,noKey:f.has('noKey'),jsonMode:f.has('jsonMode'),remember:f.has('remember')};
   try{api=await modelCall('model/profiles',profile);await modelSettings();toast('配置已保存，可点「测试连接」。');}catch(err){stat.textContent=err.message;saveBtn.disabled=false;}
 },'保存配置',button('返回模型列表','model-settings','plain'));
}
function sourceDialog(s=null, seeded=null){
 const x=s??seeded??{},opts=SOURCE_KINDS.map(t=>selOpt(t,t,x.kind||'原著')).join('');
 modal(s?'查看与编辑资料':'新增原始资料',`${label('标题',input('title',x.title,'如：公共图书馆服务研究','required maxlength="250"'))}${row(label('作者／机构与年份',input('author',x.author,'如：作者姓名，2024')),label('类型',select('kind',opts)))}${label('原始来源链接（选填）',input('url',x.url,'https://…','inputmode="url"'))}${label('页码、章节或条文',input('locator',x.locator,'如：第 4 章，90–96 页'))}${label('摘录、转述或检索笔记',area('excerpt',x.excerpt,'写清是原话、转述，还是尚未核实的线索。',5,'maxlength="100000"'))}<label class="check-row"><input type="checkbox" name="verified" ${x.verified?'checked':''}><span><strong>我已核验来源和定位</strong><small>只是搜索结果或目录时，不应确认它能支持正文观点。</small></span></label>`,f=>{
   const url=f.get('url').trim(), title=f.get('title').trim(), loc=f.get('locator').trim(); if(!title){toast('请填写资料标题。');return;}
   if(url&&!httpUrl(url)){toast('链接须为有效的 http 或 https 地址。');return;}
   if(f.has('verified')&&!loc){toast('请先填页码、章节、网页位置或条文。');return;}
   const id=s?.id??'S'+(Math.max(0,...p.sources.map(z=>Number(z.id.slice(1))||0))+1);
   const d={id,title,author:f.get('author').trim(),kind:f.get('kind'),url,locator:loc,excerpt:f.get('excerpt').trim(),verified:f.has('verified')};if(s)Object.assign(s,d);else p.sources.push(d);invalidate();saveAnd('资料已保存。');
 });
}
function recordDialog(type, existing, from){
 const pInter=p.interviews.find(x=>x.id===from),x=existing??{};
 const configs={
  interview:{title:'记录开放式访谈',fields:label('问题',area('q',x.q,'先问「你怎么看，为什么？」…',3,'required'))+label('作者原话／回答',area('a',x.a,'按原话记录，也可晚些补充。'))+label('记录来源',input('by',x.by||'作者记录','如：人机访谈第 3 轮')),list:p.interviews,need:'q'},
  idea:{title:'作者观点卡',fields:label('提炼观点',area('claim',x.claim,'这条观点的具体主张是什么？',3,'required'))+label('原话或来源（与提炼区分）',area('original',x.original??pInter?.a,'保留你的原话、回答或记录出处。'))+label('关联访谈',select('interview',selOpt('','不关联',x.interview??from)+p.interviews.map(i=>selOpt(i.id,cut(i.q,42),x.interview??from)).join('')))+label('作者决定',select('status',['待确认','已确认','不采用'].map(k=>selOpt(k,k,x.status??'待确认')).join(''))),list:p.ideas,need:'claim'},
  test:{title:'记录压力测试',fields:label('反例或挑战',area('q',x.q,'在哪种情形下，你的判断可能不成立？',3,'required'))+label('关联观点',select('idea',selOpt('','不关联',x.idea??from)+p.ideas.map(i=>selOpt(i.id,cut(i.claim,40),x.idea??from)).join('')))+label('回应与适用边界',area('a',x.a,'坚持、修正还是放弃？为什么？'))+label('状态',select('status',['待回应','已回应'].map(k=>selOpt(k,k,x.status??'待回应')).join(''))),list:p.tests,need:'q'},
  map:{title:'映射论断与资料',fields:label('原始来源',select('source',p.sources.map(s=>selOpt(s.id,`${s.id} · ${s.title}${s.verified?'':'（待核验）'}`,x.source)).join('')))+label('这条资料支持什么？',area('claim',x.claim,'写一条可以验证的具体判断。',2,'required'))+label('适用边界／不能推出什么？',area('limit',x.limit,'区分直接证据和你自己的推论。')),list:p.maps,need:'claim'}
 };
 const cfg=configs[type];if(type==='map'&&!p.sources.length){toast('请先添加至少一条来源。');return;}
 modal(cfg.title,cfg.fields,f=>{
   const d=Object.fromEntries([...f.entries()].map(([k,v])=>[k,v.trim()]));if(!d[cfg.need]){toast('请填写主要内容。');return;}
   if(existing&&type==='idea'&&[d.claim,d.original,d.status].some((v,i)=>v!==[x.claim,x.original,x.status][i]))d.history=[...(x.history??[]),{claim:x.claim,original:x.original,status:x.status,at:date()}];
   if(existing)Object.assign(existing,d);else cfg.list.push({...d,id:uid(),at:date()});saveAnd('记录已保存。');
 });
}
function versionDialog(){modal('保存版本',`<p class="muted">将全部章节保存为独立快照。继续编辑不会改变这个版本。</p>${label('版本名',input('title','V'+(p.versions.length+1)+' · 修订稿','如：润色前 / 老师反馈后','required maxlength="120"'))}${label('变更说明',area('reason','','本轮主要修改了什么？',3))}`,f=>{const name=f.get('title').trim();if(!name){toast('请填写版本名。');return;}const v=snapshot(p,name,f.get('reason').trim()||'手动存档');vid=v.id;saveAnd('版本已保存。');},'保存快照');}
function sectionDialog(c){modal(c?'编辑章节':'新增章节',`${label('章节名',input('title',c?.title??'','如：案例与讨论','required maxlength="120"'))}${label('本节写作任务',area('role',c?.role??'','这节要回答什么、承接哪些观点？',3,'maxlength="3000"'))}`,f=>{const title=f.get('title').trim(),role=f.get('role').trim();if(!title){toast('请输入章节名。');return;}if(c)Object.assign(c,{title,role});else{const s={id:uid(),title,role,text:''};p.sections.push(s);cid=s.id;}invalidate();saveAnd(c?'章节已更新。':'章节已添加。');});}

const picker=(accept,action)=>{const x=document.createElement('input');x.type='file';x.accept=accept;x.addEventListener('change',async()=>{const f=x.files?.[0];if(!f)return;try{await action(f);}catch(err){toast(err.message||'读取文件失败。');}},{once:true});x.click();};
function acceptDialog(n){const c=p.sections.find(s=>s.id===n.section);if(!locate(c?.text??'',n)){toast('原文已变动或重复，无法安全定位。请重新圈点。');return;}
 modal('采纳替换',`<p class="muted">只替换可定位的原选段；会先自动保存当前全文版本。</p><div class="inset"><small>原文</small><p>${format(cut(n.quote,1900))}</p></div><div class="inset"><small>替换为</small><p>${format(n.candidate)}</p></div>`,()=>{if(!acceptNote(p,n)){toast('选段已无法定位，未改动正文。');return;}rightOpen=true;saveAnd('已替换选段，并保留采纳前版本。');},'确认替换');}
function citeDialog(){if(!p.sources.length){toast('请先在资料库添加来源。');return;}const x=$('#body-text'),c=ch(),start=x.selectionEnd;
 modal('插入来源引用',`${label('选择资料',select('source',p.sources.map(s=>selOpt(s.id,`${s.id} · ${s.title}（${s.verified?'已核验':'待核验'}）`)).join('')))}<p class="muted">引用将插入到光标处或选段末尾，不会覆盖现有文字。</p>`,f=>{const marker=`〔${f.get('source')}〕`;c.text=c.text.slice(0,start)+marker+c.text.slice(start);invalidate();focusAnchor={id:c.id,start:start+marker.length,end:start+marker.length};saveAnd('已插入引用。');},'插入引用');}
function changeNoteStatus(n){n.status='已搁置';n.resolvedAt=date();saveAnd('圈点已搁置，正文没有改动。');}
function selectNote(n){nid=n.id;cid=n.section;side='notes';const c=ch(),where=locate(c.text,n);if(where){const x=$('#body-text');if(x){x.focus();x.setSelectionRange(...where);x.scrollIntoView({block:'nearest'});}}else toast('当前正文中无法唯一定位原选段。');}
function marksProblem(){return citationAudit(p).some(x=>!x.ok)||p.sections.some(x=>/【待|\[待核查/.test(x.text));}
function exportMd(){const act=()=>{download(filesafe(p.name)+'.md',markdown(p));toast('已请求下载正文。');};if(marksProblem())modal('正文还有待核查项','<p>存在未核验的引文、缺失来源，或尚未补齐的草稿标记。仍可把当前稿导出为 Markdown。</p>',()=>{closeModal();act();},'导出当前稿');else act();}

document.addEventListener('click',async ev=>{const f=ev.target.closest('[data-a]');if(!f)return;
 const a=f.dataset.a,id=idFor(f),note=()=>p.notes.find(x=>x.id===id),s=()=>p.sections.find(x=>x.id===id);let i=Number(f.dataset.i);
 switch(a){
  case 'toggle-nav':leftOpen=!leftOpen;rightOpen=false;$('.left')?.classList.toggle('open',leftOpen);$('.right')?.classList.remove('open');$('.mobile-shade')?.classList.toggle('visible',leftOpen);break;
  case 'toggle-right':rightOpen=!rightOpen;leftOpen=false;$('.right')?.classList.toggle('open',rightOpen);$('.left')?.classList.remove('open');$('.mobile-shade')?.classList.toggle('visible',rightOpen);onResize();break;
  case 'close-panels':leftOpen=rightOpen=false;$('.right')?.classList.remove('open');$('.left')?.classList.remove('open');$('.mobile-shade')?.classList.remove('visible');onResize();break;
  case 'stage':go(i);break;
  case 'stage-next':go(stage+1);break;
  case 'stage-done':if(p.done.includes(stage))p.done=p.done.filter(x=>x!==stage);else{if(stage===6&&(!p.checks.every(Boolean)||marksProblem())){toast('请先完成审校清单，并处理待核查引文与占位标记。');break;}p.done.push(stage);}render();break;
  case 'archive':go(7);break;
  case 'sources':go(3);break;
  case 'versions':vcid=ch().id;go(8);break;
  case 'close-dialog':closeModal();break;
  case 'stage-ai':modelDialog();break;
  case 'copy-model':await editing?.copy?.();break;
  case 'model-settings':await modelSettings();break;
  case 'api-generate':await editing?.generate?.();break;
  case 'api-cancel':requestInFlight?.abort();break;
  case 'api-test':{const stat=$('#api-settings-status');f.disabled=true;stat.textContent='正在发一条简短测试请求（不含你的文章）…';try{const res=await modelCall('model/test',{profile:id});stat.textContent=`连接成功：${res.name} · ${res.model}。`;}catch(err){stat.textContent=err.message;}finally{f.disabled=false;}break;}
  case 'model-profile':if(api.mode==='local')profileDialog(api.profiles.find(x=>x.id===id));break;
  case 'model-remove':{const m=api.profiles.find(x=>x.id===id);if(m)modal('移除模型',`<p>移除「${e(m.name)}」的共笔本机配置。不影响服务商账户或已有文章。</p>`,async()=>{try{await modelCall('model/profiles',{id,remove:true});await modelSettings();toast('已移除模型配置。');}catch(err){toast(err.message);}},'确认移除');break;}
  case 'local-stop':modal('退出本地服务','<p>草稿仍在当前浏览器中。退出后，网页将无法再调模型；下次双击共笔启动器即可恢复运行。</p>',async()=>{try{await modelCall('local/stop');closeModal();toast('本地服务已退出，可关闭这个窗口。');}catch(err){toast(err.message);}},'确认退出');break;
  case 'chapter':cid=id;nid='';render();break;
  case 'write-chapter':cid=id;go(5);break;
  case 'new-project':modal('新建写作项目',`${label('项目名称',input('name','','如：社区图书馆服务评估','required maxlength="120"'))}${label('项目类型',select('kind',['论文','文章','读书报告','研究笔记'].map(x=>selOpt(x,x,'论文')).join('')))}`,f=>{const name=f.get('name').trim();if(!name){toast('请输入项目名称。');return;}const fresh=newProject(name,f.get('kind'));store.projects.push(fresh);closeModal();switchProject(fresh.id);go(0);toast('项目已建立。');},'创建项目');break;
  case 'snapshot':versionDialog();break;
  case 'select-version':vid=id;if(vid===vleft)vleft='';render();break;
  case 'restore':{const v=p.versions.find(x=>x.id===id);if(!v)break;modal('恢复版本',`<p>把当前正文恢复到 <strong>${e(v.name)}</strong>。会自动保留恢复前快照，并把恢复结果另存为新版本，资料与圈点记录不会删除。</p>`,()=>{vid=restore(p,v).id;cid=p.sections[0].id;saveAnd('已恢复正文，旧版本仍保留。');},'确认恢复');break;}
  case 'section-add':sectionDialog();break;
  case 'section-edit':sectionDialog(s());break;
  case 'section-move':{const j=p.sections.findIndex(x=>x.id===id),k=j+Number(f.dataset.d);if(j>=0&&p.sections[k]){[p.sections[j],p.sections[k]]=[p.sections[k],p.sections[j]];invalidate();render();}break;}
  case 'blank-draft':{const c=ch();const starting=`【待补：${c.role||'本节的主要问题'}】\n\n【待补：你的主张与论证理由】\n\n【待补：原始来源、反例与适用边界】`;modal('从提纲生成初稿',`<p class="muted">这是根据章节任务生成的结构草稿。不包含未经核验的论断。</p>${label('章节候选正文',area('candidate',starting,'',6,'required'))}`,f=>{if(c.text.trim()){toast('本章已有文字，请改用圈点。');return;}const t=f.get('candidate').trim();if(!t)return;snapshot(p,`起草前 · V${p.versions.length+1}`,'保留起草前正文');c.text=t;invalidate();saveAnd('结构初稿已写入。');},'写入空白章节');break;}
  case 'note-tab':side='notes';updateRight();break;
  case 'audit-tab':side='audit';updateRight();break;
  case 'annotate':case 'whole':{const n=getAnchor(a==='whole');if(n)noteDialog(n,true);break;}
  case 'note-edit':if(note())noteDialog(note(),false);break;
  case 'note-handoff':if(note())modelDialog(note());break;
  case 'jump':if(note())selectNote(note());break;
  case 'accept':if(note())acceptDialog(note());break;
  case 'discard':if(note())changeNoteStatus(note());break;
  case 'cite':citeDialog();break;
  case 'source-add':sourceDialog();break;
  case 'source-edit':sourceDialog(p.sources.find(x=>x.id===id));break;
  case 'source-import':picker('.txt,.md,text/plain,text/markdown',async file=>{if(file.size>3500000)throw Error('请选 3.5 MB 以内的纯文本资料。');const excerpt=await file.text();if(excerpt.length>100000)throw Error('单条摘录最多 10 万字，请拆为多份。');sourceDialog(null,{title:file.name.replace(/\.(txt|md)$/i,''),kind:'个人材料',excerpt});});break;
  case 'interview':case 'idea':case 'test':case 'map':{const list={interview:p.interviews,idea:p.ideas,test:p.tests,map:p.maps}[a];recordDialog(a,list.find(x=>x.id===id),f.dataset.from);break;}
  case 'plan':modal('编辑论证链',`${label('中心论点',area('thesis',p.thesis,'我的文章要回答什么，并主张什么？',3))}${label('从分论点到结论的推理链',area('plan',p.plan,'证据 → 解释 → 反对意见 → 使用边界',5))}`,f=>{p.thesis=f.get('thesis').trim();p.plan=f.get('plan').trim();saveAnd('论证链已更新。');});break;
  case 'audit-note':modal('独立核验记录',label('记录',area('auditNote',p.auditNote,'哪些事实查过了，在哪里查到？还有什么没解决？',7)),f=>{p.auditNote=f.get('auditNote').trim();saveAnd('核验记录已保存。');});break;
  case 'out-md':exportMd();break;
  case 'out-process':download(filesafe(p.name)+'-协作过程.md',processDoc(p));toast('已请求下载过程附录。');break;
  case 'out-project':download(filesafe(p.name)+'.gongbi.json',JSON.stringify({format:'gongbi-project',schema:1,project:p},null,2),'application/json;charset=utf-8');toast('已请求下载项目备份。');break;
  case 'in-project':picker('.json,application/json',async file=>{if(file.size>12000000)throw Error('备份文件过大（上限 12 MB）。');const x=JSON.parse(await file.text());if(x.format!=='gongbi-project'||x.schema!==1)throw Error('请选择共笔导出的项目 JSON。');const imported=normalizeProject(x.project);imported.name+='（导入）';store.projects.push(imported);switchProject(imported.id);toast('已导入为独立的项目副本。');});break;
  case 'log-add':modal('补录提示词',`${label('记录名称',input('name','','如：访谈第 2 问 / 独立审校','required'))}${label('实际使用的提示词',area('text','','粘贴发给模型的文字',5,'required'))}${label('模型结果（可选）',area('result','','粘贴模型回答',4))}`,f=>{const t=f.get('text').trim(),n=f.get('name').trim();if(!t||!n)return;saveLog(n,t,f.get('result').trim());saveAnd('提示词已归档。');});break;
 }
});
document.addEventListener('submit',ev=>{if(ev.target.id!=='modal-form')return;ev.preventDefault();dialogSubmit?.(new FormData(ev.target),ev.submitter?.value??'');});
document.addEventListener('input',ev=>{
 const x=ev.target;
 if(x.id==='body-text'){ch().text=x.value;invalidate();save();resize(x);$('#word-count').textContent=meaningful(x.value)+' 字';$('#version-state').textContent=draftStatus();}
 if(x.id==='source-query'){sourceQuery=x.value;$('#sources-list').innerHTML=sourceList();$('#external-search').innerHTML=externalSearch();}
});
document.addEventListener('change',ev=>{
 const x=ev.target;
 if(x.name==='preset'&&x.form?.id==='modal-form'){const m=presets[x.value];if(m){const f=x.form.elements;f.name.value=x.value==='custom'?'':m.name;f.baseUrl.value=m.baseUrl;f.model.value=m.model;f.key.value='';f.jsonMode.checked=m.jsonMode;f.noKey.checked=m.noKey===true;}}
 if(x.id==='project')switchProject(x.value);
 if(x.id==='note-picker'){nid=x.value;updateRight();$('#note-picker')?.focus();}
 if(x.id==='source-kind'||x.id==='source-filter'){if(x.id==='source-kind')sourceKind=x.value;else sourceFilter=x.value;$('#sources-list').innerHTML=sourceList();}
 if(x.name==='vleft'||x.name==='vcid'){if(x.name==='vleft')vleft=x.value;else vcid=x.value;render();$(`select[name="${x.name}"]`)?.focus();}
 if(x.hasAttribute('data-check')){p.checks[Number(x.dataset.check)]=x.checked;if(!x.checked)p.done=p.done.filter(x=>x<6);save();}
});
const onResize=()=>{const t=$('#body-text');if(t)resize(t);};window.addEventListener('resize',onResize);document.fonts?.ready?.then(onResize);
$('#dialog').addEventListener('cancel',()=>{requestInFlight?.abort();requestInFlight=null;});
render();if(recovered)toast('未能读取此前的浏览器存档，已打开示例工作区。');

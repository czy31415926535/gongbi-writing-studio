import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptNote,locate,snapshot,restore,isCurrent,importResult,citationAudit,markdown} from '../web/core.mjs';
import {demoProject} from '../web/demo.mjs';

test('accept only the selected text, preserve history, and restore it separately',()=>{
 const p=demoProject(), n=p.notes[0], c=p.sections.find(c=>c.id===n.section), original=c.text;
 assert(isCurrent(p));assert(locate(c.text,n));assert.equal(locate(n.quote+'，'+n.quote,n),null);assert(acceptNote(p,n));
 assert.equal(c.text,original.slice(0,n.start)+n.candidate+original.slice(n.end));assert.equal(n.status,'已采纳');assert(!isCurrent(p));
 snapshot(p,'新稿');restore(p,p.versions[0]);assert.equal(p.sections.find(x=>x.id===c.id).text,original);
 p.sections[0].text+='〔S999〕';assert(citationAudit(p).some(x=>x.id==='S999'&&!x.ok));assert(markdown(p).includes('未找到来源'));
 assert.deepEqual(importResult('{"advice":"建议","candidate":"改文"}'),{advice:'建议',candidate:'改文'});
});

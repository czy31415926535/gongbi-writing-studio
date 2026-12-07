import {newProject,chapter,chapterCopy,uid,date} from './core.mjs';

// A fictional exercise created for source distribution, not an actual project or conversation.
export function demoProject(){
 const p=newProject('示例：图书馆延长开放时间','研究笔记');p.demo=true;
 p.sections=[{...chapter('问题与范围','本文以一所虚构的社区图书馆为例，讨论如何评估延长开放时间。示例不包含统计数据或真实访谈。'),role:'说明这是方法演示。'},{...chapter('讨论评估标准','延长开放时间是否有价值，不能只看总到访量。还可以比较不同时段的使用需求、运营成本，以及不同群体的实际便利。'),role:'选择可衡量的评价标准。'},{...chapter('结语'),role:'总结适用条件和数据缺口。'}];
 const quote=p.sections[1].text;
 p.notes=[{id:uid(),section:p.sections[1].id,start:0,end:quote.length,quote,base:quote,task:'展开论证',ask:'把判断与需要补充的数据分开。',advice:'先给出评价标准，再说明可以怎样验证。不要为虚构示例添加数据。',candidate:'评价延长开放时间，既要看各时段是否确有使用需求，也要评估其对不同群体的便利程度和额外运营成本。要检验这一判断，还需要分时段访客记录、使用者反馈和运营成本资料。',refs:[],status:'待处理',method:'虚构示例',at:date()}];
 p.versions=[{id:uid(),name:'V1 · 示例初稿',at:date(),reason:'虚构演示',base:'',sections:chapterCopy(p.sections)}];return p;
}

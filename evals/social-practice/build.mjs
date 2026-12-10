import { Deck, C, imageDimensions } from '../../skills/tsinghua-student-ppt/scripts/deck.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url));
const ROOT=path.resolve(HERE,'../..');
const args=process.argv.slice(2);
if(args.includes('--help')) { console.log('Usage: node evals/social-practice/build.mjs [--out OUTPUT_DIRECTORY]'); process.exit(0); }
if(args.length && (args.length!==2 || args[0]!=='--out')) throw Error('Use --out OUTPUT_DIRECTORY');
const OUT=path.resolve(args[1]||path.join(ROOT,'local/eval-social-v1'));
const ART=path.join(ROOT,'evals/social-practice/artifacts');
const facts=JSON.parse(fs.readFileSync(path.join(ROOT,'evals/social-practice/facts.json'),'utf8'));
const d=new Deck({title:'工序之间：设备更新之后，一线如何接住技术改造？',author:'教学模拟支队',subject:'清华主题社会实践答辩；全部活动与数据为教学模拟'});
const deckFile=path.join(OUT,'工序之间_社会实践答辩.pptx');
const slides=[];
const speakerNotes=[];
const P=C.purple, I=C.ink, M=C.muted, T=C.teal;
const text=(s,t,x,y,w,h,size=22,opts={})=>d.text(s,t,x,y,w,h,{size,...opts});
const line=(s,x1,y1,x2,y2,opts={})=>d.line(s,x1,y1,x2,y2,opts);
const box=(s,x,y,w,h,fill=C.pale)=>d.rect(s,x,y,w,h,fill);
function page(title,source){let s=d.slide(title,{source:'教学模拟；来源：'+source});slides.push(s);return s;}
function para(s,t,x,y,w,h,size=22,color=I){text(s,t,x,y,w,h,size,{color,breakLine:false});}
function label(s,t,x,y,w,size=18,color=P){text(s,t,x,y,w,.4,size,{color,bold:true});}
function pic(s,name,x,y,w,h,alt){d.image(s,path.join(ART,name+'.png'),x,y,w,h,{alt:alt||name+'，教学模拟工作物'});}
// Editable PowerPoint crop, preserving the original asset and its source bytes.
function crop(s,file,x,y,w,h,px,py,pw,ph,alt){const a=imageDimensions(file);const k=w/pw;const hh=ph*k;if(Math.abs(h-hh)>.03) throw Error('Crop aspect ratio mismatch');s.addImage({path:file,x,y,w:a.width*k,h:a.height*k,sizing:{type:'crop',x:px*k,y:py*k,w,h},altText:alt});d.record(s,'image',x,y,w,h,alt);}
function emblem(s,x,y,size){const f=path.join(ROOT,'local/brand/tsinghua-emblem.jpg');crop(s,f,x,y,size,size,410,20,550,550,'清华大学官方校徽，完整标识及安全空间');}
function notes(s,seconds,script,sources){d.notes(s,[`建议讲述时长：${seconds}秒`,script],sources);speakerNotes.push({page:slides.indexOf(s)+1,seconds,script,sources});}
function table(s,headers,rows,x,y,w,h,colW){const cell=(t,head=false)=>({text:String(t),options:{bold:head,color:head?'FFFFFF':I,fill:head?P:'FFFFFF',fontSize:head?18:18}});d.table(s,[headers.map(t=>cell(t,true)),...rows.map(r=>r.map(t=>cell(t)))],x,y,w,h,{colW,rowH:h/(rows.length+1),fontSize:18,margin:8,valign:'middle',border:{type:'solid',color:C.line,pt:.6},autoPage:false});}

// 01 Cover. AI illustration is a scene-setting image, never field evidence.
{
 const s=d.slide('',{cover:true});slides.push(s);
 d.image(s,path.join(ART,'fieldwork-illustration.png'),0,0,13.333,7.5,{fit:'crop',alt:'AI生成的教学模拟工厂访谈场景，不是真实到访照片'});
 box(s,0,0,5.95,7.5,'F7F2F8');
 emblem(s,.5,.35,1.05);
 text(s,'工序之间',1.8,.6,4.2,.5,28,{bold:true,color:P});
 text(s,'清华主题社会实践答辩',1.8,1.16,4.2,.3,15,{color:M});
 text(s,'设备更新之后，\n一线如何接住\n技术改造？',.6,2.05,5.6,2.3,35,{bold:true,color:P,breakLine:false,name:'Title'});
 para(s,'赴长三角制造企业\n技改与岗位变化调研支队',.63,4.75,5.3,.85,21);
 para(s,'7天　苏州、无锡　10名队员',.63,5.85,5.3,.4,18,M);
 para(s,'教学模拟：活动、单位、访谈与数字\n均为测试材料，不代表清华真实实践',.63,6.55,5.1,.6,14,M);
 box(s,6.13,6.93,6.97,.38,'211127');
 text(s,'AI场景示意，不能作为到访或访谈证据',6.3,7.02,6.6,.22,11,{color:'FFFFFF'});
 notes(s,20,'这是一份清华主题的教学模拟实践答辩。我们把问题放在技术改造后的工作现场：设备更新以后，操作、工艺和设备岗位怎样接住变化。七天调研的主要收获，是把注意力从设备配置转向异常如何描述、交接与积累。',[ 'facts.json：status、team、question','artifacts/IMAGE-SOURCE.md：AI插图来源与使用边界','local/brand/sources.json：清华官方校徽来源']);
}
// 02 Preparation and sampling logic.
{
 const s=page('带着设备差异出发，比较企业需求与培训供给','行前准备、对象选择与访谈提纲v1');
 label(s,'行前认识',.6,1.45,5.4,20);
 para(s,'企业间的差异，\n可能主要来自设备条件',.6,2.04,5.5,1.12,28,P);
 para(s,'因此先问设备投入、联网条件，\n再问技改背景和岗位变化。',.6,3.42,5.5,.85,22);
 line(s,.6,4.6,5.9,4.6,{color:C.line});
 text(s,'12 份文献卡片',.6,4.92,5.4,.45,23,{bold:true});
 text(s,'2 次导师讨论',.6,5.58,5.4,.45,23,{bold:true});
 label(s,'对象选择',6.65,1.45,5.9,20);
 table(s,['对象','比较目的'],[['4家制造企业','设备条件与管理方式的差异'],['2家培训机构','岗位培训供给'],['1家行业平台','企业需求与服务衔接']],6.65,2.04,6.05,3.15,[2.0,4.05]);
 box(s,6.65,5.55,6.05,1.0,C.pale);
 para(s,'按可接待条件选择，非随机样本。\n样本用于比较，不用于估计行业比例。',6.88,5.73,5.6,.67,18,M);
 notes(s,30,'出发前，我们更容易从设备参数理解技改，预期企业差异主要来自设备条件。准备阶段形成十二份文献卡片，进行了两次导师讨论。对象选择因此保留不同设备和管理条件的企业，同时访问培训机构和行业平台，让企业的岗位需求与培训供给能够相互对照。接待条件决定了样本范围，这限制了结论的外推。',['facts.json：initial_view、preparation','artifacts/interview-v1.pdf：设备条件、技改背景、岗位变化']);
}
// 03 Fieldwork scale and methods.
{
 const s=page('七天里，沿着工序向不同岗位追问','实地记录与受访者构成');
 const nums=[['7','家单位'],['6','条产线'],['12','场访谈'],['14.5','小时记录']];
 nums.forEach(([n,u],j)=>{const x=.6+j*3.12;text(s,n,x,1.48,2.6,.73,42,{bold:true,color:P});text(s,u,x,2.28,2.6,.4,19,{color:M});});
 line(s,.6,3.02,12.72,3.02,{color:C.line});
 label(s,'16名受访者，覆盖四类岗位',.6,3.34,7.0,21);
 d.chart(s,d.pptx.ChartType.bar,[{name:'人数',labels:['一线操作人员','工艺与设备人员','企业管理人员','培训与平台人员'],values:[6,4,3,3]}],.53,3.87,7.05,2.61,{barDir:'bar',catAxisLabelFontSize:17,valAxisLabelFontSize:12,valAxisMinVal:0,valAxisMaxVal:6,valAxisMajorUnit:2,showLegend:false,showValue:true,dataLabelFormatCode:'0',dataLabelPosition:'outEnd',dataLabelColor:I,dataLabelFontFace:d.font,dataLabelFontSize:16,dataLabelFormatCodeSourceLinked:false,showCatName:false,showMarker:false,chartColors:[P],gapSizePct:55,showBorder:false,showCatName:false});
 label(s,'怎样核对',8.15,3.34,4.55,21);
 para(s,'访谈追问：谁发现、谁处理\n现场观察：交接实际留下什么\n晚间复盘：保留不一致和反例',8.15,4.03,4.5,1.55,21);
 para(s,'10名队员来自机械、自动化与社会科学，\n共同完成6次晚间讨论。',8.15,5.9,4.6,.7,17,M);
 notes(s,30,'七天内，支队走访七家单位，观察六条产线，开展十二场访谈。这里的十二是场次，十六是不同受访者，不能混在一起。我们把一线、设备、管理和培训人员的说法放在一起，再用观察记录核对。六次晚间研讨使分散的材料能够形成可以继续追问的问题。',['facts.json：team、fieldwork、collaboration','受访者核算：6+4+3+3=16人；单位核算：4+2+1=7家']);
}
// 04 Turning point supported by field memo and revised interview questions.
{
 const s=page('第3天的反例，让提纲转向“谁来接续”','晚间研讨记录、提纲v1/v2、E01与E02观察');
 pic(s,'evening-memo',.58,1.52,3.2,4.54,'第3天晚间研讨记录，教学模拟工作物');
 text(s,'模拟研讨工作物',.6,6.28,3.2,.3,15,{color:M,align:'center'});
 label(s,'触发：都有联网设备，交接方式却不同',4.2,1.53,8.5,22);
 box(s,4.2,2.12,8.5,.9,C.pale);
 para(s,'E01：同一故障有不同简称，需要二次确认\nE02：统一编号，下一班能查历史处理案例',4.43,2.27,8.03,.65,20);
 label(s,'访谈提纲 v1',4.2,3.49,3.8,20,M);
 label(s,'访谈提纲 v2',8.7,3.49,3.9,20,P);
 para(s,'哪些工序换了设备？\n是否联网、能取什么数据？\n是否开展培训？',4.2,4.12,3.75,1.63,21);
 line(s,8.12,4.8,8.52,4.8,{arrow:true,color:P,width:2});
 para(s,'谁最先发现异常？\n怎样描述，谁继续处理？\n案例怎样进入培训？',8.7,4.12,3.95,1.63,21);
 para(s,'增加跨岗位追问，并继续寻找与预期不同的情况。',4.2,6.23,8.5,.4,20,T);
 notes(s,40,'第三天晚上，E01和E02的差异成为转折。两家都已有联网设备，但交接方式不同。只比较设备条件，无法把现场过程解释清楚。于是第二版提纲从一次具体异常开始，追问谁发现、怎么描述、谁接续，以及处理经验怎样进入培训。我们保留了E02这个反例，也把继续寻找反例写进提纲。这里展示的是模拟工作物，不是现场照片。',['facts.json：turning_point、enterprise_matrix E01/E02','artifacts/evening-memo.pdf、interview-v1.pdf、interview-v2.pdf']);
}
// 05 Sample-level comparison.
{
 const s=page('四家企业中，三家的交接仍依赖临时沟通','企业比较表、观察O01/O03/O05/O06与访谈I02/I05/I08/I10');
 para(s,'共同基准：设备条件、异常记录和班次接续方式',.6,1.43,12.1,.42,21,M);
 table(s,['样本','设备条件','异常记录','交接方式'],[
 ['E01 苏州','部分工位联网','临时群聊，称呼未统一','口头补充'],
 ['E02 苏州','关键工位联网','统一编号，记录原因与处理','班次记录与周复盘'],
 ['E03 无锡','设备数据可导出','纸本与表格并存','依赖负责人记忆'],
 ['E04 无锡','部分工位独立运行','纸本记录，描述不固定','临时找人确认']
 ],.6,2.08,12.1,3.37,[1.65,2.65,4.3,3.5]);
 box(s,.6,5.83,7.52,.85,C.pale);
 para(s,'反例 E02：已有较完整的记录与共同复盘，\n复杂情况仍需要师傅判断。',.82,5.98,7.1,.6,18,P);
 para(s,'3/4仅描述本次样本，\n不能推断行业比例或因果。',8.65,6.0,4.0,.62,18,M);
 notes(s,40,'把四家企业放在同一张表里，才能看清差异。E01、E03和E04的异常交接仍依赖临时沟通，具体形态分别是口头补充、负责人记忆和临时找人。E02是重要反例：统一编号与周复盘让下一班可以查记录，但复杂情况仍依赖经验判断。三家占四家只是样本描述，不能把它写成行业普遍比例，也不能据此说流程改变导致了效率提升。',['facts.json：enterprise_matrix、findings[0]','来源编号：E01 O01/I02；E02 O03/I05；E03 O05/I08；E04 O06/I10']);
}
// 06 Explanation grounded in voices, explicitly not causal evidence.
{
 const s=page('共同描述，是连接设备告警与岗位经验的线索','模拟访谈I02/I05/I08/I11与观察O05');
 const xs=[.6,4.78,8.96];
 const heads=['操作人员描述现象','工艺与设备人员排查','下一班接续与培训'];
 const bodies=['异常在哪一步？\n现场怎样称呼？','告警与现场名称怎样对应？\n已采取哪些处理？','谁继续负责？\n案例怎样查到、怎样复盘？'];
 for(let j=0;j<3;j++){box(s,xs[j],1.62,3.77,.62,j===1?P:T);text(s,heads[j],xs[j]+.15,1.78,3.47,.32,18,{color:'FFFFFF',bold:true});para(s,bodies[j],xs[j]+.06,2.63,3.65,1.25,20);if(j<2)line(s,xs[j]+3.82,1.94,xs[j]+4.09,1.94,{arrow:true,width:2,color:M});}
 line(s,.6,4.13,12.7,4.13,{color:C.line});
 para(s,'“换班时都说机器卡了，\n但卡在哪一步，不同的人\n说法不一样。”',.6,4.48,3.7,1.4,20,P);
 para(s,'“屏幕上有告警，现场有\n现场的叫法，要把两边\n对上才好处理。”',4.78,4.48,3.7,1.4,20,P);
 para(s,'“真实的异常案例要\n和企业一起整理。”',8.96,4.48,3.7,1.1,20,P);
 text(s,'I02　E01一线操作人员',.6,6.03,3.7,.33,14,{color:M});
 text(s,'I08　E03设备人员',4.78,6.03,3.7,.33,14,{color:M});
 text(s,'I11　培训机构教师（节选）',8.96,6.03,3.7,.33,14,{color:M});
 text(s,'这是基于访谈与观察提出的解释；尚未通过干预实验验证。',.6,6.61,12,.3,16,{color:M});
 notes(s,40,'访谈让问题有了具体的人和动作。一线人员说的“卡了”，设备人员看到的告警，以及下一班需要的处理记录，未必使用同一种描述。培训教师又提醒我们，异常案例需要与企业共同整理。我们据此提出一个解释：设备信息与岗位经验之间需要共同的描述方式。图里的连接表示信息如何接续，不表示已经证明了因果关系；实际协作效果还需要后续验证。',['facts.json：interview_excerpts I02/I08/I11、findings[1]/[2]','I02/I08为完整摘录；I11为保留原义的末句节选','图为依据模拟访谈整理的解释图，不是实测流程性能图']);
}
// 07 Concrete feedback and revision.
{
 const s=page('一条反馈，把交接单从v1改到v2','异常交接单v1/v2与E02模拟反馈');
 pic(s,'handover-v1',.58,1.62,2.8,3.97,'异常交接单v1，教学模拟工作物');
 pic(s,'handover-v2',9.91,1.62,2.8,3.97,'异常交接单v2，教学模拟工作物');
 text(s,'v1：初稿',.58,5.85,2.8,.36,18,{color:M,align:'center'});
 text(s,'v2：依据反馈修改',9.91,5.85,2.8,.36,18,{color:P,align:'center'});
 label(s,'E02联络人员的反馈',3.76,1.66,5.7,21);
 para(s,'“建议表中加上设备编号和\n下一步责任人，否则换班后\n仍不知道谁来接。”',3.76,2.31,5.75,1.38,25,P);
 line(s,3.76,4.02,9.51,4.02,{color:C.line});
 label(s,'两项明确修改',3.76,4.35,5.7,20);
 para(s,'设备编号：定位哪台设备\n下一步责任人：明确谁来接续',3.76,4.97,5.7,.92,22);
 text(s,'已获得修改反馈并形成v2；企业试用、效率与培训效果尚未验证。',.6,6.6,12.1,.3,17,{color:M});
 notes(s,35,'成果最具体的一步，是一条反馈改变了交接单。初稿记录时间、现象和已做的处理，但E02联络人员指出，没有设备编号和下一步责任人，下一班仍可能不知道接什么、由谁接。第二版据此补齐字段，也预留复核时间与结果。我们可以声称已经收到意见并完成修改，不能把这一步写成企业采纳或落地。',['facts.json：feedback、deliverables中的异常交接单','artifacts/handover-v1.pdf、handover-v2.pdf','引用依facts.json.feedback.text完整保留']);
}
// 08 Outputs: unequal zones make the transformation of field material visible.
{
 const s=d.slide('把现场记录整理成报告、建议与接续材料',{dark:true,source:'教学模拟；来源：实地记录、成果清单、报告摘页与交接单v2'});slides.push(s);
 const soft='CEBCD4',white='FFFFFF',accent='8AD0CE';
 label(s,'现场材料',.6,1.58,2.6,20,soft);
 text(s,'12场访谈',.6,2.25,2.62,.53,29,{bold:true,color:white});
 text(s,'14.5小时记录',.6,2.98,2.62,.47,23,{color:white});
 line(s,.6,3.8,3.1,3.8,{color:'62486C'});
 text(s,'7份',.6,4.27,2.6,.7,40,{bold:true,color:accent});
 para(s,'对象纪要',.6,5.03,2.6,.5,25,white);
 para(s,'访谈与观察逐项整理，\n保留对象差异。',.6,5.82,2.6,.75,17,soft);
 line(s,3.22,2.76,3.6,2.76,{arrow:true,color:accent,width:2});

 text(s,'1份 38页调研报告',3.87,1.58,5.05,.6,29,{bold:true,color:white});
 para(s,'比较样本，保留反例',3.87,2.3,5.05,.45,22,accent);
 crop(s,path.join(ART,'report-excerpt.png'),3.87,3.03,5.05,450*5.05/940,70,510,940,450,'模拟报告摘页局部：样本共同问题与E02反例');
 text(s,'模拟报告摘页',3.87,5.58,5.05,.26,13,{color:soft,align:'right'});
 text(s,'8条问题与建议',3.87,6.03,5.05,.47,27,{bold:true,color:white});
 text(s,'已提交；围绕异常描述、班次交接与培训案例',3.87,6.62,5.05,.25,13,{color:soft});
 line(s,9.03,2.76,9.4,2.76,{arrow:true,color:accent,width:2});

 label(s,'交流与接续',9.65,1.58,3.05,20,soft);
 para(s,'2篇实践记录\n1场校内分享',9.65,2.25,3.05,1.05,24,white);
 text(s,'42人次到场',9.65,3.49,3.05,.5,27,{bold:true,color:accent});
 line(s,9.65,4.2,12.7,4.2,{color:'62486C'});
 text(s,'交接单v2',9.65,4.57,2.1,.45,23,{bold:true,color:white});
 para(s,'已按反馈修改\n拟小范围试用',9.65,5.21,1.95,.9,18,soft);
 pic(s,'handover-v2',11.69,4.58,1.01,1.43,'异常交接单v2，模拟工作物');
 text(s,'到场人次不表示长期影响',9.65,6.62,3.05,.25,13,{color:soft});
 notes(s,30,'现场材料经过整理，形成七份对象纪要；在对象比较、典型案例和反例分析的基础上，完成一份三十八页报告和八条问题建议。报告摘页展示了共同问题与E02反例。成果又进入两篇实践记录和一场校内分享，分享到场四十二人次。与现场对象的交流还推动交接单修改到第二版，为后续小范围试用留下了具体材料。报告与建议已经形成，试用仍是下一步安排。',['facts.json：fieldwork、deliverables、feedback','artifacts/report-excerpt.pdf：样本中的共同问题、保留反例；handover-v2.pdf','数量与成果状态依模拟facts及recommendations.pdf；报告工作物仅为摘页，未提供完整38页报告']);
}
// 09 Growth tied to changed practice.
{
 const s=page('队员的变化，体现在追问和核对的方式上','队员认识变化、提纲v2与晚间研讨记录');
 table(s,['队员','行前更关注','实地后开始做'],[['机械专业','设备参数与自动化程度','追问操作者怎样理解异常\n谁负责继续处理'],['社会科学专业','较宽泛的访谈问题','结合具体工序追问\n用现场观察核对说法']],.6,1.62,12.1,2.58,[2.0,4.15,5.95]);
 label(s,'共同复盘，让专业知识与现场观察相互补充',.6,4.67,7.4,22);
 para(s,'专业同学解释工序、核对术语\n社科同学检查问题表述与样本边界',.6,5.3,7.2,1.08,23);
 box(s,8.25,4.65,4.45,1.87,C.pale);
 text(s,'6次共同复盘',8.52,4.92,3.9,.52,28,{bold:true,color:P});
 para(s,'形成提纲v2和反例记录，\n追问下一班怎样接着处理。',8.52,5.64,3.92,.66,18);
 notes(s,30,'队员的认识变化，体现在后来怎样提问。机械专业队员开始关注操作者如何理解异常、谁继续处理；社会科学专业队员把问题放进具体工序，用观察核对说法。共同复盘中，专业同学解释工序和术语，社科同学检查问题表述与样本边界。这种配合形成了第二版提纲和反例记录，让我们能够沿着同一件现场问题继续深入。',['facts.json：growth、collaboration','artifacts/evening-memo.pdf：分工、明天调整','artifacts/interview-v2.pdf：从异常开始、接续过程、寻找反例']);
}
// 10 Next steps must be visibly future and testable.
{
 const s=page('从交接单试用开始，把调研继续做下去','后续计划与交接单v2');
 para(s,'下一阶段计划',.6,1.42,12,.4,20,M);
 table(s,['接续行动','当前状态','检查什么'],[
 ['请E02小范围试用交接单v2','拟开展','填写是否完整\n交接中是否遗漏'],
 ['与培训教师整理两则异常案例','已有对接意向\n尚未实施','由教师与企业\n共同核对专业内容'],
 ['带回课程小组继续研究','计划','取得后续真实数据\n再验证当前解释']
 ],.6,2.13,12.1,3.55,[4.6,2.65,4.85]);
 box(s,.6,6.06,12.1,.67,C.pale);
 text(s,'用填写完整性和交接遗漏，检验交接单是否真正好用。',.85,6.24,11.6,.35,23,{color:P,bold:true});
 notes(s,35,'下一步首先请求E02小范围试用交接单，记录填写是否完整、交接中还有哪些遗漏。这能帮助我们知道下一版应当改哪里。第二项是和培训教师共同整理两则异常案例，目前已形成对接意向，内容将由教师与企业共同核对。第三项把问题带回课程小组，在取得后续真实数据以后继续研究。从这些具体材料开始，逐步检验当前的认识。',['facts.json：next_steps、feedback.not_yet_done','artifacts/handover-v2.pdf：试用时才检验效果']);
}
// 11 Bounded synthesis and explicit provenance.
{
 const s=page('七天形成了可以继续验证的具体问题','模拟事实台账、访谈观察与原创工作物');
 text(s,'设备告警、现场称呼、岗位责任\n怎样在一次异常交接中对上？',.6,1.61,11.9,1.35,32,{bold:true,color:P});
 line(s,.6,3.29,12.7,3.29,{color:C.line});
 label(s,'本次材料支持',.6,3.7,5.55,22);
 para(s,'比较了不同交接方式\n修正了行前提问\n形成报告、建议与交接单v2',.6,4.36,5.65,1.7,23);
 label(s,'仍需后续证据',7.08,3.7,5.55,22);
 para(s,'企业是否实际试用\n交接遗漏是否减少\n岗位培训是否改善',7.08,4.36,5.65,1.7,23);
 text(s,'来源说明：全部支队活动、单位、访谈、反馈和数字均为教学模拟。',.6,6.4,12.1,.3,15,{color:M});
 text(s,'AI插图只营造情境；无真实现场照片，无效率、良品率前后对照或行业代表性。',.6,6.75,12.1,.24,12,{color:M});
 notes(s,30,'回到开头的问题。七天没有让我们得到关于整个行业的答案，但把“技术改造”收敛为可以继续研究的接续问题：设备告警、现场称呼和岗位责任怎样对上。模拟材料能支持的，是观察比较、提问变化与工作物修订；企业是否试用、是否减少遗漏、是否改善培训，仍需要后续证据。整份汇报均为教学模拟，现场插图不构成真实实践证明。',['facts.json：findings、next_steps、limits、status','artifacts/IMAGE-SOURCE.md：插图不证明到访、访谈或合作','图表、表格与关系图依模拟事实自行构建']);
}

await d.save(deckFile);
fs.writeFileSync(path.join(OUT,'facts-used.json'),JSON.stringify(facts,null,2));
const plan=[
 ['1','提出问题并声明模拟性质','主题、支队、AI插图','问题情境','分屏插图与主标题',20,'team/question/status/IMAGE-SOURCE'],
 ['2','行前认识决定比较对象','准备、样本选择','认识与方法','认识区+对象表',30,'initial_view/preparation'],
 ['3','实地覆盖不同岗位并互证','7单位/6产线/12场/16人/14.5小时','覆盖与核对','数字带+可编辑受访者图',30,'fieldwork/collaboration'],
 ['4','反例改变提纲','E01/E02、研讨记录','触发与修改','工作物+v1/v2对照',40,'turning_point/interview artifacts'],
 ['5','3家临时沟通，保留E02反例','4企业比较表','共同基准比较','原生表格',40,'enterprise_matrix/findings'],
 ['6','提出共同描述的解释','I02/I08/I11','跨岗位信息传递','可编辑关系图+访谈引语',40,'interview_excerpts'],
 ['7','反馈产生具体修改','交接单v1/v2、反馈','反馈与修订','两份工作物+放大字段',35,'feedback/handover artifacts'],
 ['8','现场材料转化为分析成果与接续材料','12场/14.5小时/7纪要/38页报告/8建议/交流与v2','整理、分析、交流与反馈','深紫层次总览+报告局部+接续工作物',30,'fieldwork/deliverables/report/handover'],
 ['9','育人成效有行为证据','队员前后变化、复盘分工','经历与变化','前后认识表',30,'growth/collaboration'],
 ['10','计划有具体检查对象','试用、案例、课程研究','行动与验收','原生计划表',35,'next_steps'],
 ['11','回到可验证问题并保留边界','本次支持/仍待证据','证据范围','问题+双栏',30,'findings/limits']
];
fs.writeFileSync(path.join(OUT,'slide-plan.md'),'# 页面任务与时长\n\n总时长：360秒，11页。\n\n|页|主张|证据|关系|视觉主体|秒|来源|\n|---|---|---|---|---|---:|---|\n'+plan.map(r=>'|'+r.join('|')+'|').join('\n')+'\n');
fs.writeFileSync(path.join(OUT,'speaker-notes.md'),'# 逐页讲者备注\n\n11页，建议总时长360秒。全部内容均为教学模拟。\n\n'+speakerNotes.map(n=>`## 第${n.page}页\n\n建议讲述时长：${n.seconds}秒\n\n${n.script}\n\n来源与口径：\n\n${n.sources.map(x=>'- '+x).join('\n')}\n`).join('\n'));
console.log(deckFile);

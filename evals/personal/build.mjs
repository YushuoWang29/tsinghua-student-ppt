import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Deck, C } from '../../skills/tsinghua-student-ppt/scripts/deck.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(here,'../..');
const output=process.argv[2] ? path.resolve(process.argv[2]) : path.join(repo,'local','eval-personal-v1');
const asset=n=>n==='tsinghua-emblem.jpg' ? path.join(repo,'local','brand',n) : path.join(here,'artifacts',n);
const facts=JSON.parse(fs.readFileSync(path.join(here,'facts.json'),'utf8'));
// The narrative is intentionally authored, not automatically paraphrased. Fail if
// source numbers drift so a future editor reviews both prose and chart together.
const expected=[{sessions:6,unique_participants:28,feedback_responses:21,reported_can_start_independently:17},
 {tools_catalogued:42,weeks:8,borrow_records:96,unresolved_end:3},
 {measurement_records:120,reviewed_abnormal_records:9}];
for(const [i,values] of expected.entries()) for(const [key,value] of Object.entries(values))
 if(facts.experiences[i].results[key]!==value) throw new Error(`Source data changed: experiences[${i}].results.${key}; review the authored deck before building.`);
if(facts.candidate.name!=='许行舟' || !facts.turning_point.evidence.includes('第6次活动后回访'))
 throw new Error('Candidate or follow-up timing changed; review the authored narrative.');
const d=new Deck({title:'许行舟｜让卡住的一步成为继续的起点',author:'许行舟（教学模拟）',subject:'学生学习发展中心项目负责人竞选；身份、岗位、事迹均为虚构教学模拟',font:'Microsoft YaHei'});
const W=13.333333;
const notes=[];
const sim='教学模拟｜姓名、岗位与事迹均为虚构';
const tx=(s,t,x,y,w,h,o={})=>d.text(s,t,x,y,w,h,o);
const rule=(s,x,y,w,color=C.line)=>d.line(s,x,y,x+w,y,{color,width:0.7});
function slide(title,section,source,opts={}){
  return d.slide(title,{section:`${section}  ·  ${sim}`,source:`来源：${source}`, ...opts});
}
function note(s,time,text,sources){
  const resolvedSources=sources.map(t=>t.replaceAll('facts.json','evals/personal/facts.json')
    .replace(/(?:artifacts\/)?(lesson-v1|worksheet-v2|tool-log|error-record)\.png/g,'evals/personal/artifacts/$1.png'));
  d.notes(s,[`建议讲述 ${time} 秒。`,text,'所有人物、岗位和经历均为教学模拟；不代表清华大学真实组织安排。'],resolvedSources);
  notes.push({page:notes.length+1,title:d.records[s._qaIndex].title,seconds:time,text,sources:resolvedSources});
}
function label(s,t,x,y,w,{color=C.purple,bg=C.pale,size=15}={}){
  d.rect(s,x,y,w,0.34,bg); tx(s,t,x+0.1,y+0.055,w-0.2,0.23,{size,color,bold:true});
}
function num(s,value,caption,x,y,w,color=C.purple){
  tx(s,value,x,y,w,0.65,{size:37,bold:true,color});
  tx(s,caption,x,y+0.72,w,0.6,{size:17,color:C.muted});
}
function step(s,n,title,detail,x,y,w,{color=C.purple,fill=C.pale}={}){
  d.rect(s,x,y,w,1.5,fill);tx(s,n,x+0.18,y+0.15,0.5,0.4,{size:22,color,bold:true});
  tx(s,title,x+0.72,y+0.17,w-0.9,0.4,{size:23,color,bold:true});
  tx(s,detail,x+0.2,y+0.73,w-0.4,0.58,{size:18,color:C.ink});
}

// 01 — portrait is represented by actual original work products.
{
 const s=d.slide('让卡住的一步，成为继续的起点',{cover:true});
 d.rect(s,8.45,0,W-8.45,7.5,C.pale);
 d.image(s,asset('tsinghua-emblem.jpg'),0.38,0.18,2.65,1.14,{alt:'清华大学官方校徽原图，保留完整标识与安全空间'});
 tx(s,'清华主题 · 教学模拟',2.9,0.59,4.9,0.35,{size:17,color:C.purple,bold:true});
 tx(s,'让卡住的一步',0.62,1.7,7.6,0.85,{size:43,color:C.purple,bold:true});
 tx(s,'成为继续的起点',0.62,2.6,7.6,0.85,{size:43,color:C.purple,bold:true});
 tx(s,'许行舟',0.65,4.14,5.9,0.58,{size:28,color:C.ink,bold:true});
 tx(s,'机械工程专业 · 本科三年级',0.65,4.83,6.9,0.35,{size:20,color:C.muted});
 tx(s,'学生学习发展中心项目负责人竞选',0.65,5.5,7.3,0.42,{size:22,color:C.ink});
 label(s,'模拟岗位',0.65,6.12,1.45,{size:14});
 d.image(s,asset('worksheet-v2.png'),8.8,1.1,3.92,5.55,{alt:'原始模拟工作物：第二版练习单'});
 tx(s,'第二版练习单 · 模拟工作物',8.88,6.72,3.6,0.28,{size:14,color:C.muted,align:'center'});
 tx(s,'姓名、岗位和经历均为虚构测试材料；非清华真实任命或组织安排。',0.65,7.0,11.9,0.23,{size:11,color:C.muted});
 note(s,20,'大家好，我是许行舟，机械工程专业本科三年级学生。本次竞选以及我的身份和经历都是教学模拟。我希望让大家记住的，是把别人卡住的一步，做成可以接着走的工具。接下来用练习单、借用台账和复核单说明我做过什么，以及我准备怎样组织一个学习支持项目。',['facts.json：status、candidate、strength；artifacts/worksheet-v2.png；官方校徽来源见 local/brand/sources.json。']);
}
// 02 — identify a specific starting difficulty from an actual recorded reaction.
{
 const s=slide('我先把学习困难定位到“第一步”','01 识别困难','学习小组第一版提纲与活动复盘（模拟）');
 d.image(s,asset('lesson-v1.png'),0.55,1.48,3.1,4.86,{alt:'第一版学习小组提纲原始模拟工作物'});
 tx(s,'第一次活动：完整演示',0.6,6.46,3.1,0.3,{size:15,color:C.muted});
 label(s,'来自现场反馈',4.08,1.58,2.05);
 tx(s,'“看演示能跟上，但面对空白文件\n不知道从哪开始。”',4.08,2.12,8.4,1.12,{size:29,color:C.purple,bold:true});
 rule(s,4.08,3.55,8.45);
 tx(s,'问题落在一个可观察的动作',4.08,3.86,8.4,0.38,{size:21,bold:true});
 const bx=[4.08,6.9,9.72];
 [['读题','看见了题目'],['输入与变量','尚未写出第一行'],['计算','还没有开始']].forEach((a,i)=>{
   d.rect(s,bx[i],4.55,2.54,1.42,i===1?C.purple:C.pale);
   tx(s,a[0],bx[i]+0.16,4.75,2.22,0.36,{size:24,bold:true,color:i===1?C.white:C.purple});
   tx(s,a[1],bx[i]+0.16,5.31,2.22,0.4,{size:16,color:i===1?'E8D8ED':C.muted});
   if(i<2)d.line(s,bx[i]+2.56,5.21,bx[i]+2.78,5.21,{arrow:true,color:C.muted});
 });
 tx(s,'后续练习直接围绕“能否写出输入、输出和变量”设计。',4.08,6.32,8.4,0.42,{size:20,color:C.ink});
 note(s,35,'第一次学习小组，我安排了从读题到绘图的完整演示，但练习留得太少。反馈提醒我：能跟着看，并不意味着能够独立开始。这里不能把困难笼统归因为基础薄弱。我把下一次活动要观察的动作缩小为：面对题目，能不能自己写出输入、输出和变量。左边保留第一版提纲，是这次调整的依据。',['facts.json：experiences[0].context；turning_point.before、feedback；lesson-v1.png：现场反馈与复盘。']);
}
// 03 — show actual change and the editable process derived from the source sheet.
{
 const s=slide('我把“先讲完”改为“先写出第一步”','02 调整方法','学习小组第一版提纲与第二版练习单（模拟）');
 label(s,'第一版',0.56,1.52,1.38,{color:C.muted,bg:'F0EDF1'});
 tx(s,'读题 → 定义变量 → 列式 → 编程 → 绘图',2.12,1.55,10.7,0.4,{size:23,color:C.muted});
 tx(s,'先完整演示，留给独立练习的时间不足',2.12,2.08,10.5,0.35,{size:19,color:C.muted});
 rule(s,0.56,2.63,12.2);
 label(s,'第二版',0.56,2.94,1.38);
 step(s,'1','先独立写 3 分钟','写清输入、输出和变量',2.12,2.94,7.0);
 step(s,'2','与同伴核对','核对单位、变量含义与缺失信息',2.12,4.66,7.0,{color:C.teal,fill:'ECF5F5'});
 d.line(s,5.62,4.46,5.62,4.64,{arrow:true,color:C.muted});
 d.image(s,asset('worksheet-v2.png'),9.52,2.86,2.8,3.97,{alt:'第二版练习单原件，包含先独立写、同伴核对、再开始计算与结束记录'});
 tx(s,'再计算；结束时记下卡点与有效提示。',2.12,6.26,7.13,0.36,{size:20,color:C.purple,bold:true});
 tx(s,'本人：练习与复盘；两位同学讲授，一位同学联络。',2.12,6.71,7.13,0.25,{size:14,color:C.muted});
 note(s,40,'第二次开始，我调整的是学习发生的顺序。先让同学独立写三分钟，把输入、输出和变量落到纸上；再与同伴核对单位、变量含义以及缺少的信息；然后才开始计算。结束时留下卡点和有效提示，供我设计下一轮练习。我的工作是练习设计与复盘，两位同学承担讲授，另一位同学负责联络。这不是一个人包办的活动。',['facts.json：experiences[0].actions、limits；turning_point.decision；worksheet-v2.png：各阶段原始文字。']);
}
// 04 — show the candidate's repeated improvement actions alongside bounded feedback.
{
 const s=slide('每次收集卡点，把反馈变成下一轮练习','03 持续改进','学习小组活动与回访记录（模拟）');
 tx(s,'第6次活动后回访 · 21份反馈',0.6,1.45,5.15,0.4,{size:21,bold:true});
 d.chart(s,d.pptx.ChartType.doughnut,[{name:'反馈份数',labels:['自述能独立开始','其他反馈，未提供细分'],values:[17,4]}],0.5,2.03,4.6,3.55,{holeSize:74,dataLabelFontFace:d.font,showLegend:false,showValue:false,showCatName:false,showPercent:false,chartColors:[C.purple,'E4DCE8'],showBorder:false,showTitle:false,showMarker:false,showLine:false});
 tx(s,'17 / 21',1.47,3.32,2.65,0.65,{size:34,bold:true,color:C.purple,align:'center'});
 tx(s,'自述能独立开始',1.47,3.99,2.65,0.35,{size:17,color:C.muted,align:'center'});
 d.rect(s,0.75,5.84,0.16,0.16,C.purple);tx(s,'17 份：自述能独立开始',1.03,5.78,4.1,0.3,{size:17});
 d.rect(s,0.75,6.27,0.16,0.16,'E4DCE8');tx(s,'4 份：其他反馈，未提供细分',1.03,6.21,4.35,0.3,{size:17,color:C.muted});
 num(s,'6 次','学习小组活动',5.74,1.58,2.8);
 num(s,'28 人','独立参与者',9.05,1.58,2.95);
 const actions=[['收集卡点','每次记录同学卡住的位置'],['调整练习','将完整示范改为分段练习'],['制作卡片','整理常见错误，制作错误卡片']];
 actions.forEach((a,i)=>{const y=3.18+i*0.99;d.rect(s,5.74,y,6.93,0.85,i===1?'ECF5F5':C.pale);tx(s,a[0],5.95,y+0.21,1.7,0.38,{size:21,bold:true,color:i===1?C.teal:C.purple});tx(s,a[1],7.82,y+0.24,4.61,0.36,{size:19,color:C.ink});});
 tx(s,'注：反馈为自述；未测成绩变化，也未控制其他学习因素。',5.76,6.46,6.75,0.4,{size:13,color:C.muted});
 note(s,35,'每次我都收集同学卡住的位置，把完整示范拆成分段练习，再把常见错误做成卡片。六次活动共有二十八位独立参与者。第6次活动后回访，二十一份反馈中有十七份自述能独立开始。我用具体卡点和反馈来调整下一轮练习。这里的反馈不是成绩测量，也没有控制其他学习因素；另外四份未提供细分，不能解释为不会独立开始。',['facts.json：experiences[0].actions；6 sessions、28 unique_participants、21 feedback_responses、17 reported_can_start_independently；4 = 21 - 17，仅为剩余反馈数量；turning_point.evidence 时间表述统一为第6次活动后回访；无成绩或因果数据。']);
}
// 05 — the handoff responsibility is more important than the scale numbers.
{
 const s=slide('把工具借还，变成能交接的共同工作','04 组织协作','实验工具借用台账与交接规则（模拟）');
 d.image(s,asset('tool-log.png'),0.57,1.45,2.95,4.86,{alt:'实验工具借用台账原始模拟工作物，明确团队共同清点和本人前四周维护'});
 tx(s,'工具位置难追踪 → 统一编号与借还字段',3.9,1.5,8.75,0.5,{size:24,color:C.purple,bold:true});
 tx(s,'借用记录',3.9,2.3,2.0,0.4,{size:21,bold:true});
 tx(s,'工具编号 / 借用人 / 借出时间 / 预计归还 / 当前状态',3.9,2.87,8.7,0.48,{size:20});
 rule(s,3.9,3.52,8.71);
 const y=3.87;
 d.rect(s,3.9,y,3.9,1.33,C.pale);tx(s,'许行舟',4.12,y+0.18,3.47,0.35,{size:23,bold:true,color:C.purple});
 tx(s,'搭建台账 · 维护前 4 周',4.12,y+0.73,3.47,0.35,{size:19});
 d.line(s,7.88,y+0.65,8.48,y+0.65,{arrow:true,color:C.teal,width:2});
 d.rect(s,8.55,y,4.05,1.33,'ECF5F5');tx(s,'另外两位成员',8.77,y+0.18,3.62,0.35,{size:23,bold:true,color:C.teal});
 tx(s,'接续维护 · 周交接核对',8.77,y+0.73,3.62,0.35,{size:19});
 tx(s,'交接物：未归还工具的位置、责任人和异常原因',3.9,5.47,8.75,0.4,{size:20,color:C.ink});
 const stats=[['42 件','团队清点工具'],['96 条','8 周借用记录'],['3 条','期末未结项，继续追踪']];
 stats.forEach((a,i)=>{const x=3.9+i*2.94; tx(s,a[0],x,6.07,2.7,0.47,{size:27,bold:true,color:i===2?C.red:C.purple});tx(s,a[1],x,6.61,2.77,0.27,{size:14,color:C.muted});});
 note(s,40,'工具借用的问题不是缺少工具，而是口头借还让位置难以追踪。我负责与管理同学确认字段、搭建台账和协调交接，前三项关键信息是编号、责任人和状态。三人团队共同清点了四十二件工具，八周留下九十六条记录。我维护前四周，另外两位成员继续维护。周期末仍有三条未结项，需要继续追踪。对我来说，完成项目还包括让下一位维护者能够接手。',['facts.json：experiences[1]；tool-log.png：每次借用记录、每周交接核对、团队规模。42 件为团队成果；96 条不是人数；3 条为期末未结项。']);
}
// 06 — demonstrate the habit in another field without introducing a performance claim.
{
 const s=slide('我让异常留下原因，也让结果可以复核','05 工作习惯','课程项目测量记录与异常复核单（模拟）');
 d.image(s,asset('error-record.png'),9.55,1.53,2.94,4.91,{alt:'测量异常复核单原始模拟工作物，注明许行舟负责清洗与可视化'});
 tx(s,'课程四人小组 · 本人负责数据清洗和结果可视化',0.6,1.48,8.55,0.4,{size:21,color:C.muted});
 const items=[['保留原始值','原始值与处理值分开保存'],['为异常贴标签','保留采集时间和原因；不能确认的项不删去'],['在共同坐标比较','统一坐标和单位，再看各组结果']];
 items.forEach((a,i)=>{const y=2.24+i*1.15;d.ellipse(s,0.65,y+0.05,0.44,0.44,C.purple);tx(s,String(i+1),0.65,y+0.105,0.44,0.28,{size:16,color:C.white,bold:true,align:'center'});tx(s,a[0],1.28,y,7.7,0.42,{size:24,color:C.purple,bold:true});tx(s,a[1],1.28,y+0.51,7.7,0.4,{size:19});if(i<2)d.line(s,0.87,y+0.53,0.87,y+1.08,{color:C.line,width:2});});
 rule(s,0.62,5.69,8.37);
 num(s,'120 条','团队测量记录',0.65,5.8,3.5);
 num(s,'9 条','进入异常复核',5.0,5.8,3.5);
 tx(s,'材料不支持课程分数、论文、奖项或性能领先声明。',9.46,6.48,3.2,0.42,{size:13,color:C.muted});
 note(s,30,'课程项目中，我负责的是数据清洗和结果可视化。我的做法是保留原始值，把处理后的值单独存放；给异常记录加上时间和原因标签；最后把结果放到相同坐标和单位下比较。团队共有一百二十条测量记录，九条进入异常复核。不能确认的记录被保留并说明原因。这段经历不证明性能领先，它体现的是让结论能够被复查的工作习惯。',['facts.json：experiences[2]；error-record.png：保留原始记录、逐项复核、统一比较。120 条为团队记录，9 条为复核范围；无分数、奖项与领先性能证据。']);
}
// 07 — explicit evidence-to-role mapping; all material remains editable.
{
 const s=slide('我的贡献，是把问题变成别人能接手的工具','06 岗位匹配','练习单、工具借用台账与测量异常复核单（模拟）');
 tx(s,'跨三个场景重复出现的动作：找到卡点 → 做成工具 → 留下接续方法',0.6,1.48,12.1,0.46,{size:22,color:C.purple,bold:true});
 const rows=[
  ['场景中的具体困难','本人实际贡献','对目标岗位的意义'],
  ['独立做题停在第一步','练习设计与复盘\n第一版提纲 → 第二版练习单','把需求写成可练习的动作'],
  ['口头借用难以追踪','台账设计与交接协调\n前四周维护 → 两人接续','把协作落实到记录和责任'],
  ['采样与误差记录需统一','数据清洗与可视化\n原始值 → 异常标签 → 同轴比较','让复盘依据可追溯']
 ];
 const widths=[3.6,4.9,3.6], xs=[0.6,4.2,9.1];
 rows.forEach((r,i)=>{const y=i===0?2.22:2.86+(i-1)*1.1;const h=i===0?0.64:1.1;r.forEach((t,j)=>{d.rect(s,xs[j],y,widths[j],h,i===0?C.purple:(i%2?'F4EDF6':'FAF8FA'),{line:{color:C.white,width:1,transparency:0}});tx(s,t,xs[j]+0.18,y+(i===0?0.17:0.2),widths[j]-0.36,h-0.26,{size:i===0?19:20,color:i===0?C.white:C.ink,bold:i===0});});});
 tx(s,'我能把学习支持组织成有材料、有分工、有复盘的小项目。',0.63,6.42,12.0,0.42,{size:23,bold:true,color:C.purple});
 note(s,30,'三段经历的内容不同，但我的贡献有一条共同线索：先把困难说具体，再形成别人可以使用的工作物，最后留下交接或复核的方法。学习小组对应识别需求，工具台账对应协作完成，异常复核对应反思的依据。我据此认为自己适合把学习支持组织成有材料、有分工、有复盘的小项目。这是基于材料的岗位匹配判断，不是新增的成果声明。',['事实列：facts.json 的三项 experiences；岗位意义与匹配句：基于上述事实的分析；无新增历史经历。']);
}
// 08 — a bounded proposed plan, with collaborators, deliverables and checks.
{
 const s=slide('八周先做一个试点，再让下一任独立试用','07 任期计划','许行舟任期计划（模拟，尚未实施）');
 label(s,'未来计划 · 尚未实施',0.6,1.43,3.13,{color:C.teal,bg:'ECF5F5',size:16});
 const rows=[
 ['阶段','要做什么','协作对象','留下什么','怎样算做完'],
 ['前 2 周','收集具体卡点\n选定一个试点主题','授课同学\n班级联络人','需求清单\n试点范围','每条需求写清\n卡在哪一步'],
 ['第3–6周','组织两轮小组练习\n逐轮复盘','2 名讲授者\n1 名记录者','可复用\n练习包','记录完成情况\n和未解决问题'],
 ['第7–8周','完善材料\n安排下一任维护者','项目成员\n接续负责人','交接包\n公开使用说明','接续者独立试用\n并指出缺口']
 ];
 const widths=[1.65,2.87,2.37,2.08,3.13];let xx=0.6;const xs=widths.map(w=>{const z=xx;xx+=w;return z;});
 rows.forEach((r,i)=>{const y=i===0?2.1:2.74+(i-1)*1.13;const h=i===0?0.64:1.13;r.forEach((t,j)=>{d.rect(s,xs[j],y,widths[j],h,i===0?C.purple:i%2?C.pale:'FAF8FA',{line:{color:C.white,width:1,transparency:0}});tx(s,t,xs[j]+0.14,y+(i===0?0.17:0.2),widths[j]-0.28,h-0.25,{size:i===0?18:19,color:i===0?C.white:j===0?C.purple:C.ink,bold:i===0||j===0});});});
 tx(s,'先理清需求，再做出练习包，最后把交接包交给下一任。',0.63,6.48,12.0,0.38,{size:22,bold:true,color:C.teal});
 note(s,50,'如果负责这个模拟项目，我会把八周限定为一个试点。前两周与授课同学、班级联络人一起收集卡点，每条需求都要说明具体停在哪一步，并选出一个主题。第三到第六周组织两轮小组练习，由两位讲授者和一位记录者协作，留下完成情况和未解决的问题，形成练习包。最后两周完善材料，并让接续负责人独立试用交接包，指出缺口。三阶段分别交付需求清单、练习包和交接包。计划尚未实施，验收这些可检查的产物，不预先承诺成绩提升。',['facts.json：plan[0–2]，阶段、行动、伙伴、输出和验收条件均据原材料；尚未实施。']);
}
// 09 — a concise close that returns to the evidence-supported proposition.
{
 const s=slide('让同学迈出第一步，让项目有人接得住','08 竞选主张','许行舟个人经历与任期计划（模拟）',{dark:true});
 tx(s,'把别人卡住的一步，\n做成可以接着走的工具。',0.65,1.7,11.8,1.4,{size:37,color:C.white,bold:true});
 const xs=[0.65,4.9,9.15], ws=[3.5,3.5,3.5];
 [['识别困难','需求具体到一步'],['组织完成','分工落到工作物'],['持续改进','复盘后能够交接']].forEach((a,i)=>{
  d.line(s,xs[i],3.85,xs[i]+ws[i],3.85,{color:'B887C3',width:2});
  tx(s,a[0],xs[i],4.23,ws[i],0.45,{size:25,color:'E1C6E8',bold:true});
  tx(s,a[1],xs[i],4.96,ws[i],0.5,{size:23,color:C.white});
 });
 tx(s,'许行舟  ·  学生学习发展中心项目负责人竞选',0.65,6.17,11.8,0.42,{size:21,color:'C8B9CF'});
 tx(s,'教学模拟，非清华大学真实任命或组织安排。',0.65,6.67,11.8,0.25,{size:13,color:'C8B9CF'});
 note(s,20,'我希望承担的不是把一次活动讲得很满，而是让同学能迈出第一步，让项目留下别人接得住的材料。我会用具体需求组织练习，用清楚分工推动完成，用复盘与交接保证接续。这就是我的竞选主张。以上身份、岗位与事迹均为教学模拟。',['facts.json：strength、experiences、plan；本页为基于材料的总结。']);
}

await d.save(path.join(output,'许行舟_项目负责人竞选_教学模拟.pptx'));
fs.writeFileSync(path.join(output,'speaker-notes.md'),'# 许行舟竞选讲者备注\n\n全稿为教学模拟，身份、岗位和经历均为虚构。建议总时长 '+notes.reduce((a,n)=>a+n.seconds,0)+' 秒。\n\n'+notes.map(n=>`## ${String(n.page).padStart(2,'0')}｜${n.title}（${n.seconds} 秒）\n\n${n.text}\n\n来源与口径：${n.sources.join('；')}\n`).join('\n'),'utf8');
fs.writeFileSync(path.join(output,'slide-plan.json'),JSON.stringify(notes,null,2),'utf8');
console.log('Created 9 slides; suggested narration 300 seconds.');

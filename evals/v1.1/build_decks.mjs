/** Original v1.1 acceptance fixtures. Run from the repository root. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Deck,C,imageDimensions} from '../../skills/tsinghua-student-ppt/scripts/deck.mjs';

const BASE=path.dirname(fileURLToPath(import.meta.url));
const ROOT=path.resolve(BASE,'../..');
const SCENES=path.join(ROOT,'skills/tsinghua-student-ppt/assets/scenes');
const read=(route,name)=>JSON.parse(fs.readFileSync(path.join(BASE,route,name),'utf8'));
const scene=n=>path.join(SCENES,n+'.png');
const f=(v,n=2)=>Number(v).toFixed(n);
const purple='660874',teal='167C80',warm='F5F1EA',dark='28212C',gold='D7B16A';

function start(title,route) {
  const d=new Deck({title,author:'tsinghua-student-ppt · 原创教学模拟',subject:route});
  d.route=route;d.story=[];return d;
}
function txt(d,s,t,x,y,w,h,size=22,color=C.ink,bold=false,opts={}) {d.text(s,t,x,y,w,h,{size,color,bold,...opts});}
function line(d,s,x,y,w,color=C.line,width=1){d.line(s,x,y,x+w,y,{color,width});}
function page(d,title,{bg='FFFFFF',heading=true,color=purple,size=29}={}) {
  const s=d.blankSlide({title,background:bg});
  if(heading)txt(d,s,title,.5,.42,12.32,.65,size,color,true);
  txt(d,s,`${String(d.records.length).padStart(2,'0')}  /  教学模拟`,11.28,7.17,1.55,.18,9,bg===dark?'CCC2CE':C.muted,false,{align:'right'});
  return s;
}
function foot(d,s,text,color=C.muted){txt(d,s,text,.5,7.12,10.6,.25,9,color);}
function note(d,s,{task,source,pattern='自由组织',seconds=35,oral}) {
  d.notes(s,[`建议 ${seconds} 秒；未经真人计时。`,oral],[source,'原创模拟材料；不代表真实学校、企业、学生或实测成果。']);
  d.story.push({page:d.records.length,title:d.records.at(-1).title,task,source,pattern,seconds,oral});
}
function photo(d,s,n,x,y,w,h,opts={}){d.image(s,scene(n),x,y,w,h,{fit:'crop',alt:'AI生成的教学情境图，不是真实活动照片',...opts});}
function emblem(d,s,x,y,size=.7) {
  const file=path.join(ROOT,'local/brand/tsinghua-emblem.jpg');
  if(!fs.existsSync(file))throw new Error('Run fetch_brand.py --out local/brand first');
  const dim=imageDimensions(file);
  d.image(s,file,x,y,size,size,{region:{left:410/dim.width,top:20/dim.height,width:550/dim.width,height:550/dim.height},alt:'清华大学官方校徽，来源见品牌说明'});
}
function curve(d,s,series,x,y,w,h,{max=85,min=20,unit='板温 / °C',step=12,colors=[purple,teal,'C08A38'],legend=true}={}) {
  d.chart(s,d.pptx.ChartType.line,series,x,y,w,h,{catAxisLabelFrequency:String(step),catAxisLabelRotate:0,catAxisLabelFontSize:11,valAxisLabelFontSize:12,
    valAxisMinVal:min,valAxisMaxVal:max,lineDataSymbol:'none',showLegend:legend,legendFontSize:12,chartColors:colors,
    showCatName:false,showValue:false,lineSize:2.2});
  txt(d,s,unit,x+.12,y-.13,3,.24,11,C.muted);
  txt(d,s,'时间 / s',x+w-1.3,y+h-.08,1.1,.22,11,C.muted);
}
const series=(name,rows,key='plate_C')=>({name,labels:rows.map(r=>String(r.t_s)),values:rows.map(r=>r[key])});
function metric(d,s,value,label,x,y,w=2.7,color=purple){txt(d,s,value,x,y,w,.72,40,color,true);txt(d,s,label,x,y+.82,w,.55,16,C.muted);}
function doc(d,s,route,name,x,y,w,h,opts={}){d.image(s,path.join(BASE,route,name),x,y,w,h,{alt:'输入材料的原始页面',...opts});}
async function finish(d,stem){
  const folder=path.join(ROOT,'local/v1.1',d.route);fs.mkdirSync(folder,{recursive:true});
  await d.save(path.join(folder,stem+'.pptx'));
  fs.writeFileSync(path.join(BASE,d.route,'storyboard.json'),JSON.stringify(d.story,null,2));
  fs.writeFileSync(path.join(BASE,d.route,'storyboard.md'),'# 页面叙事与材料用途\n\n'+d.story.map(p=>`## ${p.page}. ${p.title}\n\n- 本页任务：${p.task}\n- 使用材料：${p.source}\n- 设计依据：${p.pattern}\n- 建议用时：${p.seconds} 秒\n- 口头补充：${p.oral}\n`).join('\n'));
  console.log(`${d.route}: ${d.records.length} slides → ${folder}`);
}

async function professional() {
  const route='professional',r=read(route,'results.json'),d=start('把温度稳在目标附近',route);
  const names=['开关控制','普通PI','抗饱和PI'];
  const base=names.map(n=>series(n,r.methods[n].trace.filter(v=>v.t_s<=360)));
  let s=page(d,'把温度稳在目标附近',{heading:false});
  d.rect(s,0,0,4.35,7.5,purple);txt(d,s,'受限功率下\n的温度控制',.6,1.2,3.2,1.8,38,'FFFFFF',true);
  txt(d,s,'控制课程项目\n两节点热模型 · 数值实验',.65,5.6,3.05,.9,17,'EADDEC');
  emblem(d,s,11.68,.45,.85);txt(d,s,'把温度稳在\n目标附近',4.95,1.18,7.3,1.65,38,purple,true);
  curve(d,s,[base[1],base[2]],4.9,3.35,7.75,2.95,{max:85,min:20,step:12,colors:['B9ABB9',teal]});
  foot(d,s,'数据可由 simulate.py 重现；未进行硬件实验。','CDB4D4');
  note(d,s,{task:'提出项目问题，并用真实计算曲线引入方法差异',source:'results.json / methods',pattern:'P01 的模型问题导入；封面另行组织',seconds:25,oral:'我们研究的是一个很具体的问题：加热器的功率有限，温度传感器又有延迟，普通 PI 在这种条件下会发生什么？这份汇报只讨论给定模型的数值结果。'});

  s=page(d,'关掉加热，温度为什么还在上升？');
  curve(d,s,[base[0]],.55,1.65,8.05,4.7,{max:70,min:20,step:12,colors:['C08A38'],legend:false});
  d.ellipse(s,2.78,2.29,.11,.11,teal);d.line(s,2.83,2.4,3.4,3.12,{color:teal});
  txt(d,s,'88.8 s 关断 · 63.77 °C',3.45,3.05,4.55,.35,16,teal,true);
  txt(d,s,'102.0 s 达峰值 · 65.96 °C',3.45,3.53,4.55,.35,16,'A66F22',true);
  txt(d,s,'关断后仍继续升温',3.45,4.12,4.55,.4,21,purple,true);
  metric(d,s,`+${f(r.methods[names[0]].metrics.overshoot_C,2)} °C`,'开关控制的最大超调',9.15,1.65,3.5,'B07929');
  txt(d,s,'热量仍在传递',9.15,3.44,3.5,.5,25,purple,true);
  txt(d,s,'加热器 → 薄板\n薄板 → 传感器',9.15,4.14,3.5,1,22);
  txt(d,s,'控制器看到的温度，\n落后于薄板温度。',9.15,5.5,3.5,.8,19,C.muted);
  foot(d,s,'基准参数：目标 60 °C，功率上限 80 W，传感器时间常数 8 s；0–360 s。');
  note(d,s,{task:'将曲线现象解释为具体的热惯性与测量滞后问题',source:'trace-1.csv；report.pdf 第1页',pattern:'P03 的现象定位，省去不适用的照片槽',seconds:40,oral:'停止通电不等于热流立即停止。加热器中储存的热量继续流向薄板，同时传感器还没有完全跟上温度变化，因此仅根据当前测量值切换功率会产生振荡。'});

  s=page(d,'用两个热容，把热流与测量延迟分开');
  d.rect(s,.7,1.8,3.1,1.4,'F2E6F3');txt(d,s,'加热器',.95,2.02,2.6,.45,27,purple,true);txt(d,s,'Cₕ = 40 J/K',.95,2.6,2.6,.35,19);
  d.rect(s,5.05,1.8,3.1,1.4,'E4F1EF');txt(d,s,'薄板',5.3,2.02,2.6,.45,27,teal,true);txt(d,s,'Cₚ = 100 J/K',5.3,2.6,2.6,.35,19);
  d.line(s,3.82,2.5,5,2.5,{arrow:true});txt(d,s,'k = 3 W/K',3.77,1.82,1.35,.38,14,C.muted);
  d.line(s,8.18,2.5,9.18,2.5,{arrow:true,color:teal});d.ellipse(s,9.3,1.79,2.68,1.45,'F4F0E8');txt(d,s,'传感器\nτ = 8 s',9.72,2.08,1.85,.8,21,'775725',true,{align:'center'});
  txt(d,s,'P ≤ 80 W',.75,1.25,2.5,.35,18,purple,true);
  d.line(s,2.25,3.23,2.25,4.04,{arrow:true,color:C.gray});d.line(s,6.6,3.23,6.6,4.04,{arrow:true,color:C.gray});
  txt(d,s,'对环境散热  hₕ = 0.15 W/K',.7,4.15,4,.4,17,C.muted);txt(d,s,'hₚ = 0.30 W/K',5.05,4.15,3.5,.4,17,C.muted);
  line(d,s,.65,4.9,12);txt(d,s,'Cₕ dTₕ/dt = P − k(Tₕ−Tₚ) − hₕ(Tₕ−Tₐ)',.8,5.22,11.6,.45,23);
  txt(d,s,'Cₚ dTₚ/dt = k(Tₕ−Tₚ) − hₚ(Tₚ−Tₐ)',.8,5.85,11.6,.45,23);
  foot(d,s,'Tₐ = 25 °C；τ dTₘ/dt = Tₚ−Tₘ。参数为课程模型设定，未经实物辨识。');
  note(d,s,{task:'给出可复算的模型结构与主要假设',source:'simulate.py / PARAMS 与状态更新；report.pdf',pattern:'P01 机制图，按两节点模型重排',seconds:45,oral:'我们把加热器和薄板分成两个热容。两者之间通过热导连接，各自向环境散热。传感器单独采用一阶滞后模型。这里的参数是人为设定的课程模型，不能当成某块真实加热板的参数。'});

  s=page(d,'功率触顶时，先暂停继续推高积分');
  txt(d,s,'普通 PI',.7,1.6,3,.5,28,purple,true);txt(d,s,'I ← I + e·Δt\nu = Kₚe + KᵢI\nP = 限幅(u, 0, 80 W)',.7,2.4,5.1,2.2,25);
  d.rect(s,6.5,1.5,6.1,4.85,'EDF4F2');txt(d,s,'条件积分',6.85,1.83,5.35,.5,28,teal,true);
  txt(d,s,'输出已超过上限，误差仍为正？\n或低于下限，误差仍为负？',6.85,2.65,5.25,1.1,22);
  txt(d,s,'是 → 保持积分\n否 → 正常更新',6.85,4.28,4.9,1.1,25,teal,true);
  txt(d,s,'两种 PI 使用相同增益',.7,5.38,5.2,.45,22,purple,true);txt(d,s,'Kₚ = 6 W/K   Kᵢ = 0.08 W/(K·s)',.7,6.02,5.4,.5,18);
  foot(d,s,'这是本项目选择的一种抗积分饱和实现；没有比较全部抗饱和策略。');
  note(d,s,{task:'让听众理解唯一的算法改动及其触发条件',source:'simulate.py / candidate、blocked 与积分更新',pattern:'机制对照；两列用于同一算法中的差异',seconds:45,oral:'本次只改一处：积分候选值会把控制量继续推向饱和方向时，保持原积分。误差有助于离开饱和区时，允许积分更新。两种 PI 的比例和积分增益完全相同。'});

  s=page(d,'相同设定下，超调从 18.41 °C 降到 1.89 °C');
  curve(d,s,base,.5,1.55,8.4,4.9,{step:12,colors:['C08A38','AE83B5',teal]});
  txt(d,s,'0–360 s 指标',9.2,1.7,3.5,.45,23,purple,true);
  const rows=[['控制器','超调 / °C','稳定时间\n保持±1 °C'],...names.map(n=>[n,f(r.methods[n].metrics.overshoot_C,2),r.methods[n].metrics.settling_s===null?'未稳定':f(r.methods[n].metrics.settling_s,1)+' s'])];
  d.table(s,rows,9.15,2.52,3.65,2.5,{fontSize:13,colW:[1.35,1.0,1.3],rowH:.5,margin:5,bold:false});
  txt(d,s,'抗饱和 PI\n稳态段 RMSE 0.033 °C',9.2,5.38,3.6,.9,21,teal,true);
  foot(d,s,'统一初温 25 °C、目标 60 °C、功率上限 80 W、步长 0.2 s；RMSE 窗口为 240–360 s。');
  note(d,s,{task:'用共享条件和精确指标证明改动在给定模型中的效果',source:'results.json / methods 与 metric_definitions',pattern:'P02；曲线主视图与简表共享控制器标识',seconds:50,oral:'普通 PI 在启动阶段积累了较大的积分项。抗饱和 PI 的最大超调约为一摄氏度九，首次最终进入正负一度区间约为一百二十六秒。开关和普通 PI 在本页的三百六十秒观察窗口内没有稳定在该区间。'});

  s=page(d,'少积累启动阶段的积分，功率更早退出上限');
  const piRows=r.methods['普通PI'].trace.filter(v=>v.t_s<=240),awRows=r.methods['抗饱和PI'].trace.filter(v=>v.t_s<=240);
  curve(d,s,[series('普通PI',piRows,'integral_Ks'),series('抗饱和PI',awRows,'integral_Ks')],.55,1.7,6.0,3.85,{min:0,max:2400,unit:'积分 I / K·s',step:12,colors:['AE83B5',teal]});
  curve(d,s,[series('普通PI',piRows,'power_W'),series('抗饱和PI',awRows,'power_W')],6.9,1.7,5.9,3.85,{min:0,max:85,unit:'加热功率 / W',step:12,colors:['AE83B5',teal]});
  line(d,s,.65,6.05,12);txt(d,s,'早期少积累一段积分，减少接近目标时仍持续加热的时间。',.75,6.37,11.7,.45,24,purple,true);
  foot(d,s,'图中积分与功率均为模型内部状态；没有额外修改增益。');
  note(d,s,{task:'以内部状态解释性能变化，而非只报告更好的结果',source:'trace-2.csv、trace-3.csv / integral_Ks、power_W',pattern:'两幅原生曲线联读',seconds:40,oral:'左边是积分状态，右边是执行功率。普通 PI 在高误差阶段仍继续积分，因此到达目标附近时还需要消除这段积累。条件积分让启动阶段的积分增长受限，功率得以较早退出上限。'});

  s=page(d,'环境降温后，积分继续补偿新的散热');
  const pert=names.slice(1).map(n=>series(n,r.disturbance[n].trace.filter(v=>v.t_s>=300)));
  curve(d,s,pert,.55,1.65,8.6,4.85,{min:55,max:65,step:12,colors:['AE83B5',teal]});
  txt(d,s,'360 s',9.55,1.65,3,.6,36,purple,true);txt(d,s,'环境温度\n25 → 15 °C',9.55,2.5,3,.95,25);
  txt(d,s,'目标仍为 60 °C',9.55,4.16,3.2,.5,21,teal,true);txt(d,s,'抗饱和控制保留\n稳态误差修正能力。',9.55,5.0,3.15,.9,20);
  foot(d,s,'扰动试验只改变环境温度；给定参数下的恢复结果，不等同于鲁棒性证明。');
  note(d,s,{task:'检查在环境变化后是否仍能修正误差',source:'results.json / disturbance',pattern:'时间事件与响应曲线组合',seconds:35,oral:'环境温度在三百六十秒下降十度，散热随之增加。抗饱和并不意味着永久关闭积分，在没有继续推向饱和的情况下它仍然更新。图上展示的是这一组扰动的恢复过程。'});

  s=page(d,'传感器延迟变长，超调仍会明显增大');
  txt(d,s,'抗饱和 PI 的最大超调 / °C',.65,1.45,8,.45,23,teal,true);
  const cellX=[3.25,5.65,8.05],cellY=[2.6,3.7,4.8];
  ['τ = 2 s','τ = 8 s','τ = 16 s'].forEach((v,i)=>txt(d,s,v,cellX[i],2.02,2.15,.35,20,C.muted,false,{align:'center'}));
  [2,3,4].forEach((k,j)=>{txt(d,s,`k = ${k} W/K`,.7,cellY[j]+.3,2.25,.4,21);
    [2,8,16].forEach((tau,i)=>{const v=r.sensitivity.find(v=>v.conductance_W_K===k&&v.sensor_tau_s===tau).overshoot_C;
      const color=v>5?'B98543':v>2?'D6B183':'E5EFEB';d.rect(s,cellX[i],cellY[j],2.15,.85,color);txt(d,s,f(v,2),cellX[i],cellY[j]+.2,2.15,.45,25,v>5?'FFFFFF':dark,true,{align:'center'});});});
  txt(d,s,'9 组',10.55,2.67,2.25,.6,34,purple,true);txt(d,s,'参数组合\n局部敏感性检查',10.55,3.52,2.3,1,19);
  txt(d,s,'本次结论依赖热导与延迟设定，不能据此声称“各种工况都有效”。',.72,6.28,11.95,.5,23,purple,true);
  foot(d,s,'仅扫描 k∈{2,3,4} W/K、τ∈{2,8,16} s；其他参数保持基准值。');
  note(d,s,{task:'主动检验结果对参数选择的依赖',source:'results.json / sensitivity',pattern:'原生热图表格；按共同维度比较九组数据',seconds:40,oral:'我们只做了一个有限的参数扫描。延迟变长后，抗饱和 PI 的超调也会增加。这提醒我们，处理积分饱和并没有消除测量延迟，下一步需要重新考虑传感器和增益选择。'});

  s=page(d,'只有 20 W 时，80 °C 目标本身不可达');
  curve(d,s,[series('抗饱和PI',r.power_limit.trace)],.55,1.65,8.4,4.8,{min:20,max:85,step:30,colors:[teal],legend:false});
  metric(d,s,f(r.power_limit.equilibrium_C,1)+' °C','热平衡决定的温度上限',9.3,1.8,3.5);
  txt(d,s,'目标需约 '+f(r.power_limit.required_power_W,1)+' W',9.3,3.9,3.5,.55,24,purple,true);
  txt(d,s,'控制算法不能补足\n缺少的加热能力。',9.3,4.9,3.4,.9,22);
  foot(d,s,'常功率热平衡：P = [hₚ+hₕ(1+hₚ/k)](Tₚ−Tₐ)；参数不变，功率上限改为 20 W。');
  note(d,s,{task:'给出明确失败边界及其物理解释',source:'results.json / power_limit；simulate.py / effective_loss',pattern:'P03 边界展示，曲线与热平衡结果相互验证',seconds:40,oral:'这是一个无论如何调控制器也不能解决的条件。按当前散热模型，维持八十度需要约二十五点六瓦，而电源只有二十瓦。数值曲线逼近六十八度，与热平衡计算一致。'});

  s=page(d,'模型里站得住，下一步到实物上检验',{bg:dark,color:'FFFFFF'});
  txt(d,s,'1.89 °C',.7,1.85,5,.9,48,gold,true);txt(d,s,'基准工况最大超调',.75,2.95,5,.5,23,'DDD4E0');
  txt(d,s,'125.6 s',.7,4.05,5,.9,48,gold,true);txt(d,s,'进入并保持在目标 ±1 °C',.75,5.15,5.5,.5,23,'DDD4E0');
  d.line(s,6.5,1.72,6.5,6.3,{color:'66566D'});
  txt(d,s,'已经回答',7.05,1.85,5,.4,21,gold,true);txt(d,s,'限制积分积累，能降低这组模型\n在启动阶段的超调。',7.05,2.5,5.5,1.05,25,'FFFFFF');
  txt(d,s,'还要回答',7.05,4.08,5,.4,21,gold,true);txt(d,s,'实际热容、散热与传感器延迟是多少？\n硬件测量能否复现这一变化？',7.05,4.73,5.5,1.12,23,'FFFFFF');
  foot(d,s,'代码、输入参数、完整时序数据与指标口径随项目公开。','BDB2C3');
  note(d,s,{task:'以有边界的发现收束并提出能检验结论的后续工作',source:'results.json；lab-notes.md',pattern:'结果与待验证问题分区，结束页独立设计',seconds:30,oral:'本次工作完成了模型、控制实现和几组数值检查。最明确的发现是：在基准参数下，限制启动阶段的积分积累能明显降低超调。但模型参数尚未辨识，下一步首先应测量实物的升温和冷却曲线，再谈硬件上的控制效果。'});
  await finish(d,'把温度稳在目标附近_数值实验');
}

async function social() {
  const route='social-practice',r=read(route,'facts.json'),d=start('工位里的学问',route);let s;
  s=page(d,'工位里的学问',{heading:false});photo(d,s,'floor',4.35,0,8.98,7.5,{focusX:.68});
  d.rect(s,0,0,4.45,7.5,purple);txt(d,s,'工位里的\n学问',.6,1.4,3.35,2,43,'FFFFFF',true);
  txt(d,s,'从动作顺序，\n追问判断依据',.65,4.26,3.2,1.0,22,'E9DDED');
  txt(d,s,'“寻工”社会实践支队\n制造企业工艺经验与新员工训练\n苏州 · 无锡',.65,5.67,3.25,1.2,15,'F1E7F3');
  d.rect(s,11.8,.35,1.08,1.08,'FFFFFF');emblem(d,s,11.96,.51,.76);
  foot(d,s,'原创模拟社会实践；人物、访谈和数字均为虚构，照片为 AI 情境图。','EFE8F0');
  note(d,s,{task:'明确实践主题和现场感，不以活动清单开场',source:'facts.json / team；photo-index.json',pattern:'P04 的主图和现场进入方式，封面重新构图',seconds:20,oral:'这是一份模拟社会实践汇报。我们把主题放在制造企业的新员工训练：一名有经验的工人，究竟怎样把自己的经验交给下一位同事？'});

  s=page(d,'出发时，我们想问“新设备需要什么新技能？”',{bg:warm});
  doc(d,s,route,'report-01.png',.55,1.5,4.1,3.8);
  txt(d,s,'“设备更新之后，\n新员工需要补哪些知识？”',.65,5.58,4.0,.95,20,purple,true);
  txt(d,s,'行前的提问',5.15,1.7,6.8,.4,20,C.muted);txt(d,s,'设备换了，\n人要学会什么？',5.15,2.35,7.2,1.6,36,purple,true);
  txt(d,s,'记录设备型号与岗位变化\n了解企业现有培训方式\n寻找可以带回课堂的任务',5.2,4.62,6.9,1.55,23);
  foot(d,s,'左：原始调研报告第 1 页。此时的提问重点仍是设备与技能需求。');
  note(d,s,{task:'保留行动前的真实问题，为后文认识变化设置起点',source:'report.pdf 第1页；facts.json / initial_view',pattern:'原始工作物与问题文字并置',seconds:30,oral:'行前，我们首先想到的是自动化设备带来的技能变化。最初的问题主要围绕设备、岗位和培训形式。到了现场之后，我们发现仅问这些，还不足以理解师傅是怎样教会新同事的。'});

  s=page(d,'6 天，沿着工位与培训课堂交叉追问');
  photo(d,s,'floor',.5,1.5,7.4,3.8);photo(d,s,'discussion',8.15,1.5,4.7,3.8);
  d.mask(s,.5,4.52,7.4,.78,{transparency:22});txt(d,s,'3 家制造企业 · 4 条产线',.75,4.72,6.8,.4,24,'FFFFFF',true);
  d.mask(s,8.15,4.52,4.7,.78,{transparency:22});txt(d,s,'1 家培训中心',8.4,4.72,4.05,.4,24,'FFFFFF',true);
  metric(d,s,'8 场','访谈',.7,5.62,2.1);metric(d,s,'14 人','受访者',3.1,5.62,2.1);txt(d,s,'6 名操作人员\n4 名工艺工程师\n2 名管理人员\n2 名培训教师',5.5,5.66,2.5,1.24,14,C.muted);
  txt(d,s,'同一个问题，\n听岗位双方怎么解释。',8.35,5.77,4.3,1.05,25,teal,true);
  foot(d,s,'接触范围来自模拟访谈记录；情境图不对应真实受访者。');
  note(d,s,{task:'说明调研覆盖与交叉核对方式，避免数量被当成有效性本身',source:'facts.json / fieldwork；interviews.md',pattern:'P04，双场景主图与角色范围',seconds:30,oral:'团队在六天内接触了三家制造企业和一家培训中心。八场访谈一共涉及十四人。我们让同一个问题分别经过操作人员、工程师和培训教师的解释，再核对其中一致和不一致的部分。'});

  s=page(d,'第二天，一次“停下来再检查”改了我们的问法',{heading:false,bg:dark});
  photo(d,s,'factory',0,0,8.45,7.5,{focusX:.42});d.mask(s,0,5.37,8.45,2.13,{transparency:20});
  txt(d,s,'第二天，一次“停下来再检查”\n改了我们的问法',.55,5.68,7.35,1.2,30,'FFFFFF',true);
  txt(d,s,'“顺序可以写下来，\n什么时候该再查一次，\n要让新同事看到。”',9.0,1.38,3.8,2.55,27,'FFFFFF',true);
  txt(d,s,'甲厂工艺师 · 模拟访谈',9.0,4.18,3.8,.45,15,'CDBFD3');
  txt(d,s,'我们开始追问：\n看到什么信号？\n何时暂停？\n为什么复查？',9.0,5.0,3.8,1.63,21,gold);
  foot(d,s,'AI 情境图；引语为原创模拟访谈。','D3C6D8');
  note(d,s,{task:'用一个具体现场转折推动叙事，而非抽象宣称认知升级',source:'interviews.md / 甲厂；facts.json / turning_point',pattern:'P05 原话与调查发现，放大现场图',seconds:40,oral:'第二天，工艺师几次停下动作，让我们先看定位面，再判断是否需要清理。我们能记下操作顺序，却说不清他为什么在这个时候停下。从那天起，访谈表里多了观察信号、暂停条件和复查依据。'});

  s=page(d,'都在教“判断”，三个工位各有办法');
  const rows=[['','甲厂 · 精密加工','乙厂 · 部件装配','丙厂 · 小批量工装'],
    ['难点','判断定位面是否需要重清','发现轻微装配干涉','应对频繁换型'],
    ['怎样教','跟随师傅观察、口头解释','操作卡与典型错误视频','围绕任务带练、事后复盘'],
    ['留下什么','顺序写在工艺单上\n异常判断多为口述','保留正确与错误动作\n供新手反复辨认','保留任务条件\n以及修改原因']];
  d.table(s,rows,.55,1.5,12.25,3.5,{fontSize:18,colW:[1.35,3.63,3.63,3.64],rowH:[.7,.8,.85,1.15],margin:10});
  txt(d,s,'相同的追问',.7,5.45,3,.4,20,C.muted);txt(d,s,'动作是什么 → 根据什么判断 → 条件变了怎么办',.7,6.02,11.8,.55,27,purple,true);
  foot(d,s,'三个案例的共同点不代表行业占比；比较依据为模拟访谈与案例卡。');
  note(d,s,{task:'将不同现场放在共同维度下比较，形成有边界的发现',source:'facts.json / cases；case-card-1..3.pdf',pattern:'按共同问题组织原生表格',seconds:40,oral:'三个案例都需要动作之外的判断，但传授经验的方式不同。甲厂更多依靠跟随观察，乙厂保留了错误动作，丙厂强调任务条件。这是三个案例的比较，不能推断哪一种方式在整个行业占多少。'});

  s=page(d,'我们把一项操作，拆成三个能追问的部分',{bg:warm});
  const xs=[.65,4.85,9.05],heads=['动作','判断','条件'],subs=['具体做了什么','凭什么继续或暂停','什么变化会让办法失效'];
  for(let i=0;i<3;i++){txt(d,s,heads[i],xs[i],1.7,3.5,.7,36,i===1?teal:purple,true);txt(d,s,subs[i],xs[i],2.55,3.6,.75,21);line(d,s,xs[i],3.5,3.5,i===1?teal:purple,2);}
  txt(d,s,'清理定位面\n装入工件\n开始试切',.65,4.02,3.5,1.7,25);
  txt(d,s,'接触面是否有异物？\n定位是否稳定？\n是否需要重新复查？',4.85,4.02,3.6,1.7,23,teal,true);
  txt(d,s,'更换材料\n调整尺寸\n夹具状态改变',9.05,4.02,3.5,1.7,25);
  txt(d,s,'把“会做”的过程留下，也把“为什么这样做”留下。',.7,6.36,12,.5,26,purple,true);
  foot(d,s,'来自 skill-map.md 的原始任务拆解；属于调研整理框架，尚未验证教学效果。');
  note(d,s,{task:'把调查所得组织为可使用的任务拆解框架',source:'skill-map.md；case-card-1.pdf',pattern:'原生关系组织；三列分别承担不同语义',seconds:35,oral:'整理材料时，我们把一项操作分成动作、判断和条件三部分。这样记录的目的，是让读者知道做什么，也能知道什么时候不能机械照做。这里展示的是整理方法，尚不能据此声称培训效果提高了。'});

  s=page(d,'“材料里有步骤了，还需要把判断的条件写出来。”',{size:27});
  doc(d,s,route,'case-card-1.png',.55,1.4,4.0,5.45);d.highlight(s,1.0,3.86,3.1,1.05,{color:gold,width:2});
  txt(d,s,'培训教师的反馈',5.05,1.6,7,.4,19,C.muted);txt(d,s,'三张案例卡，\n补上了三类信息',5.05,2.23,7.1,1.25,33,purple,true);
  const items=[['观察信号','可见残留、贴合与支承状态'],['暂停条件','异物、贴合不稳或定位异常时暂停'],['复查动作','清理并重新定位，由工艺师复核，\n记录处理原因']];
  items.forEach((a,i)=>{const y=3.78+i*.92;txt(d,s,a[0],5.1,y,1.9,.4,23,teal,true);txt(d,s,a[1],7.18,y,5.35,.79,20);line(d,s,5.1,y+.76,7.35);});
  foot(d,s,'左：实际输入的修订后案例卡。卡片尚未用于企业正式培训；反馈为原创模拟。');
  note(d,s,{task:'展示反馈如何改变真实工作物，明确成果成熟程度',source:'case-card-1.pdf；facts.json / feedback',pattern:'P06 的工作物展示 + 原图局部强调',seconds:35,oral:'教师指出，原来的整理容易停留在步骤清单。我们据此修订了三张案例卡，加入观察信号、暂停条件和复查动作。这一轮完成的是材料修订，还没有企业正式培训的使用结果。'});

  s=page(d,'带回来的，既有记录，也有可以继续修改的材料',{bg:dark,color:'FFFFFF'});
  doc(d,s,route,'report-01.png',.6,1.6,3.05,4.42);doc(d,s,route,'case-card-2.png',3.85,1.6,3.05,4.42);
  txt(d,s,'专题报告 1 份',.7,6.2,3.2,.45,23,'FFFFFF',true);txt(d,s,'案例卡 3 张',3.95,6.2,3.2,.45,23,'FFFFFF',true);
  photo(d,s,'discussion',7.4,1.6,5.35,2.8);txt(d,s,'1 场校内分享 · 32 人参加',7.42,4.62,5.33,.6,25,gold,true);
  txt(d,s,'8 份访谈摘录\n1 份技能关系整理',7.42,5.58,5.33,.95,23,'FFFFFF');
  foot(d,s,'工作物均在模拟材料目录中；“形成材料”与“产生培训效果”分别记录。','CDBFD3');
  note(d,s,{task:'用原始成果页面证明交付内容，避免把统计数字放大为实际影响',source:'report.pdf；case-card-1..3.pdf；interviews.md；attendance.csv',pattern:'P06 工作物拼合，保留原始文档外观',seconds:30,oral:'最终交付包括一份专题报告、八份访谈摘录、三张案例卡和一份技能关系整理。回校后开展了一次三十二人参加的分享。这里可以确认材料和活动已完成，但没有企业培训效果的数据。'});

  s=page(d,'复盘时，我们终于能把彼此的问题接起来',{heading:false,bg:warm});
  photo(d,s,'discussion',0,0,7.25,7.5,{focusX:.57});d.mask(s,0,5.75,7.25,1.75,{transparency:24});txt(d,s,'4 次晚间复盘\n把第二天的问题问得更具体',.5,6.03,6.2,1.0,27,'FFFFFF',true);
  txt(d,s,'机械队员',7.8,.85,4.7,.55,29,purple,true);txt(d,s,'从记设备参数，\n到沿一次异常追问判断。',7.8,1.69,4.8,1.18,26);
  txt(d,s,'教育方向队员',7.8,3.4,4.8,.55,29,teal,true);txt(d,s,'从讨论课程形式，\n到拆出可观察的任务。',7.8,4.25,4.8,1.18,26);
  txt(d,s,'专业背景不同，\n让同一个工位的问题更完整。',7.8,6.0,4.8,.9,21,C.muted);
  foot(d,s,'角色变化来自模拟复盘记录；AI 情境图。','FFFFFF');
  note(d,s,{task:'通过具体提问变化表现团队成长与跨专业协作',source:'evening-notes.md；facts.json / growth',pattern:'P07 的成长叙事，人物岗位替代抽象标签',seconds:35,oral:'机械方向的队员会追问工艺为什么这样安排，教育方向的队员会继续追问怎样让新手观察到这个判断。四次复盘把这两类问题接了起来。这种提问变化，是这次实践带给团队的收获。'});

  s=page(d,'下一步，让案例卡走到一次真正的试讲里');
  doc(d,s,route,'case-card-3.png',.55,1.5,3.25,4.85);
  const ys=[1.65,3.25,4.85],steps=['先核对','再试讲','带回课程'],body=['与培训教师逐项检查判断依据','在获得同意后安排小规模使用','把任务拆解用于课程项目复盘'];
  steps.forEach((v,i)=>{txt(d,s,String(i+1).padStart(2,'0'),4.45,ys[i],.8,.6,31,gold,true);txt(d,s,v,5.5,ys[i],5,.5,27,purple,true);txt(d,s,body[i],5.5,ys[i]+.65,6.8,.6,23);if(i<2)line(d,s,5.5,ys[i]+1.24,6.5);});
  foot(d,s,'上述为后续计划，尚未完成；使用效果需要新的观察记录支持。');
  note(d,s,{task:'用可执行的下一步回应尚未验证的成果价值',source:'facts.json / next_steps',pattern:'工作物作为计划对象，步骤按依赖顺序排列',seconds:25,oral:'我们不会直接把案例卡叫作成熟教材。下一步先请教师核对判断依据，再安排一次小规模试讲，记录新手在哪一步遇到困难，并把同样的方法带回课程项目。'});

  s=page(d,'把工位里的问题，带回课堂',{heading:false,bg:purple});
  txt(d,s,'把工位里的问题，\n带回课堂',.8,1.23,11.75,1.7,46,'FFFFFF',true);
  txt(d,s,'记下一个动作，也追问一次判断。\n理解一项技术，也理解把它教给别人的人。',.85,4.02,11.65,1.5,29,'EADDEE');
  txt(d,s,'“寻工”社会实践支队',.85,6.4,9,.4,18,'DDC9E4');
  foot(d,s,'原创模拟社会实践；本示例不代表真实支队活动。','DDC9E4');
  note(d,s,{task:'以具体调查动作形成有温度的结尾，回扣实践主题',source:'report.pdf 总结；evening-notes.md',pattern:'独立文字收束页，允许有来源支撑的抒情',seconds:20,oral:'这次实践让我们更愿意在一个动作面前多问一句为什么。我们希望带回课堂的，既是工位里的具体问题，也是认真理解一位师傅如何判断、如何教人的耐心。'});
  await finish(d,'工位里的学问_模拟社会实践');
}

async function personal() {
  const route='personal',r=read(route,'facts.json'),d=start('从第一张照片开始',route);let s;
  s=page(d,'从第一张照片开始',{heading:false});
  photo(d,s,'workbench',6.25,0,7.08,7.5,{focusX:.42});emblem(d,s,.55,.5,.88);
  txt(d,s,'从第一张\n照片开始',.65,2.02,5.2,1.72,44,purple,true);
  txt(d,s,'林予安',.7,4.43,4.9,.6,30,purple,true);txt(d,s,'机械工程专业本科三年级\n综合优秀奖学金答辩 · 模拟评选',.7,5.3,5.05,1.05,19);
  foot(d,s,'虚构人物与经历；AI 情境图不是本人照片。');
  note(d,s,{task:'以项目与服务中的共同问题建立个人叙事，而非罗列品质标签',source:'facts.json；report.pdf',pattern:'P07 的经历入口，封面不使用虚构肖像',seconds:20,oral:'我叫林予安。这份模拟答辩从一张标定照片开始：为了让它可靠，我改了三版支架；为了让新同学也能拍好它，我又把过程写成三张操作卡。'});

  s=page(d,'把课上学过的，放到一个能反复检查的项目里');
  metric(d,s,'3.71 → 3.82','两学年 GPA / 4.00',.7,1.55,6.4);metric(d,s,'92','已修学分',9.3,1.55,3.2);
  line(d,s,.7,3.25,11.95);txt(d,s,'课程项目：低成本视觉标定台',.7,3.67,11.7,.6,29,purple,true);
  d.rect(s,.9,6.18,5.05,.18,'B8ACBC');d.rect(s,1.65,4.8,.22,1.38,purple);d.rect(s,1.65,4.8,1.55,.22,purple);d.rect(s,2.75,5.04,1.1,.55,'746C79');txt(d,s,'相机',2.93,5.17,.8,.25,14,'FFFFFF');d.line(s,3.3,5.63,3.3,5.98,{color:teal,arrow:true});d.rect(s,2.55,6.0,1.45,.16,'A5CFC8');txt(d,s,'标定目标',4.16,5.65,1.55,.35,17,teal);txt(d,s,'原生结构示意',.9,6.55,4,.25,11,C.muted);txt(d,s,'我负责',6.85,4.63,4.9,.4,21,teal,true);
  txt(d,s,'相机支架 · 装配方案\n标定操作流程',6.85,5.33,5.4,1.1,27);
  foot(d,s,'模拟履历；绩点按材料原口径展示，不虚构排名。结构图为原生示意。');
  note(d,s,{task:'简明交代学习表现与项目入口，马上聚焦本人贡献',source:'facts.json / academic、project.own_role',pattern:'资格信息与作品入口组合',seconds:30,oral:'我的学习成绩从第一学年的三点七一提升到第二学年的三点八二。比数字更想展开的是这个课程项目。我负责机械支架、装配方案和操作流程，队友负责检测程序与数据界面。'});

  s=page(d,'第一次装好了，第二次为什么又偏了？',{bg:warm});
  // Native sketch of the actual mechanical issue, not an invented photograph.
  d.rect(s,1.0,5.0,6.1,.32,'B7A9BB');d.rect(s,2.2,2.4,.45,2.6,purple);d.rect(s,2.2,2.4,3.8,.37,purple);d.rect(s,5.35,2.8,1.5,.8,'6A6470');
  txt(d,s,'相机',5.58,2.98,1.05,.35,18,'FFFFFF',true);d.line(s,6.05,3.62,6.05,4.75,{color:teal,arrow:true});d.rect(s,5.35,4.65,1.45,.35,'C4DED9');
  d.ellipse(s,2.16,4.7,.54,.54,gold);txt(d,s,'单点夹紧',.65,5.7,3.2,.5,23,purple,true);d.line(s,2.4,5.58,2.4,5.22,{arrow:true});
  txt(d,s,'重复拆装后，\n相机方向容易变化。',8.1,1.75,4.5,1.45,32,purple,true);
  txt(d,s,'问题发生在装配环节，\n不能全交给软件“修回来”。',8.1,4.1,4.55,1.18,25);
  txt(d,s,'于是，我先改定位与防转。',8.1,6.0,4.55,.65,24,teal,true);
  foot(d,s,'原生示意图用于说明模拟支架问题，不是机械加工图。');
  note(d,s,{task:'以一次具体失败展示问题意识，解释为何由本人负责解决',source:'report.pdf 第1页；facts.json / project.versions',pattern:'P03 的失败定位，原生机构简图替代装饰图片',seconds:35,oral:'第一版的目标是尽快装起来，采用了单点夹紧。重复拆装后，相机方向容易变化。我发现如果机械定位本身不稳定，就很难判断软件误差从哪里来，因此先从装配环节改起。'});

  s=page(d,'三版支架，逐步约束多余的运动');
  const xs=[.7,4.9,9.1];
  r.project.versions.forEach((v,i)=>{const x=xs[i];txt(d,s,v.name,x,1.55,3.45,.45,23,C.muted);d.rect(s,x+.12,4.1,3.0,.22,'B8ACBC');d.rect(s,x+.63,2.5,.25,1.6,purple);d.rect(s,x+.63,2.5,i===2?1.65:2.3,.25,purple);d.rect(s,x+(i===2?1.83:2.45),2.75,.7,.55,'746C79');
    d.ellipse(s,x+.5,3.85,.48,.48,gold);if(i>0)d.rect(s,x+.92,3.77,.18,.45,teal);if(i===2)d.ellipse(s,x+1.12,3.88,.37,.37,gold);
    txt(d,s,v.change.replace('，','\n'),x,4.75,3.55,1.08,25,purple,true);txt(d,s,v.problem,x,6.12,3.55,.7,18,C.muted);});
  foot(d,s,'本人负责三版机械方案；第三版的性能结论限定于本次模拟重复装配测试。');
  note(d,s,{task:'让工作量通过问题与修改之间的对应关系显现',source:'facts.json / project.versions；report.pdf',pattern:'P07 连续成长，改为结构迭代的并列示意',seconds:35,oral:'第二版加入定位键，解决了方向约束的一部分问题，但悬臂受力仍会位移。第三版缩短悬臂，再用双螺钉防转。每一版的修改，都对应上一轮发现的一个具体问题。'});

  s=page(d,'相同 12 次装配，第三版误差更小');
  d.chart(s,d.pptx.ChartType.line,[{name:'第一版',labels:r.project.before.map((_,i)=>String(i+1)),values:r.project.before},{name:'第三版',labels:r.project.after.map((_,i)=>String(i+1)),values:r.project.after}],.6,1.7,8.4,4.7,{valAxisMinVal:-1.2,valAxisMaxVal:1.2,valAxisMajorUnit:.4,chartColors:['AC93B4',teal],showMarker:true,markerSize:5,legendFontSize:13});
  txt(d,s,'定位误差 / mm',.8,1.43,3,.3,12,C.muted);txt(d,s,'重复装配序号',7.25,6.35,1.85,.25,12,C.muted);
  metric(d,s,f(r.project.before_rmse_mm,2),'第一版 RMSE / mm',9.45,1.8,3.2,'9C77A7');metric(d,s,f(r.project.after_rmse_mm,2),'第三版 RMSE / mm',9.45,4.18,3.2,teal);
  foot(d,s,'同一模拟台架与目标，每版 12 次；原始数值见 repeatability.csv，不是实物测量。');
  note(d,s,{task:'用原始记录检验个人工作效果，并讲清比较范围',source:'repeatability.csv；facts.json / project.scope',pattern:'P02 结果图与聚合指标，但保留每次试验点',seconds:40,oral:'两版各做十二次模拟重复装配，使用同一台架和同一目标。第一版的均方根误差约零点八八毫米，第三版约零点三零毫米。这个结果支持本次修改在该测试中的效果，不能外推到其他装置。'});

  s=page(d,'我的责任，是把机械与操作这一段接牢');
  d.rect(s,.6,1.65,6.25,4.65,'F1E9F3');txt(d,s,'我完成',.95,2.0,5.45,.5,28,purple,true);txt(d,s,'支架结构与装配方案\n三版修改与重复装配记录\n三张标定操作卡',.95,3.02,5.45,2.03,26);
  txt(d,s,'队友完成',7.45,2.0,5.25,.5,28,teal,true);txt(d,s,'目标检测程序\n数据记录界面',7.45,3.02,5.25,1.4,26);
  line(d,s,7.45,4.86,5.15);txt(d,s,'一起核对',7.45,5.15,5.2,.4,20,C.muted);txt(d,s,'误差来自装配，还是识别？',7.45,5.76,5.2,.65,23);
  foot(d,s,'贡献范围依据模拟项目报告；团队成果不全部归到个人名下。');
  note(d,s,{task:'澄清个人贡献与协作界面，回应评委对归属的疑问',source:'facts.json / own_role、teammate_role；report.pdf',pattern:'P08 贡献与角色对应，取消竞选承诺',seconds:30,oral:'这不是一个由我独立完成的系统。我的工作集中在机械与操作环节，队友完成检测程序和数据界面。我们共同核对机械重复性和识别误差，让每一段问题都能找到负责的环节。'});

  s=page(d,'装置能用了，我又把“第一步”写给新同学');
  ['operation-card-1.png','operation-card-2.png','operation-card-3.png'].forEach((v,i)=>doc(d,s,route,v,.6+i*4.25,1.5,3.6,3.006,{region:{left:0,top:0,width:1,height:.59},focusX:0}));
  ['先检查安装','再检查画面','最后核对结果'].forEach((v,i)=>txt(d,s,v,.65+i*4.25,5.62,3.6,.55,25,purple,true));
  ['定位面有无颗粒？','目标是否完整入镜？','图像与编号是否对应？'].forEach((v,i)=>txt(d,s,v,.65+i*4.25,6.3,3.6,.45,18,C.muted));
  foot(d,s,'三张卡片均来自输入材料，保留原始页面；详细操作见随附 PDF。');
  note(d,s,{task:'通过真实工作物把项目成果与服务同学连接起来',source:'operation-card-1..3.pdf',pattern:'P06 原始工作物展示；三张原卡组成一项完整操作',seconds:30,oral:'新同学常常不是不愿动手，而是不知道第一步先检查什么。我把支架、画面和参数记录分别写成三张卡片，演示时让他们逐项检查，再把卡片里仍说不清的地方记下来。'});

  s=page(d,'与 18 位同学一起，从第一步开始',{heading:false,bg:dark});
  photo(d,s,'discussion',0,0,7.1,7.5,{focusX:.57});d.mask(s,0,5.65,7.1,1.85,{transparency:24});txt(d,s,'2 次工作坊\n18 位同学 · 24 人次',.5,5.93,6.0,1.03,28,'FFFFFF',true);
  txt(d,s,'“照着操作卡，\n我终于知道第一张照片\n应该先检查什么。”',7.65,1.2,5.05,2.05,28,'FFFFFF',true);
  txt(d,s,'14 份反馈中的一份',7.65,3.72,5.05,.4,18,'D3C6D8');txt(d,s,'我编写操作卡、组织演示与答疑；\n两名同学协助设备准备和现场指导。',7.65,4.75,5.05,1.22,21,'E4D9E8');
  txt(d,s,'反馈表明有人受益，\n尚不能据此计算整体能力提升。',7.65,6.32,5.0,.7,17,gold);
  foot(d,s,'虚构反馈；AI 情境图。18 人为去重人数，24 人次包含重复参加。','D3C6D8');
  note(d,s,{task:'表现服务的具体对象、本人动作与可证实结果',source:'attendance.csv；facts.json / service',pattern:'P05 原话与成果范围，场景图支持参与感',seconds:35,oral:'两次工作坊共有十八位同学参加，总计二十四人次。我们收回十四份反馈。这句话来自其中一份。它让我看到操作卡对具体同学的帮助，但不足以说明所有参与者的能力都提高了。'});

  s=page(d,'把实验做明白，也把第一步讲明白',{heading:false,bg:purple});
  txt(d,s,'把实验做明白，\n也把第一步讲明白',.8,1.15,11.8,1.8,45,'FFFFFF',true);
  txt(d,s,'从一张不稳定的照片，到一份别人能用的操作卡。',.85,3.69,11.7,.7,28,'EBDDEE');
  line(d,s,.85,5.12,11.6,'A076AB',1);
  txt(d,s,'接下来',.85,5.6,2,.5,23,gold,true);txt(d,s,'检查不同光照下的误差，完善装配说明，\n继续记录新同学遇到的问题。',3.0,5.6,9.25,1.15,25,'FFFFFF');
  foot(d,s,'林予安 · 综合优秀奖学金答辩教学模拟；不代表真实学生履历。','DCC6E2');
  note(d,s,{task:'把学习、研究与服务收束为由经历支持的个人表达',source:'facts.json / future；report.pdf',pattern:'个人陈述收束；语气来自经历，不填写抽象能力标签',seconds:25,oral:'这段经历把我的学习、研究探索和服务连在一起。我希望把实验里没弄清的问题继续做明白，也把新同学的第一步讲明白。接下来会检查不同光照的误差，完善装配说明，并继续修改操作卡。'});
  await finish(d,'从第一张照片开始_个人陈述');
}

const selected=process.argv[2];
if(!selected||selected==='professional')await professional();
if(!selected||selected==='social-practice')await social();
if(!selected||selected==='personal')await personal();

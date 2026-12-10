import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Deck,C} from '../../skills/tsinghua-student-ppt/scripts/deck.mjs';

const base=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(base,'../..');
const out=path.resolve(process.argv[2]||path.join(root,'local/eval-professional-v1'));
const brand=path.resolve(process.argv[3]||path.join(root,'local/brand'));
const R=JSON.parse(fs.readFileSync(path.join(base,'results.json'),'utf8'));
const d=new Deck({title:'异常回波下的距离估计',author:'Tsinghua student PPT skill',subject:'可复现课程数值实验'});
const methods=['mean','median','trimmed'];
const labels={mean:'均值',median:'中位数',trimmed:'截尾均值'};
const colors={mean:'766F7D',median:C.purple,trimmed:C.teal};
const f=(x,n=2)=>Number(x).toFixed(n);
const source='课程数值模拟 · 固定随机种子 20261211 · 非硬件实测';
const scen=p=>R.scenarios.find(x=>Math.abs(x.outlier_probability-p)<1e-8);
const note=(s,seconds,cues,refs=['evals/professional/results.json','evals/professional/simulate.py'])=>d.notes(s,[`建议讲述 ${seconds} 秒。`,...cues],refs);
const heading=(s,t,x,y,w=4)=>d.text(s,t,x,y,w,.4,{size:21,bold:true,color:C.purple});
const rule=(s,x,y,w=4,color=C.line)=>d.line(s,x,y,x+w,y,{color,width:.7});
const band=(s,t,{dark=false,y=6.28}={})=>{d.rect(s,.5,y,12.3,.57,dark?'3C2345':C.pale);d.text(s,t,.7,y+.13,11.9,.35,{size:19,bold:true,color:dark?C.white:C.purple});};
const chartOpts={chartColors:methods.map(m=>colors[m]),showLegend:true,legendFontSize:14,catAxisLabelFontSize:14,valAxisLabelFontSize:14,showCatName:false,showValue:false,varyColors:false};

// 01: native subject diagram, no reference-slide artwork.
{
 const s=d.slide('异常回波下的距离估计',{cover:true,dark:true});
 d.rect(s,0,0,4.8,7.5,C.purple);
 d.rect(s,.48,.42,1.08,1.08,C.white);d.image(s,path.join(brand,'tsinghua-emblem.jpg'),.48,.42,1.08,1.08,{fit:'crop',alt:'清华大学官方校徽'});
 d.text(s,'清华主题课程实验',1.75,.7,3,.4,{size:18,color:C.white});
 d.text(s,'异常回波下\n距离还能估准吗',.6,2.05,7.7,1.7,{size:41,bold:true,color:C.white,breakLine:false});
 d.text(s,'九次重复测距的三种估计策略',.65,4.03,7,.5,{size:23,color:'E7D4EE'});
 d.text(s,'可复现数值模拟\n非硬件实测',.65,5.75,5,.9,{size:21,color:C.white});
 // A schematic of repeated observations aimed at a static target.
 d.rect(s,11.7,1.55,.2,4.8,'A88DB1');
 d.text(s,'固定目标',10.8,1.02,1.7,.35,{size:19,color:'DFD0E5',align:'center'});
 d.rect(s,8.05,3.18,1.05,.7,'4D3158');
 d.ellipse(s,8.75,3.38,.28,.28,'E3D5E8');
 for(let i=0;i<9;i++){const y=2.05+i*.35;d.line(s,9.3,y,11.5,y,{color:i<7?'8C6A99':C.gold,width:1.2,arrow:true});d.ellipse(s,9.23,y-.055,.11,.11,i<7?'D6BDDF':C.gold);}
 d.text(s,'同一距离\n重复观察',8.05,4.9,2.2,.75,{size:20,color:'E5D6EB'});
 d.text(s,'正常波动',10.2,5.65,2,.3,{size:16,color:'D6BDDF'});
 d.text(s,'偶发异常',10.2,6.1,2,.3,{size:16,color:'E2B672'});
 note(s,20,['先提出实验问题：相同目标的多次测距中，如果少数读数明显偏大，怎样估计距离更合适。','本汇报展示计算实验，机制图是示意，不对应某款硬件。']);
}
// 02: fully editable chart of a concrete explanatory window.
{
 const s=d.slide('两次远距异常，让均值偏离 11.1 cm',{section:'问题：一次估计里混入异常值',source:'手工构造的解释样例，与后续蒙特卡洛统计分开'});
 const v=R.illustrative_window.values_m;
 heading(s,'九次读数与同一目标距离',.6,1.45,8);
 d.chart(s,'line',[
  {name:'观测值',labels:v.map((_,i)=>String(i+1)),values:v},
  {name:'真实距离',labels:v.map((_,i)=>String(i+1)),values:v.map(()=>2)},
  {name:'样例均值',labels:v.map((_,i)=>String(i+1)),values:v.map(()=>R.illustrative_window.estimates_m.mean)}
 ],.5,1.95,8.6,4.15,{...chartOpts,chartColors:[C.gold,C.teal,C.purple],valAxisMinVal:1.8,valAxisMaxVal:2.6,valAxisMajorUnit:.2,
  catAxisTitle:'观测序号',showCatAxisTitle:true,catAxisTitleFontSize:14,valAxisTitle:'距离 / m',showValAxisTitle:true});
 d.rect(s,9.45,1.65,3.25,4.4,C.pale);
 d.text(s,'真实距离',9.7,1.95,2.6,.35,{size:18,color:C.muted});
 d.text(s,'2.00 m',9.7,2.4,2.7,.65,{size:34,bold:true,color:C.teal});
 d.text(s,'九次观测的均值',9.7,3.4,2.7,.35,{size:18,color:C.muted});
 d.text(s,'2.111 m',9.7,3.85,2.7,.65,{size:34,bold:true,color:C.purple});
 d.text(s,'2.45 m 与 2.55 m\n两项远距读数\n共同拉高均值',9.7,4.85,2.65,.8,{size:18});
 band(s,'要区分正常波动与少数异常，估计方法必须考虑读数的分布');
 note(s,40,['先指向前七次正常波动，再指出最后两次偏大的读数。','这里使用固定样例解释机制，不把这个例子当成算法性能的统计证明。']);
}
// 03: order statistics, a native editable mechanism diagram.
{
 const s=d.slide('三种方法，对异常读数赋予不同影响',{section:'机制：从全量平均到排序取值',source:'同一解释样例：1.97–2.55 m；所有操作与结果均可复算'});
 const sorted=[...R.illustrative_window.values_m].sort((a,b)=>a-b);
 d.text(s,'先将九次读数排序',.6,1.42,5,.4,{size:22,bold:true});
 sorted.forEach((v,i)=>{const x=.65+i*1.38;d.rect(s,x,2,1.12,.65,i>=7?'F5E9D7':C.pale);d.text(s,f(v),x,2.14,1.12,.35,{size:21,bold:true,align:'center',color:i>=7?'936017':C.purple});});
 d.text(s,'从小到大，单位 m；x(i) 表示排序后第 i 项',.65,2.82,11,.3,{size:16,color:C.muted});
 const spec=[['mean','保留全部 9 项','每个数都进入平均','Σx / 9','2.111 m'],['median','只取中间第 5 项','两端极值不直接进入结果','x(5)','2.010 m'],['trimmed','去两端各 2 项，平均中间 5 项','保留中心部分的信息','[x(3)+…+x(7)] / 5','2.010 m']];
 spec.forEach(([m,t,desc,formula,result],j)=>{const x=.65+j*4.22;
  d.line(s,x,3.38,x+3.85,3.38,{color:colors[m],width:4});
  d.text(s,labels[m],x,3.65,3.8,.4,{size:24,bold:true,color:colors[m]});
  d.text(s,t,x,4.25,3.8,.65,{size:20,bold:true});
  d.text(s,desc,x,4.98,3.8,.5,{size:17,color:C.muted});
  d.text(s,formula,x,5.62,3.8,.38,{size:20,color:colors[m]});
  d.text(s,result,x,6.18,3.8,.45,{size:27,bold:true,color:colors[m]});
 });
 note(s,45,['均值利用了所有观测，但极端值会直接影响它。中位数依赖排序位置，截尾均值在这里删去两端各两项。','三种方法都是已有的基础估计策略，本实验比较适用条件，不声称提出新算法。']);
}
// 04: reproducible protocol with conditions and metrics.
{
 const s=d.slide('在相同观测上比较，才能看清方法差异',{section:'实验设计：控制输入与比较口径',source});
 heading(s,'观测模型',.6,1.42,4.5);
 d.text(s,'读数 = 真实距离 + 正常噪声 + 偶发远距偏移',.6,2.03,12,.55,{size:26,bold:true,color:C.purple});
 const steps=[{x:.65,w:3.1,h:'固定目标与噪声',t:'真实距离 2.00 m\n高斯噪声标准差 2 cm\n异常偏移 30–60 cm'},
 {x:4.7,w:3.2,h:'重复观测与估计',t:'每组 9 次观测\n每种异常概率 5,000 组\n同一组读数交给三种方法'},
 {x:8.9,w:3.8,h:'对照三个指标',t:'RMSE：整体误差水平\n95% 分位：大多数误差范围\n超过 5 cm 的比例：尾部风险'}];
 steps.forEach((a,i)=>{d.rect(s,a.x,3.05,a.w,.58,C.purple);d.text(s,a.h,a.x+.16,3.18,a.w-.3,.35,{size:20,bold:true,color:C.white});d.text(s,a.t,a.x,3.95,a.w,1.6,{size:20,breakLine:false,lineSpacingMultiple:1.25});if(i<2)d.line(s,a.x+a.w+.12,3.34,steps[i+1].x-.16,3.34,{arrow:true,width:2});});
 d.text(s,'异常概率：0%、5%、10%、15%、20%、25%、30%、35%、40%',.65,5.95,11.9,.4,{size:21,bold:true});
 d.text(s,'静态目标、独立噪声、正向异常；不同场景复用随机抽样，方法之间使用完全相同输入',.65,6.54,11.8,.3,{size:15.5,color:C.muted});
 note(s,40,['强调每个方法收到相同的九个数，避免输入差异造成假优势。','每一档5000组，场景间复用随机数，不能把这些场景说成45000组完全独立采样。','所有异常是向远处偏移的模型，真实传感器可能还有多种误差。']);
}
// 05: trend comparison, equally spaced probability categories.
{
 const s=d.slide('异常增多时，三种估计的表现逐渐分化',{section:'结果：整体误差随异常概率变化',source});
 heading(s,'均方根误差 RMSE / cm',.6,1.43,7);
 d.chart(s,'line',methods.map(m=>({name:labels[m],labels:R.scenarios.map(x=>`${Math.round(x.outlier_probability*100)}%`),values:R.scenarios.map(x=>x.metrics[m].rmse_cm)})),.45,1.95,8.8,4.55,{...chartOpts,valAxisMinVal:0,valAxisMaxVal:20,valAxisMajorUnit:5,catAxisTitle:'单次观测异常概率',showCatAxisTitle:true,catAxisTitleFontSize:14,showCatName:false});
 d.text(s,'10% 异常概率',9.55,1.98,3,.4,{size:21,bold:true});
 methods.forEach((m,i)=>{d.text(s,labels[m],9.55,2.65+i*1.05,1.4,.35,{size:19,color:colors[m]});d.text(s,f(scen(.1).metrics[m].rmse_cm)+' cm',10.85,2.57+i*1.05,1.9,.48,{size:25,bold:true,color:colors[m]});});
 d.text(s,'各方法的相对表现\n随异常概率而变化',9.55,6,3.05,.65,{size:17,color:C.muted});
 note(s,45,['先沿横轴看异常概率，纵轴是统一单位的RMSE。','10%这一档中位数较均值误差小，但到高异常比例时优势明显变化。','所有图表是原生可编辑图表，内嵌数值来自同一结果文件。']);
}
// 06: clean baseline reveals the trade-off.
{
 const s=d.slide('没有异常时，均值保留了更高精度',{section:'取舍：稳健性需要和正常条件一起看',source});
 heading(s,'零异常场景 RMSE / cm',.6,1.45,7);
 d.chart(s,'bar',methods.map(m=>({name:labels[m],labels:['无异常'],values:[scen(0).metrics[m].rmse_cm]})),.6,2.05,7.5,4.2,{...chartOpts,barDir:'col',catAxisLabelFontSize:16,valAxisMinVal:0,valAxisMaxVal:1,valAxisMajorUnit:.2,showValue:true,dataLabelFormatCode:'0.00',dataLabelPosition:'outEnd',dataLabelBkgrdColor:C.white,dataLabelColor:C.ink});
 d.line(s,8.7,1.65,8.7,5.95,{color:C.line,width:1});
 d.text(s,'0.67 cm',9.15,2.05,3.4,.72,{size:40,bold:true,color:C.purple});
 d.text(s,'均值在本场景的 RMSE',9.15,2.95,3.5,.45,{size:20});
 d.text(s,'正常观测都包含信息。\n中位数只保留中间项，\n本次模拟的误差略高。',9.15,3.85,3.5,1.5,{size:21,lineSpacingMultiple:1.2});
 band(s,'选择方法时同时检查干净数据与受污染数据，不能只展示有利场景');
 note(s,25,['本页把无异常条件单独放大，避免只展示对中位数有利的结果。','这是所设高斯噪声条件下的模拟比较，图上的微小差异不应被描述为任何硬件的固定精度。']);
}
// 07: mean-square error and tail are distinct evidence.
{
 const s=d.slide('异常概率 20% 时，中位数仍有大误差',{section:'风险：平均指标与误差尾部一起看',source});
 const a=scen(.2).metrics;
 heading(s,'同一场景的三个观察角度',.6,1.45,8);
 const rows=[[{text:'方法',options:{bold:true,color:C.white,fill:C.purple}},{text:'RMSE / cm',options:{bold:true,color:C.white,fill:C.purple}},{text:'绝对误差 P95 / cm',options:{bold:true,color:C.white,fill:C.purple}},{text:'误差 > 5 cm',options:{bold:true,color:C.white,fill:C.purple}}],...methods.map(m=>[{text:labels[m],options:{bold:true,color:colors[m]}},f(a[m].rmse_cm),f(a[m].p95_abs_cm),f(a[m].over_5cm_pct)+'%'])];
 d.table(s,rows,.6,2.13,12.1,2.3,{colW:[2.2,2.8,4,3.1],fontSize:21,rowH:.58,margin:9,align:'right'});
 d.rect(s,.6,4.85,5.7,1.18,C.pale);d.text(s,'95% 的误差不超过 2.97 cm',.82,5.12,5.25,.55,{size:24,bold:true,color:C.purple});
 d.rect(s,6.65,4.85,6.05,1.18,'F7F0E5');d.text(s,'仍有 1.78% 的误差超过 5 cm',6.9,5.12,5.55,.55,{size:24,bold:true,color:'92601B'});
 d.text(s,'少数较大的误差会显著抬高 RMSE；“大多数较准”仍不等于“每一次都可靠”',.65,6.42,12,.45,{size:21,color:C.muted});
 note(s,45,['解释为什么RMSE为4.85厘米，而95%分位仅为2.97厘米：分位数与平方误差关注的部分不同。','1.78%是5000组里89组超过5厘米，仍然需要针对失败情况设计处理机制。']);
}
// 08: failure mechanism, native diagram with two sorted windows.
{
 const s=d.slide('异常占到排序中间，中位数也会失效',{section:'解释边界：九次观测里至少五次异常',source:'排序位置的示意；用来解释机制，不替代模拟统计'});
 heading(s,'少数异常：中间位置仍属于正常读数',.65,1.55,11);
 for(let i=0;i<9;i++){const x=.8+i*1.35;d.ellipse(s,x,2.25,.7,.7,i<7?C.purple:C.gold);d.text(s,String(i+1),x,2.4,.7,.3,{size:20,bold:true,color:C.white,align:'center'});}
 d.line(s,6.55,3.45,6.55,3.03,{color:C.purple,arrow:true,width:2});d.text(s,'第 5 项',5.6,3.55,2,.4,{size:21,bold:true,align:'center',color:C.purple});
 heading(s,'多数异常：中间位置进入异常区',.65,4.35,11);
 for(let i=0;i<9;i++){const x=.8+i*1.35;d.ellipse(s,x,5.05,.7,.7,i<4?C.purple:C.gold);d.text(s,String(i+1),x,5.2,.7,.3,{size:20,bold:true,color:C.white,align:'center'});}
 d.line(s,6.55,6.22,6.55,5.82,{color:C.gold,arrow:true,width:2});d.text(s,'第 5 项',5.6,6.3,2,.4,{size:21,bold:true,align:'center',color:'92601B'});
 d.text(s,'示意假定异常读数全部排在正常读数之后',.65,6.8,8,.2,{size:12,color:C.muted});
 note(s,40,['先读上面的排序，再看下面五次异常的情况，核心是中间位置是否仍在正常观测中。','这张图解释当前正向远距异常模型的失效机制。并非任意噪声下五次异常都必然产生相同数值误差。']);
}
// 09: common bias cannot be resolved by robust aggregation.
{
 const s=d.slide('共同偏差不会被排序或平均消除',{section:'额外检验：所有读数共同偏大 5 cm',source:'独立高斯噪声不变；异常概率为 0；所有读数额外加 5 cm'});
 heading(s,'平均估计偏差 / cm',.6,1.5,7);
 d.chart(s,'bar',methods.map(m=>({name:labels[m],labels:['共同偏差'],values:[R.shared_bias_test.metrics[m].bias_cm]})),.6,2.02,7.8,4.4,{...chartOpts,barDir:'col',valAxisMinVal:0,valAxisMaxVal:6,valAxisMajorUnit:1,showValue:true,dataLabelFormatCode:'0.00',dataLabelPosition:'outEnd'});
 d.text(s,'约 +5 cm',9.05,2.15,3.6,.75,{size:40,bold:true,color:C.purple});
 d.text(s,'三种方法均保留\n共同偏移',9.05,3.12,3.6,.7,{size:23,bold:true});
 d.text(s,'如果所有读数朝同一方向偏，\n更换汇总方法不能找回真值。\n需要校准或外部参考。',9.05,4.27,3.6,1.5,{size:21,lineSpacingMultiple:1.15});
 note(s,35,['将异常鲁棒性与校准问题分开。每个数同时加5厘米，三种估计也同时移动5厘米。','这里检验的是估计器的平移性质，不能把它包装为一个新的实验发现。']);
}
// 10: validation roadmap connects simulated evidence to real measurement.
{
 const s=d.slide('从数值模拟走向实际测距，还缺三类证据',{section:'后续工作：逐项检验模型假设',source});
 const rows=[['本次假设','现实中要补的证据','对应下一步'],['目标不动','目标运动时九次观测不再同分布','记录目标速度与采样间隔'],['噪声与异常相互独立','连续遮挡可能造成成串异常','记录序列与异常持续时间'],['异常只向远处偏移','近距误检、丢帧和共同偏差也可能存在','按失效类型分组，加入校准与拒绝机制']];
 const styled=rows.map((r,i)=>r.map(t=>i?{text:t,options:{fill:i%2?C.pale:C.white}}:{text:t,options:{fill:C.purple,color:C.white,bold:true}}));
 d.table(s,styled,.6,1.7,12.1,3.65,{colW:[2.9,4.7,4.5],fontSize:20,rowH:.9,margin:10});
 d.line(s,.65,5.85,12.65,5.85,{color:C.line});
 d.text(s,'先收集真实错误类型，再决定估计与拒绝策略',.65,6.14,11.8,.5,{size:25,bold:true,color:C.purple});
 note(s,50,['后续计划必须对应当前结论的条件。三行分别对应运动、相关性和误差类型。','在取得硬件记录之前，本报告不能给出实际传感器精度、实时性或部署建议。']);
}
// 11: compact synthesis with explicit contributions and limits.
{
 const s=d.slide('先认识错误，再选择估计方法',{section:'总结',source,dark:true});
 const findings=[['10% 异常概率',`中位数 RMSE ${f(scen(.1).metrics.median.rmse_cm)} cm`,`同场景均值 ${f(scen(.1).metrics.mean.rmse_cm)} cm`],['0% 异常概率',`均值 RMSE ${f(scen(0).metrics.mean.rmse_cm)} cm`,'正常条件下保留全部观测信息'],['共同偏差 +5 cm','三种方法均未消除偏差','鲁棒汇总仍需要校准与外部参考']];
 findings.forEach((a,i)=>{const y=1.75+i*1.35;d.text(s,a[0],.65,y,3.15,.45,{size:22,color:'CAACD5'});d.text(s,a[1],4,y,8.5,.5,{size:29,bold:true,color:C.white});d.text(s,a[2],4,y+.62,8.5,.4,{size:19,color:'DFD0E5'});if(i<2)d.line(s,.65,y+1.13,12.65,y+1.13,{color:'58435F',width:.7});});
 d.text(s,'完成：可复算程序、9档对照、尾部风险分析与共同偏差检验',.65,6.22,12,.45,{size:22,bold:true,color:C.white});
 d.text(s,'边界：只在设定的静态噪声模型中成立，尚未进行硬件实验',.65,6.75,12,.25,{size:15,color:'C8B9CF'});
 note(s,35,['用三条对照收束最初问题：不存在脱离错误模型的万能估计方法。','已经完成的是计算实验与边界分析，下一步才是使用真实数据检验假设。']);
}

fs.mkdirSync(out,{recursive:true});
await d.save(path.join(out,'异常回波下的距离估计_数值实验.pptx'));
fs.copyFileSync(path.join(base,'results.json'),path.join(out,'results.json'));
console.log(`Built ${d.records.length} slides: ${out}`);

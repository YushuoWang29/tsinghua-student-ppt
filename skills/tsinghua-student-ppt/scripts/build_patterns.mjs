/** Eight editable teaching pages. Inspect the corresponding reference before adapting.
 * Usage: node scripts/build_patterns.mjs OUTPUT.pptx [P01 ... P08]
 * All people, cases and numeric examples here are fictional teaching material. */
import {Deck,C} from './deck.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE=path.dirname(fileURLToPath(import.meta.url));
const SCENES=path.resolve(HERE,'../assets/scenes');
const P=C.purple,I='28242C',G='BC8B37',T='197F7A',R='B6483F',M='6C6671',BG='FAF8F5';
const d=new Deck({title:'页面设计实例集',author:'tsinghua-student-ppt',subject:'原创教学示意；非真实个人、活动或实验'});
const text=(s,t,x,y,w,h,size=20,opts={})=>d.text(s,t,x,y,w,h,{size,color:I,...opts});
const line=(s,x1,y1,x2,y2,color='CFC8D1',width=1,opts={})=>d.line(s,x1,y1,x2,y2,{color,width,...opts});
const rect=(s,x,y,w,h,c,opts={})=>d.rect(s,x,y,w,h,c,opts);
function title(s,t,num,dark=false){text(s,t,.45,.36,12.2,.65,30,{bold:true,color:dark?'FFFFFF':P,name:'Title'});text(s,`${num}  原创教学示意`,.46,7.13,11,.18,9,{color:dark?'CDC4D0':M});}
function label(s,t,x,y,w,size=18,color=P){text(s,t,x,y,w,.38,size,{bold:true,color});}
function photo(s,name,x,y,w,h,opts={}){d.image(s,path.join(SCENES,name+'.png'),x,y,w,h,{fit:'crop',alt:'AI生成情境插图：'+name,...opts});}
function caption(s,t,x,y,w){d.mask(s,x,y,w,.47,{transparency:15});text(s,t,x+.12,y+.08,w-.24,.3,14,{color:'FFFFFF'});}
function note(s,cue){d.notes(s,[cue],['原创教学示意；数值为布局演示数据，不代表实测结果。人物与现场为AI情境图，见 assets/scenes/SOURCES.md。']);}
function circleFit(s,x,y,w,h,mode='clean'){
  const cx=x+w*.5,cy=y+h*.48,rr=Math.min(w,h)*.34;
  rect(s,x,y,w,h,'F1F3F4');
  line(s,x+.12,cy,x+w-.12,cy,'D8DCDF',.6);line(s,cx,y+.1,cx,y+h-.1,'D8DCDF',.6);
  d.ellipse(s,cx-rr,cy-rr,2*rr,2*rr,'FFFFFF',{fill:{color:'FFFFFF',transparency:100},line:{color:T,width:2}});
  for(let k=0;k<32;k++){
    const a=k/32*Math.PI*2,occluded=mode==='occluded'&&k>11&&k<25;
    if(occluded)continue;
    const off=mode==='raw'?Math.sin(k*2.5)*.13:Math.sin(k*2.5)*.035;
    d.ellipse(s,cx+(rr+off)*Math.cos(a)-.022,cy+(rr+off)*Math.sin(a)-.022,.044,.044,P);
  }
  if(mode==='raw')for(const [dx,dy]of [[-.75,.2],[.83,-.3],[.3,.7]])d.ellipse(s,cx+dx-.035,cy+dy-.035,.07,.07,R);
  if(mode==='occluded'){d.ellipse(s,cx-rr*.45,cy-rr*.8,rr*1.45,rr*1.45,'FFFFFF',{fill:{color:'FFFFFF',transparency:100},line:{color:R,width:1.5}});rect(s,cx-rr-.1,cy-.04,rr*1.3,rr+.2,'D5D8DC');}
}
function doc(s,{x,y,w,h,title:heading,accent=P,lines=[],tag='调研工作物',rotate=0}){
  rect(s,x+.05,y+.06,w,h,'D8D3D8');rect(s,x,y,w,h,'FFFFFF',{line:{color:'C7C0CA',width:.6},rotate});
  rect(s,x,y,w,.09,accent);text(s,tag,x+.13,y+.18,w-.26,.22,8,{color:accent});
  text(s,heading,x+.13,y+.55,w-.26,.7,Math.min(17,w*6.2),{bold:true});
  lines.forEach((t,i)=>{line(s,x+.14,y+1.4+i*.32,x+w-.14,y+1.4+i*.32,'D9D5DB',.45);text(s,t,x+.15,y+1.18+i*.32,w-.3,.2,Math.min(10,w*4.6),{color:M});});
}
function P01(){const s=d.blankSlide({title:'沿法线找边缘，让轮廓回到几何约束',background:BG});title(s,'沿法线找边缘，让轮廓回到几何约束','P01');
  label(s,'一条灰度曲线，两个候选边缘',.5,1.33,4.1,20);
  d.chart(s,'line',[{name:'灰度',labels:['−3','−2','−1','0','1','2','3'],values:[18,22,49,90,54,73,25]}],.46,1.92,4.12,2.1,{showLegend:false,showMarker:false,chartColors:[P],valAxisMinVal:0,valAxisMaxVal:100,catAxisLabelFontSize:12,valAxisLabelFontSize:12,showLine:true});
  text(s,'灰度 / 任意单位',.75,1.76,3.2,.2,10,{color:M});text(s,'法线采样位置 / px',2.75,4.01,1.8,.2,10,{color:M,align:'right'});
  text(s,'局部亮斑也会形成峰值',.75,4.3,3.8,.4,20,{color:R,bold:true});
  text(s,'沿预测轮廓的法线取样，\n在距离与梯度之间联合选择',.75,4.77,3.7,.9,19);
  line(s,4.78,1.4,4.78,6.7,'CFC8D1',1);
  label(s,'用几何位置约束局部选择',5.05,1.33,7.5,20);
  const boxes=[['预测轮廓','给出中心与半径'],['法线采样','读取邻域灰度'],['候选筛选','距离＋梯度'],['更新拟合','剔除离群点']];
  boxes.forEach(([a,b],i)=>{const x=5.05+i*1.9;rect(s,x,2.04,1.65,.68,i===2?P:'E9E2EC');text(s,a,x+.08,2.18,1.49,.32,17,{bold:true,align:'center',color:i===2?'FFFFFF':P});text(s,b,x,2.95,1.65,.45,12,{align:'center',color:M});if(i<3)line(s,x+1.68,2.37,x+1.85,2.37,P,1.6,{arrow:true});});
  circleFit(s,5.07,3.65,3.2,2.65,'raw');circleFit(s,8.9,3.65,3.2,2.65,'clean');
  line(s,8.4,5,8.76,5,P,2,{arrow:true});
  label(s,'候选点包含反光干扰',5.12,6.47,3.3,15,R);label(s,'保留符合轮廓的点',8.96,6.47,3.3,15,T);
  text(s,'E(p) = α · 距离偏差 − β · 梯度强度',.65,6.14,3.8,.55,16,{bold:true,color:P});
  note(s,'先指左边两处峰值说明局部判断的困难，再沿上方流程解释约束从何而来，最后用两组点说明保留与剔除。公式是示意目标函数，不冒称完整算法。');}
function P02(){const s=d.blankSlide({title:'强反光下，几何约束保留有效轮廓',background:'FFFFFF'});title(s,'强反光下，几何约束保留有效轮廓','P02');
  label(s,'定位误差 RMSE / px',.55,1.35,7.1,20);text(s,'相同图像、相同扰动，各方法重复 100 次；以下为示意数据',.55,1.89,7.2,.3,13,{color:M});
  d.chart(s,'bar',[{name:'阈值',labels:['均匀光','弱反光','强反光','局部遮挡'],values:[.8,2.6,5.2,6.1]},{name:'梯度',labels:['均匀光','弱反光','强反光','局部遮挡'],values:[.7,1.8,3.1,4.6]},{name:'几何约束',labels:['均匀光','弱反光','强反光','局部遮挡'],values:[.6,1.1,1.7,2.9]}],.5,2.35,7.25,3.8,{catAxisLabelFontSize:15,valAxisLabelFontSize:13,legendFontSize:13,showValue:true,dataLabelPosition:'outEnd',dataLabelFormatCode:'0.0',dataLabelColor:I,dataLabelFontSize:12,showMarker:false,valAxisMinVal:0,valAxisMaxVal:7,valAxisMajorUnit:1,chartColors:['BBB2C2','7B8C9D',P],gapSizePct:80});
  line(s,8,1.4,8,6.65,'D9D3DD');label(s,'强反光：哪些点被排除',8.33,1.35,4.4,20);
  circleFit(s,8.35,2.05,2.1,2.05,'raw');circleFit(s,10.65,2.05,2.1,2.05,'clean');
  label(s,'局部梯度',8.4,4.3,2.1,15,M);label(s,'几何约束',10.7,4.3,2.1,15,T);
  text(s,'离群点被剔除，\n有效轮廓得以保留',8.35,5.1,4.3,1.03,23,{bold:true,color:P});
  text(s,'强反光条件：几何约束 RMSE 1.7 px，局部梯度 3.1 px',.6,6.56,11.9,.35,20,{bold:true});note(s,'先定位强反光条件，再比较三根柱；把观众带到右侧实际差异。示意数据仅展示共享条件的组织方法。');}
function P03(){const s=d.blankSlide({title:'可见弧段变短，拟合开始偏离',background:BG});title(s,'可见弧段变短，拟合开始偏离','P03');
  const states=[['完整轮廓','位置约束充分','clean'],['局部反光','候选点受到干扰','raw'],['大面积遮挡','有效信息不足','occluded']];
  states.forEach(([a,b,m],i)=>{const x=.55+i*4.25;label(s,a,x,1.38,3.8,20,i===2?R:P);circleFit(s,x,1.98,3.72,2.45,m);text(s,b,x,4.57,3.72,.35,16,{color:M});});
  d.chart(s,'line',[{name:'误差',labels:['0%','10%','20%','30%','40%','50%'],values:[.7,.8,1,1.6,3.4,7.1]}],.55,5.12,6.25,1.65,{showLegend:false,catAxisLabelFontSize:11,valAxisLabelFontSize:11,valAxisMinVal:0,valAxisMaxVal:8,chartColors:[R],showMarker:true,markerSize:4,lineSize:2});
  text(s,'误差 / px（示意）',.8,4.95,4.5,.2,10,{color:M});label(s,'遮挡比例（示意）',.8,6.82,5.5,12,M);line(s,7.1,5.16,7.1,6.75,'CFC8D1');
  text(s,'继续迭代，也补不回缺失的轮廓',7.5,5.25,5.25,.55,23,{bold:true,color:R});text(s,'增加视角或重新采样\n比单纯提高迭代次数更值得检验',7.5,6.08,5.2,.65,19);note(s,'三幅图沿同一视角展示信息丢失；曲线只用于说明拐点式风险，不作为真实性能证据。讲到最后一组时再引出下一步验证。');}
function P04(){const s=d.blankSlide({title:'沿着产线，看见工艺',background:'1C2026'});photo(s,'floor',0,0,13.333,7.5);d.mask(s,0,0,13.333,7.5,{transparency:12});title(s,'沿着产线，看见工艺','P04',true);
  label(s,'到工位问工艺',.5,1.3,5.75,21,'E5C27A');label(s,'回驻地补追问',6.55,1.3,6.2,21,'E5C27A');
  photo(s,'factory',.5,1.94,5.75,3.43,{focusX:.63});caption(s,'看夹具，也问这道工序为什么这样做',.5,4.9,5.75);
  photo(s,'discussion',6.55,1.94,3.85,3.43,{focusX:.25});caption(s,'围着记录，把问题重新排一遍',6.55,4.9,3.85);
  text(s,'工艺师\n讲操作依据',10.7,2.1,2.05,.9,22,{bold:true,color:'FFFFFF'});text(s,'操作员\n讲现场判断',10.7,3.38,2.05,.9,22,{bold:true,color:'FFFFFF'});text(s,'队员\n带着疑问回看',10.7,4.66,2.05,.9,21,{bold:true,color:'FFFFFF'});
  line(s,.5,5.78,12.77,5.78,'756C65',1);
  text(s,'图纸上的精度，最终要在工位实现',.52,6.02,10.4,.65,29,{bold:true,color:'E5C27A'});text(s,'AI情境图',11.28,6.47,1.45,.26,11,{color:'D2C9CE',align:'right'});note(s,'画面主体是具体工作场景。口头只讲一次最有代表性的追问，照片和图注让其他行动被看见。这里全部为情境示意。');}
function P05(){const s=d.blankSlide({title:'同样联网，不同的交接',background:BG});title(s,'同样联网，不同的交接','P05');
  label(s,'班组甲',.55,1.38,5.2,23);label(s,'班组乙',7.35,1.38,5.2,23,T);
  const rows=[['异常怎么记','临时群聊，称呼不统一','设备编号＋故障现象'],['下一班怎么接','口头再解释一遍','查看处理记录与责任人'],['经验怎么留','主要依靠师傅记忆','每周整理典型案例']];
  rows.forEach(([a,b,c],i)=>{const y=2.1+i*.86;rect(s,.55,y,5.15,.63,i===1?'EAE2EE':'F1ECEF');rect(s,7.35,y,5.43,.63,i===1?'DCEEEB':'EEF4F2');text(s,b,.73,y+.14,4.8,.35,18);text(s,c,7.53,y+.14,5.04,.35,18);text(s,a,5.9,y+.17,1.24,.36,13,{bold:true,align:'center',color:M});});
  photo(s,'factory',.55,4.95,3.15,1.78,{focusX:.75});text(s,'“同一个故障，\n换个人说，\n就换了个名字。”',3.97,5.05,3.1,1.4,21,{bold:true,color:P});
  doc(s,{x:7.35,y:4.92,w:2.1,h:1.85,title:'异常记录单',accent:T,lines:['设备编号   处理经过'],tag:'模拟工作物'});text(s,'设备编号与处理经过\n成为下次排查的依据',9.76,5.15,2.97,1.02,19,{bold:true,color:T});
  text(s,'模拟访谈与情境图；不用于推断行业比例',.58,6.85,12,.22,10,{color:M});note(s,'沿同一行讲同一件事，先说明共同条件，再逐项比较。口播解释为什么追加对交接的追问，不逐字念完整矩阵。');}
function P06(){const s=d.blankSlide({title:'把工位问题，带回课堂',background:'251E2A'});title(s,'把工位问题，带回课堂','P06',true);
  const stats=[['1','份专题报告','问题、证据与建议'],['12','份访谈纪要','保留不同岗位的原话'],['6','组工位记录','动作、条件与判断依据'],['1','本训练手册','形成初稿，等待试用']];
  stats.forEach(([n,a,b],i)=>{const y=1.5+i*1.13;text(s,n,.55,y,1.12,.62,36,{bold:true,color:'E4C17A'});text(s,a,1.75,y+.04,3.05,.4,23,{bold:true,color:'FFFFFF'});text(s,b,1.77,y+.57,3.08,.3,14,{color:'C8C0CB'});});
  line(s,5.15,1.45,5.15,6.77,'75677A');
  rect(s,5.5,1.5,3.05,3.15,'EDEDE8');photo(s,'floor',5.5,1.5,3.05,1.15);label(s,'工位观察',5.73,2.92,2.6,25,P);text(s,'制造企业岗位经验\n与训练需求调研',5.73,3.44,2.6,.67,16,{bold:true});text(s,'专题报告　原创教学示意',5.73,4.24,2.6,.2,9,{color:M});
  rect(s,8.8,1.5,3.92,1.65,'FFFFFF');label(s,'交接单摘页',8.96,1.66,3.5,14,T);
  [['设备编号','CNC-03'],['故障现象','夹具定位后出现偏移'],['处理经过','重新清理定位面并复查'],['下一步责任人','当班工艺员']].forEach(([a,b],i)=>{const y=2.02+i*.23;text(s,a,8.98,y,1.05,.2,9,{color:M});text(s,b,10.13,y,2.37,.2,9);line(s,8.96,y+.21,12.53,y+.21,'DDD8DF',.5);});
  rect(s,8.8,3.38,3.92,1.27,'D4A154');text(s,'工位训练手册',9.02,3.57,3.5,.37,21,{bold:true,color:'402B19'});text(s,'01  看动作　02  问依据　03  做练习',9.02,4.12,3.45,.23,11,{color:'402B19'});
  photo(s,'discussion',5.5,4.98,3.05,1.72);caption(s,'围绕案例开展讨论',5.5,6.23,3.05);
  rect(s,8.8,4.98,3.92,1.72,'E9F1EF');label(s,'从记录中提出训练问题',9.03,5.17,3.42,17,T);text(s,'同样的故障，\n为什么会有不同的叫法？',9.03,5.71,3.4,.8,20,{bold:true,color:T});
  text(s,'原创模拟成果；图像为情境示意',5.52,6.73,7.2,.22,10,{color:'C8C0CB'});note(s,'先概括成果类别与规模，随后只展开一份报告或手册的关键内容。不同工作物按真实用途组织，不把封面数量当作分析深度。');}
function P07(){const s=d.blankSlide({title:'从画得出来，到装得上',background:BG});title(s,'从画得出来，到装得上','P07');
  photo(s,'workbench',.5,1.47,7.8,4.97,{focusX:.35});caption(s,'第一次试装，夹具与相邻支架发生干涉',.5,5.97,7.8);
  label(s,'重新走一遍装配过程',8.65,1.48,4.13,21);
  const yy=[2.26,3.75,5.24],labels=[['画图','检查单个零件尺寸'],['试装','记录相邻件与工具空间'],['改图','按实际装配顺序校核']];
  labels.forEach(([a,b],i)=>{line(s,8.84,yy[i],8.84,yy[i]+1.25,i<2?'C7BBCD':BG,2);d.ellipse(s,8.73,yy[i],.22,.22,i===1?G:P);label(s,a,9.2,yy[i]-.07,3.1,22,i===1?G:P);text(s,b,9.2,yy[i]+.45,3.1,.7,18);});
  text(s,'我开始把“做出来”也算进设计里',.55,6.65,11.7,.38,24,{bold:true,color:P});text(s,'AI情境图',11.45,6.27,1.25,.22,10,{color:M,align:'right'});note(s,'讲一次具体试装，而不是逐条罗列品质。转折对应真实动作和记录。此页为原创虚构经历，照片不代表本人。');}
function P08(){const s=d.blankSlide({title:'带着作品，也带着一起做事的经验',background:'FFFFFF'});title(s,'带着作品，也带着一起做事的经验','P08');
  photo(s,'workbench',.5,1.5,3.4,3.12,{focusX:.55});caption(s,'从夹具设计到共同试装',.5,4.15,3.4);
  rect(s,.5,4.88,3.4,1.42,'F0EAF3');label(s,'装配操作卡',.7,5.05,2.98,17,P);text(s,'定位面清理　孔位对准\n相邻件检查　紧固与复查',.7,5.63,2.98,.52,13);
  label(s,'一个项目中的三份具体工作',4.25,1.47,8.5,21);
  const roles=[['夹具设计','定位结构与装配间隙','对应技术部：设计与制作'],['共同试装','和队友逐项核对干涉','对应技术部：协同与安全'],['新手指导','把装配过程写成操作卡','对应技术部：培训与传承']];
  roles.forEach(([a,b,c],i)=>{const y=2.25+i*1.45;text(s,a,4.28,y,2.05,.45,24,{bold:true,color:P});text(s,b,6.6,y+.04,5.9,.4,20);text(s,c,6.6,y+.62,5.9,.3,15,{color:T});line(s,4.25,y+1.14,12.65,y+1.14,'DBD4DF',.8);});
  text(s,'竞选科创协会技术部负责人',.55,6.6,11.5,.4,24,{bold:true,color:P});text(s,'虚构角色；AI情境图',10.55,6.14,2.15,.22,10,{color:M,align:'right'});note(s,'先说明本人实际负责什么，再联系岗位职责。这里用一个项目证明三种具体贡献，不把团队成果全部归个人。');}
const all={P01,P02,P03,P04,P05,P06,P07,P08};
const target=process.argv[2]||path.resolve(HERE,'../assets/patterns/examples.pptx');
const chosen=process.argv.slice(3);for(const id of chosen.length?chosen:Object.keys(all)){if(!all[id])throw new Error('Unknown example: '+id);all[id]();}
await d.save(target);console.log(`Built ${d.records.length} editable examples: ${target}`);

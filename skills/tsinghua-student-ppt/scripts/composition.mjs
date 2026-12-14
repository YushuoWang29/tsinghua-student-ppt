// Explicit regions in points, links to real fields and layouts for related measurements.
const requireThat=(v,msg)=>{if(!v)throw Error(msg)};
export function locate(elements,zones={}){
 return elements.map(e=>{
  if(!e.zone)return e;
  const z=zones[e.zone];
  requireThat(z?.length===4&&z.every(Number.isFinite)&&z[0]>=0&&z[1]>=0&&z[0]+z[2]<=960.001&&z[1]+z[3]<=540.001,'区域无效 '+e.zone);
  const [x,y,w,h]=e.box;
  requireThat(x>=0&&y>=0&&x+w<=z[2]+.001&&y+h<=z[3]+.001,'局部越界 '+e.zone+' / '+(e.key||e.kind));
  return {...e,box:[x+z[0],y+z[1],w,h]};
 });
}
export function linkPages(job,trace){
 for(const [i,p] of job.slides.entries()){
  for(const l of p.links||[]){
   const {page,from,to,token,fixed=false}=l;
   requireThat(Number.isInteger(page)&&page>0&&page<=i,'只能承接前页');
   const a=trace.slides[page-1],b=trace.slides[i];
   const src=a.objects.find(o=>o.key===from),dest=b.objects.find(o=>o.key===to);
   requireThat(src&&dest&&src.count&&dest.count,'跨页对象不存在 '+from+' / '+to);
   const leaves=x=>typeof x==='object'&&x!==null?Object.values(x).flatMap(leaves):[String(x)];
   const has=x=>leaves(x).some(v=>v===token||v.split(/[^\p{L}\p{N}:-]+/u).includes(token)||(/[^0-9.:]/.test(token)&&v.includes(token)));
   requireThat(typeof token==='string'&&token.trim()&&has(job.slides[page-1].data[from])&&has(p.data[to]),'跨页标识丢失 '+token);
   if(fixed)requireThat(src.box.every((v,k)=>Math.abs(v-dest.box[k])<.01),'跨页位置改变 '+token);
   (b.links??=[]).push({...l,start:src.box,end:dest.box});
  }
 }
}
export function drawPart(ctx,o,v){
 const {d,s,color,put,check,inch}=ctx,[x,y,w,h]=o.box;
 const tag=o.key||o.kind;
 const text=(value,b,opts={})=>put(String(value),b,{name:tag+'.label',align:'center',size:o.size||13,...opts});
 const line=(a,b,c,e,tint='muted',width=1,arrow=false,dash=false)=>
  d.line(s,inch(a),inch(b),inch(c),inch(e),{color:color(tint),width,arrow,...(dash?{dashType:'dash'}:{})});
 const dot=(a,b,r,tint,hollow=false,id='')=>{
  const col=color(tint);
  d.ellipse(s,inch(a-r),inch(b-r),inch(2*r),inch(2*r),hollow?color('white'):col,
    {objectName:tag+'.'+id,line:{color:col,width:1.5}});
 };
 const info={};
 const ink=o.color||'accent';
 if(o.kind==='path'){
  const pts=o.points;
  check(pts?.length>=2&&pts.every(a=>a.length===2&&a.every(Number.isFinite)&&a[0]>=0&&a[0]<=w&&a[1]>=0&&a[1]<=h),'路径点越界');
  pts.slice(1).forEach(([u,t],j)=>line(x+pts[j][0],y+pts[j][1],x+u,y+t,ink,o.width||1.4,o.arrow&&j===pts.length-2,o.dash));
  return {points:pts.map(([u,t])=>[x+u,y+t])};
 }
 if(o.kind==='plan'){
  // A source-defined floor plan. One scale for walls, objects and routes.
  const {frame,items,paths=[]}=v;
  check(Array.isArray(frame)&&frame.length===2&&frame.every(n=>Number.isFinite(n)&&n>0)&&Array.isArray(items)&&items.length>0&&Array.isArray(paths),'场地尺寸或对象无效');
  const [sw,sh]=frame,scale=Math.min(w/sw,h/sh),ox=x+(w-sw*scale)/2,oy=y+(h-sh*scale)/2;
  const project=pt=>{
   check(Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&pt[0]>=0&&pt[0]<=sw&&pt[1]>=0&&pt[1]<=sh,'场地坐标越界');
   return [ox+scale*pt[0],oy+scale*pt[1]];
  };
  info.items=[];info.paths=[];
  items.forEach(([kind,u,t,ww,hh,label='',tint='accent',fg='white'],i)=>{
   check(['rect','dot','text','outline'].includes(kind)&&Number.isFinite(ww)&&Number.isFinite(hh)&&ww>0&&hh>0&&typeof label==='string'&&(kind!=='text'||label.trim()),'场地对象无效');
   const [a,b]=project([u,t]);project([u+ww,t+hh]);
   const box=[a,b,ww*scale,hh*scale],name=tag+'.item'+i;
   if(kind==='outline')d.highlight(s,...box.map(inch),{color:color(tint),width:1.2});
   if(kind==='dot'||kind==='rect')d[kind==='dot'?'ellipse':'rect'](s,...box.map(inch),color(tint),{objectName:name});
   if(label)text(label,box,{name:name+'.name',color:kind==='text'?tint:fg,bold:true});
   info.items.push({kind,box,label});
  });
  for(const route of paths){
   check(Array.isArray(route.points)&&route.points.length>1,'场地路径缺少端点');
   const points=route.points.map(project);
   points.slice(1).forEach(([u,t],i)=>line(...points[i],u,t,route.color||ink,route.width||2,route.arrow!==false&&i===points.length-2,!!route.dash));
   info.paths.push(points);
  }
  return info;
 }
 if(o.kind==='parts'){
  // Rectangles are quantitative component footprints in the user's reference frame.
  const {cells,base,state}=v, [sw,sh]=v.frame;
  check(sw>0&&sh>0&&cells?.length===state?.length&&/^[01]+$/.test(state)&&
   (base==null||base.length===state.length&&/^[01]+$/.test(base)),'分量或状态错误 '+tag);
  const scale=Math.min(w/sw,h/sh),ox=x+(w-sw*scale)/2,oy=y+(h-sh*scale)/2;
  const changes=[];
  cells.forEach(([a,b,c,e,name],j)=>{
   check([a,b,c,e].every(Number.isFinite)&&a>=0&&b>=0&&c>0&&e>0&&a+c<=sw&&b+e<=sh,'部件越界');
   const changed=base!=null&&base[j]!==state[j];
   if(changed)changes.push(name||String(j));
   const tint=changed?o.emphasis||'hot':state[j]==='1'?ink:o.off||'E6E3EA';
   const bnd=[ox+a*scale,oy+b*scale,c*scale,e*scale];
   d.rect(s,...bnd.map(inch),color(tint),{objectName:tag+' '+(name||j),...(changed&&state[j]==='0'?{fill:{color:color(tint),transparency:100},line:{color:color(tint),width:1.8,dashType:'dash'}}:{})});
   if(o.names&&name)text(name,bnd,{color:state[j]==='1'?'white':'body',bold:true,size:o.size||11});
  });
  return {changes,distance:changes.length,state};
 }
 check(o.kind==='ruler','未知局部 '+o.kind);
 const {min,max,rows,ticks=[],guides=[],bands=[]}=v;
 const left=o.left??87,right=o.right??35,pad=o.pad??32;
 const start=x+left,span=w-left-right,top=y+pad,bottom=y+h-pad;
 const project=t=>{check(Number.isFinite(t)&&t>=min&&t<=max,'刻度之外 '+tag+' '+t);return start+span*(t-min)/(max-min)};
 check(Number.isFinite(min)&&Number.isFinite(max)&&max>min&&rows?.length&&span>10&&bottom>top&&pad>=15&&left>=0&&right>=0,'无效标尺 '+tag);
 const pitch=(bottom-top)/rows.length,r=o.radius||4;
 const head=o.size||12;
 check(r>0&&left>=r&&right>=r&&pitch>2*r,'标尺边距或点径无效 '+tag);
 info.events=[];info.guides=[];
 for(const band of bands){
  const a=project(band.lo),b=project(band.hi);
  check(a<b,'区间无效');
  d.rect(s,inch(a),inch(top),inch(b-a),inch(bottom-top),color(band.fill||'pale'));
  if(band.label)text(band.label,[a,y,b-a,pad],{color:band.color||ink,bold:true,size:band.size||head});
 }
 for(const t of ticks){
  const a=project(t.at);
  line(a,top,a,bottom,'DFDBE2',.6);
  if(t.label)text(t.label,[a-26,bottom,52,pad],{size:t.size||head,color:t.color||'muted',bold:!!t.color});
 }
 for(const g of guides){
  const a=project(g.at);
  const first=g.from??0,last=g.through??rows.length-1;
  check(Number.isInteger(first)&&Number.isInteger(last)&&first>=0&&first<=last&&last<rows.length,'参照线跨错组 '+tag);
  const lo=top+first*pitch,hi=top+(last+1)*pitch;
  line(a,lo-1,a,hi+1,g.color||'hot',g.width||1.6,false,g.dash);
  const tw=g.w||120;
  const bx=g.align==='right'?a-tw:g.align==='left'?a:a-tw/2;
  if(g.label)text(g.label,[bx,y,tw,pad],{size:g.size||head,bold:true,align:g.align||'center',color:g.color||'hot'});
  info.guides.push({at:g.at,x:a,lo,hi,first,last});
 }
 rows.forEach((row,i)=>{
  const mid=top+(i+.5)*pitch, c=row.color||ink;
  if(row.label)text(row.label,[x,mid-pitch/2,left-8,pitch],{align:'right',bold:true,color:c,size:o.labelSize||head});
  if(row.note)text(row.note,[x+w-right+6,mid-pitch/2,right-6,pitch],{align:'left',bold:true,color:c});
  if(o.baseline!==false)line(start,mid,start+span,mid,'C9C4CE',.7);
  const occupied=[];
  const events=[...(row.events||[])].sort((a,b)=>a.at-b.at);
  if(row.join){
   check(events.length===2,'成对事件必须恰好有两个端点');
   line(project(events[0].at),mid,project(events[1].at),mid,c,row.width||2.5);
  }
  for(const e of events){
   const a=project(e.at),tint=e.color||c;
   let lane=0;
   while(occupied[lane]>a-2*r-2)lane++;
   occupied[lane]=a;
   check(!row.join||lane===0,'两端过近，放大时间窗口 '+tag);
   const yy=mid+(lane%2?1:-1)*Math.ceil(lane/2)*(2*r+2);
   check(Math.abs(yy-mid)+r<=pitch/2,'点位过密，增高或分组 '+tag);
   dot(a,yy,r,tint,e.open,e.id);
   if(e.label){
    const tw=e.w||56;
    const bx=e.side==='left'?a-r-tw-4:e.side==='right'?a+r+4:a-tw/2;
    const by=e.side==='above'?yy-r-22:e.side==='below'?yy+r+2:yy-10;
    if(e.leader)line(a,yy+(e.side==='above'?-r:r),a+(e.dx||0),by+(e.dy||0)+(e.side==='above'?20:0),tint,1);
    text(e.label,[bx+(e.dx||0),by+(e.dy||0),tw,20],{color:tint,size:e.size||head,bold:true,align:e.side==='left'?'right':e.side==='right'?'left':'center'});
   }
   info.events.push({row:i,id:e.id,at:e.at,x:a,y:yy,open:!!e.open});
  }
 });
 return info;
}

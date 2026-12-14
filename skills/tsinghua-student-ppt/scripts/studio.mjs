/** Compile content bindings and an explicit, inspectable layout into editable PowerPoint.
 * Layout dimensions are 960 x 540 points. No master objects are injected. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const root=fileURLToPath(new URL('../references/library/pages/',import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const save=(p,data)=>{fs.mkdirSync(path.dirname(path.resolve(p)),{recursive:true});fs.writeFileSync(p,JSON.stringify(data,null,2)+'\n')};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const assert=(v,msg)=>{if(!v)throw Error(msg)};
import {execFileSync} from 'node:child_process';
const catalog=Object.fromEntries(Object.entries(read(path.join(root,'index.json'))).filter(
 ([id,r])=>/^V[0-9]{3,}$/.test(id)&&r.status==='approved'&&r.review&&r.redistributable===true));
const spec=id=>{
 assert(Object.hasOwn(catalog,id),'没有获评示范 '+id);
 const row=catalog[id],f=path.join(root,id+'.json');
 assert(hash(fs.readFileSync(f))===row.sha256,'规格已改变，请重新评审');
 const preview=path.join(root,id+'.jpg');
 assert(hash(fs.readFileSync(preview))===row.thumbnailSHA256,'预览已改变，请重新评审');
 const ref=read(f);
 assert(ref.id===id&&ref.schema==='thu.page-layout/1'&&ref.objects?.length&&ref.editorial&&!ref.source,'规格不完整或仍含私人原件信息');
 return {...ref,preview};
};
const keywords=s=>s.toLowerCase().split(/[\s，,、/]+/).filter(Boolean);
function search(args){
 let photos,group;
 for(const item of args){
  if(item.startsWith('--photos=')){photos=Number(item.split('=')[1]);assert(Number.isInteger(photos)&&photos>=0,'照片数量错误')}
  if(item.startsWith('--group='))group=item.split('=')[1];
 }
 const words=keywords(args.filter(t=>!t.startsWith('--')).join(' '));
 const ranked=[];
 for(const [id,row] of Object.entries(catalog)){
  spec(id);
  if(group&&!row.groups.includes(group)||photos<row.minPhotos)continue;
  const hits=keywords(row.terms+' '+row.name+' '+row.groups.join(' ')).filter(t=>words.some(w=>w.includes(t)||t.includes(w)));
  if(words.length&&!hits.length)continue;
  const specific=(row.signals||[]).filter(t=>words.some(w=>w.includes(t)));
  const score=specific.length*8+new Set(hits).size+(photos!==undefined&&photos>=row.minPhotos&&photos<=row.maxPhotos?1:0);
  ranked.push({id,...row,hits,score});
 }
 return ranked.sort((a,b)=>b.score-a.score);
}
function fieldReview(trace){
 const seen=new Map(),pages=[],questions=[];
 const round=n=>Math.round(n*10)/10;
 let run=0;
 for(const s of trace.slides){
  const amount=k=>round(s.objects.filter(o=>k.includes(o.kind)).reduce((v,o)=>v+o.box[2]*o.box[3]/5184,0));
  const lookups=amount(['table','chart','ruler']),used=[];
  for(const m of s.media){
   const key=m.hash+JSON.stringify(m.region??null);
   if(seen.has(key))used.push(seen.get(key));
   else seen.set(key,s.page);
  }
  const record={page:s.page,design:s.id,media:s.media.length,lookupPercent:lookups,reusedFrom:[...new Set(used)],reason:s.reason};
  pages.push(record);
  run=lookups>0?run+1:0;
  if(run===3)questions.push('第 '+(s.page-2)+'–'+s.page+' 页连续读表或读图。逐页指出这些读数改变了谁的哪个决定。只核对口径的明细移入备注。');
  if(used.length&&used.length===s.media.length)questions.push('第 '+s.page+' 页图源区域已用过。复现时请指出这次能看到的新发现，或改用实际产物。');
  if(lookups>0&&!s.media.length&&!s.objects.some(o=>['path','plan','parts'].includes(o.kind)))questions.push('第 '+s.page+' 页靠数字和文字。检查能否认出对应的现场、动作或交付物。');
 }
 return {pages,questions,scope:'按对象外框计算，含框内留白。重复使用同一原图区域可能有意。需人工复看成片。'};
}
const [action,...args]=process.argv.slice(2);
try{
 switch(action){
  case 'field-review':console.log(JSON.stringify(fieldReview(read(args[0])),null,2));break;
  case 'find':console.log(JSON.stringify(search(args),null,2));break;
  case 'show':console.log(JSON.stringify(spec(args[0]),null,2));break;
  case 'init':case 'preview':{
   const [out,...ids]=args;assert(ids.length,'请指定至少一个版式编号');
   if(ids[0]!=='custom'){
    const routes=read(path.join(root,'../sequences/routes.json'));
    const names=ids.length===1&&Object.hasOwn(routes,ids[0])?routes[ids[0]]:ids;
    assert(Array.isArray(names)&&names.length>0,'连续页为空');
    const examples=names.map(spec);
    assert(!fs.existsSync(out),'请选择新输出文件');
    if(action==='init'){
     save(out,{measured:examples.map(ref=>{
      const data={layout:ref.id,text:{},images:{},paths:{}};
      for(const o of ref.objects){
       if(o.kind==='image')data.images[o.binding]={path:'',sha256:''};
       if(o.kind==='text')data.text[o.binding]={runs:o.runStyles.map(()=>'')};
       if(o.pathBinding)data.paths[o.pathBinding]={};
      }
      return {id:ref.id,cue:'',sources:[],data};
     })});break
    }
    const {default:Pptx}=await import('pptxgenjs');const deck=new Pptx();deck.layout='LAYOUT_WIDE';
    for(const ref of examples)deck.addSlide().addImage({path:ref.preview,x:0,y:0,w:13.333333,h:7.5});
    await deck.writeFile({fileName:out});break
   }
   throw Error('严格模式禁用自定版式，请选库内版式');
  }
  case 'build':{
   const job=read(args[0]);
   assert(!job.slides && Array.isArray(job.measured) && job.measured.length,'仅接受已登记的成品规格');
   for(const page of job.measured)spec(page.id);
   execFileSync(process.platform==='win32'?'python':'python3',[path.join(root,'../../../scripts/sequence.py'),...args],{stdio:'inherit'});
   break;
  }
  default:throw Error('find 关键词 | show ID | init NEW.json ID... | preview OUT.pptx ID... | build JOB.json OUT.pptx');
 }
}catch(e){console.error(e.message);process.exitCode=1}

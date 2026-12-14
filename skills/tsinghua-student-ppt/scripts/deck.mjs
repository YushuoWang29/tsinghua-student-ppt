import pptxgen from 'pptxgenjs';
import JSZip from 'jszip';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const C = Object.freeze({ purple:'660874', ink:'271D2B', muted:'6F6475', pale:'F4EDF6', line:'D8CBDD', white:'FFFFFF', dark:'211127', teal:'167C80', gold:'C28B34', red:'B54141', gray:'9E98A2' });

export function imageDimensions(file) {
  const b=fs.readFileSync(file);
  if(b.length>24 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
    return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
  if(b[0]===255 && b[1]===216) {
    let i=2;
    while(i+9<b.length) {
      if(b[i]!==255) {i++;continue;}
      while(b[i]===255)i++;
      const marker=b[i++];
      if(marker===216||marker===217||(marker>=208&&marker<=215))continue;
      const n=b.readUInt16BE(i);
      if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))
        return {width:b.readUInt16BE(i+5),height:b.readUInt16BE(i+3)};
      if(n<2)break;
      i+=n;
    }
  }
  throw new Error(`Image dimensions unavailable. Use PNG/JPEG or add a native image with explicit sizing: ${file}`);
}

// In PptxGenJS 4.0.1 a true zero can be serialized as <v></v> in
// Sheet1. Repair only cells whose corresponding cached chart point is 0.
// A missing sample must stay missing.
async function restoreWorkbookZeros(zip,chartName,xml) {
  const zeros=new Set();
  for(const ref of xml.matchAll(/<c:val>\s*<c:numRef>([\s\S]*?)<\/c:numRef>/g)) {
    const range=ref[1].match(/<c:f>Sheet1!\$([A-Z]+)\$(\d+):\$\1\$(\d+)<\/c:f>/);
    if(!range)continue;
    for(const pt of ref[1].matchAll(/<c:pt idx="(\d+)">\s*<c:v>([^<]+)<\/c:v>/g)){
      if(pt[2].trim()!=='' && Number(pt[2])===0)
        zeros.add(range[1]+(Number(range[2])+Number(pt[1])));
    }
  }
  if(!zeros.size)return;
  const relations=await zip.file('ppt/charts/_rels/'+path.posix.basename(chartName)+'.rels').async('string');
  const target=relations.match(/Target="(\.\.\/embeddings\/[^"]+\.xlsx)"/)?.[1];
  if(!target)return;
  const name=path.posix.join('ppt/charts',target);
  const book=await JSZip.loadAsync(await zip.file(name).async('nodebuffer'));
  const sheet='xl/worksheets/sheet1.xml',before=await book.file(sheet).async('string');
  const after=before.replace(/(<c r="([A-Z]+\d+)"[^>]*><v>)<\/v>/g,(all,prefix,cell)=>
    zeros.has(cell)?prefix+'0</v>':all);
  if(before!==after){
    book.file(sheet,after);
    zip.file(name,await book.generateAsync({type:'nodebuffer',compression:'DEFLATE'}));
  }
}

/** Editable primitives used by free compositions and the documented page examples. */
export class Deck {
  constructor({title='',author='',font='Microsoft YaHei',subject='',theme={}}={}) {
    this.pptx = new pptxgen();
    this.pptx.layout='LAYOUT_WIDE';
    this.pptx.author=author; this.pptx.subject=subject; this.pptx.title=title;
    this.pptx.company=''; this.pptx.lang='zh-CN';
    this.pptx.theme={headFontFace:font,bodyFontFace:font,lang:'zh-CN'};
    this.font=font; this.records=[]; this.colors={...C,...theme};
    for (const [name,bg,fg] of [['light',this.colors.white,this.colors.muted],['dark',this.colors.dark,'C8B9CF']]) {
      this.pptx.defineSlideMaster({title:name,background:{color:bg},
        objects:[{line:{x:0.5,y:7.05,w:12.32,h:0,line:{color:name==='dark'?'62486C':C.line,width:0.5}}}],
        slideNumber:{x:12.4,y:7.1,w:0.38,h:0.18,fontFace:font,fontSize:9,color:fg,align:'right',margin:0}});
    }
  }
  blankSlide({title='',background=this.colors.white,section=''}={}) {
    const s=this.pptx.addSlide();
    s.background={color:background};s._qaIndex=this.records.length;
    this.records.push({title,section,cover:false,blank:true,objects:[]});
    return s;
  }
  slide(title,{section='',source='',dark=false,cover=false}={}) {
    const s=this.pptx.addSlide(cover?{}:{masterName:dark?'dark':'light'});
    s.background={color:dark?this.colors.dark:this.colors.white}; s._qaIndex=this.records.length;
    this.records.push({title,section,cover,objects:[]});
    if(!cover) {
      if(section) this.text(s,section,0.53,0.22,11.9,0.22,{size:10.5,color:dark?'C8B9CF':C.muted});
      this.text(s,title,0.5,0.63,12.3,0.55,{size:29,bold:true,color:dark?C.white:C.purple,name:'Title'});
      if(source) this.text(s,source,0.53,7.1,11.5,0.18,{size:9,color:dark?'C8B9CF':C.muted,name:'Source'});
    }
    return s;
  }
  record(s,type,x,y,w,h,name) { this.records[s._qaIndex].objects.push({type,x,y,w,h,name}); }
  text(s,text,x,y,w,h,{size=22,color=this.colors.ink,bold=false,align='left',valign='top',name='',...opts}={}) {
    s.addText(text,{x,y,w,h,fontFace:this.font,fontSize:size,color,bold,align,valign,margin:0,
      breakLine:false,paraSpaceAfterPt:0,wrap:true,lang:'zh-CN',objectName:name||`Text ${this.records[s._qaIndex].objects.length+1}`,...opts});
    this.record(s,'text',x,y,w,h,name||String(typeof text==='string'?text:'rich text').slice(0,60));
  }
  rect(s,x,y,w,h,fill=C.pale,opts={}) {
    s.addShape(this.pptx.ShapeType.rect,{x,y,w,h,line:{color:fill,transparency:100},fill:{color:fill},...opts});
    this.record(s,'shape',x,y,w,h,opts.objectName||'rectangle');
  }
  ellipse(s,x,y,w,h,fill=C.purple,opts={}) {
    s.addShape(this.pptx.ShapeType.ellipse,{x,y,w,h,line:{color:fill,transparency:100},fill:{color:fill},...opts});
    this.record(s,'shape',x,y,w,h,opts.objectName||'ellipse');
  }
  line(s,x1,y1,x2,y2,{color=C.purple,width=1.5,arrow=false,...opts}={}) {
    // OOXML extents must be nonnegative; flip flags preserve endpoint direction.
    s.addShape(this.pptx.ShapeType.line,{x:Math.min(x1,x2),y:Math.min(y1,y2),w:Math.abs(x2-x1),h:Math.abs(y2-y1),
      flipH:x2<x1,flipV:y2<y1,line:{color,width,endArrowType:arrow?'triangle':'none',...opts}});
    this.record(s,'line',Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1),'line');
  }
  image(s,file,x,y,w,h,{fit='contain',alt='',focusX=.5,focusY=.5,region=null,...opts}={}) {
    if(!fs.existsSync(file)) throw new Error(`Missing image: ${file}`);
    const dim=imageDimensions(file);
    if(w<=0||h<=0)throw new Error('Image frame dimensions must be positive');
    if(fit==='crop'||region) {
      const r=region||{left:0,top:0,width:1,height:1};
      if(![r.left,r.top,r.width,r.height,focusX,focusY].every(Number.isFinite)||r.left<0||r.top<0||r.width<=0||r.height<=0||r.left+r.width>1.000001||r.top+r.height>1.000001||focusX<0||focusX>1||focusY<0||focusY>1)
        throw new Error('Crop region and focus must be inside the source image (0..1)');
      const rw=dim.width*r.width,rh=dim.height*r.height,k=Math.max(w/rw,h/rh);
      const px=dim.width*r.left+(rw-w/k)*focusX,py=dim.height*r.top+(rh-h/k)*focusY;
      s.addImage({path:file,x,y,w:dim.width*k,h:dim.height*k,sizing:{type:'crop',x:px*k,y:py*k,w,h},altText:alt,...opts});
    } else {
      const scale=Math.min(w/dim.width,h/dim.height), iw=dim.width*scale,ih=dim.height*scale;
      s.addImage({path:file,x:x+(w-iw)/2,y:y+(h-ih)/2,w:iw,h:ih,altText:alt,...opts});
    }
    this.record(s,'image',x,y,w,h,alt||path.basename(file));
  }
  mask(s,x,y,w,h,{color='000000',transparency=40,...opts}={}) {
    if(transparency<0||transparency>100)throw new Error('Transparency must be 0..100');
    this.rect(s,x,y,w,h,color,{fill:{color,transparency},...opts});
  }
  highlight(s,x,y,w,h,{color=this.colors.gold,width=2,...opts}={}) {
    this.rect(s,x,y,w,h,color,{fill:{color,transparency:100},line:{color,width},...opts});
  }
  chart(s,type,data,x,y,w,h,opts={}) {
    if(!Array.isArray(data)||!data.length) throw new Error('Chart needs nonempty data');
    s.addChart(type,data,{x,y,w,h,fontFace:this.font,chartColors:[this.colors.purple,this.colors.teal,this.colors.gold],
      showLegend:true,legendPos:'b',legendFontFace:this.font,legendFontSize:14,
      catAxisLabelFontFace:this.font,catAxisLabelFontSize:14,valAxisLabelFontFace:this.font,valAxisLabelFontSize:14,
      dataLabelFontFace:this.font,titleFontFace:this.font,catAxisTitleFontFace:this.font,
      valAxisTitleFontFace:this.font,serAxisLabelFontFace:this.font,serAxisTitleFontFace:this.font,
      showTitle:false,showBorder:false,showValue:false,showCatName:false,
      catAxisLineColor:C.line,valAxisLineColor:C.line,
      valGridLine:{color:'E5DEE8',width:0.5},
      lineDataSymbol:'circle',lineDataSymbolSize:6,lineSize:2,
      ...opts});
    this.record(s,'chart',x,y,w,h,opts.objectName||String(type));
  }
  table(s,rows,x,y,w,h,opts={}) {
    s.addTable(rows,{x,y,w,h,fontFace:this.font,fontSize:18,color:C.ink,border:{type:'solid',color:C.line,pt:0.5},
      fill:C.white,margin:6,autoPage:false,...opts});
    this.record(s,'table',x,y,w,h,'table');
  }
  notes(s,cues=[],sources=[]) {
    s.addNotes(['讲述',...cues,'','来源与口径',...sources].join('\n'));
  }
  async save(file) {
    fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
    await this.pptx.writeFile({fileName:file,compression:true});
    // PptxGenJS 4 writes Latin font declarations in charts. PowerPoint can
    // substitute another CJK face unless the corresponding East Asian font
    // is explicit. Keep the authored face and all chart data unchanged.
    const zip=await JSZip.loadAsync(fs.readFileSync(file));
    for(const name of Object.keys(zip.files).filter(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n))) {
      const xml=await zip.file(name).async('string');
      const patched=xml.replace(/<a:(defRPr|rPr|endParaRPr)(\s[^>]*)?>([\s\S]*?)<\/a:\1>/g,(all,tag,attrs='',body)=>{
        if(!/<a:latin\b[^>]*typeface="[^"]*"[^>]*\/>/.test(body)) return all;
        const clean=body.replace(/<a:(?:ea|cs)\b[^>]*\/>/g,'');
        return `<a:${tag}${attrs}>${clean.replace(/(<a:latin\b[^>]*typeface="([^"]*)"[^>]*\/>)/,
          (_,latin,face)=>`${latin}<a:ea typeface="${face}"/><a:cs typeface="${face}"/>`)}</a:${tag}>`;
      });
      await restoreWorkbookZeros(zip,name,patched);
      zip.file(name,patched);
    }
    // For repeated placements keep the original binary once. PowerPoint stores
    // focus, crop and alt text on the picture, independent of its image part.
    const original=new Map(),alias=new Map();
    for(const name of Object.keys(zip.files).filter(n=>/^ppt\/media\/image-[^/]+\.(png|jpe?g)$/i.test(n))) {
      const digest=createHash('sha256').update(await zip.file(name).async('nodebuffer')).digest('hex');
      if(original.has(digest))alias.set(path.posix.basename(name),original.get(digest));
      else original.set(digest,path.posix.basename(name));
    }
    if(alias.size){
      for(const name of Object.keys(zip.files).filter(n=>n.startsWith('ppt/')&&n.endsWith('.rels'))) {
        const xml=await zip.file(name).async('string');
        const updated=xml.replace(/Target="\.\.\/media\/([^"]+)"/g,(all,file)=>
          alias.has(file)?'Target="../media/'+alias.get(file)+'"':all);
        if(updated!==xml)zip.file(name,updated);
      }
      for(const file of alias.keys())zip.remove('ppt/media/'+file);
    }
    if(alias.size||Object.keys(zip.files).some(n=>/^ppt\/charts\/chart\d+\.xml$/.test(n)))
      fs.writeFileSync(file,await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}));
    fs.writeFileSync(file.replace(/\.pptx$/i,'.geometry.json'),JSON.stringify({width:13.333333,height:7.5,slides:this.records},null,2));
    return file;
  }
}

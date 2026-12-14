"""Read-only material inventory. Extract text, photo contact sheets and optional video frames.
The outputs record extraction coverage, not semantic understanding or factual verification.
Optional dependencies: Pillow (photos), PyMuPDF (PDF), ffprobe/ffmpeg (video).
"""
import argparse
import csv
import hashlib
import json
import os
import shutil
import subprocess
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

TEXT={'.txt','.md','.csv','.tsv','.json','.srt','.vtt','.log'}
PHOTOS={'.jpg','.jpeg','.png','.webp','.bmp','.tif','.tiff'}
VIDEO={'.mp4','.mov','.mkv','.avi','.webm','.m4v'}
IGNORED_DIRS={'.git','node_modules','__pycache__','.venv','venv'}

def source_files(root,out):
    for directory,dirs,files in os.walk(root):
        dirs[:]=sorted(d for d in dirs if d not in IGNORED_DIRS and (Path(directory)/d).resolve()!=out)
        for name in sorted(files):
            file=Path(directory)/name
            if file.is_file() and out not in file.resolve().parents and not name.startswith('~$'):yield file

def office_text(file):
    with zipfile.ZipFile(file) as z:
        if file.suffix.lower()=='.docx':
            root=ET.fromstring(z.read('word/document.xml'))
            ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
            return '\n'.join(''.join(n.text or '' for n in p.findall('.//w:t',ns)) for p in root.findall('.//w:p',ns))
        if file.suffix.lower()=='.pptx':
            ns={'a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
            names=sorted((n for n in z.namelist() if n.startswith('ppt/slides/slide') and n.endswith('.xml') and '/_rels/' not in n),key=lambda n:int(Path(n).stem[5:]))
            return '\n\n'.join(f'## {Path(n).stem}\n'+'\n'.join(''.join(t.text or '' for t in p.findall('.//a:t',ns)) for p in ET.fromstring(z.read(n)).findall('.//a:p',ns)) for n in names)+'\n\n[文本提取可能包含隐藏或动画对象；布局与最终可见状态须渲染查看。]'
        ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        strings=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            strings=[''.join(t.text or '' for t in s.findall('.//s:t',ns)) for s in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('s:si',ns)]
        sections=[]
        for name in sorted(n for n in z.namelist() if n.startswith('xl/worksheets/sheet') and n.endswith('.xml')):
            rows=[]
            for row in ET.fromstring(z.read(name)).findall('.//s:row',ns):
                cells=[]
                for c in row.findall('s:c',ns):
                    value=c.findtext('s:v','',ns)
                    if c.get('t')=='s':value=strings[int(value)] if value else ''
                    elif c.get('t')=='inlineStr':value=''.join(t.text or '' for t in c.findall('.//s:t',ns))
                    formula=c.findtext('s:f',None,ns)
                    cells.append(f'{c.get("r")}: {value}'+(f' [formula={formula}; cached value]' if formula is not None else ''))
                rows.append(' | '.join(cells))
            sections.append(f'## {name}\n'+'\n'.join(rows))
        return '\n\n'.join(sections)+'\n[工作表名称、日期格式、公式缓存和图表须再核对；此提取不重算公式。]'

def inventory(root,out,video_frames=6,ffmpeg_path=None,ffprobe_path=None):
    root=root.resolve();out=out.resolve()
    if root==out:raise ValueError('Output directory must differ from the source directory')
    out.mkdir(parents=True,exist_ok=True);(out/'text').mkdir(exist_ok=True)
    items=[];images=[];seen={}
    for file in source_files(root,out):
        rel=file.relative_to(root).as_posix();key=hashlib.sha256(rel.encode()).hexdigest()[:12]
        item={'id':key,'file':rel,'bytes':file.stat().st_size,'status':'indexed','semantic_review':'not_reviewed'}
        ext=file.suffix.lower();text=None
        try:
            if ext in TEXT:
                raw=file.read_bytes()
                try:text=raw.decode('utf-8-sig')
                except UnicodeDecodeError:text=raw.decode('gb18030')
                item['status']='text_extracted'
            elif ext in {'.docx','.pptx','.xlsx'}:
                text=office_text(file);item['status']='text_extracted'
            elif ext=='.pdf':
                import fitz
                with fitz.open(file) as pdf:
                    text='\n\n'.join(f'## PDF page {i+1}\n'+page.get_text() for i,page in enumerate(pdf))
                    item['pages']=len(pdf);item['status']='text_extracted'
                    if len(text.strip())<len(pdf)*40:item['warning']='Sparse text: inspect rendered pages; scans require OCR'
            elif ext in PHOTOS:
                from PIL import Image,ImageOps
                with Image.open(file) as im:
                    im=ImageOps.exif_transpose(im);item['width'],item['height']=im.size
                item['status']='image_indexed'
                item['aspect']=round(item['width']/item['height'],4)
                content=hashlib.sha256(file.read_bytes()).hexdigest()
                item['sha256']=content
                if content in seen:item['same_file_as']=seen[content]
                else:seen[content]=key;images.append((key,file))
            elif ext in VIDEO:
                probe=ffprobe_path or shutil.which('ffprobe');ffmpeg=ffmpeg_path or shutil.which('ffmpeg')
                if probe:
                    info=json.loads(subprocess.run([str(probe),'-v','error','-show_format','-show_streams','-of','json',str(file)],capture_output=True,text=True,check=True,timeout=30).stdout)
                    duration=float(info['format'].get('duration',0))
                elif ffmpeg:
                    import re
                    info=subprocess.run([str(ffmpeg),'-hide_banner','-i',str(file)],capture_output=True,text=True,errors='replace',timeout=30)
                    match=re.search(r'Duration:\s*(\d+):(\d+):([\d.]+)',info.stderr)
                    if not match:raise RuntimeError('ffmpeg could not read duration; video content not read')
                    duration=int(match[1])*3600+int(match[2])*60+float(match[3])
                else:raise RuntimeError('ffmpeg/ffprobe unavailable; video content not read')
                item.update(duration_seconds=duration,status='video_metadata_only',audio_review='not_transcribed')
                if ffmpeg and duration>0 and video_frames>0:
                    dest=out/'video'/key;dest.mkdir(parents=True,exist_ok=True);frames=[]
                    for i in range(video_frames):
                        at=duration*(i+.5)/video_frames;target=dest/f'{i+1:02}.jpg'
                        subprocess.run([str(ffmpeg),'-v','error','-ss',str(at),'-i',str(file),'-frames:v','1','-vf','scale=960:-2','-y',str(target)],check=True,capture_output=True,timeout=60)
                        frames.append({'seconds':round(at,3),'file':target.relative_to(out).as_posix()});images.append((f'{key}@{at:.1f}s',target))
                    item['frames']=frames;item['status']='video_frames_extracted'
                item['warning']='Frames are a sampling index; inspect relevant clips and audio before quoting or claiming a complete review'
            if text is not None:
                target=out/'text'/f'{key}.md';target.write_text(text,encoding='utf8');item['text_file']=target.relative_to(out).as_posix();item['extracted_chars']=len(text)
        except Exception as exc:
            item['status']='unread';item['error']=f'{type(exc).__name__}: {exc}'
        items.append(item)
    sheets=[]
    if images:
        from PIL import Image,ImageDraw,ImageOps
        for start in range(0,len(images),24):
            subset=images[start:start+24];canvas=Image.new('RGB',(1200,((len(subset)+3)//4)*230),'#EEEAEF');draw=ImageDraw.Draw(canvas)
            for i,(key,file) in enumerate(subset):
                with Image.open(file) as im:
                    im=ImageOps.exif_transpose(im).convert('RGB');im.thumbnail((284,195));x=8+(i%4)*300;y=8+(i//4)*230;canvas.paste(im,(x+(284-im.width)//2,y))
                draw.text((x,y+200),key,fill='#241D29')
            target=out/f'contact-{start//24+1:02}.jpg';canvas.save(target,quality=90);sheets.append(target.name)
    result={'source':str(root),'items':items,'contact_sheets':sheets,'coverage_note':'Extraction and indexing only. Semantic reading, identity, claims, photo context and video audio are not verified.'}
    (out/'index.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    rows=['# 材料读取清单','','提取与索引不等于已理解或核验。原文件未修改。','','| ID | 文件 | 读取状态 |','| --- | --- | --- |']
    rows += [f'| {i["id"]} | {i["file"].replace("|","／")} | {i["status"]} |' for i in items]
    (out/'index.md').write_text('\n'.join(rows),encoding='utf8')
    return result

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf8')
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('--out',type=Path,required=True);p.add_argument('--video-frames',type=int,default=6);p.add_argument('--ffmpeg',type=Path);p.add_argument('--ffprobe',type=Path);a=p.parse_args()
    if not a.source.is_dir():p.error('source must be a directory')
    if not 0<=a.video_frames<=30:p.error('video-frames must be 0..30')
    r=inventory(a.source,a.out,a.video_frames,a.ffmpeg,a.ffprobe);print(json.dumps({'files':len(r['items']),'unread':sum(i['status']=='unread' for i in r['items']),'out':str(a.out.resolve())},ensure_ascii=False))

"""Test installation with no repository examples, private graphics or source packs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

def verify(archive,backend=None):
    env={k:v for k,v in os.environ.items() if k not in ('THU_PPT_CASE_PACK','THU_PPT_LAYOUT_PACK','NODE_PATH')}
    with tempfile.TemporaryDirectory(prefix='thu-fresh-') as tmp:
        base=Path(tmp).resolve()
        skill=base/'tsinghua-student-ppt'
        with zipfile.ZipFile(archive) as z:
            for item in z.infolist():
                p=(base/item.filename).resolve()
                if not p.is_relative_to(skill) or p.suffix.lower() not in {'.md','.json','.yaml','.py','.mjs','.ps1','.jpg',''}:
                    raise ValueError('Unsupported member '+item.filename)
                if p.suffix=='' and p!=skill/'LICENSE':raise ValueError(item.filename)
                if p.suffix=='.jpg':continue
                content=z.read(item).decode('utf-8-sig')
                if any(x in content for x in ('THU_PPT_LAYOUT_PACK','THU_PPT_CASE_PACK','@preview/private','assets/patterns','local/library-study','C:\\Users\\','F:\\工作')):
                    raise ValueError('Private or legacy reference in '+item.filename)
            z.extractall(base)
        def run(*args):
            result=subprocess.run(args,cwd=skill,check=True,env=env,capture_output=True,encoding='utf8',timeout=210)
            return result.stdout
        npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm')
        run(npm,'ci','--ignore-scripts','--no-fund','--no-audit','--prefer-offline')
        catalog=json.loads((skill/'references/library/pages/index.json').read_text('utf8'))
        from assemble_release import examples,ALLOWED,reviewed_text
        designs=reviewed_text(skill)
        for key,d in designs.items():
            shown=run(sys.executable,'scripts/atlas.py','show',key)
            if d['body'] not in shown:raise ValueError('Incomplete text: '+key)
        expected=set(ALLOWED)|set(examples(skill))|{'LICENSE'}
        if {str(p.relative_to(skill).as_posix()) for p in skill.rglob('*') if p.is_file() and 'node_modules' not in p.parts}!=expected:raise ValueError('Unexpected files')
        routes=json.loads((skill/'references/library/sequences/routes.json').read_text('utf8'))
        if len(json.loads(run('node','scripts/studio.mjs','find')))!=len(catalog):raise ValueError('Unexpected entries')
        for ident in [*catalog,*routes]:
            run('node','scripts/studio.mjs','preview',base/(ident+'.pptx'),ident)
        fn=base/'任务.json'
        attempt=subprocess.run(['node','scripts/studio.mjs','init',fn,'custom'],cwd=skill,capture_output=True)
        if attempt.returncode==0 or fn.exists():raise RuntimeError('custom must be disabled')
        key,other=list(designs)[:2]
        run(sys.executable,'scripts/strict.py','init',fn,key,'--palette','T01')
        job=json.loads(fn.read_text('utf8'))
        job['pages'][0].update(task='软件安装检查',alternative=other,why_rejected='本测试只核查第一项坐标',
                               mapping='逐个原生对象，合成测试',sources=['合成数据'],reading='仅供机器核验',speech='这页仅验证对象的位置。')
        fn.write_text(json.dumps(job,ensure_ascii=False),'utf8')
        run(sys.executable,'scripts/strict.py','plan',fn)
        output=base/'交付.pptx'
        draft=base/'draft.pptx'
        color_file=base/'tokens.json'
        run(sys.executable,'scripts/palette.py','tokens','--out',color_file)
        bindings=base/'bindings.json'
        sys.path.insert(0,str(skill/'scripts'))
        from palette import required_role
        rows=json.loads((skill/'references/library/locks.json').read_text('utf8'))['pages'][key]['anchors']
        bindings.write_text(json.dumps({row[0]:paint[1] for row in rows if (paint:=required_role(key,row[0]))},ensure_ascii=False),'utf8')
        # Deliberately synthetic position fixture. Not an approved slide or a writing sample.
        run('node','-e',r"""
const pptx=require('pptxgenjs'), deck=new pptx(), fs=require('fs');
const [key,out,file,bindings]=process.argv.slice(1), ink=require(file), roles=require(bindings);
deck.layout='LAYOUT_WIDE';
const slide=deck.addSlide();
slide.addNotes('这页仅验证对象的位置。');
for(const [name,kind,l,t,w,h] of require('./references/library/locks.json').pages[key].anchors){
  const opts={x:l/120,y:t/120,w:w/120,h:h/120,objectName:name};
  if(kind==='pic')slide.addImage({...opts,data:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='});
  else if(kind==='text')slide.addText('A',{...opts,margin:0,color:ink[roles[name]||'正文色'],fontSize:6});
  else slide.addShape(w*h?'rect':'line',{...opts,line:{color:ink[roles[name]||'题带色']},fill:{color:ink[roles[name]||'题带色']}});
}
deck.writeFile({fileName:out}).catch(e=>{console.error(e);process.exitCode=1});
""",key,draft,color_file,bindings)
        run(sys.executable,'scripts/palette.py','apply',fn,draft,output)
        report=base/'核验.json'
        run(sys.executable,'scripts/strict.py','check',fn,output,'--out',report)
        geometry=json.loads(report.read_text('utf8'))
        if geometry['issues']:raise RuntimeError(geometry['issues'])
        if data_with_speech := geometry['pages'][0].get('speech_review'):
            if data_with_speech['full_text_visible']:raise RuntimeError('Unexpected transcript duplication')
        result=json.loads(run(sys.executable,'-X','utf8','scripts/audit_pptx.py',output))
        if result['slide_count']!=1 or result['issues']:raise RuntimeError(result)
        if backend:run(sys.executable,'scripts/render.py',output,'--backend',backend,'--out',base/'render')
        return {'archive':archive.name,'zip_bytes':archive.stat().st_size,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),
                'fresh_npm_ci':True,'text_designs':list(designs),'preview_slides':len(catalog),'routes':{k:len(v) for k,v in routes.items()},'synthetic_structure':result,'checked_colors':geometry['colors'],'checked_anchors':geometry['pages'][0]['matched'],'render_backend':backend,'visual_approval':None}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive',type=Path)
    p.add_argument('--backend',choices=['powerpoint','libreoffice'])
    p.add_argument('--out',type=Path)
    a=p.parse_args()
    out=json.dumps(verify(a.archive,a.backend),ensure_ascii=False,indent=2)
    if a.out:
        a.out.parent.mkdir(exist_ok=True,parents=True)
        a.out.write_text(out+'\n','utf8')
    print(out)

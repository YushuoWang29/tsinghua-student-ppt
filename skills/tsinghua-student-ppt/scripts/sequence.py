"""Assemble only pages authored from measurements. Never accepts a source slide path."""
import hashlib, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
S=Path(__file__).resolve().parent
def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text('utf-8-sig'))
def invoke(*args):
    shell=shutil.which('powershell') or shutil.which('pwsh')
    if not shell:raise RuntimeError('This measured edition requires Windows PowerPoint')
    subprocess.run([shell,'-NoProfile','-ExecutionPolicy','Bypass',*args],check=True)
def assemble(parts,target,notes):
    if not parts or len(parts)!=len(notes):raise ValueError('Missing pages or notes')
    if any(not f.with_suffix('.build.json').exists() or
           not read(f.with_suffix('.build.json')).get('createdFromBlank') or
           read(f.with_suffix('.build.json')).get('sourcePresentationOpened') is not False for f in parts):
        raise ValueError('Each page must carry its blank-build receipt')
    with tempfile.TemporaryDirectory() as tmp:
        manifest=Path(tmp)/'pages.json'
        manifest.write_text(json.dumps([dict(path=str(p.resolve()),notes=n) for p,n in zip(parts,notes)],ensure_ascii=False),'utf-8-sig')
        invoke('-File',S/'join.ps1',manifest,target.resolve())
def build(job,output):
    data=read(job);pages=data['measured']
    if output.exists() or output.suffix.lower()!='.pptx':raise ValueError('Use a fresh PPTX output')
    reg=S.parent/'references/library/pages';idx=read(reg/'index.json')
    output.parent.mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory() as td:
        folder=Path(td);parts=[];notes=[];trace=[]
        for i,page in enumerate(pages,1):
            ident=page['id']
            if not re.fullmatch('V[0-9]{3,}',ident):raise ValueError('Unknown reference')
            row=idx[ident]
            if row.get('status')!='approved' or not row.get('review') or row.get('redistributable') is not True:
                raise ValueError('Unapproved example')
            spec=reg/(ident+'.json')
            if digest(spec)!=row['sha256']:raise ValueError('Changed specification')
            if digest(reg/(ident+'.jpg'))!=row['thumbnailSHA256']:raise ValueError('Changed thumbnail')
            layout=read(spec);bd=page['data']
            if layout.get('source') or not layout.get('editorial') or not layout.get('objects'):raise ValueError('Not a public layout')
            if not isinstance(page.get('sources'),list) or not all(isinstance(t,str) and t.strip() for t in page['sources']):raise ValueError('Invalid sources')
            if bd.get('source_copy_for_reconstruction_only') or not page.get('sources'):raise ValueError('Supply student bindings and sources')
            if layout['id']!=ident or bd['layout']!=ident:raise ValueError('ID mismatch')
            for o in layout['objects']:
                if o['kind']=='text' and not ''.join(bd['text'][o['binding']]['runs']).strip():raise ValueError('Empty text')
            for asset in bd['images'].values():
                src=(job.parent/asset['path']).resolve()
                if asset['sha256'] in {v['thumbnailSHA256'] for v in idx.values()} or not src.is_file() or src.is_relative_to(S.parent/'references') or digest(src)!=asset['sha256']:
                    raise ValueError('Use the supplied project image with its current hash')
                asset['path']=str(src)
            fn=folder/f'{i}.json';fn.write_text(json.dumps(bd,ensure_ascii=False),'utf-8-sig')
            out=folder/f'{i}.pptx'
            invoke('-File',S/'build_layout.ps1','-Spec',spec,'-Bindings',fn,'-Out',out)
            parts.append(out);notes.append(page.get('cue',''))
            trace.append(dict(id=ident,page=i,sources=page['sources'],sha256=digest(out),spec=digest(spec)))
        assemble(parts,output,notes)
        output.with_suffix('.trace.json').write_text(json.dumps(dict(pages=trace,output=digest(output)),ensure_ascii=False,indent=2),'utf8')
if __name__=='__main__':build(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())

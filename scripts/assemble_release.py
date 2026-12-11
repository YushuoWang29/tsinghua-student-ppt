"""Collect reviewed renders and build the portable skill ZIP. Run after visual QA."""
import hashlib
import importlib.util
import json
import math
import shutil
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
SKILL=ROOT/'skills/tsinghua-student-ppt'
spec=importlib.util.spec_from_file_location('audit',SKILL/'scripts/audit_pptx.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
SAMPLES={
    'professional':('v1.1/professional','把温度稳在目标附近_数值实验'),
    'social-practice':('v1.1/social-practice','工位里的学问_模拟社会实践'),
    'personal':('v1.1/personal','从第一张照片开始_个人陈述'),
}

def collect():
    for name,(folder,stem) in SAMPLES.items():
        source=ROOT/'local'/folder
        dest=ROOT/'examples'/name;dest.mkdir(parents=True,exist_ok=True)
        ppt=source/(stem+'.pptx')
        pdf=source/'preview'/(stem+'.pdf')
        report=mod.audit(ppt)
        if report['issues']:raise ValueError(f'{name}: {report["issues"]}')
        render=json.loads((source/'preview/render.json').read_text(encoding='utf8'))
        if len(render['pages'])!=report['slide_count']:raise ValueError('Render count mismatch')
        shutil.copy2(ppt,dest/'deck.pptx');shutil.copy2(pdf,dest/'deck.pdf')
        report['file']=f'examples/{name}/deck.pptx'
        (dest/'audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
        notes=['# 逐页讲述备注','', '从交付 PPTX 的原生备注读取。时长为建议分配，未经真人演练。','']
        for slide in report['slides']:
            notes.extend([f'## 第 {slide["page"]} 页','',slide['notes'],''])
        (dest/'speaker-notes.md').write_text('\n'.join(notes),encoding='utf8')
        canvas=Image.new('RGB',(1120,math.ceil(report['slide_count']/3)*235+20),'#EAE5ED')
        draw=ImageDraw.Draw(canvas)
        for i,file in enumerate(render['pages']):
            img=Image.open(source/'preview'/file).convert('RGB');img.thumbnail((360,203))
            x=10+(i%3)*370;y=10+(i//3)*235
            canvas.paste(img,(x,y));draw.text((x,y+207),str(i+1),fill='#271D2B')
        canvas.save(dest/'overview.jpg',quality=92)
        shutil.copy2(dest/'overview.jpg',source/'contact-sheet-final.jpg')
        print(f'{name}: {report["slide_count"]} slides, {len(report["charts"])} native charts')

def package():
    version=json.loads((SKILL/'package.json').read_text(encoding='utf8'))['version']
    dist=ROOT/'dist';dist.mkdir(exist_ok=True)
    target=dist/f'tsinghua-student-ppt-v{version}.zip'
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(SKILL.rglob('*')):
            if not p.is_file() or any(x in p.parts for x in ['node_modules','__pycache__']):continue
            z.write(p,Path('tsinghua-student-ppt')/p.relative_to(SKILL))
        z.write(ROOT/'LICENSE','tsinghua-student-ppt/LICENSE')
    samplezip=dist/f'tsinghua-ppt-examples-v{version}.zip'
    with zipfile.ZipFile(samplezip,'w',zipfile.ZIP_DEFLATED) as z:
        for folder in ['examples','docs','evals/professional','evals/personal','evals/social-practice',
                       'evals/v1.1','skills/tsinghua-student-ppt','tests','scripts']:
            for p in sorted((ROOT/folder).rglob('*')):
                if p.is_file() and not any(x in p.parts for x in ['node_modules','__pycache__']):
                    z.write(p,p.relative_to(ROOT))
        for name in ['LICENSE','README.md','CONTRIBUTING.md','evals/make_source_artifacts.py']:
            z.write(ROOT/name,name)
    hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [target,samplezip]}
    (dist/'SHA256SUMS.txt').write_text(''.join(f'{h}  {n}\n' for n,h in hashes.items()),encoding='utf8')
    print(json.dumps(hashes,indent=2))

if __name__=='__main__':collect();package()

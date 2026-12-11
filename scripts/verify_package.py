"""Install the released ZIP in an isolated directory and rebuild a v1.1 example."""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('archive',type=Path)
    ap.add_argument('--backend',choices=['powerpoint','libreoffice'])
    ap.add_argument('--out',type=Path)
    args=ap.parse_args()
    with tempfile.TemporaryDirectory(prefix='tsinghua-skill-install-') as dirname:
        base=Path(dirname).resolve()
        # TemporaryDirectory owns only this newly created child of the OS temp folder.
        if base.parent!=Path(tempfile.gettempdir()).resolve():raise RuntimeError('Unexpected temporary root')
        skill=base/'skills/tsinghua-student-ppt'
        with zipfile.ZipFile(args.archive) as z:
            for item in z.infolist():
                dest=(base/'skills'/item.filename).resolve()
                if not dest.is_relative_to(base/'skills'):raise ValueError('Unsafe ZIP member')
            z.extractall(base/'skills')
        if not (skill/'SKILL.md').is_file():raise ValueError('Wrong ZIP layout')
        npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm')
        subprocess.run([npm,'ci','--ignore-scripts'],cwd=skill,check=True,timeout=180)
        shutil.copytree(ROOT/'tests',base/'tests',ignore=shutil.ignore_patterns('__pycache__'))
        for name in ['personal','social-practice','professional']:
            dst=base/'evals'/name;dst.mkdir(parents=True)
            for src in (ROOT/'evals'/name).iterdir():
                if src.is_file() and src.suffix in ['.json','.py','.mjs']:
                    shutil.copy2(src,dst/src.name)
        subprocess.run([sys.executable,'-X','utf8','tests/check.py'],cwd=base,check=True,timeout=60)
        shutil.copytree(ROOT/'evals/v1.1',base/'evals/v1.1',ignore=shutil.ignore_patterns('__pycache__'))
        subprocess.run([sys.executable,'-X','utf8','tests/check_v11.py'],cwd=base,check=True,timeout=60)
        shutil.copytree(ROOT/'local/brand',base/'local/brand')
        subprocess.run(['node','evals/v1.1/build_decks.mjs','professional'],cwd=base,check=True,timeout=60)
        ppt=next((base/'local/v1.1/professional').glob('*.pptx'))
        auditfile=base/'audit.json'
        subprocess.run([sys.executable,str(skill/'scripts/audit_pptx.py'),str(ppt),'--out',str(auditfile)],check=True,timeout=60)
        report=json.loads(auditfile.read_text(encoding='utf8'))
        if args.backend:
            subprocess.run([sys.executable,str(skill/'scripts/render.py'),str(ppt),'--out',str(base/'preview'),'--backend',args.backend],check=True,timeout=180)
        result={'archive':args.archive.name,'fresh_npm_ci':True,'regression_tests':10,
                'sample_rebuilt':'professional','slide_count':report['slide_count'],
                'issues':report['issues'],'native_render_backend':args.backend or 'not run'}
        if args.out:
            args.out.parent.mkdir(parents=True,exist_ok=True)
            args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
        print(json.dumps(result,ensure_ascii=False))

if __name__=='__main__':main()

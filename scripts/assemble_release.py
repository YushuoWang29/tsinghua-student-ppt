"""Build the portable Codex ZIP. Never collect research assets or old decks."""
import hashlib, json, zipfile, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills/tsinghua-student-ppt'
ALLOWED = ['SKILL.md','agents/openai.yaml','package.json','package-lock.json',
           'scripts/atlas.py','scripts/strict.py','scripts/palette.py','references/palettes.json','references/colors.md','references/library/locks.json','scripts/deck.mjs','scripts/studio.mjs','scripts/composition.mjs','scripts/layout.py','scripts/render.py','scripts/audit_pptx.py',
           'scripts/index_materials.py','scripts/fetch_brand.py',
           'scripts/build_layout.ps1','scripts/finish_layout.py','scripts/sequence.py','scripts/join.ps1',
           'references/brand.md','references/production.md','references/materials.md','references/work-story.md',
           'references/library/designs.json','references/library/pages/index.json','references/library/sequences/routes.json']

def examples(skill):
    folder=skill/'references/library/pages'
    registry=json.loads((folder/'index.json').read_text('utf8'))
    routes=json.loads((folder.parent/'sequences/routes.json').read_text('utf8'))
    files={}
    for group,pages in routes.items():
        if not group.startswith('@') or not isinstance(pages,list) or not pages or any(i not in registry for i in pages):raise ValueError('Unknown page in group')
    for ident,row in registry.items():
        if not re.fullmatch(r'V[0-9]{3,}',ident) or row.get('status')!='approved' or not row.get('review') or row.get('redistributable') is not True:
            raise ValueError('Not reviewed for public use: '+ident)
        for suffix,key in [('.json','sha256'),('.jpg','thumbnailSHA256')]:
            f=folder/(ident+suffix)
            if f.is_symlink() or hashlib.sha256(f.read_bytes()).hexdigest()!=row[key]:raise ValueError('Changed example: '+ident)
            if suffix=='.jpg' and not f.read_bytes().startswith(b'\xff\xd8\xff'):raise ValueError('Invalid JPEG')
            if suffix=='.json':
                spec=json.loads(f.read_text('utf8'))
                if spec.get('source') or spec.get('source_copy_for_reconstruction_only') or spec['id']!=ident or spec['schema']!='thu.page-layout/1' or not spec.get('objects') or not spec.get('editorial'):raise ValueError('Incomplete measured example')
            files[f.relative_to(skill).as_posix()]=f
    return files

# Fingerprints of the public text descriptions and structural anchors.
TEXT_DIGEST = '9ed43a4c499a0021865a86146ba3d766e2e4baca80e55b1c548bc4a2b85cd39e'

LOCK_DIGEST = 'ce7e5b6f3f6a7e8d17d4c30bdec62c4ab339ee660782a94a654c9886d1c0362d'

PALETTE_DIGEST = '8c3ceeaf18a8e681e0d12af0faafbdcc5e74a2db0f4b8d715bb333739dbf4570'

def reviewed_text(skill):
    path = skill / 'references/library/designs.json'
    if path.is_symlink() or hashlib.sha256(path.read_bytes()).hexdigest() != TEXT_DIGEST:
        raise ValueError('Unreviewed design text')
    constraints = path.with_name('locks.json')
    if constraints.is_symlink() or hashlib.sha256(constraints.read_bytes()).hexdigest() != LOCK_DIGEST:
        raise ValueError('Unexpected layout constraints')
    palette=skill/'references/palettes.json'
    if palette.is_symlink() or hashlib.sha256(palette.read_bytes()).hexdigest()!=PALETTE_DIGEST:
        raise ValueError('Unexpected global color library')
    return json.loads(path.read_text('utf8'))

def package():
    reviewed_text(SKILL)
    version=json.loads((SKILL/'package.json').read_text(encoding='utf8'))['version']
    target=ROOT/f'dist/tsinghua-student-ppt-v{version}.zip'
    target.parent.mkdir(exist_ok=True)
    files={f: SKILL/f for f in ALLOWED}
    files['LICENSE']=ROOT/'LICENSE'
    files.update(examples(SKILL))
    extras={f.relative_to(SKILL).as_posix() for f in (SKILL/'references').rglob('*') if f.is_file()}-set(files)
    if extras:raise ValueError('Unregistered references: '+str(extras))
    with zipfile.ZipFile(target,'w') as z:
        for name,p in sorted(files.items()):
            if p.is_symlink() or not p.resolve().is_relative_to(ROOT):raise ValueError(name)
            z.writestr(zipfile.ZipInfo(f'{SKILL.name}/{name}'),p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    size=target.stat().st_size
    if size>5*1024**2:raise ValueError('ZIP exceeds internal size budget')
    checksum=hashlib.sha256(target.read_bytes()).hexdigest()
    target.with_suffix('.sha256').write_text(f'{checksum}  {target.name}\n',encoding='utf8')
    print(f'{target.name}  {size} bytes  {len(files)} entries  {checksum}')
    return target

if __name__=='__main__':package()

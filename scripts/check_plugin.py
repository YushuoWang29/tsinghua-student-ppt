"""Compare the npm tarball to the source-filtered portable skill."""
import json
from pathlib import Path
import sys
import tarfile
import zipfile

def check(tarball, archive):
    root = Path(__file__).resolve().parents[1]
    with zipfile.ZipFile(archive) as z:
        files = {'package/skills/' + n: z.read(n) for n in z.namelist()
                 if not n.endswith('/LICENSE')}
    for name in ('LICENSE', 'README.md', 'index.js', 'cordis.patch.yml', 'package.json'):
        files['package/' + name] = (root / name).read_bytes()
    with tarfile.open(tarball) as t:
        if sorted(t.getnames()) != sorted(files):
            raise ValueError('Unexpected package contents')
        for m in t:
            if not m.isfile() or t.extractfile(m).read() != files[m.name]:
                raise ValueError(m.name)
    manifest = json.loads(files['package/package.json'])
    patch = manifest['dsh']['bundle']['patch']
    if patch != './cordis.patch.yml' or manifest['name'] not in files['package/'+patch[2:]].decode():
        raise ValueError('Incorrect DSH bundle')
    print(f"{manifest['name']} {manifest['version']} verified ({len(files)} files)")

if __name__ == '__main__':
    check(*sys.argv[1:])

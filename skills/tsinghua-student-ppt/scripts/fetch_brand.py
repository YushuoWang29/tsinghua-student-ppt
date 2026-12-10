"""Fetch original, unmodified assets from Tsinghua's official VI site."""
import argparse
import hashlib
import json
from pathlib import Path
import urllib.request

ASSETS = {
    'tsinghua-emblem.jpg': 'https://vi.tsinghua.edu.cn/__local/8/1C/21/2F02A66E31BF084FE340463BB47_B9A95F73_185BC.jpg',
    'official-color-spec.jpg': 'https://vi.tsinghua.edu.cn/__local/E/EE/9A/C95C359206F107AEBB7A35DFA22_200C5F15_28D6E.jpg',
}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('out', type=Path)
    args = p.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    manifest = []
    for name, url in ASSETS.items():
        with urllib.request.urlopen(url, timeout=30) as response:
            data = response.read()
        if not data.startswith(b'\xff\xd8\xff'):
            raise ValueError(f'Expected JPEG, received another format: {url}')
        (args.out / name).write_bytes(data)
        manifest.append({'file': name, 'url': url, 'sha256': hashlib.sha256(data).hexdigest(),
                         'rights': 'Tsinghua University; not covered by this repository MIT license'})
    (args.out / 'sources.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'Fetched {len(manifest)} official assets into {args.out.resolve()}')

if __name__ == '__main__':
    main()

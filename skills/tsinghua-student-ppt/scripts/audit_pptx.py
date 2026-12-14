"""Inspect saved PPTX objects. This is structural QA, not visual acceptance."""
import argparse
import json
import io
import posixpath
import math
import re
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

NS = {'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'c': 'http://schemas.openxmlformats.org/drawingml/2006/chart'}
EMU = 914400

def audit_workbook(z, name, chart, issues):
    # The generated native bar and line charts use vertical numeric ranges on Sheet1.
    refs=[]
    for ref in chart.findall('.//c:val/c:numRef', NS):
        m=re.fullmatch(r"Sheet1!\$([A-Z]+)\$(\d+):\$\1\$(\d+)",ref.findtext('c:f','',NS))
        if not m:continue
        for cell in ref.findall('c:numCache/c:pt', NS):
            v=cell.findtext('c:v','',NS)
            if v:refs.append((m[1]+str(int(m[2])+int(cell.get('idx'))),float(v)))
    if not refs:return 0
    try:
        rels=ET.fromstring(z.read(posixpath.join('ppt/charts/_rels',posixpath.basename(name)+'.rels')))
        target=next(r.get('Target') for r in rels if r.get('Target','').lower().endswith('.xlsx'))
        book=posixpath.normpath(posixpath.join('ppt/charts',target))
        with zipfile.ZipFile(io.BytesIO(z.read(book))) as data:
            sheet=ET.fromstring(data.read('xl/worksheets/sheet1.xml'))
            values={c.get('r'):c.findtext('{*}v') for c in sheet.findall('.//{*}c') if c.get('t','n')=='n'}
        for cell,num in refs:
            v=values.get(cell)
            if not v or not math.isclose(float(v),num,rel_tol=1e-12):
                issues.append(dict(type='chart-workbook-mismatch',file=name,cell=cell,cached=num,saved=v))
        return len(refs)
    except (ValueError,KeyError,StopIteration,ET.ParseError,zipfile.BadZipFile) as e:
        issues.append(dict(type='chart-workbook-unreadable',file=name,error=str(e)))
        return 0

def audit(file):
    with zipfile.ZipFile(file) as z:
        if z.testzip():
            raise ValueError('Corrupt ZIP member')
        names = z.namelist()
        pres = ET.fromstring(z.read('ppt/presentation.xml'))
        size = pres.find('p:sldSz', NS)
        width, height = int(size.get('cx')) / EMU, int(size.get('cy')) / EMU
        slidefiles = sorted((n for n in names if re.fullmatch(r'ppt/slides/slide\d+.xml', n)),
                            key=lambda n: int(re.search(r'(\d+)\.xml', n).group(1)))
        slides, issues, fonts = [], [], Counter()
        for i, name in enumerate(slidefiles, 1):
            root = ET.fromstring(z.read(name))
            texts = [t.text or '' for t in root.findall('.//a:t', NS)]
            text = '\n'.join(texts)
            suspect = re.findall(r'图片占位|待补充|TODO|Lorem ipsum|INSERT IMAGE', text, re.I)
            if suspect:
                issues.append({'page': i, 'type': 'possible-placeholder', 'values': suspect})
            for f in root.findall('.//a:latin', NS) + root.findall('.//a:ea', NS):
                fonts[f.get('typeface')] += 1
            bounds = []
            for body in root.findall('.//a:bodyPr', NS) + root.findall('.//a:tcPr', NS):
                anchor = body.get('anchor')
                if anchor and anchor not in {'t', 'ctr', 'b', 'just', 'dist'}:
                    issues.append({'page': i, 'type': 'invalid-text-anchor', 'value': anchor})
            for ext in root.findall('.//a:ext', NS):
                if any(int(ext.get(k, '0')) < 0 for k in ('cx', 'cy')):
                    issues.append({'page': i, 'type': 'invalid-negative-extent', 'attributes': dict(ext.attrib)})
            for x in root.findall('.//p:sp/p:spPr/a:xfrm', NS) + root.findall('.//p:pic/p:spPr/a:xfrm', NS) + root.findall('.//p:graphicFrame/p:xfrm',NS):
                off, ext = x.find('a:off', NS), x.find('a:ext', NS)
                if off is None or ext is None:
                    continue
                a, b, c, d = [int(el.get(key)) / EMU for el, key in [(off,'x'),(off,'y'),(ext,'cx'),(ext,'cy')]]
                if a < -.02 or b < -.02 or a + c > width + .02 or b + d > height + .02:
                    bounds.append([round(v, 3) for v in (a,b,c,d)])
            if bounds:
                issues.append({'page': i, 'type': 'out-of-slide-check-intentional-bleed', 'boxes': bounds})
            notefile = f'ppt/notesSlides/notesSlide{i}.xml'
            notes = ''
            if notefile in names:
                nr = ET.fromstring(z.read(notefile))
                notes = '\n'.join(t.text or '' for t in nr.findall('.//a:t', NS))
            if not notes.strip():
                issues.append({'page': i, 'type': 'missing-notes'})
            slides.append({'page': i, 'text': text, 'text_shapes': len(root.findall('.//p:sp/p:txBody', NS)),
                           'pictures': len(root.findall('.//p:pic', NS)),
                           'charts': len(root.findall('.//c:chart', NS)),
                           'tables': len(root.findall('.//a:tbl', NS)), 'notes': notes})
        charts = []
        for name in names:
            if re.fullmatch(r'ppt/charts/chart\d+.xml', name):
                root = ET.fromstring(z.read(name))
                charts.append({'file': name, 'workbook_values_checked': audit_workbook(z,name,root,issues), 'has_external_data': root.find('c:externalData', NS) is not None,
                               'values': [x.text for x in root.findall('.//c:numCache/c:pt/c:v', NS)]})
        return {'file': str(file.resolve()), 'slide_count': len(slides), 'size_inches': [width,height],
                'media_count': len([n for n in names if n.startswith('ppt/media/') and not n.endswith('/')]),
                'embedded_workbooks': len([n for n in names if n.startswith('ppt/embeddings/') and n.endswith('.xlsx')]),
                'fonts': dict(fonts), 'charts': charts, 'slides': slides, 'issues': issues,
                'visual_review': 'required separately'}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('pptx', type=Path)
    p.add_argument('--out', type=Path)
    a = p.parse_args()
    report = audit(a.pptx)
    if a.out:
        a.out.parent.mkdir(parents=True, exist_ok=True)
        a.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k: report[k] for k in ['slide_count','media_count','embedded_workbooks','fonts','issues','visual_review']}, ensure_ascii=False))
    if report['issues']:
        raise SystemExit(1)

if __name__ == '__main__':
    main()

"""Retain data provenance in the editable chart workbook (idempotent)."""
from pathlib import Path
from io import BytesIO
import argparse, zipfile, xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out',type=Path,default=ROOT/'local/eval-social-v1',help='Deck output directory, same as build.mjs --out')
OUT=parser.parse_args().out.resolve()
FILE=OUT/'工序之间_社会实践答辩.pptx'
A='http://schemas.openxmlformats.org/drawingml/2006/main'
C='http://schemas.openxmlformats.org/drawingml/2006/chart'
R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
S='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
ET.register_namespace('a',A);ET.register_namespace('c',C);ET.register_namespace('r',R)

with zipfile.ZipFile(FILE) as z:
    data={n:z.read(n) for n in z.namelist()}
for n in list(data):
    if n.startswith('ppt/embeddings/') and n.endswith('.xlsx'):
        with zipfile.ZipFile(BytesIO(data[n])) as book:
            cells={k:book.read(k) for k in book.namelist()}
        ET.register_namespace('',S)
        st=ET.fromstring(cells['xl/styles.xml'])
        for e in st.findall(f'.//{{{S}}}font/{{{S}}}name'):e.set('val','Microsoft YaHei')
        cells['xl/styles.xml']=ET.tostring(st,encoding='utf-8',xml_declaration=True)
        sheet=ET.fromstring(cells['xl/worksheets/sheet1.xml'])
        sd=sheet.find(f'{{{S}}}sheetData')
        for row in list(sd):
            if row.get('r') in ('7','8'):sd.remove(row)
        for idx,txt in [(7,'Source: 教学模拟 facts.json / fieldwork.roles；不同受访者人数，合计16人'),(8,'范围：一线6、工艺设备4、管理3、培训平台3；不代表行业比例')]:
            row=ET.SubElement(sd,f'{{{S}}}row',{'r':str(idx)})
            cell=ET.SubElement(row,f'{{{S}}}c',{'r':f'A{idx}','t':'inlineStr'})
            ET.SubElement(ET.SubElement(cell,f'{{{S}}}is'),f'{{{S}}}t').text=txt
        dim=sheet.find(f'{{{S}}}dimension')
        if dim is not None:dim.set('ref','A1:B8')
        cells['xl/worksheets/sheet1.xml']=ET.tostring(sheet,encoding='utf-8',xml_declaration=True)
        b=BytesIO()
        with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as book:
            for k,v in cells.items():book.writestr(k,v)
        data[n]=b.getvalue()
with zipfile.ZipFile(FILE,'w',zipfile.ZIP_DEFLATED) as z:
    for n,v in data.items():z.writestr(n,v)
print('Embedded chart source note finalized; chart fonts are handled by Deck.save.')

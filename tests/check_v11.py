"""New behavior tests, not a visual quality score."""
import csv
import hashlib
import importlib.util
import json
import subprocess
import tempfile
import unittest
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from check import ROOT,SKILL,png,auditmod

def module(name,file):
    spec=importlib.util.spec_from_file_location(name,file);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

class V11(unittest.TestCase):
    def test_free_canvas_and_editable_crop_preserve_original(self):
        with tempfile.TemporaryDirectory(prefix='ppt-v11-') as td:
            out=Path(td);png(out/'wide.png')
            subprocess.run(['node',str(ROOT/'tests/free_canvas.mjs'),str(out)],cwd=ROOT,check=True)
            with zipfile.ZipFile(out/'free-canvas.pptx') as z:
                root=ET.fromstring(z.read('ppt/slides/slide1.xml'));ns=auditmod.NS
                self.assertEqual(root.findall('.//p:sp',ns),[],'blank slide must not insert title/footer/shapes')
                crops=root.findall('.//p:pic/p:blipFill/a:srcRect',ns)
                self.assertEqual(len(crops),3)
                self.assertAlmostEqual(float(crops[0].get('r')),50000,delta=1)
                self.assertAlmostEqual(float(crops[1].get('l')),50000,delta=1)
                self.assertAlmostEqual(float(crops[2].get('l')),25000,delta=1)
                self.assertAlmostEqual(float(crops[2].get('r')),25000,delta=1)
                self.assertIn((out/'wide.png').read_bytes(),[z.read(n) for n in z.namelist() if n.startswith('ppt/media/')])

    def test_material_index_never_equates_extraction_with_understanding(self):
        m=module('index_materials',SKILL/'scripts/index_materials.py')
        with tempfile.TemporaryDirectory(prefix='ppt-material-') as td:
            source=Path(td)/'source';source.mkdir();out=source/'derived'
            (source/'note.md').write_text('原始事实 17 人',encoding='utf8')
            (source/'unknown.bin').write_bytes(b'\x00\x01')
            with zipfile.ZipFile(source/'report.docx','w') as z:
                z.writestr('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>报告正文</w:t></w:r></w:p></w:body></w:document>')
            hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in source.iterdir()}
            r=m.inventory(source,out)
            self.assertEqual(len(r['items']),3)
            self.assertTrue(all(i['semantic_review']=='not_reviewed' for i in r['items']))
            self.assertEqual({i['file']:i['status'] for i in r['items']},{'note.md':'text_extracted','report.docx':'text_extracted','unknown.bin':'indexed'})
            self.assertEqual(len(m.inventory(source,out)['items']),3,'do not recursively index own output')
            self.assertEqual(hashes,{n:hashlib.sha256((source/n).read_bytes()).hexdigest() for n in hashes})

    def test_new_fixture_counts_and_rmse(self):
        base=ROOT/'evals/v1.1';p=json.loads((base/'personal/facts.json').read_text(encoding='utf8'));s=json.loads((base/'social-practice/facts.json').read_text(encoding='utf8'))
        self.assertEqual(sum(s['fieldwork']['roles'].values()),s['fieldwork']['people'])
        with (base/'personal/attendance.csv').open(encoding='utf8') as file:rows=list(csv.DictReader(file))
        self.assertEqual(len(rows),p['service']['unique_people'])
        self.assertEqual(sum(int(r['session1'])+int(r['session2']) for r in rows),p['service']['attendance_times'])
        for which in ['before','after']:
            rmse=(sum(x*x for x in p['project'][which])/len(p['project'][which]))**.5
            self.assertAlmostEqual(rmse,p['project'][which+'_rmse_mm'])

    def test_thermal_model_step_and_equilibrium(self):
        m=module('thermal_model',ROOT/'evals/v1.1/professional/simulate.py')
        _,a=m.run('抗饱和PI');_,b=m.run('抗饱和PI',dt_s=.1)
        self.assertLess(abs(a['overshoot_C']-b['overshoot_C']),.08)
        rows,_=m.run('抗饱和PI',target_C=80,power_max_W=20,duration_s=1800)
        equilibrium=25+20/(.3+.15*(1+.3/3))
        self.assertAlmostEqual(rows[-1]['plate_C'],equilibrium,delta=.2)

if __name__=='__main__':unittest.main(verbosity=2)

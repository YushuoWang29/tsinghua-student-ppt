"""Cross-platform regression checks. Native rendering remains a separate release check."""
import importlib.util
import json
import re
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile
import zlib
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SKILL=ROOT/'skills/tsinghua-student-ppt'
spec=importlib.util.spec_from_file_location('ppt_audit',SKILL/'scripts/audit_pptx.py')
auditmod=importlib.util.module_from_spec(spec);spec.loader.exec_module(auditmod)

def png(file):
    def chunk(t,data):
        return struct.pack('>I',len(data))+t+data+struct.pack('>I',zlib.crc32(t+data)&0xffffffff)
    rows=b''.join(b'\0'+b'\x66\x08\x74'*120 for _ in range(60))
    file.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',120,60,8,2,0,0,0))+
                     chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b''))

class Checks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory(prefix='tsinghua-ppt-test-')
        cls.out=Path(cls.temp.name);png(cls.out/'wide.png')
        subprocess.run(['node',str(ROOT/'tests/smoke.mjs'),str(cls.out)],check=True,cwd=ROOT)
        cls.file=cls.out/'smoke.pptx';cls.report=auditmod.audit(cls.file)

    @classmethod
    def tearDownClass(cls):cls.temp.cleanup()

    def test_skill_references_reachable(self):
        for file in SKILL.rglob('*.md'):
            if 'node_modules' in file.parts:continue
            for target in re.findall(r'\]\(([^)]+)\)',file.read_text(encoding='utf8')):
                if '://' in target or target.startswith('#'):continue
                self.assertTrue((file.parent/target.split('#')[0]).exists(),f'{file}: {target}')

    def test_saved_objects_and_values(self):
        r=self.report
        self.assertEqual(r['issues'],[])
        self.assertEqual(r['slide_count'],1)
        self.assertEqual(r['embedded_workbooks'],1)
        self.assertEqual(r['slides'][0]['charts'],1)
        self.assertEqual(r['slides'][0]['pictures'],2)
        self.assertEqual(r['slides'][0]['tables'],1)
        self.assertIn('中文文本保留',r['slides'][0]['text'])
        self.assertIn('17, 4',r['slides'][0]['notes'])
        self.assertEqual([float(x) for x in r['charts'][0]['values']],[17,4])

    def test_image_aspect_and_flipped_lines(self):
        ns=auditmod.NS
        with zipfile.ZipFile(self.file) as z:root=ET.fromstring(z.read('ppt/slides/slide1.xml'))
        boxes=root.findall('.//p:pic/p:spPr/a:xfrm/a:ext',ns)
        self.assertAlmostEqual(int(boxes[0].get('cx'))/int(boxes[0].get('cy')),2)
        self.assertAlmostEqual(int(boxes[1].get('cx'))/int(boxes[1].get('cy')),1)
        transforms=root.findall('.//a:xfrm',ns)
        self.assertTrue(any(x.get('flipV')=='1' for x in transforms))
        self.assertTrue(any(x.get('flipH')=='1' for x in transforms))

    def test_chart_cjk_font_is_explicit(self):
        ns=auditmod.NS
        with zipfile.ZipFile(self.file) as z:root=ET.fromstring(z.read('ppt/charts/chart1.xml'))
        checked=0
        for pr in root.iter():
            latin=pr.find('a:latin',ns)
            if latin is None:continue
            for tag in ('ea','cs'):
                face=pr.find('a:'+tag,ns)
                self.assertIsNotNone(face)
                self.assertEqual(face.get('typeface'),latin.get('typeface'))
            checked+=1
        self.assertGreater(checked,0)

    def test_corrupt_office_values_rejected(self):
        altered=self.out/'invalid.pptx'
        with zipfile.ZipFile(self.file) as src,zipfile.ZipFile(altered,'w') as dst:
            for n in src.namelist():
                data=src.read(n)
                if n=='ppt/slides/slide1.xml':
                    root=ET.fromstring(data)
                    root.find('.//a:xfrm/a:ext',auditmod.NS).set('cy','-123')
                    root.find('.//a:bodyPr',auditmod.NS).set('anchor','mid')
                    data=ET.tostring(root)
                dst.writestr(n,data)
        kinds={x['type'] for x in auditmod.audit(altered)['issues']}
        self.assertIn('invalid-negative-extent',kinds)
        self.assertIn('invalid-text-anchor',kinds)

    def test_fixture_totals_and_simulation(self):
        p=json.loads((ROOT/'evals/personal/facts.json').read_text(encoding='utf8'))
        self.assertEqual(p['experiences'][0]['results']['feedback_responses'],21)
        s=json.loads((ROOT/'evals/social-practice/facts.json').read_text(encoding='utf8'))
        self.assertEqual(sum(s['fieldwork']['roles'].values()),s['fieldwork']['distinct_interviewees'])
        self.assertEqual(sum(x['lines'] for x in s['enterprise_matrix']),s['fieldwork']['production_lines'])
        self.assertEqual(s['fieldwork']['enterprises']+s['fieldwork']['training_organizations']+s['fieldwork']['service_platforms'],s['fieldwork']['entities'])
        r=json.loads((ROOT/'evals/professional/results.json').read_text(encoding='utf8'))
        clean=r['scenarios'][0]['metrics']['mean']['rmse_cm']
        # Analytic clean-noise standard error is 2/sqrt(9) cm.
        self.assertLess(abs(clean-2/3),.04)
        self.assertEqual(len(r['scenarios']),9)
        for m in ['mean','median','trimmed']:
            bias=r['shared_bias_test']['metrics'][m]['bias_cm']-r['scenarios'][0]['metrics'][m]['bias_cm']
            self.assertAlmostEqual(bias,5,places=9)

if __name__=='__main__':unittest.main(verbosity=2)

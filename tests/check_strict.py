"""Structural gates. No reference documents or independent creator required."""
from pathlib import Path
import copy
import io
import sys
import tempfile
import unittest
import zipfile

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'skills/tsinghua-student-ppt/scripts'))
import strict as st

CARDS = st.read(st.BASE)
RULES = st.contract(CARDS)


def sample(key='S016'):
    task = st.init(CARDS, [key], 'T01')
    task['pages'][0].update(task='呈现研究进展', alternative='S022', why_rejected='另一版需要两组',
                            mapping='三组上下共同阅读', sources=['测试材料'], reading='各列上下分别对应的实物', speech='请看下排的试制品。')
    return task


class Strict(unittest.TestCase):
    def test_incomplete_and_unknown(self):
        for change in (dict(id="custom"),dict(id="S999"),dict(id=""),dict(alternative="S016"),
                       dict(alternative="X"),dict(sources=[]),dict(mapping=""),dict(reading=None)):
            p=sample()
            p['pages'][0].update(change)
            with self.assertRaises(ValueError):
                st.preflight(CARDS,p)
        with self.assertRaises(ValueError):
            st.init(CARDS,['custom'])
        with self.assertRaises(ValueError):
            st.preflight(CARDS,st.init(CARDS,['S016'],'T01'))

    def test_repetition(self):
        p=sample()
        p['pages'].append(copy.deepcopy(p['pages'][0]))
        with self.assertRaises(ValueError):
            st.preflight(CARDS,p)
        p['pages'][-1]['repeat']='二次追踪同一组对象'
        self.assertEqual(len(st.preflight(CARDS,p)),2)

    def test_live_and_reading_plans(self):
        plan = sample()
        self.assertEqual(plan['delivery'], 'live')
        for bad in ('', '待填', None, []):
            plan['pages'][0]['speech'] = bad
            with self.assertRaises(ValueError):
                st.preflight(CARDS, plan)
        del plan['pages'][0]['speech']
        with self.assertRaises(ValueError):
            st.preflight(CARDS, plan)
        plan['delivery'] = 'reading'
        self.assertNotIn('speech', st.init(CARDS, ['S016'], 'T01', 'reading')['pages'][0])
        self.assertEqual(len(st.preflight(CARDS, plan)), 1)
        plan['delivery'] = 'other'
        with self.assertRaises(ValueError):
            st.preflight(CARDS, plan)
        del plan['delivery']
        self.assertEqual(len(st.preflight(CARDS, plan)), 1)

    def test_speech_review(self):
        objects = [dict(kind='text', text='题目'), dict(kind='text', text='前排坐人'),
                   dict(kind='text', text='后排试看。')]
        self.assertTrue(st.speech_review('前排坐人，后排  试看', objects)['full_text_visible'])
        self.assertFalse(st.speech_review('前排坐人，发现字幕被遮挡。', objects)['full_text_visible'])
        self.assertFalse(st.speech_review('……', objects)['full_text_visible'])

    def test_library_mismatch(self):
        changed=copy.deepcopy(CARDS)
        changed['S016']['fit']+='x'
        with self.assertRaises(ValueError):
            st.contract(changed)
        with self.assertRaises(ValueError):
            st.preflight(changed,sample())

    def test_geometry_and_unique_assignment(self):
        for rule in RULES.values():
            rows=rule['anchors']
            objs=[dict(kind=kind if kind!='any' else 'pic',box=box) for _,kind,*box in rows]
            self.assertEqual(len(st.match(rows,list(reversed(objs)))),len(rows))
            self.assertLess(len(st.match(rows,objs[:-1])),len(rows))
        picture=dict(kind='pic',box=[20,30,400,300])
        target=['a','pic',20,30,400,300]
        self.assertEqual(len(st.match([target,target],[picture])),1)
        self.assertFalse(st.match([target],[dict(picture,box=[40,30,400,300])]))
        self.assertFalse(st.match([target],[dict(picture,kind='shape')]))
        self.assertFalse(st.match([['t','text',20,30,400,300]],[dict(kind='text',box=[0,0,1600,900])]))

    def test_presentation_order_and_missing_objects(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'fixture.pptx'
            # Reverse the normal file order and omit the original content.
            ns=st.NS
            with zipfile.ZipFile(p,'w') as z:
                z.writestr('ppt/presentation.xml',
                    f'<p:presentation xmlns:p="{ns["p"]}" xmlns:r="{ns["r"]}"><p:sldIdLst>'
                    '<p:sldId r:id="b"/><p:sldId r:id="a"/></p:sldIdLst>'
                    '<p:sldSz cx="1600" cy="900"/></p:presentation>')
                z.writestr('ppt/_rels/presentation.xml.rels','<Relationships>'+
                    ''.join(f'<Relationship Id="{c}" Type="x/slide" Target="slides/slide{i}.xml"/>'
                            for i,c in enumerate('ab',1))+'</Relationships>')
                for i in [1,2]:
                    z.writestr(f'ppt/slides/slide{i}.xml',
                        f'<p:sld xmlns:p="{ns["p"]}"><p:cSld><p:spTree/></p:cSld></p:sld>')
            with zipfile.ZipFile(p) as z:
                self.assertEqual(st.ordered(z)[0][0],'ppt/slides/slide2.xml')
            with self.assertRaises(ValueError):
                st.inspect(p,RULES,sample()['pages'])
            report=st.inspect(p,RULES,sample()['pages']*2)
            self.assertTrue(report['issues'])
            self.assertEqual([x['matched'] for x in report['pages']],[0,0])


if __name__ == '__main__':
    unittest.main()

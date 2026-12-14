"""Exercise the role compiler with native XML, independent of PowerPoint."""
from copy import deepcopy
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
import zipfile

sys.dont_write_bytecode = True
SKILL = Path(__file__).resolve().parents[1] / "skills/tsinghua-student-ppt"
sys.path.insert(0, str(SKILL / "scripts"))
import palette as p

SLIDE = "ppt/slides/slide1.xml"
CHART = "ppt/charts/chart1.xml"
GEOMETRY = {"pages":[{"part": SLIDE, "page":1, "id":"S016", "anchors":[
    {"target":["通栏线"],"actual":{"id":"8"}}, {"target":["栏名1"],"actual":{"id":"9"}}]}]}


class TestPalette(unittest.TestCase):
    def setUp(self):
        tmp=TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.draft=Path(tmp.name)/"draft.pptx"
        self.final=self.draft.with_name("答辩.pptx")
        self.plan={"palette":"T01","pages":[{"id":"S016"}]}

    def make(self, role="题带字色", patch=None):
        c=p.tokens()
        xml=f"""<p:sld xmlns:p="urn:p" xmlns:a="{p.NS}">
<p:sp><p:nvSpPr><p:cNvPr id="8"/></p:nvSpPr>
<a:solidFill><a:srgbClr val="{c['题带色']}"><a:alpha val="85000"/></a:srgbClr></a:solidFill></p:sp>
<p:sp><p:nvSpPr><p:cNvPr id="9"/></p:nvSpPr>
<p:txBody><a:rPr><a:srgbClr val="{c[role]}"/></a:rPr><a:t>正文 ABCDEF</a:t></p:txBody>
<a:ln><a:srgbClr val="{c['线条色']}"/></a:ln></p:sp>
<a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="{c['纸面色']}"/></a:gs>
<a:gs pos="100000"><a:srgbClr val="{c['浅底色']}"/></a:gs></a:gsLst></a:gradFill>
</p:sld>"""
        if patch:xml=xml.replace(patch[0],patch[1])
        with zipfile.ZipFile(self.draft,"w") as z:
            z.writestr(SLIDE,xml)
            z.writestr(CHART,f"""<a:solidFill xmlns:a="{p.NS}"><a:srgbClr val='{c["图表甲色"]}'/></a:solidFill>""")
            z.writestr("ppt/media/fig.png", b"photo")
            z.writestr("ppt/notesSlides/notesSlide1.xml",xml)

    def test_library(self):
        self.assertTrue({"T01","T02","C01","C02","C03"} <= set(p.catalog()))
        self.assertEqual(len(set(p.tokens().values())),21)
        for scheme in p.catalog().values():
            self.assertTrue(scheme["source"] and scheme["usage"])
            for note in scheme["origin"].values():
                self.assertRegex(note,r"^(实取|复用|补配) · .+")
            for field in ["colors","origin"]:
                copy=deepcopy(scheme)
                del copy[field]["反白色"]
                with self.assertRaises(ValueError):p.validate(copy)
            copy=deepcopy(scheme)
            copy["colors"]["题带字色"]=copy["colors"]["题带色"]
            with self.assertRaises(ValueError):p.validate(copy)

    def test_no_palette_in_layout_library(self):
        for filename in ("designs.json","locks.json","segments.md"):
            f=SKILL/"references/library"/filename
            if not f.exists():continue
            text=f.read_text("utf8").replace("反白色","").replace("留白","")
            self.assertNotRegex(text,r"#[a-fA-F0-9]{6}|[红橙黄绿蓝紫金黑白灰棕]色|[深浅暗淡][红橙黄绿蓝紫金黑白灰棕]")
            self.assertFalse(any(s["name"] in text for s in p.catalog().values()))

    def test_whole_deck_only(self):
        for invalid in [{},{"palette":"fake"},{**self.plan,"theme":{}},{**self.plan,"colors":{}}]:
            with self.assertRaises(ValueError):p.selected(invalid)
        for key in ("colors","palette","theme","paletteOverrides"):
            with self.assertRaises(ValueError):p.selected({**self.plan,"pages":[{key:"T01"}]})

    def test_apply_every_palette(self):
        self.make()
        source=self.draft.read_bytes()
        for key,item in p.catalog().items():
            plan=dict(self.plan,palette=key)
            p.convert(plan,self.draft,self.final)
            res=p.inspect(plan,self.final,GEOMETRY)
            self.assertEqual(res["issues"],[])
            self.assertEqual(sum(res["counts"].values()),6)
            with zipfile.ZipFile(self.final) as z,zipfile.ZipFile(self.draft) as ref:
                self.assertEqual(z.read("ppt/media/fig.png"),b"photo")
                self.assertEqual(z.read("ppt/notesSlides/notesSlide1.xml"),ref.read("ppt/notesSlides/notesSlide1.xml"))
                self.assertIn(b'alpha val="85000"',z.read(SLIDE))
                self.assertIn(item["colors"]["题带字色"].encode(),z.read(SLIDE))
                self.assertIn(item["colors"]["图表甲色"].encode(),z.read(CHART))
                self.assertIn("正文 ABCDEF".encode(),z.read(SLIDE))
            self.assertEqual(self.draft.read_bytes(),source)
        with self.assertRaises(ValueError):p.convert(plan,self.draft,self.draft)

    def test_bypasses(self):
        for patch in [(p.tokens()["题带色"],"0070C0"),("srgbClr","schemeClr"),("a:alpha ","a:tint ")]:
            self.make(patch=patch)
            with self.assertRaises(ValueError):p.convert(self.plan,self.draft,self.final)
        self.make("纸面色")  # Same RGB as the intended text in T01. The binding still matters.
        p.convert(self.plan,self.draft,self.final)
        self.assertTrue(p.inspect(self.plan,self.final,GEOMETRY)["issues"])
        with self.assertRaises(ValueError):p.inspect({"palette":"C02"},self.final)
        with zipfile.ZipFile(self.final,"a") as z:z.writestr("extra","changed")
        self.assertIn("指纹",str(p.inspect(self.plan,self.final)["issues"]))
        p.sidecar(self.final).unlink()
        with self.assertRaises(FileNotFoundError):p.inspect(self.plan,self.final)

    def test_late_edit(self):
        self.make()
        p.convert(self.plan,self.draft,self.final)
        with zipfile.ZipFile(self.final) as z:
            data={k:z.read(k) for k in z.namelist()}
        rgb=p.catalog()["T01"]["colors"]["题带色"]
        data[SLIDE]=data[SLIDE].replace(rgb.encode(),b"000001")
        with zipfile.ZipFile(self.final,"w") as z:
            for name,content in data.items():z.writestr(name,content)
        self.assertIn("000001",str(p.inspect(self.plan,self.final)["issues"]))

    def test_context(self):
        for k,name,r in [("S015","章号","标题色"),("S016","章号","题带字色"),
                         ("S022","左分题","题带字色"),("S022","右分题","副题带字色")]:
            self.assertEqual(p.required_role(k,name)[1],r)


if __name__=="__main__":
    unittest.main()

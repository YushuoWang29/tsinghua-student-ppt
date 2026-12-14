"""Test the text-only selection interface and its release boundary."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))
from assemble_release import SKILL, reviewed_text


class TextLibrary(unittest.TestCase):
    def invoke(self, *args, ok=True):
        p = subprocess.run([sys.executable, SKILL/'scripts/atlas.py', *args],
                           capture_output=True, encoding='utf8')
        self.assertEqual(p.returncode == 0, ok, p.stderr)
        return p.stdout

    def test_disclosure(self):
        records = reviewed_text(SKILL)
        self.assertEqual(set(records), {f'S{i:03}' for i in range(1,41)})
        names = self.invoke('list')
        comparison = self.invoke('compare', *records)
        for key, card in records.items():
            self.assertIn(card['job'], names)
            self.assertNotIn(card['fit'], names)
            self.assertIn(card['fit'], comparison)
            self.assertNotIn(card['body'], comparison)
            self.assertIn(card['body'], self.invoke('show', key))
            self.assertNotIn(card['body'], self.invoke('list', card['group']))
        self.invoke('show', 'S912', ok=False)
        self.invoke('show', '../private', ok=False)

    def test_explicit_external_selection(self):
        with tempfile.TemporaryDirectory() as temp:
            skill = Path(temp)
            f = skill/'references/library/designs.json'
            f.parent.mkdir(parents=True)
            card = dict.fromkeys(('group','job','title','fit','body','contrast'),'test')
            f.write_text(json.dumps({'S912':card}), 'utf8')
            with self.assertRaises(ValueError):
                reviewed_text(skill)
            self.assertIn('S912', self.invoke('show','S912','--study',f))
            self.assertNotIn('S912',self.invoke('list'))
            self.invoke('show','S016','--study',f,ok=False)
            card['source']='file'
            f.write_text(json.dumps({'S912':card}), 'utf8')
            self.invoke('list','--study',f,ok=False)


if __name__ == '__main__':
    unittest.main()

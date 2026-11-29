"""Every text the app shows through t(...) / R(...) has a Macedonian translation (web/src/i18n/mk.json)."""
import json
import re
import unittest
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / "web" / "src"
CALL = re.compile(r"""\b(?:t|R|serverText)\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`)""")
PLACEHOLDER = re.compile(r"\{\w+\}")


class TestMacedonian(unittest.TestCase):
    def setUp(self):
        self.mk = json.loads((SRC / "i18n" / "mk.json").read_text(encoding="utf-8"))

    def test_every_text_is_translated(self):
        missing = set()
        for path in SRC.rglob("*.ts*"):
            if path.parent.name == "i18n" and path.name != "server.ts":
                continue
            for m in CALL.finditer(path.read_text(encoding="utf-8")):
                key = next(g for g in m.groups() if g is not None).replace("\\'", "'").replace('\\"', '"')
                if key not in self.mk:
                    missing.add(key)
        self.assertEqual(sorted(missing), [])

    def test_placeholders_match(self):
        for key, value in self.mk.items():
            self.assertEqual(sorted(PLACEHOLDER.findall(key)), sorted(PLACEHOLDER.findall(value)), key)


if __name__ == "__main__":
    unittest.main()

from pathlib import Path
import unittest
class TestV361(unittest.TestCase):
 def test_no_12_game_limit(self):
  root=Path(__file__).resolve().parents[1]
  for p in ['docs/teamstat-import-v3519.js','docs/probs-table-import-v3522.js']:
   s=(root/p).read_text()
   self.assertIn('g<1||g>40',s)
   self.assertNotIn('g<6||g>12',s)
 def test_table_specific_flags(self):
  s=(Path(__file__).resolve().parents[1]/'docs/probs-table-import-v3522.js').read_text()
  self.assertIn('[582,591].includes(id)',s)
  self.assertIn('Quellkonflikte',s)
 def test_team_warning(self):
  s=(Path(__file__).resolve().parents[1]/'docs/teamstat-import-v3519.js').read_text()
  self.assertIn('Tabellenwerte 1005/988',s)
if __name__=='__main__':unittest.main()

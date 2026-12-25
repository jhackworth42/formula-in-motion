import unittest, json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
class TestGeometry(unittest.TestCase):
    def test_closed_route(self):
        route=json.loads((root/'data/route.json').read_text())['route']
        self.assertGreater(len(route),200)
        self.assertEqual(route[0],route[-1])
        self.assertTrue(all(0 <= x <= 1600 and 0 <= y <= 900 for x,y in route))
    def test_standalone(self):
        html=(root/'dist/index.html').read_text()
        self.assertIn('const DATA=',html)
        self.assertIn('data:image/svg+xml;base64,',html)
        self.assertIn('data:image/jpeg;base64,',html)
        self.assertNotIn('__STATIC_PREVIEW__',html)

"""Package the isolated Phase 1 comparison as one offline HTML."""
from pathlib import Path
import json,base64
root=Path(__file__).resolve().parents[1]
def uri(path,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
data={'route':json.loads((root/'data/route.json').read_text())['route'],'svg':uri(root/'data/map.svg','image/svg+xml')}
html=(root/'src/phase1.template.html').read_text()
for placeholder,value in {
    '__STATIC_PREVIEW__':uri(root/'assets/preview.jpg','image/jpeg'),
    '/* __GENERATED_DATA__ */':'const DATA='+json.dumps(data,separators=(',',':'))+';',
    '/* __BRAND_JS__ */':(root/'data/brand.js').read_text(),
    '/* __PHASE1_JS__ */':(root/'src/phase1.js').read_text()
}.items():
    assert html.count(placeholder)==1,placeholder
    html=html.replace(placeholder,value)
(root/'dist').mkdir(exist_ok=True)
(root/'dist/phase1.html').write_text(html)
print('Built dist/phase1.html')

"""Build the self-contained, offline-readable art preview."""
from pathlib import Path
import json, base64
root=Path(__file__).resolve().parents[1]
def data_url(path, mime):
    return f'data:{mime};base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
data={"route":json.loads((root/'data/route.json').read_text())["route"],
      "svg":data_url(root/'data/map.svg','image/svg+xml')}
html=(root/'src/index.template.html').read_text()
for placeholder,value in {
    '__STATIC_PREVIEW__':data_url(root/'assets/preview.jpg','image/jpeg'),
    '/* __GENERATED_DATA__ */':'const DATA='+json.dumps(data,separators=(',',':'))+';',
    '/* __BRAND_JS__ */':(root/'data/brand.js').read_text(),
    '/* __STUDIO_JS__ */':(root/'src/studio.js').read_text()
}.items():
    assert html.count(placeholder)==1, placeholder
    html=html.replace(placeholder,value)
(root/'dist').mkdir(exist_ok=True)
(root/'dist/index.html').write_text(html)
print('Built dist/index.html')

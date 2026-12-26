"""Build an offline Phase 2 lab on the accepted Phase 1 renderer."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parents[1]
def uri(path,mime):return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
data={'route':json.loads((root/'data/route.json').read_text())['route'],'svg':uri(root/'data/map.svg','image/svg+xml')}
core=(root/'src/phase1.js').read_text().split('// Fixed-step replay shared by both canvases.')[0]
core=core.replace('return Math.min(58,48.86+(currentLeader().d-leaderStart)/total);','return eventLapProgress();')
html=(root/'src/phase2.template.html').read_text()
for placeholder,value in {'__STATIC_PREVIEW__':uri(root/'assets/preview.jpg','image/jpeg'),'/* __GENERATED_DATA__ */':'const DATA='+json.dumps(data,separators=(',',':'))+';','/* __BRAND_JS__ */':(root/'data/brand.js').read_text(),'/* __PHASE2_JS__ */':core+(root/'src/phase2.js').read_text()}.items():
 assert html.count(placeholder)==1,placeholder
 html=html.replace(placeholder,value)
(root/'dist').mkdir(exist_ok=True)
(root/'dist/phase2.html').write_text(html)
print('Built dist/phase2.html')

"""Extract main Grand Prix pit lane from the same OSM XML tiles used for the circuit.

Usage: python scripts/extract_pit_lane.py /path/to/tiles/yas-tile-*.osm
"""
import sys, json, math, xml.etree.ElementTree as ET
from pathlib import Path
nodes, ways = {}, {}
for fn in sys.argv[1:]:
    r=ET.parse(fn).getroot()
    for n in r.findall('node'):
        nodes[n.get('id')]=(float(n.get('lon')),float(n.get('lat')))
    for w in r.findall('way'):
        ways[w.get('id')]=w
def coords(w):
    return [((nodes[n.get('ref')][0]-54.605)*101250,
             (nodes[n.get('ref')][1]-24.470)*111200) for n in w.findall('nd')]
race=[p for w in ways.values() if any(t.get('k')=='name' and t.get('v','').lower()=='yas marina circuit' for t in w.findall('tag')) and any(t.get('k')=='highway' and t.get('v')=='raceway' for t in w.findall('tag')) for p in coords(w)]
cx=(min(p[0] for p in race)+max(p[0] for p in race))/2
cy=(min(p[1] for p in race)+max(p[1] for p in race))/2
def screen(p):return [round(800-(p[1]-cy)*.69,4),round(450-(p[0]-cx)*.69,4)]
ids=['176695254','176695255','176695253']
previous=None
segments=[]
for id in ids:
    w=ways[id];ns=[n.get('ref') for n in w.findall('nd')]
    assert previous is None or ns[0]==previous
    previous=ns[-1]
    tags={t.get('k'):t.get('v') for t in w.findall('tag')}
    assert tags.get('name')=='Pit Lane'
    segments.append({'osm_way':id,'tunnel':tags.get('tunnel')=='yes','points':[screen(p) for p in coords(w)]})
root=Path(__file__).resolve().parents[1]
route=json.loads((root/'data/route.json').read_text())['route']
for p in (segments[0]['points'][0],segments[-1]['points'][-1]):
    assert min(math.dist(p,q) for q in route)<.001, 'pit lane endpoint does not connect to route'
(root/'data/pit-lane.json').write_text(json.dumps({'provenance':'Same OSM tiles and projected coordinates as data/route.json; main Grand Prix pit lane; includes tunnel','segments':segments},indent=2)+'\n')

"""Build offline Phase 4.2 race-event lab from the geographic source and Phase 1 renderer."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parents[1]
def uri(path,mime):return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
data={'route':json.loads((root/'data/route.json').read_text())['route'],'svg':uri(root/'data/map.svg','image/svg+xml'),'pit':json.loads((root/'data/pit-lane.json').read_text())}
core=(root/'src/phase1.js').read_text().split('// Fixed-step replay shared by both canvases.')[0]
core=core.replace('return Math.min(58,48.86+(currentLeader().d-leaderStart)/total);','return eventLapProgress();')
core=core.replace("function raceOrder(){return [...cars].sort((a,b)=>b.d-a.d)}","function raceOrder(){return selected==='finish'&&simTime>=finishCrossing?[...cars].sort((a,b)=>crossingTimes[a.abbr]-crossingTimes[b.abbr]):[...cars].sort((a,b)=>b.d-a.d)}")
core=core.replace("function currentLeader(){return cars.reduce((leader,c)=>c.d>leader.d?c:leader,cars[0])}","function currentLeader(){return selected==='finish'&&simTime>=finishCrossing?winningCar:cars.reduce((leader,c)=>c.d>leader.d?c:leader,cars[0])}")
core=core.replace("const gapText=first?'LEADER':gap>=total?'+'+Math.floor(gap/total)+' LAP':'+'+(gap/leader.speed).toFixed(3);","const gapText=selected==='finish'&&simTime>=finishCrossing?(first?'WINNER':'+'+(crossingTimes[c.abbr]-finishCrossing).toFixed(3)):selected==='start'&&simTime<launchTime?(first?'POLE':'—'):first?'LEADER':gap>=total?'+'+Math.floor(gap/total)+' LAP':'+'+(gap/leader.speed).toFixed(3);")
core=core.replace('ctx.drawImage(map,ox,oy,1600*zoom,900*zoom);','ctx.drawImage(mapImages[mode]||map,ox,oy,1600*zoom,900*zoom);')
core=core.replace("function drawRoad(mode){\n if(mode==='off')return;","function drawRoad(mode){\n if(mode.startsWith('map-')){drawStyledRoad(mode);return;}\n if(mode==='off')return;")
core=core.replace("ctx.globalAlpha=opacity*Math.pow(u,1.65);ctx.lineWidth=Math.max(.35,thickness*(.25+.75*u));","ctx.globalAlpha=Math.min(1,opacity*Math.pow(u,1.65)*(options.energy??1));ctx.lineWidth=Math.max(.35,thickness*(.25+.75*u)*(options.widthScale??1));")
# Replace only the panel-specific render hooks; preserve title typography, logos and geographic assets.
core=core.replace("ctx.drawImage(roadLayer(options.road),0,0);","renderMapBackground(options.road);")
core=core.replace("drawLapDesign(ruleStart,48,Math.max(80,ruleEnd-ruleStart),lapProgress(),options.history);","renderHeaderRule(ruleStart,48,Math.max(80,ruleEnd-ruleStart),lapProgress(),options.history);")
core=core.replace("const lap=String(Math.min(58,Math.floor(lapProgress())+1));","const lap=headerLap();")
core=core.replace("text('/ 58',suffixRight,91,60,'#f1e6cc','Art Lap','700','right',true);","text(headerLapSuffix(),suffixRight,91,60,'#f1e6cc','Art Lap','700','right',true);")
core=core.replace("poly([[1590,H],[1680,H],[W,840],[W,750]],'#ef321f');poly([[1760,H],[1825,H],[W,985],[W,920]],'#eee3cc');","renderStripes();")
start=core.index("const order=raceOrder(),leader=order[0];")
end=core.index("line(23,1007",start)
original_standings=core[start:end]
core=core[:start]+"if(selected==='standings'&&renderMode!=='off'){renderStandings(renderMode);}else{"+original_standings+"}\n"+core[end:]
palette=(root/'src/phase21.js').read_text().split('// Map palette variants')[1].split('const groups=')[0]
html=(root/'src/phase42.template.html').read_text()
for placeholder,value in {'__STATIC_PREVIEW__':uri(root/'assets/preview.jpg','image/jpeg'),'/* __GENERATED_DATA__ */':'const DATA='+json.dumps(data,separators=(',',':'))+';','/* __BRAND_JS__ */':(root/'data/brand.js').read_text(),'/* __PHASE3_JS__ */':core+'// Map palette variants'+palette+(root/'src/phase42.js').read_text()}.items():
 assert html.count(placeholder)==1,placeholder
 html=html.replace(placeholder,value)
(root/'dist').mkdir(exist_ok=True)
(root/'dist/phase42.html').write_text(html)
print('Built dist/phase42.html')


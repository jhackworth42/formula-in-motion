// Phase 2 scenarios share the accepted Phase 1 renderer; all inputs are scripted design fixtures.
const preferred=Object.freeze({road:'asphalt',leader:'wingP1',history:'under',brake:'blend',date:true});
let simTime=0,frameIndex=0;
const lapEvents=[{lap:49,code:'VER',frame:0}];
const fps=30, D=12, passTime=4.5, speed=57, straight=2580;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const envelope=(t,a,b,r=.55)=>smooth((t-a)/r)*smooth((b-t)/r);
const byCode=Object.fromEntries(cars.map(c=>[c.abbr,c]));
const indexByCode=Object.fromEntries(cars.map((c,i)=>[c.abbr,i]));
// Map palette variants use exactly the same OSM paths. Only fills, strokes and the road treatment change.
const paletteDefs={
 'map-clean':{water:'#091c2b',land:'#090a0b',shore:'#343b40',building:'#212326',buildingEdge:'#33363a',road:'#26292c',pier:'#60686c',track:'single'},
 'map-ink':{water:'#0a1119',land:'#050607',shore:'#28343a',building:'#15191b',buildingEdge:'#22282b',road:'#151b20',pier:'#39464d',track:'monoline'},
 'map-wire':{water:'#091522',land:'#080a0c',shore:'#3a4c53',building:'#0b1116',buildingEdge:'#35434a',road:'#293740',pier:'#667479',track:'edges'},
 'map-planes':{water:'#122a3e',land:'#090a0a',shore:'#45515b',building:'#343334',buildingEdge:'#38383a',road:'#242629',pier:'#51626a',track:'bauhaus'},
 'map-silver':{water:'#091827',land:'#080a0b',shore:'#353d42',building:'#1c2023',buildingEdge:'#292d31',road:'#22272b',pier:'#515e65',track:'ribbon'}
};
const mapImages={};
for(const [key,p] of Object.entries(paletteDefs)){
 const doc=new DOMParser().parseFromString(atob(DATA.svg.split(',')[1]),'image/svg+xml');
 for(const e of doc.documentElement.children){
  const fill=e.getAttribute('fill'),stroke=e.getAttribute('stroke');
  if(stroke==='#d9c9a9'||stroke==='#1a1b1d'){e.removeAttribute('stroke');e.setAttribute('stroke','none');continue;}
  if(fill==='#081d32')e.setAttribute('fill',p.water);
  if(fill==='#090a0b')e.setAttribute('fill',p.land);
  if(fill==='#292b2d'){e.setAttribute('fill',p.building);e.setAttribute('stroke',p.buildingEdge);}
  if(stroke==='#39434a')e.setAttribute('stroke',p.shore);
  if(stroke==='#303337')e.setAttribute('stroke',p.road);
  if(stroke==='#797b78')e.setAttribute('stroke',p.pier);
 }
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(doc));mapImages[key]=img;
}
function drawStyledRoad(mode){
 const type=paletteDefs[mode].track;ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();ctx.lineCap='round';ctx.lineJoin='round';
 const stroke=(ink,w)=>{ctx.strokeStyle=ink;ctx.lineWidth=w;ctx.stroke(centerPath)};
 if(type==='single'){stroke('#1b1f22',15);stroke('#ded5c0',2.7);}
 if(type==='monoline'){stroke('#191d20',9);stroke('#eee7d8',3.0);}
 if(type==='edges'){stroke('#171c20',15);ctx.strokeStyle='#aaa99d';ctx.lineWidth=1.8;ctx.stroke(edgeL);ctx.stroke(edgeR);}
 if(type==='bauhaus'){stroke('#26292c',17);stroke('#f0e5cc',3.4);}
 if(type==='ribbon'){stroke('#34383a',13);stroke('#a6a298',1.3);}
 ctx.restore();
}
const groups=[
 {key:'map',name:'Map styles',desc:'Compare five cleaner geographic treatments against the current multi-outline road.',opts:[['map-clean','01 · Clean engraved road'],['map-ink','02 · Ink / monoline'],['map-wire','03 · Architectural wire'],['map-planes','04 · Bauhaus planes'],['map-silver','05 · Silver tarmac']],peak:5,zoom:false},
 {key:'speed',name:'Speed-responsive trails',desc:'Same acceleration and braking on both sides. A: fixed duration. B: speed controls length and intensity.',opts:[['balanced','01 · Balanced velocity'],['expressive','02 · Expressive velocity']],peak:7.5,zoom:true},
 {key:'pass',name:'Overtake',desc:'Accepted track-edge ripple. One event, no persistent decoration.',opts:[['road','Track-edge ripple']],peak:4.8,zoom:true},
 {key:'lead',name:'Lead change',desc:'Accepted golden P1 accent. Team colors stay intact.',opts:[['accent','Golden P1 accent']],peak:5,zoom:true},
 {key:'safety',name:'Safety car',desc:'Accepted whole-circuit yellow/amber state with gentle transitions.',opts:[['amber','Whole-circuit yellow']],peak:5,zoom:false},
 {key:'aero',name:'Active aero',desc:'Accepted twin narrow filaments, activated by an explicit demo signal.',opts:[['twin','Twin thin filaments']],peak:5,zoom:true},
 {key:'duel',name:'Racing duel',desc:'Accepted shared trail intensity, on top of speed-responsive motion.',opts:[['bright','Shared trail intensity']],peak:5.5,zoom:true}
];
let selected='map',choice='map-clean',view='split',focused=false,playing=false,rate=.5,clock=5,dirty=true,drawCount=0;
let workingMap='asphalt',workingMotion='balanced';
const choices=Object.fromEntries(groups.map(g=>[g.key,g.opts[0][0]]));
const getGroup=()=>groups.find(g=>g.key===selected);
const canvasA=el('artA'),canvasB=el('artB');
// Analytic, continuous acceleration and deceleration fixture, not historical telemetry.
function speedFixture(t){
 const phases=[[0,2,26,26],[2,7,26,94],[7,8.6,94,94],[8.6,11,94,32],[11,12,32,32]];
 let d=0,v=26,brake=0;
 if(t<0)return {d:26*t,v:26,brake:0};
 for(const [a,b,v0,v1] of phases){
  const len=b-a,u=clamp((t-a)/len);
  d+=len*(v0*u+(v1-v0)*(u**3-.5*u**4));
  if(t<=b){v=v0+(v1-v0)*smooth(u);if(v1<v0)brake=4*u*(1-u);break;}
 }
 if(t>12){d+=32*(t-12);v=32;}
 return {d,v,brake};
}
function scenario(key,t){
 if(key==='map'||key==='speed'){
  const pos={},a=speedFixture(t);
  // PIA is the isolated speed example; other cars inhabit the same circuit at different paces.
  const start=key==='map'?total-125:2220;
  cars.forEach((c,i)=>{
   const v=31+((i*37)%60);
   pos[c.abbr]=c.abbr==='PIA'?{d:start+a.d,off:0,v:a.v,brake:a.brake}:{d:start+460-i*215+v*t,off:0,v,brake:0};
  });
  return {positions:pos,actors:['PIA'],pass:false,scStrength:0,aero:0,duel:0};
 }
 const lead=key==='lead',duel=key==='duel',pair=key==='pass'||lead||duel;
 let anchor=straight, v=speed;
 const d0=anchor+v*(t-passTime),a=lead?'VER':'RUS',b='PIA';
 const gap=duel?-(100-77*envelope(t,1,11,3)):(t-passTime)*15;
 const close=pair?1-smooth((Math.abs(gap)-5)/55):0;
 const actors=pair?[a,b]:key==='aero'?['RUS']:['VER','PIA','NOR'];
 const sc=key==='safety', scStrength=sc?envelope(t,2,8.5,1.0):0;
 // Integral of a smooth-ish pace change: every car travels continuously through the safety phase.
 const pace=t<=2?t*speed:t<=3?2*speed+(t-2)*speed-(t-2)**2*18:t<=8?3*speed-18+(t-3)*(speed-36):t<=9?3*speed-18+5*(speed-36)+(t-8)*(speed-36)+18*(t-8)**2:3*speed-18+6*(speed-36)+18+(t-9)*speed;
 let order=cars.filter(c=>!actors.includes(c.abbr)).map(c=>c.abbr);
 const pos={};
 if(sc){
  cars.forEach((c,i)=>{pos[c.abbr]={d:straight-220+pace-i*185+smooth((t-2)/6)*i*2.2,off:0,v:scStrength?speed-36*scStrength:speed,brake:.72*envelope(t,2,3.3,.45)};});
 }else{
  // Place the isolated protagonists into a spread-out full field. The same positions are used in A/B.
  const front=lead?0:pair?3:2;
  order.forEach((code,i)=>{const offset=i<front?(front-i)*210:-(i-front+1)*175-95;pos[code]={d:d0+offset,off:0,v,brake:0}});
  if(pair){pos[a]={d:d0-gap/2,off:close*5.8,v:v-7.5,brake:0};pos[b]={d:d0+gap/2,off:-close*5.8,v:v+7.5,brake:0};}
  else pos[actors[0]]={d:d0,off:0,v,brake:0};
 }
 return {positions:pos,actors,pass:pair&&!duel&&t>=passTime,scStrength,aero:key==='aero'?envelope(t,2.6,8.4,.6):0,duel:key==='duel'?envelope(t,1.8,10.3,2.2):0};
}
function at(pos){const p=sample(pos.d);return {x:p.x-Math.sin(p.a)*pos.off,y:p.y+Math.cos(p.a)*pos.off,a:p.a};}
const frameCache=new Map();
function sampledScene(key,f){
 if(!frameCache.has(key))frameCache.set(key,new Map());const cache=frameCache.get(key);
 if(!cache.has(f))cache.set(f,scenario(key,f/fps));return cache.get(f);
}
function setScene(t){
 frameIndex=Math.round(t*fps);simTime=frameIndex/fps;const scene=sampledScene(selected,frameIndex);
 const history=[];for(let k=75;k>=0;k--){const f=frameIndex-2*k;history.push([f/fps,sampledScene(selected,f).positions]);}
 for(const c of cars){const q=scene.positions[c.abbr];c.d=q.d;c.brake=q.brake;c.speedNow=Math.max(0,(q.d-sampledScene(selected,frameIndex-2).positions[c.abbr].d)*fps/2);c.p=at(q);c.history=history.map(([time,ps])=>({...at(ps[c.abbr]),t:time}));}
 return scene;
}
function eventLapProgress(){return 49.12+clamp(simTime/D)*.14}
const spriteCache=new Map();
function carSprite(c,p,size){
 const key=c.color+'|'+size;
 if(!spriteCache.has(key)){const img=document.createElement('canvas');img.width=44;img.height=44;const original=ctx;ctx=img.getContext('2d');drawCar(c,{x:22,y:22,a:0},'hybrid',size);ctx=original;spriteCache.set(key,img);}
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.drawImage(spriteCache.get(key),-22,-22);ctx.restore();
}
function arc(x,y,r,a,b,ink,width,alpha){ctx.globalAlpha=alpha;ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();}
function trackSegment(d,len,offset,ink,width,alpha){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.beginPath();const count=Math.max(3,Math.ceil(len/5));for(let i=0;i<=count;i++){const q=sample(d+len*i/count),x=q.x-Math.sin(q.a)*offset,y=q.y+Math.cos(q.a)*offset;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();ctx.restore();}
function pulsePass(mode,t){
 const age=t-passTime;if(age<0||age>1.4)return;const q=sample(straight),u=age/1.4,alpha=(1-u)**1.6,c=byCode.PIA.color;
 ctx.save();ctx.lineCap='round';
 if(mode==='ring'){arc(q.x,q.y,12+u*41,0,Math.PI*2,c,1.6,.65*alpha);arc(q.x,q.y,9+u*35,0,Math.PI*2,'#eee4cf',.8,.28*alpha);}
 if(mode==='arcs'){for(const side of [0,Math.PI]){arc(q.x,q.y,14+u*40,q.a+side-.62,q.a+side+.62,c,2,.72*alpha);arc(q.x,q.y,8+u*32,q.a+side-.42,q.a+side+.42,'#f4e9d2',1,.36*alpha);}}
 if(mode==='road'){for(const side of [-1,1])for(const sign of [-1,1])trackSegment(straight+sign*(14+u*56)-11,22,side*9,c,2.2,.72*alpha);}
 ctx.restore();
}
function leaderPulse(mode,t){
 const age=t-passTime;if(age<0||age>1.9)return;const a=(1-age/1.9)**1.3,c=byCode.PIA,p=c.p;
 ctx.save();ctx.lineCap='round';
 if(mode==='accent'){
  // Trace only the existing wing-shaped P1 marker.
  const nx=-Math.sin(p.a),ny=Math.cos(p.a),candidates=[[nx,ny],[-nx,-ny],[1,0],[-1,0]].map(([u,v])=>({x:p.x+u*32,y:p.y+v*32}));
  const q=candidates.find(pt=>pt.x>left+24&&pt.x<W-24&&pt.y>mapTop+24&&pt.y<H-24)||candidates[0];
  const x=Math.max(left+24,Math.min(W-24,q.x)),y=Math.max(mapTop+24,Math.min(H-24,q.y));
  ctx.globalAlpha=a*.48;line(x-19,y-10,x+21,y-10,'#f0c36c',5);line(x-24,y+10,x+13,y+10,'#f0c36c',5);
  ctx.globalAlpha=a*.9;line(x-19,y-10,x+21,y-10,'#f6ce7a',1.9);line(x-24,y+10,x+13,y+10,'#f6ce7a',1.9);
 }else{
  const old=byCode.VER.p;ctx.globalAlpha=.55*a;line(old.x,old.y,p.x,p.y,'#e5bd6b',1.7);
  arc(p.x,p.y,12+3*(1-a),0,Math.PI*2,'#e5bd6b',1.4,.62*a);
 }
 ctx.restore();
}
function safetyRoad(mode,t,s){
 if(s<.002)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(mode==='amber'){
  ctx.strokeStyle='#b69b31';ctx.lineWidth=5.0;ctx.globalAlpha=s*.32;ctx.stroke(centerPath);
  ctx.strokeStyle='#f2d04a';ctx.lineWidth=2.5;ctx.globalAlpha=s*.92;ctx.stroke(centerPath);
 }else for(let i=0;i<10;i++){const d=(i*total/10+t*55)%total;for(const side of [-1,1])trackSegment(d,85,side*6.8,'#ce9b55',2.6,.75*s);}
 ctx.restore();
}
function safetyCar(t,s){
 if(t<2||t>8.7)return;const d=byCode.VER.d+74,p=sample(d);
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle='#302f2b';ctx.strokeStyle='#f0c27d';ctx.lineWidth=1.3;
 ctx.beginPath();ctx.roundRect(-11,-5,22,10,3);ctx.fill();ctx.stroke();
 ctx.fillStyle='#c69b5e';ctx.fillRect(-2,-5,4,10);ctx.restore();
 text('SC',p.x+13,p.y-13,12,'#e9bf79','Art Sans','700');
}
function aeroLight(c,mode,s){
 if(s<.005)return;
 const len=mode==='twin'?65:45;ctx.save();ctx.lineCap='round';
 for(const side of [-1,1])for(let i=0;i<8;i++){
  const tail=len*i/8,head=len*(i+1)/8,u=1-i/8,off=mode==='twin'?4.4:2.5+u*3.4;
  trackSegment(c.d-head,head-tail,side*off,c.color,mode==='twin'?1.8:1.4+u,.85*s*u);
 }
 ctx.restore();
}
function duelLight(c,mode,s){
 if(s<.005)return;const hist=c.history.filter(e=>simTime-e.t< (mode==='length'?4:1.8));ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=c.color;
 for(let i=1;i<hist.length;i+=4){const end=Math.min(hist.length-1,i+3),u=1-(simTime-hist[end].t)/(mode==='length'?4:1.8);ctx.globalAlpha=s*Math.max(0,u)*(mode==='length'?.32:.46);ctx.lineWidth=mode==='length'?4.2:5.1;ctx.beginPath();ctx.moveTo(hist[i-1].x,hist[i-1].y);for(let j=i;j<=end;j++)ctx.lineTo(hist[j].x,hist[j].y);ctx.stroke();}
 ctx.restore();
}
function trailProfile(c,profile){
 const b=trailSeconds(c,preferred.brake);
 if(profile==='fixed')return {seconds:b,energy:1,widthScale:1};
 const u=smooth(clamp((c.speedNow-25)/70));
 if(profile==='expressive')return {seconds:b*(.38+.77*u),energy:.60+.50*u,widthScale:.83+.24*u};
 return {seconds:b*(.56+.45*u),energy:.76+.29*u,widthScale:.92+.10*u};
}
const cameras=new Map();
function camera(key){
 if(cameras.has(key))return cameras.get(key);
 if(key==='map'){const p=sample(total-50);return {x:p.x,y:p.y,z:3.45};}
 const pp=[];for(let t=-1.5;t<=D;t+=.18){const s=scenario(key,t);for(const code of s.actors){pp.push(at(s.positions[code]));}}
 const xs=pp.map(p=>p.x),ys=pp.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const z=Math.min(3.75,W/(maxX-minX+150),H/(maxY-minY+140));const q={x:clamp((minX+maxX)/2,left+W/(2*z),W-W/(2*z)),y:clamp((minY+maxY)/2,mapTop+H/(2*z),H-H/(2*z)),z};
 cameras.set(key,q);return q;
}
function renderScene(canvas,scene,mode){
 const road=selected==='map'?(mode==='off'?'asphalt':mode):workingMap;
 const motion=selected==='speed'?(mode==='off'?'fixed':mode):workingMotion;
 const opts={...preferred,road};
 ctx=canvas.getContext('2d',{alpha:false});const close=focused&&selected!=='safety',participants=close?(selected==='map'?cars:scene.actors.map(c=>byCode[c])):cars;
 if(close){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();const c=camera(selected);ctx.translate(W/2,H/2);ctx.scale(c.z,c.z);ctx.translate(-c.x,-c.y);ctx.drawImage(roadLayer(road),0,0);}
 else backdrop(opts);
 // All effect layers are clipped to the map, never the typography or branding.
 ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();
 
 if(mode!=='off'&&selected==='safety'){safetyRoad(mode,simTime,scene.scStrength);if(road==='map-wire'){ctx.save();ctx.strokeStyle='#e8ca49';ctx.globalAlpha=scene.scStrength*.85;ctx.lineWidth=1.8;ctx.stroke(edgeL);ctx.stroke(edgeR);ctx.restore();}}
 if(mode!=='off'&&selected==='pass')pulsePass(mode,simTime);
 for(const c of participants){const d=trailProfile(c,motion);drawTrail(c,'silk',d.seconds,{...opts,energy:d.energy,widthScale:d.widthScale});}
 if(mode!=='off'&&selected==='duel')for(const code of scene.actors)duelLight(byCode[code],mode,scene.duel);
 if(mode!=='off'&&selected==='aero')aeroLight(byCode.RUS,mode,scene.aero);
 const leader=currentLeader();
 for(const c of participants){const size=c===leader?17*1.17:17;carSprite(c,c.p,size);brakeLight(c,c.p,preferred.brake,size);}
 if(participants.includes(leader))leaderGlyph(leader,leader.p,preferred.leader,17);
 if(mode!=='off'&&selected==='lead')leaderPulse(mode,simTime);
 if(selected==='safety')safetyCar(simTime,scene.scStrength);
 ctx.restore();if(close)ctx.restore();
}
function stateLabel(scene){
 if(selected==='map')return 'Map comparison · identical circuit and cars';
 if(selected==='speed')return 'PIA · '+Math.round(byCode.PIA.speedNow/94*100)+'% of demo top speed · '+(byCode.PIA.brake>.2?'braking':'speed-responsive motion');
 if(selected==='pass'||selected==='lead')return clock<passTime?'Approaching · '+(selected==='lead'?'VER P1':'RUS ahead'):'Pass completed · '+(selected==='lead'?'PIA P1':'PIA ahead');
 if(selected==='safety')return clock<2?'Green flag':clock<8.5?'Safety car · simulated':'Green flag · restart';
 if(selected==='aero')return scene.aero>.03?'Active-aero signal · ON':'Active-aero signal · OFF';
 if(selected==='duel')return scene.duel>.3?'Close battle · same lap':'Gap opening / closing';
 return '';
}
function update(){
 const scene=setScene(clock);
 if(view!=='b'){renderScene(canvasA,scene,'off');el('screenA').classList.add('loaded');}
 if(view!=='a'){renderScene(canvasB,scene,choice);el('screenB').classList.add('loaded');}
 el('timeline').value=clock;el('timeReadout').textContent=clock.toFixed(1)+'s / '+D+'s';
 el('lapReadout').textContent=stateLabel(scene);el('brakeReadout').textContent='P1 '+currentLeader().abbr;
 el('labInfo').textContent='Same scripted movement, time and track in A and B · Effect only changes in B';
 window.__phase2={scenario:selected,variant:choice,frame:frameIndex,time:simTime,view,focused,leader:currentLeader().abbr,pass:scene.pass,sc:scene.scStrength,aero:scene.aero,duel:scene.duel,positions:Object.fromEntries(cars.map(c=>[c.abbr,{d:c.d,x:c.p.x,y:c.p.y}])),drawCount:++drawCount,workingMap,workingMotion,speed:byCode.PIA.speedNow,profile:trailProfile(byCode.PIA,selected==='speed'?choice:workingMotion)};
}
function mark(){dirty=true}
function fitPanels(){const top=el('panels').getBoundingClientRect().top+window.scrollY;el('panels').style.setProperty('--available-height',Math.max(210,innerHeight-top-42)+'px');}
new ResizeObserver(fitPanels).observe(document.querySelector('.controls'));window.addEventListener('resize',fitPanels);
function displayControls(){
 const g=getGroup();el('description').textContent=g.desc;el('variant').innerHTML='';
 for(const [v,label] of g.opts){const o=document.createElement('option');o.value=v;o.textContent=label;el('variant').append(o);}
 el('variant').value=choice;el('variantHeading').textContent=g.opts.find(x=>x[0]===choice)[1];el('headingA').textContent=selected==='map'?'A — Current map':selected==='speed'?'A — Fixed trail':'A — No event lighting';el('tagA').textContent='Same movement';
 el('zoomView').textContent=focused?'Zoomed scene':'Full circuit';el('zoomView').disabled=selected==='safety';el('useChoice').hidden=!['map','speed'].includes(selected);el('useChoice').textContent=selected==='map'?'Use this map in events':'Use this trail in events';el('working').textContent='Working previews: '+(workingMap==='asphalt'?'Current map':groups[0].opts.find(x=>x[0]===workingMap)?.[1])+' · '+workingMotion+' trails';
 document.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('active',b.dataset.group===selected));mark();
}
function pause(){playing=false;el('play').textContent='Play'}
for(const g of groups){const b=document.createElement('button');b.dataset.group=g.key;b.textContent=g.name;b.onclick=()=>{selected=g.key;choice=choices[g.key];focused=g.zoom;clock=g.key==='map'?5:0;pause();displayControls();};el('tabs').append(b);}
el('variant').onchange=e=>{choice=e.target.value;choices[selected]=choice;displayControls()};
el('useChoice').onclick=()=>{if(selected==='map')workingMap=choice;if(selected==='speed')workingMotion=choice;displayControls()};
el('zoomView').onclick=()=>{focused=!focused;displayControls()};
function setView(v){view=v;el('panels').dataset.view=v;document.querySelectorAll('button[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));mark();}
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
function toggle(){playing=!playing;el('play').textContent=playing?'Pause':'Play';mark();}
el('play').onclick=toggle;el('reset').onclick=()=>{clock=0;mark()};
el('timeline').oninput=e=>{clock=Number(e.target.value);mark()};el('timeline').max=D;
el('jump').onclick=()=>{clock=getGroup().peak;pause();mark()};
el('speed').onchange=e=>{rate=Number(e.target.value)};
el('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('panels').requestFullscreen()};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.toLowerCase()==='a')setView('a');if(e.key.toLowerCase()==='b')setView('b');});
displayControls();setView('split');fitPanels();
let last=performance.now(),lastRender=0;
function tick(now){
 const dt=Math.max(0,(now-last)/1000);last=now;if(playing){clock=(clock+dt*rate)%D;mark();}
 if(map.complete&&map.naturalWidth&&titleArt.complete&&Object.values(mapImages).every(im=>im.complete&&im.naturalWidth)&&document.fonts.status==='loaded'&&dirty&&now-lastRender>=15){try{update();dirty=false;lastRender=now;}catch(e){el('error').textContent=e.message;pause();dirty=false;console.error(e);}}
 requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=performance.now()});requestAnimationFrame(tick);
})();

// Phase 3: isolated event-light experiments. Every race event is a scripted design fixture.
const preferred=Object.freeze({road:'map-ink',leader:'wingP1',history:'under',brake:'blend',date:true});
const fps=30,D=18;
let simTime=0,frameIndex=0;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const fade=(t,a,b,r=.6)=>smooth((t-a)/r)*smooth((b-t)/r);
const byCode=Object.fromEntries(cars.map(c=>[c.abbr,c]));
const lapEvents=Array.from({length:10},(_,i)=>({lap:49+i,code:['VER','VER','PIA','PIA','PIA','NOR','NOR','VER','VER','VER'][i],frame:0}));
// Timing points use nominal sector distances from the circuit reference; rendering location is approximate.
// The actual OSM centerline and connected pit-lane coordinates are unchanged.
const finishD=522*zoom, sector1=(finishD+total*1.203/5.281)%total, sector2=(finishD+total*3.552/5.281)%total;
const groups=[
 {key:'pit',name:'Pit stop',desc:'One car enters the mapped pit lane, stops, and re-enters through the tunnel. A has the same motion; B adds the light.',opts:[['pit-lane','01 · Team-color lane'],['pit-chase','02 · Following filament'],['pit-box','03 · Pit-box glow']],peak:7.7},
 {key:'sector',name:'Sector record',desc:'A synthetic sector record triggers one restrained pulse; no purple flash or marina effects.',opts:[['sector-wave','01 · Ivory pulse'],['sector-team','02 · Team-color pulse'],['sector-edge','03 · Twin edge pulse']],peak:5.2},
 {key:'final',name:'Final lap',desc:'A compressed final lap, with the same lap counter and positions in both panels.',opts:[['final-edge','01 · Progressive track edges'],['final-center','02 · Ivory road luminance'],['final-reveal','03 · Traveling reveal']],peak:13.5},
 {key:'finish',name:'Race finish',desc:'The leader crosses the control line; a single circuit-wide gesture completes and fades.',opts:[['finish-wave','01 · Traveling ivory pulse'],['finish-gold','02 · Winner-color ribbon'],['finish-double','03 · Twin edge wave']],peak:6.4}
];
let selected='pit',choice='pit-lane',view='split',focused=false,playing=false,rate=1,clock=7.7,dirty=true,drawCount=0;
const choices=Object.fromEntries(groups.map(g=>[g.key,g.opts[0][0]]));
const getGroup=()=>groups.find(g=>g.key===selected);
const canvasA=el('artA'),canvasB=el('artB');
const pitSegments=DATA.pit.segments.map(seg=>({...seg,points:seg.points.map(([x,y])=>({x:ox+x*zoom,y:oy+y*zoom}))}));
const pitPoints=[],pitDist=[],pitParts=[];
let pitLength=0;
for(const seg of pitSegments){
 const start=pitLength;
 seg.points.forEach((p,i)=>{
  if(pitPoints.length&&i===0)return;
  if(pitPoints.length){const q=pitPoints.at(-1);pitLength+=Math.hypot(p.x-q.x,p.y-q.y)}
  pitPoints.push(p);pitDist.push(pitLength);
 });
 pitParts.push({start,end:pitLength,tunnel:seg.tunnel});
}
function nearestRoute(p){
 let best=Infinity,d=0;
 for(let i=0;i<path.length;i++){const v=Math.hypot(p.x-path[i][0],p.y-path[i][1]);if(v<best){best=v;d=dist[i]}}
 return d;
}
const pitEntry=nearestRoute(pitPoints[0]),pitExit=nearestRoute(pitPoints.at(-1)),pitStop=pitParts[0].end*.64;
const entryV=pitStop*2/5,exitV=(pitLength-pitStop)/(6-1.1);
function pitAt(s){
 s=clamp(s,0,pitLength);let lo=0,hi=pitDist.length-1;
 while(lo+1<hi){const m=(lo+hi)>>1;if(pitDist[m]<=s)lo=m;else hi=m;}
 const a=pitPoints[lo],b=pitPoints[hi],u=(s-pitDist[lo])/(pitDist[hi]-pitDist[lo]||1);
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,a:Math.atan2(b.y-a.y,b.x-a.x),tunnel:pitParts.some(p=>p.tunnel&&s>=p.start&&s<p.end)};
}
function pitMotion(t){
 // A continuous, compressed pit journey. Two easing ramps avoid a jump when stopping or restarting.
 if(t<2)return {d:pitEntry+(t-2)*entryV,v:entryV/2,brake:0};
 if(t<=7){const u=clamp((t-2)/5),s=pitStop*(1-(1-u)**2);return {d:pitEntry+(pitExit-pitEntry)*s/pitLength,s,v:entryV*(1-u)/2,brake:smooth((u-.58)/.42)*.8};}
 if(t<=9.5)return {d:pitEntry+(pitExit-pitEntry)*pitStop/pitLength,s:pitStop,v:0,brake:0};
 if(t<=15.5){const dt=t-9.5,ramp=2.2,s=pitStop+exitV*(dt<ramp?dt*dt/(2*ramp):dt-ramp/2);return {d:pitEntry+(pitExit-pitEntry)*s/pitLength,s,v:exitV*Math.min(1,dt/ramp)/2,brake:0};}
 return {d:pitExit+(t-15.5)*exitV,v:exitV/2,brake:0};
}
const timingFor=key=>key==='sector'?sector1:finishD;
function scenario(key,t){
 const pos={};let actors=['VER'],factor=1;
 const anchor=timingFor(key), velocity=key==='final'?total/(D-3):67;
 if(key==='final')factor=velocity/67;
 if(key==='pit'){
  actors=['PIA'];factor=2;const q=pitMotion(t);pos.PIA=q;
  const rest=cars.filter(c=>c.abbr!=='PIA');
  rest.forEach((c,i)=>{const offset=i<3?(3-i)*165:-(i-2)*189;pos[c.abbr]={d:pitEntry+(t-2)*150+offset,v:75,brake:0}});
 }else{
  // The leader crosses the sector or finish line at exactly 3 seconds.
  cars.forEach((c,i)=>{pos[c.abbr]={d:anchor+velocity*(t-3)-i*198,v:velocity/factor,brake:0}});
 }
 return {positions:pos,actors,factor};
}
function at(q){return q.s===undefined?sample(q.d):pitAt(q.s)}
const frameCache=new Map();
function sampledScene(key,f){
 if(!frameCache.has(key))frameCache.set(key,new Map());const cache=frameCache.get(key);
 if(!cache.has(f))cache.set(f,scenario(key,f/fps));return cache.get(f);
}
function setScene(t){
 frameIndex=Math.round(t*fps);simTime=frameIndex/fps;const scene=sampledScene(selected,frameIndex);
 const history=[];for(let k=75;k>=0;k--){const f=frameIndex-2*k;history.push([f/fps,sampledScene(selected,f).positions]);}
 for(const c of cars){const q=scene.positions[c.abbr];c.d=q.d;c.brake=q.brake;c.speedNow=q.v;c.p=at(q);c.history=history.map(([time,ps])=>({...at(ps[c.abbr]),t:time}));}
 return scene;
}
function eventLapProgress(){
 if(selected==='final')return simTime<3?56.95+.05*simTime/3:57+clamp((simTime-3)/(D-3));
 if(selected==='finish')return Math.min(58,57.95+.05*simTime/3);
 return 49.12+simTime/D*.14;
}
const spriteCache=new Map();
function carSprite(c,p,size){
 const key=c.color+'|'+size;
 if(!spriteCache.has(key)){const img=document.createElement('canvas');img.width=44;img.height=44;const original=ctx;ctx=img.getContext('2d');drawCar(c,{x:22,y:22,a:0},'hybrid',size);ctx=original;spriteCache.set(key,img);}
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);if(p.tunnel)ctx.globalAlpha=.25;ctx.drawImage(spriteCache.get(key),-22,-22);ctx.restore();
}
function trailProfile(c){
 const b=trailSeconds(c,preferred.brake),u=smooth(clamp((c.speedNow-25)/70));
 return {seconds:b*(.38+.77*u),energy:.60+.50*u,widthScale:.83+.24*u};
}
function trackSegment(d,len,offset,ink,width,alpha){
 if(len<.01||alpha<.001)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.globalAlpha=clamp(alpha);ctx.beginPath();
 const count=Math.max(3,Math.ceil(len/5));
 for(let i=0;i<=count;i++){const q=sample(d+len*i/count),x=q.x-Math.sin(q.a)*offset,y=q.y+Math.cos(q.a)*offset;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
 ctx.stroke();ctx.restore();
}
function pitLine(a,b,ink,width,alpha){
 if(b<=a||alpha<.001)return;
 for(const part of pitParts){
  const start=Math.max(a,part.start),end=Math.min(b,part.end);
  if(end<=start)continue;
  ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.globalAlpha=alpha*(part.tunnel?.28:1);ctx.lineCap='round';ctx.lineJoin='round';
  if(part.tunnel)ctx.setLineDash([3,4]);
  ctx.beginPath();const n=Math.max(2,Math.ceil((end-start)/3));
  for(let i=0;i<=n;i++){const q=pitAt(start+(end-start)*i/n);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)}
  ctx.stroke();ctx.restore();
 }
}
function softPool(p,ink,r,alpha){
 if(alpha<.001)return;
 ctx.save();const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,ink+'70');g.addColorStop(1,ink+'00');ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.restore();
}
function pitLighting(mode,t){
 const q=pitMotion(t),col=byCode.PIA.color,s=fade(t,1.5,16.5,1);
 // Low-contrast pit lane is present in A and B, including the mapped tunnel.
 pitLine(0,pitLength,'#22262a',6,.95);pitLine(0,pitLength,'#717475',1.1,.39);
 if(mode==='off'||s<.001)return;
 const position=q.s===undefined?(t<2?0:pitLength):q.s;
 if(mode==='pit-lane'){pitLine(0,pitLength,col,7,.12*s);pitLine(0,pitLength,col,2.2,.86*s);}
 if(mode==='pit-chase'){
  const extent=clamp(70+q.v*.55,75,185);
  for(let i=0;i<14;i++){const u=i/14,a=Math.max(0,position-extent*(1-u)),b=Math.min(pitLength,position-extent*(1-(i+1)/14));pitLine(a,b,col,3.0,.86*s*u);}
  pitLine(position,Math.min(position+40,pitLength),col,1.25,.4*s);
 }
 if(mode==='pit-box'){
  const intensity=fade(t,5.9,10.5,1.05),p=pitAt(pitStop);
  pitLine(0,pitLength,col,1.2,.23*s);
  softPool(p,col,24,intensity*.68);pitLine(pitStop-15,pitStop+15,col,3.0,intensity*.8);
 }
}
function timingMark(d){
 const p=sample(d),nx=-Math.sin(p.a),ny=Math.cos(p.a);
 ctx.save();ctx.globalAlpha=.58;line(p.x-nx*8,p.y-ny*8,p.x+nx*8,p.y+ny*8,'#c4c1b6',1.5);ctx.restore();
}
function comet(head,length,offset,ink,width,alpha){
 const n=16;
 for(let i=0;i<n;i++){const u=(i+1)/n;trackSegment(head-length+length*i/n,length/n+1.2,offset,ink,width*(.62+.38*u),alpha*u*u);}
}
function sectorLighting(mode,t){
 const age=t-3;if(mode==='off'||age<0||age>4.8)return;
 const a=fade(age,0,4.8,.55),head=sector1+total*.23*age/4.8;
 if(mode==='sector-wave'){comet(head,200,0,'#f7efd9',7,.10*a);comet(head,200,0,'#f7efd9',3.6,.96*a);}
 if(mode==='sector-team'){comet(head,290,0,byCode.VER.color,10,.13*a);comet(head,290,0,byCode.VER.color,3.2,.95*a);comet(head,45,0,'#f8f0dd',2.0,.8*a);}
 if(mode==='sector-edge')for(const off of [-6.5,6.5])comet(head,165,off,'#e8dfc8',2.2,.85*a);
}
function finalLighting(mode,t){
 const u=clamp((t-3)/(D-3)),a=smooth(u);
 if(mode==='off'||u<=0)return;
 if(mode==='final-edge'){ctx.save();ctx.strokeStyle='#f2e8cb';ctx.globalAlpha=a*.60;ctx.lineWidth=1.75;ctx.stroke(edgeL);ctx.stroke(edgeR);ctx.restore();}
 if(mode==='final-center'){ctx.save();ctx.strokeStyle='#e9dfc6';ctx.globalAlpha=a*.14;ctx.lineWidth=11;ctx.stroke(centerPath);ctx.strokeStyle='#fff5dd';ctx.globalAlpha=a*.84;ctx.lineWidth=3.7;ctx.stroke(centerPath);ctx.restore();}
 if(mode==='final-reveal'){const length=total*u;trackSegment(finishD,length,0,'#f6ebd0',5.0,.14);trackSegment(finishD,length,0,'#fff3dc',2.8,.70);comet(finishD+length,125,0,'#fff4df',3.0,.9);}
}
function finishLighting(mode,t){
 const age=t-3;if(mode==='off'||age<0||age>10)return;
 const u=clamp(age/7.5),head=finishD+total*u,a=fade(age,0,9.2,.38);
 if(mode==='finish-wave'){comet(head,370,0,'#fdf3dc',9,.15*a);comet(head,370,0,'#fff5de',3.0,.98*a);}
 if(mode==='finish-gold'){const col=byCode.VER.color;const decay=1-smooth((age-7.5)/2.3);trackSegment(finishD,total*u,0,col,4.6,.50*a*decay);comet(head,130,0,'#fff1ce',3,.95*a);}
 if(mode==='finish-double')for(const off of [-6.5,6.5])comet(head,295,off,'#f4e7cc',2.4,.87*a);
}
function renderScene(canvas,scene,mode){
 ctx=canvas.getContext('2d',{alpha:false});
 if(focused){
  const p=selected==='pit'?pitAt(pitStop):sample(timingFor(selected));
  const z=selected==='pit'?1.65:2.6;
  const x=clamp(p.x,left+W/(2*z),W-W/(2*z)),y=clamp(p.y,mapTop+H/(2*z),H-H/(2*z));
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2);ctx.scale(z,z);ctx.translate(-x,-y);ctx.drawImage(roadLayer(preferred.road),0,0);
 }else backdrop(preferred);
 ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();
 if(selected==='pit')pitLighting(mode,simTime);
 if(selected==='sector'){timingMark(sector1);sectorLighting(mode,simTime);}
 if(selected==='final')finalLighting(mode,simTime);
 if(selected==='finish'){timingMark(finishD);finishLighting(mode,simTime);}
 for(const c of cars){
  const d=trailProfile(c);
  // Hide tunnel traces; the actual car follows the tunnel in A and B. Do not draw a shortcut across it.
  const h=c.history;
  if(selected==='pit'&&c.abbr==='PIA'){
    const lastHidden=h.findLastIndex(p=>p.tunnel);
    c.history=lastHidden>=0?h.slice(lastHidden+1):h;
  }
  drawTrail(c,'silk',d.seconds/scene.factor,{...preferred,energy:d.energy,widthScale:d.widthScale});c.history=h;
 }
 const leader=currentLeader();
 for(const c of cars){const size=c===leader?17*1.17:17;carSprite(c,c.p,size);if(!c.p.tunnel)brakeLight(c,c.p,preferred.brake,size);}
 leaderGlyph(leader,leader.p,preferred.leader,17);
 ctx.restore();if(focused)ctx.restore();
}
function stateLabel(){
 if(selected==='pit')return clock<2?'PIA · approaching pit entry':clock<7?'PIA · pit lane':clock<=9.5?'PIA · stationary at pit box':clock<15.5?'PIA · pit exit':'PIA · back on circuit';
 if(selected==='sector')return clock<3?'Approaching sector timing line':clock<8?'Sector record · demo pulse':'Normal race lighting';
 if(selected==='final')return clock<3?'Lap 57 / 58':'Lap 58 / 58 · compressed final lap';
 return clock<3?'Approaching control line':clock<13?'Race finish · pulse completes':'Race finished · resting artwork';
}
function update(){
 const scene=setScene(clock);
 if(view!=='b'){renderScene(canvasA,scene,'off');el('screenA').classList.add('loaded');}
 if(view!=='a'){renderScene(canvasB,scene,choice);el('screenB').classList.add('loaded');}
 el('timeline').value=clock;el('timeReadout').textContent=clock.toFixed(1)+'s / '+D+'s';
 el('lapReadout').textContent=stateLabel();el('brakeReadout').textContent='P1 '+currentLeader().abbr;
 window.__phase3={scenario:selected,variant:choice,time:simTime,view,focused,workingMap:preferred.road,workingMotion:'expressive',lap:Math.min(58,Math.floor(eventLapProgress())+1),positions:Object.fromEntries(cars.map(c=>[c.abbr,{d:c.d,x:c.p.x,y:c.p.y,v:c.speedNow,tunnel:!!c.p.tunnel}])),drawCount:++drawCount};
}
function mark(){dirty=true}
function fitPanels(){const top=el('panels').getBoundingClientRect().top+window.scrollY;el('panels').style.setProperty('--available-height',Math.max(210,innerHeight-top-42)+'px');}
new ResizeObserver(fitPanels).observe(document.querySelector('.controls'));window.addEventListener('resize',fitPanels);
function displayControls(){
 const g=getGroup();el('description').textContent=g.desc;el('variant').innerHTML='';
 for(const [v,label] of g.opts){const o=document.createElement('option');o.value=v;o.textContent=label;el('variant').append(o);}
 el('variant').value=choice;el('variantHeading').textContent=g.opts.find(x=>x[0]===choice)[1];el('headingA').textContent='A — Accepted design';el('tagA').textContent='No new effect';
 el('zoomView').textContent=focused?'Zoomed scene':'Full circuit';el('zoomView').disabled=selected==='final'||selected==='finish';
 document.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('active',b.dataset.group===selected));mark();
}
function pause(){playing=false;el('play').textContent='Play'}
for(const g of groups){const b=document.createElement('button');b.dataset.group=g.key;b.textContent=g.name;b.onclick=()=>{selected=g.key;choice=choices[g.key];focused=false;clock=g.peak;pause();displayControls();};el('tabs').append(b);}
el('variant').onchange=e=>{choice=e.target.value;choices[selected]=choice;displayControls()};
el('zoomView').onclick=()=>{focused=!focused;displayControls()};
function setView(v){view=v;el('panels').dataset.view=v;document.querySelectorAll('button[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));mark();}
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
function toggle(){if(!playing&&clock>=D-.01)clock=0;playing=!playing;el('play').textContent=playing?'Pause':'Play';mark();}
el('play').onclick=toggle;el('reset').onclick=()=>{clock=0;mark()};
el('timeline').oninput=e=>{clock=Number(e.target.value);mark()};el('timeline').max=D;
el('jump').onclick=()=>{clock=getGroup().peak;pause();mark()};
el('speed').onchange=e=>{rate=Number(e.target.value)};
el('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('panels').requestFullscreen()};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.toLowerCase()==='a')setView('a');if(e.key.toLowerCase()==='b')setView('b');});
displayControls();setView('split');fitPanels();
let last=performance.now(),lastRender=0;
function tick(now){
 const dt=Math.max(0,(now-last)/1000);last=now;if(playing){clock=Math.min(D,clock+dt*rate);mark();if(clock>=D)pause();}
 if(map.complete&&map.naturalWidth&&titleArt.complete&&Object.values(mapImages).every(im=>im.complete&&im.naturalWidth)&&document.fonts.status==='loaded'&&dirty&&now-lastRender>=15){try{update();dirty=false;lastRender=now;}catch(e){el('error').textContent=e.message;pause();dirty=false;console.error(e);}}
 requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=performance.now()});requestAnimationFrame(tick);
})();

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
const groups=[
 {key:'pass',name:'Overtake',desc:'PIA passes RUS on the back straight. One event, no persistent marker.',opts:[['ring','01 · Fine expanding ring'],['arcs','02 · Open geometric arcs'],['road','03 · Track-edge ripple']],peak:4.8,zoom:true},
 {key:'lead',name:'Lead change',desc:'PIA takes P1 from VER. The badge transfers; team colors never change.',opts:[['accent','01 · Golden P1 accent'],['transfer','02 · Light handoff']],peak:5.0,zoom:true},
 {key:'safety',name:'Safety car',desc:'A simulated safety-car period (2–8.5s). Watch the entire circuit transition and return.',opts:[['amber','01 · Subdued amber edges'],['segments','02 · Traveling amber segments']],peak:5,zoom:false},
 {key:'aero',name:'Active aero',desc:'One explicit simulated activation signal, not claimed 2026 telemetry.',opts:[['twin','01 · Twin thin filaments'],['wing','02 · Tapered wing wake']],peak:5,zoom:true},
 {key:'duel',name:'Racing duel',desc:'PIA closes on RUS, holds a genuine same-lap battle, then drops back. No pass.',opts:[['bright','01 · Shared trail intensity'],['length','02 · Longer luminous traces']],peak:5.5,zoom:true},
 {key:'marina',name:'Marina reflections',desc:'Light spills onto existing mapped water only. The road and land remain untouched.',opts:[['silk','01 · Soft water reflection'],['ripple','02 · Fine rippling reflection']],peak:5,zoom:true},
];
let selected='pass',choice='ring',view='split',focused=true,playing=false,rate=.5,clock=0,dirty=true,drawCount=0;
const choices=Object.fromEntries(groups.map(g=>[g.key,g.opts[0][0]]));
const getGroup=()=>groups.find(g=>g.key===selected);
const canvasA=el('artA'),canvasB=el('artB');
let waterMask,waterData,reflectionCanvas,reflectionCtx,nearestCache=new Map(),marinaAnchor=4780;
function initWater(){
 if(waterMask)return;
 // The hard mask is derived from the exact flat water fill of the existing OSM-rendered map.
 // Roads, buildings, pier strokes and all non-water pixels are excluded.
 const source=roadLayer('asphalt'),pixels=source.getContext('2d').getImageData(0,0,W,H);
 waterMask=document.createElement('canvas');waterMask.width=W;waterMask.height=H;
 const m=waterMask.getContext('2d'),data=m.createImageData(W,H);waterData=new Uint8Array(W*H);
 for(let i=0,j=0;i<pixels.data.length;i+=4,j++){
  const x=j%W,y=Math.floor(j/W);
  if(x>=left&&y>=mapTop&&pixels.data[i]===8&&pixels.data[i+1]===29&&pixels.data[i+2]===50){data.data[i]=data.data[i+1]=data.data[i+2]=255;data.data[i+3]=255;waterData[j]=1;}
 }
 m.putImageData(data,0,0);
 reflectionCanvas=document.createElement('canvas');reflectionCanvas.width=W;reflectionCanvas.height=H;reflectionCtx=reflectionCanvas.getContext('2d');
 // Locate a scenic, contiguous marina-adjacent segment using the actual water pixels.
 let best=-1;
 for(let d=0;d<total;d+=12){
  const p=sample(d),w=nearestWet(d);if(p.x<left+160||p.x>W-140||p.y<mapTop+120||p.y>H-130||!w)continue;
  let score=0;for(let j=-144;j<=144;j+=36){const q=nearestWet(d+j);if(q)score+=1-q.distance/120;}
  if(score>best){best=score;marinaAnchor=d;}
 }
 let bestPeak=Infinity;
 for(let t=2.0;t<=8;t+=.1){const d=marinaAnchor+37*(t-passTime),w=nearestWet(d);if(w&&w.distance<bestPeak){bestPeak=w.distance;groups.find(g=>g.key==='marina').peak=t;}}
}
function wet(x,y){x=Math.round(x);y=Math.round(y);return x>=0&&x<W&&y>=0&&y<H&&waterData[y*W+x]===1;}
function nearestWet(d){
 if(!waterData)return null;
 const key=Math.round(((d%total+total)%total)/6),old=nearestCache.get(key);if(old!==undefined)return old;
 const p=sample(key*6);let found=null;
 outer:for(let r=14;r<=112;r+=7)for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
  if(wet(x,y)&&wet(x+3,y)&&wet(x-3,y)&&wet(x,y+3)&&wet(x,y-3)){found={x,y,distance:r};break outer;}
 }
 nearestCache.set(key,found);return found;
}
function scenario(key,t){
 const lead=key==='lead',duel=key==='duel',pair=key==='pass'||lead||duel;
 let anchor=key==='marina'?marinaAnchor:straight, v=key==='marina'?37:speed;
 const d0=anchor+v*(t-passTime),a=lead?'VER':'RUS',b='PIA';
 const gap=duel?-(100-77*envelope(t,1,11,3)):(t-passTime)*15;
 const close=pair?1-smooth((Math.abs(gap)-5)/55):0;
 const actors=pair?[a,b]:key==='aero'?['RUS']:key==='marina'?['PIA']:['VER','PIA','NOR'];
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
 const history=[];for(let k=60;k>=0;k--){const f=frameIndex-2*k;history.push([f/fps,sampledScene(selected,f).positions]);}
 for(const c of cars){const q=scene.positions[c.abbr];c.d=q.d;c.brake=q.brake;c.p=at(q);c.history=history.map(([time,ps])=>({...at(ps[c.abbr]),t:time}));}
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
  ctx.strokeStyle='#b88947';ctx.lineWidth=2.6;ctx.globalAlpha=s*.9;ctx.stroke(edgeL);ctx.stroke(edgeR);
  ctx.strokeStyle='#e5b666';ctx.lineWidth=1.15;ctx.globalAlpha=s*.75;ctx.stroke(centerPath);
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
function reflect(mode,participants){
 initWater();const g=reflectionCtx;g.clearRect(0,0,W,H);
 for(const c of participants){
  const w=nearestWet(c.d);if(!w)continue;
  const b=clamp(1-w.distance/115),p=c.p,angle=Math.atan2(w.y-p.y,w.x-p.x);
  const cx=w.x+Math.cos(angle)*10,cy=w.y+Math.sin(angle)*10;
  g.save();g.translate(cx,cy);g.rotate(angle);g.scale(mode==='silk'?35:41,mode==='silk'?8:10);
  const rg=g.createRadialGradient(0,0,0,0,0,1);rg.addColorStop(0,c.color+(mode==='silk'?'94':'af'));rg.addColorStop(.42,c.color+'43');rg.addColorStop(1,c.color+'00');
  g.globalAlpha=b*.98;g.fillStyle=rg;g.fillRect(-1,-1,2,2);g.restore();
  if(mode==='ripple'){g.save();g.translate(cx,cy);g.rotate(angle+Math.PI/2);g.strokeStyle=c.color;g.lineCap='round';for(let i=0;i<5;i++){const q=5*i,wiggle=Math.sin(simTime*2+i*1.7)*2;g.globalAlpha=b*.16*(1-i/6);g.lineWidth=1.2;g.beginPath();g.moveTo(-9+wiggle,-q);g.lineTo(9+wiggle,-q);g.stroke();}g.restore();}
 }
 g.globalCompositeOperation='destination-in';g.drawImage(waterMask,0,0);g.globalCompositeOperation='source-over';
 ctx.drawImage(reflectionCanvas,0,0);
}
const cameras=new Map();
function camera(key){
 if(cameras.has(key))return cameras.get(key);
 const pp=[];for(let t=-1.5;t<=D;t+=.18){const s=scenario(key,t);for(const code of s.actors){pp.push(at(s.positions[code]));}}
 const xs=pp.map(p=>p.x),ys=pp.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
 const z=Math.min(3.75,W/(maxX-minX+150),H/(maxY-minY+140));const q={x:clamp((minX+maxX)/2,left+W/(2*z),W-W/(2*z)),y:clamp((minY+maxY)/2,mapTop+H/(2*z),H-H/(2*z)),z};
 cameras.set(key,q);return q;
}
function renderScene(canvas,scene,mode){
 ctx=canvas.getContext('2d',{alpha:false});const close=focused&&selected!=='safety',participants=close?scene.actors.map(c=>byCode[c]):cars;
 if(close){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();const c=camera(selected);ctx.translate(W/2,H/2);ctx.scale(c.z,c.z);ctx.translate(-c.x,-c.y);ctx.drawImage(roadLayer('asphalt'),0,0);}
 else backdrop(preferred);
 // All effect layers are clipped to the map, never the typography or branding.
 ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();
 if(mode!=='off'&&selected==='marina')reflect(mode,participants);
 if(mode!=='off'&&selected==='safety')safetyRoad(mode,simTime,scene.scStrength);
 if(mode!=='off'&&selected==='pass')pulsePass(mode,simTime);
 for(const c of participants)drawTrail(c,'silk',trailSeconds(c,preferred.brake),preferred);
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
 if(selected==='pass'||selected==='lead')return clock<passTime?'Approaching · '+(selected==='lead'?'VER P1':'RUS ahead'):'Pass completed · '+(selected==='lead'?'PIA P1':'PIA ahead');
 if(selected==='safety')return clock<2?'Green flag':clock<8.5?'Safety car · simulated':'Green flag · restart';
 if(selected==='aero')return scene.aero>.03?'Active-aero signal · ON':'Active-aero signal · OFF';
 if(selected==='duel')return scene.duel>.3?'Close battle · same lap':'Gap opening / closing';
 return 'Mapped marina · water-clipped reflections';
}
function update(){
 const scene=setScene(clock);
 if(view!=='b'){renderScene(canvasA,scene,'off');el('screenA').classList.add('loaded');}
 if(view!=='a'){renderScene(canvasB,scene,choice);el('screenB').classList.add('loaded');}
 el('timeline').value=clock;el('timeReadout').textContent=clock.toFixed(1)+'s / '+D+'s';
 el('lapReadout').textContent=stateLabel(scene);el('brakeReadout').textContent='P1 '+currentLeader().abbr;
 el('labInfo').textContent='Same scripted movement, time and track in A and B · Effect only changes in B';
 window.__phase2={scenario:selected,variant:choice,frame:frameIndex,time:simTime,view,focused,leader:currentLeader().abbr,pass:scene.pass,sc:scene.scStrength,aero:scene.aero,duel:scene.duel,positions:Object.fromEntries(cars.map(c=>[c.abbr,{d:c.d,x:c.p.x,y:c.p.y}])),drawCount:++drawCount,marinaAnchor,waterMaskReady:!!waterData};
}
function mark(){dirty=true}
function fitPanels(){const top=el('panels').getBoundingClientRect().top+window.scrollY;el('panels').style.setProperty('--available-height',Math.max(210,innerHeight-top-42)+'px');}
new ResizeObserver(fitPanels).observe(document.querySelector('.controls'));window.addEventListener('resize',fitPanels);
function displayControls(){
 const g=getGroup();el('description').textContent=g.desc;el('variant').innerHTML='';
 for(const [v,label] of g.opts){const o=document.createElement('option');o.value=v;o.textContent=label;el('variant').append(o);}
 el('variant').value=choice;el('variantHeading').textContent=g.opts.find(x=>x[0]===choice)[1];el('headingA').textContent='A — Accepted design';el('tagA').textContent='No new effect';
 el('zoomView').textContent=focused?'Zoomed scene':'Full circuit';el('zoomView').disabled=selected==='safety';
 document.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('active',b.dataset.group===selected));mark();
}
function pause(){playing=false;el('play').textContent='Play'}
for(const g of groups){const b=document.createElement('button');b.dataset.group=g.key;b.textContent=g.name;b.onclick=()=>{selected=g.key;choice=choices[g.key];focused=g.zoom;clock=0;pause();displayControls();};el('tabs').append(b);}
el('variant').onchange=e=>{choice=e.target.value;choices[selected]=choice;displayControls()};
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
let last=performance.now(),lastRender=0,initialized=false;
function tick(now){
 const dt=Math.max(0,(now-last)/1000);last=now;if(playing){clock=(clock+dt*rate)%D;mark();}
 if(map.complete&&map.naturalWidth&&titleArt.complete&&document.fonts.status==='loaded'&&dirty&&now-lastRender>=15){try{if(!initialized){initWater();initialized=true;}update();dirty=false;lastRender=now;}catch(e){el('error').textContent=e.message;pause();dirty=false;console.error(e);}}
 requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=performance.now()});requestAnimationFrame(tick);
})();

// Phase 4.2: isolated event-light experiments. Every race event is a scripted design fixture.
const preferred=Object.freeze({road:'map-ink',leader:'wingP1',history:'under',brake:'blend',date:true});
const fps=30,D=18,finishDuration=27;
let simTime=0,frameIndex=0;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const fade=(t,a,b,r=.6)=>smooth((t-a)/r)*smooth((b-t)/r);
const byCode=Object.fromEntries(cars.map(c=>[c.abbr,c]));
const lapEvents=Array.from({length:10},(_,i)=>({lap:49+i,code:['VER','VER','PIA','PIA','PIA','NOR','NOR','VER','VER','VER'][i],frame:0}));
// Timing points use nominal sector distances from the circuit reference; rendering location is approximate.
// The actual OSM centerline and connected pit-lane coordinates are unchanged.
const finishD=522*zoom, sector1=(finishD+total*1.203/5.281)%total, sector2=(finishD+total*3.552/5.281)%total;
// Scripted design fixture; distinct crossing times, with slower backmarkers to demonstrate
// the victory car catching unfinished drivers. All paths use the same circuit geometry.
const finishCrossing=3,finishFade=.8;
const finishGap=total*.83/(cars.length-1),finishVelocity=total*.83/11;
const finishPace=Object.fromEntries(cars.map((c,i)=>[c.abbr,i<18?finishVelocity:total*[.060,.055,.050,.045][i-18]]));
const crossingTimes=Object.fromEntries(cars.map((c,i)=>[c.abbr,finishCrossing+i*finishGap/finishPace[c.abbr]]));
const finishLastCrossing=Math.max(...Object.values(crossingTimes));
const winningCar=cars[0];
// Continue forward at race pace initially, then ease down to a cool-down pace.
// Integrate speed analytically so scrubbing, playback and ribbon geometry agree.
const victoryFast=6,victoryRamp=4,victorySlowSpeed=.035*total;
const victoryRampEnd=finishVelocity*victoryFast+(finishVelocity+victorySlowSpeed)*victoryRamp/2;
const victoryDuration=victoryFast+victoryRamp+(total-victoryRampEnd)/victorySlowSpeed;
const victoryEnd=finishCrossing+victoryDuration;
function victoryMotion(t){
 const u=t-finishCrossing;
 if(u<=0)return {d:finishD+u*finishVelocity,v:finishVelocity};
 if(u<=victoryFast)return {d:finishD+u*finishVelocity,v:finishVelocity};
 if(u<=victoryFast+victoryRamp){const x=u-victoryFast,k=(victorySlowSpeed-finishVelocity)/victoryRamp;return {d:finishD+victoryFast*finishVelocity+finishVelocity*x+.5*k*x*x,v:finishVelocity+k*x};}
 return {d:finishD+Math.min(total,victoryRampEnd+(u-victoryFast-victoryRamp)*victorySlowSpeed),v:u<victoryDuration?victorySlowSpeed:0};
}
function ribbonProgress(t){return clamp((victoryMotion(t).d-finishD)/total);}
const groups=[
 {key:'framing',name:'Map scale',desc:'Same geography and car positions. Compare an edge-to-edge fit with two rotations that gain size without stretching or clipping the circuit.',opts:[['frame-tight','01 · Edge-to-edge'],['frame-tilt','02 · Atlas tilt'],['frame-immersive','03 · Immersive landscape']],peak:8,moments:[['Race in motion',8]]},
 {key:'memory',name:'Race memory',desc:'Past overtakes accumulate at their actual fixture locations, with three new passes during this clip. The memory is quieter than the moving cars.',opts:[['memory-etch','01 · Engraved pass marks · preferred'],['memory-halo','02 · Residual ripples'],['memory-density','03 · Race-activity contour']],peak:13.5,moments:[['Prior history',0],['Pass 01',5.2],['Pass 02',9.2],['Pass 03',13.2],['Accumulated memory',17.5]]},
 {key:'standings',name:'Standings',desc:'Three actual positional exchanges in the scripted race. Watch the left column; the fixed position numbers remain readable.',opts:[['stand-slide','01 · Sliding rows'],['stand-accent','02 · Slide + team-color edge · preferred'],['stand-ink','03 · Slide + restrained ivory gain mark']],peak:5.15,moments:[['Before pass',4.5],['P2 / P3 exchange',5.15],['P6 / P7 exchange',9.15],['P12 / P13 exchange',13.15]]},
 {key:'fingerprint',name:'Race fingerprint',desc:'One 58-lap simulated race record. Leader team color, amber cautions and overtakes are encoded in the existing header. Scrub to watch the print accumulate.',opts:[['fp-baseline','A · Original lap strip · preferred'],['fp-score','01 · Engraved race score'],['fp-weave','02 · Woven lap archive'],['fp-stamp','03 · Racing chronology']],peak:13,moments:[['Opening laps',2],['Midrace',9],['Final lap',17.5]]},
 {key:'bauhaus',name:'Bauhaus stripes',desc:'Red at normal pace, yellow under caution, winner blue at the finish. The cream stripe remains cream. Never blend team colors.',opts:[['stripe-solid','01 · Solid state color'],['stripe-weight','02 · Kinetic weight'],['stripe-flip','03 · Geometric flip · preferred']],peak:5.5,moments:[['Normal race',1],['Caution',5.5],['Green again',9],['Final lap',11.8],['Winner',15.5]]},
 {key:'start',name:'Race start',desc:'Preferred hybrid: five red apertures fill as the countdown falls. At lights out, the regular lap display returns. Grid cars launch at the same time.',opts:[['start-hybrid','04 · Apertures + countdown · preferred'],['start-lights','01 · Five red apertures'],['start-count','02 · Large numeric countdown'],['start-slots','03 · Engraved starting lights']],peak:4.5,moments:[['Grid',0],['Lights rising',2.5],['All five',4.5],['Lights out',5.6],['Launch',8]]},
 {key:'speed',name:'Speed sculpture',desc:'All cars share the same motion data on both sides. PIA accelerates from a tight turn onto a straight, then brakes. B interprets the velocity as trail length, thickness and intensity.',opts:[['speed-silk','01 · Velocity silk'],['speed-blade','02 · Sculpted light blade'],['speed-ink','03 · Long-exposure ink']],peak:7,moments:[['Slow',1],['Acceleration',4.6],['Fast',7.3],['Braking',10],['Corner',11.8]]},
 {key:'finish',name:'Victory lap',desc:'Accepted phase 3.3 finish. The winner paints the road; all unfinished cars and their ordinary colored trails remain above it.',opts:[['finish-winner','Accepted · Winner ribbon']],peak:8.7,moments:[['Winner crosses',3.1],['Backmarker pass',8.7],['Remaining cars',15],['All finished',21.6],['Closing artwork',24]]}
];
let selected='start',choice='start-hybrid',view='b',focused=true,playing=false,rate=1,clock=2.5,dirty=true,drawCount=0;
let sharedFrame='frame-original',renderMode='off',activeFrame=null;
const choices=Object.fromEntries(groups.map(g=>[g.key,g.opts[0][0]]));choices.framing='frame-tilt';choices.memory='memory-etch';choices.standings='stand-accent';choices.fingerprint='fp-baseline';choices.bauhaus='stripe-flip';choices.start='start-hybrid';choices.finish='finish-winner';
const getGroup=()=>groups.find(g=>g.key===selected);
const clipDuration=()=>selected==='finish'?finishDuration:D;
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
// All data in this laboratory is a deterministic, explicitly simulated fixture.
const passFixtures=[{t:5,a:1,b:2},{t:9,a:5,b:6},{t:13,a:11,b:12}];
const fixtureAnchor=total*.83,fixtureV=63,fixtureGap=190;
const fixtureDist=(i,t)=>fixtureAnchor+fixtureV*t-i*fixtureGap;
const passDistance=e=>fixtureDist(e.a+.5,e.t);
const olderPasses=[.04,.08,.08,.19,.19,.315,.42,.42,.51,.64,.67,.77,.77,.89,.93].map((u,i)=>({t:-100-i,d:finishD+u*total,lap:8+i*2}));
const memoryEvents=t=>olderPasses.concat(passFixtures.filter(e=>e.t<=t).map(e=>({t:e.t,d:passDistance(e),lap:50})));
const launchTime=5.5;
function lightsAt(t){return t>=launchTime?0:Math.min(5,Math.max(0,Math.floor(t+.5)))}
function velocityFixture(t){
 const phases=[[0,2,26,26],[2,7,26,94],[7,8.6,94,94],[8.6,11,94,32],[11,18,32,46]];
 let d=0,v=26,brake=0;
 if(t<0)return {d:26*t,v:26,brake:0};
 for(const [a,b,v0,v1] of phases){
  const l=b-a,u=clamp((t-a)/l);
  d+=l*(v0*u+(v1-v0)*(u**3-.5*u**4));
  if(t<=b){v=v0+(v1-v0)*smooth(u);if(v1<v0)brake=4*u*(1-u);return {d,v,brake}}
 }
 return {d:d+46*(t-18),v:46,brake:0};
}
function labScenario(key,t){
 const positions={};
 if(key==='start'){
  const u=Math.max(0,t-launchTime);
  cars.forEach((c,i)=>{
   // Two columns of staggered starting positions. For this design-only
   // fixture, the longitudinal grid starts immediately behind the timing line.
   const row=Math.floor(i/2),side=i%2===0?-1:1;
   const d=finishD-15-row*14.5-(i%2)*7;
   const ramp=3.8+i*.035,accel=72/ramp;
   const traveled=u<ramp?.5*accel*u*u:36*ramp+72*(u-ramp);
   positions[c.abbr]={d:d+traveled,v:Math.min(72,accel*u),off:side*6*(1-smooth(u/4)),brake:0};
  });
 }else if(key==='speed'){
  cars.forEach((c,i)=>{
   const a=velocityFixture(t+(i===1?0:(i%6-2)*1.05));
   positions[c.abbr]={d:finishD+total*.32+(1-i)*215+a.d,v:a.v,brake:a.brake};
  });
 }else{
  cars.forEach((c,i)=>{positions[c.abbr]={d:fixtureDist(i,t),v:fixtureV,brake:0}});
  if(key==='memory'||key==='standings'){
   passFixtures.forEach(e=>{
    const u=clamp((t-e.t+2)/4),gap=108*(1-2*smooth(u)),dg=-324*u*(1-u);
    const mid=fixtureDist(e.a+.5,t),sep=5.5*(1-smooth(Math.abs(t-e.t)/2));
    positions[cars[e.a].abbr]={d:mid+gap/2,v:fixtureV+dg/2,brake:0,off:sep};
    positions[cars[e.b].abbr]={d:mid-gap/2,v:fixtureV-dg/2,brake:0,off:-sep};
   });
  }
 }
 return {positions,factor:1,actors:key==='speed'?['PIA']:['VER']};
}
const raceRecords=Array.from({length:58},(_,i)=>{
 const lap=i+1,code=completedAt(i)||'VER';
 return {lap,code,caution:demoSafetyLaps.has(lap),passes:([0,1,0,2,0,0,3,1,0,1,0,0,2,0,1,1,0,0,2,0,0,0,1,0,3,0,0,2,1][i%29])};
});
function accentState(t){
 if(t>=14)return {label:'Race winner · blue',color:winningCar.color,kind:'winner'};
 if(t>=10.8)return {label:'Final lap · red',color:'#ef321f',kind:'final'};
 if(t>=3.5&&t<8)return {label:'Caution · yellow',color:'#dfb653',kind:'caution'};
 return {label:'Race running · red',color:'#ef321f',kind:'normal'};
}
function scenario(key,t){
 if(['memory','standings','framing','fingerprint','bauhaus','start','speed'].includes(key))return labScenario(key,t);
 const pos={};let actors=['VER'],factor=1;
 const anchor=timingFor(key), velocity=key==='final'?total/(D-3):key==='finish'?finishVelocity:67;
 if(key==='final'||key==='finish')factor=velocity/67;
 if(key==='pit'){
  actors=['PIA'];factor=2;const q=pitMotion(t);pos.PIA=q;
  const rest=cars.filter(c=>c.abbr!=='PIA');
  rest.forEach((c,i)=>{const offset=i<3?(3-i)*165:-(i-2)*189;pos[c.abbr]={d:pitEntry+(t-2)*150+offset,v:75,brake:0}});
 }else{
  // The leader crosses the sector or finish line at exactly 3 seconds.
  cars.forEach((c,i)=>{
   if(key==='finish'){
    const q=i===0?victoryMotion(t):{d:finishD+finishPace[c.abbr]*(t-finishCrossing)-i*finishGap,v:finishPace[c.abbr]};
    pos[c.abbr]={d:q.d,v:q.v/factor,brake:0};
   }else pos[c.abbr]={d:anchor+velocity*(t-3)-i*198,v:velocity/factor,brake:0};
  });
 }
 return {positions:pos,actors,factor};
}
function at(q){const p=q.s===undefined?sample(q.d):pitAt(q.s),o=q.off||0;return {...p,x:p.x-Math.sin(p.a)*o,y:p.y+Math.cos(p.a)*o}}
const frameCache=new Map();
function sampledScene(key,f){
 if(!frameCache.has(key))frameCache.set(key,new Map());const cache=frameCache.get(key);
 if(!cache.has(f))cache.set(f,scenario(key,f/fps));return cache.get(f);
}
function setScene(t){
 frameIndex=Math.round(t*fps);simTime=frameIndex/fps;const scene=sampledScene(selected,frameIndex);
 const history=[];for(let k=75;k>=0;k--){const f=frameIndex-2*k;history.push([f/fps,sampledScene(selected,f).positions]);}
 for(const c of cars){const q=scene.positions[c.abbr];c.d=q.d;c.brake=q.brake;c.speedNow=q.v;c.p=at(q);c.history=history.map(([time,ps])=>({...at(ps[c.abbr]),t:time,v:ps[c.abbr].v}));}
 return scene;
}
function eventLapProgress(){
 if(selected==='start')return simTime<launchTime?0:Math.min(.95,(simTime-launchTime)/D);
 if(selected==='fingerprint')return clamp(simTime/D)*58;
 if(selected==='bauhaus')return simTime<10?40+simTime*.6:simTime<14?57+clamp((simTime-11)/3):58;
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
// A clear control-line mark on the existing projected start/finish estimate.
function finishMarker(){
 const p=sample(finishD);
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
 // Two columns of six high contrast checks, transverse to the driving direction.
 ctx.fillStyle='#111113';ctx.fillRect(-5.7,-15.7,11.4,31.4);
 for(let col=0;col<2;col++)for(let row=0;row<6;row++){
  ctx.fillStyle=(col+row)%2?'#252628':'#f4ebd2';
  ctx.fillRect(-5+5*col,-15+5*row,5,5);
 }
 ctx.strokeStyle='#e8dfc8';ctx.lineWidth=.75;ctx.strokeRect(-5.5,-15.5,11,31);
 ctx.restore();
}
function timingMark(d){
 const p=sample(d),nx=-Math.sin(p.a),ny=Math.cos(p.a);
 ctx.save();ctx.globalAlpha=.65;line(p.x-nx*9,p.y-ny*9,p.x+nx*9,p.y+ny*9,'#c4c1b6',1.8);ctx.restore();
}
function comet(head,length,offset,ink,width,alpha){
 const n=16;
 for(let i=0;i<n;i++){const u=(i+1)/n;trackSegment(head-length+length*i/n,length/n+1.2,offset,ink,width*(.62+.38*u),alpha*u*u);}
}
function recordLabel(d,col,a){
 if(a<.001)return;
 const p=sample(d),nx=-Math.sin(p.a),ny=Math.cos(p.a),w=112,h=30;
 const candidates=[[nx,ny],[-nx,-ny],[1,0],[-1,0]].map(([x,y])=>({x:p.x+x*42-w/2,y:p.y+y*42-h/2}));
 const q=candidates.find(q=>q.x>left+5&&q.x+w<W-5&&q.y>mapTop+5&&q.y+h<H-5)||candidates[0];
 ctx.save();ctx.globalAlpha=a;
 const nearX=clamp(p.x,q.x,q.x+w),nearY=clamp(p.y,q.y,q.y+h);
 line(p.x,p.y,nearX,nearY,col,1);
 ctx.fillStyle='#090a0c';ctx.fillRect(q.x,q.y,w,h);
 ctx.fillStyle=col;ctx.fillRect(q.x,q.y,3,h);
 text('S1 BEST',q.x+10,q.y+21,19,'#f4ebd2','Art Sans','700');
 ctx.restore();
}
function sectorLighting(mode,t){
 const age=t-3;if(mode==='off'||age<0||age>4.5)return;
 const a=fade(age,0,4.5,.35),col=byCode.VER.color,p=sample(sector1),lead=byCode.VER;
 if(mode==='sector-trace'){
  // The sector already completed is briefly drawn in the recording driver's team color.
  const length=total*1.203/5.281;
  trackSegment(finishD,length,0,col,10,.19*a);
  trackSegment(finishD,length,0,col,4.1,.92*a);
  // A short white signature sweeps toward the just-crossed split line.
  comet(finishD+length*smooth(age/1.3),95,0,'#fff4df',2.6,.92*a*(1-smooth((age-1.3)/.7)));
 }
 if(mode==='sector-mark'){
  const glow=fade(age,0,3.5,.35);
  softPool(p,col,46,glow*.9);
  trackSegment(sector1-55,110,0,col,11,.22*glow);
  trackSegment(sector1-31,62,0,'#fff4df',4.8,.92*glow);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.globalAlpha=.95*glow;line(0,-14,0,14,col,4);ctx.restore();
 }
 if(mode==='sector-follow'){
  const d=lead.d;
  comet(d,260,0,col,14,.26*a);comet(d,260,0,col,5.4,.97*a);
  comet(d,45,0,'#fff6df',3.9,.9*a);
 }
}
function fullRoadPulse(strength){
 if(strength<.001)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 // Broad warm-white road light on the full exact circuit. No change to buildings or water.
 // Ivory differs from the accepted amber safety-car state.
 ctx.strokeStyle='#f5e7cf';ctx.globalAlpha=.24*strength;ctx.lineWidth=21;ctx.stroke(centerPath);
 ctx.strokeStyle='#f5e8d0';ctx.globalAlpha=.48*strength;ctx.lineWidth=10;ctx.stroke(centerPath);
 ctx.strokeStyle='#fff7e2';ctx.globalAlpha=.96*strength;ctx.lineWidth=5.9;ctx.stroke(centerPath);
 ctx.restore();
}
function finalStrength(t,mode='final-pulse'){
 if(t<=3)return 0;
 const onset=smooth((t-3)/.65),u=clamp((t-3)/(D-3));
 if(mode==='final-steady')return onset*(.80+.20*smooth(u));
 const wave=.5+.5*Math.cos(2*Math.PI*((t-3)/2.2));
 // The entire road stays bright between slow pulses; it never returns to the normal road during lap 58.
 return onset*(.65+.20*smooth(u)+.15*wave);
}
function finalLighting(mode,t){
 if(mode==='off')return;
 fullRoadPulse(finalStrength(t,mode));
}
function finishedCount(t){
 return cars.filter(c=>t>=crossingTimes[c.abbr]-.00001).length;
}
function drivableOpacity(mode,c,t){
 if(selected!=='finish'||mode!=='finish-winner')return 1;
 const age=t-(c===winningCar?victoryEnd:crossingTimes[c.abbr]);
 return age<=0?1:1-smooth(age/finishFade);
}
function finishLighting(mode,t){
 if(mode!=='finish-winner'||t<=finishCrossing)return;
 const col=winningCar.color,part=ribbonProgress(t),length=total*part;
 if(length<.01)return;
 // The ribbon is the painted road beneath all cars. It ends precisely behind the
 // winner's moving position and never erases a still-racing driver's own light.
 trackSegment(finishD,length,0,col,20,.22);
 trackSegment(finishD,length,0,col,10,.64);
 trackSegment(finishD,length,0,col,5.4,1);
 if(part<1)comet(finishD+length,Math.min(length,110),0,col,7.5,.65);
}
function racePasses(t){
 if(t<=finishCrossing||t>=victoryEnd)return [];
 const d=victoryMotion(t).d;
 return cars.filter(c=>c!==winningCar&&t<crossingTimes[c.abbr]&&Math.abs(((d-c.d+total/2)%total+total)%total-total/2)<55);
}
function finishCarPoint(c,mode,t){
 if(mode!=='finish-winner'||selected!=='finish'||c!==winningCar)return c.p;
 // A few pixels of lateral separation at close passes keep the distinct cars visible,
 // while their longitudinal positions and the ribbon stay on the mapped centerline.
 const close=racePasses(t);
 if(!close.length)return c.p;
 const nearest=Math.min(...close.map(other=>Math.abs(((c.d-other.d+total/2)%total+total)%total-total/2)));
 const offset=8*smooth(1-nearest/55);
 return {...c.p,x:c.p.x-Math.sin(c.p.a)*offset,y:c.p.y+Math.cos(c.p.a)*offset};
}
// Geographic fit: a single affine transform is shared by the map, the circuit
// and all mapped marks/cars. Fit against actual route coordinates, not a drawing.
const frameDefs={'frame-original':{a:0,margin:38},'frame-tight':{a:0,margin:22},'frame-tilt':{a:-7*Math.PI/180,margin:22},'frame-immersive':{a:-12*Math.PI/180,margin:22}};
function frameFor(key){
 const def=frameDefs[key]||frameDefs['frame-original'];
 if(key==='frame-original')return {key:'frame-original',a:0,z:1,tx:0,ty:0};
 const c=Math.cos(def.a),s=Math.sin(def.a),r=path.map(([x,y])=>[x*c-y*s,x*s+y*c]);
 const loX=Math.min(...r.map(p=>p[0])),hiX=Math.max(...r.map(p=>p[0])),loY=Math.min(...r.map(p=>p[1])),hiY=Math.max(...r.map(p=>p[1]));
 const z=Math.min((mw-def.margin*2)/(hiX-loX),(mh-def.margin*2)/(hiY-loY));
 return {key,a:def.a,z,tx:left+mw/2-z*(loX+hiX)/2,ty:mapTop+mh/2-z*(loY+hiY)/2};
}
function applyFrame(f){ctx.translate(f.tx,f.ty);ctx.scale(f.z,f.z);ctx.rotate(f.a)}
const frameCacheMap=new Map();
function renderMapBackground(road){
 const f=activeFrame;if(!f||f.key==='frame-original'){ctx.drawImage(roadLayer(road),0,0);return;}
 const key=road+'|'+f.key;
 if(!frameCacheMap.has(key)){
  const img=document.createElement('canvas');img.width=W;img.height=H;
  const keep=ctx;ctx=img.getContext('2d',{alpha:false});
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();applyFrame(f);
  ctx.drawImage(mapImages[road]||map,ox,oy,1600*zoom,900*zoom);
  drawStyledRoad(road);ctx.restore();ctx=keep;frameCacheMap.set(key,img);
 }
 ctx.drawImage(frameCacheMap.get(key),0,0);
}
function memoryGroups(t){
 const bins=new Map();
 for(const e of memoryEvents(t)){
  const normalized=((e.d%total)+total)%total,bin=Math.round(normalized/65);
  if(!bins.has(bin))bins.set(bin,{d:normalized,count:0,last:-Infinity,event:e});
  const b=bins.get(bin);b.count++;b.last=Math.max(b.last,e.t);
 }
 return [...bins.values()];
}
function drawMemory(mode,t){
 ctx.save();
 for(const e of memoryGroups(t)){
  const p=sample(e.d),age=t-e.last,flash=e.last>=0?Math.exp(-Math.max(0,age)/.9):0;
  if(mode==='memory-etch'){
   // Passes leave fine perpendicular engravings, one mark per pass in the cluster.
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.lineCap='round';
   for(let j=0;j<e.count;j++){const x=(j-(e.count-1)/2)*6;ctx.globalAlpha=.31+.62*flash;line(x,-13,x,-24-(j%2)*3,'#e6dbc0',1.7)}
   ctx.restore();
  }else if(mode==='memory-halo'){
   ctx.globalAlpha=.17+.42*flash;ctx.strokeStyle='#e5d7b9';ctx.lineWidth=1.25;
   for(let j=0;j<Math.min(3,e.count);j++){ctx.beginPath();ctx.arc(p.x,p.y,12+j*7+7*flash,0,Math.PI*2);ctx.stroke()}
  }else{
   const extent=42+e.count*15;
   trackSegment(e.d-extent/2,extent,12,'#e6d9bf',4.2+e.count*.7,.075+.11*flash);
   trackSegment(e.d-extent/2,extent,12,'#e6d9bf',1.5,.27+.16*Math.min(2,e.count-1)+.3*flash);
  }
 }
 ctx.restore();
}
function renderStandings(mode){
 const order=raceOrder(),leader=order[0],posBy=new Map(order.map((c,i)=>[c.abbr,i]));
 const movers=new Map();
 for(const e of passFixtures){
  // Fixed row numbers do not animate. The passing and passed drivers slide
  // after the exchange and the moving content is drawn above stationary rows.
  const age=simTime-e.t,u=smooth(age/.86);
  if(age>=0&&age<.86){movers.set(cars[e.a].abbr,{y:e.a+u,win:false});movers.set(cars[e.b].abbr,{y:e.b-u,win:true});}
  else if(age>=.86&&age<2.9){movers.set(cars[e.a].abbr,{y:posBy.get(cars[e.a].abbr),win:false});movers.set(cars[e.b].abbr,{y:posBy.get(cars[e.b].abbr),win:true});}
 }
 const rowY=i=>53+i*43;
 for(let i=0;i<cars.length;i++){const y=rowY(i);text(String(i+1),24,y,19,'#f0ece4','Arial',i===0?'700':'500');line(24,y+11,226,y+11,'#1b1b1c',.75)}
 const drawRow=c=>{
  const i=posBy.get(c.abbr),mv=movers.get(c.abbr),y=rowY(mv?.y??i),first=i===0;
  const e=passFixtures.find(e=>cars[e.b].abbr===c.abbr),gain=mv?.win?1-smooth((simTime-e.t-.65)/2.25):0;
  // Row background is reserved for the moving content, not the fixed numbers.
  ctx.fillStyle=first?'#111b25':'#000';ctx.fillRect(46,y-28,186,35);
  if(first){ctx.fillStyle=c.color;ctx.fillRect(46,y-26,3,32)}
  if(gain>0&&mode==='stand-accent'){ctx.globalAlpha=.12*gain;ctx.fillStyle=c.color;ctx.fillRect(46,y-28,186,35);ctx.globalAlpha=gain;ctx.fillRect(46,y-28,3,35);ctx.globalAlpha=1}
  if(gain>0&&mode==='stand-ink'){ctx.globalAlpha=gain;line(49,y-5,54,y-10,'#f2e8d4',1.6);line(54,y-10,59,y-5,'#f2e8d4',1.6);ctx.globalAlpha=1}
  const logo=chosenLogo(c.mark);
  if(logo?.img.complete&&logo.img.naturalWidth){const z=Math.min(33/logo.w,24/logo.h),w=logo.w*z,h=logo.h*z;ctx.drawImage(logo.img,71-w/2,y-8-h/2,w,h)}else{ctx.fillStyle=c.color;ctx.fillRect(68,y-16,6,16)}
  text(c.abbr,103,y,20,'#f0ece4','Art Sans','700');
  const gap=leader.d-c.d;
  text(first?'LEADER':gap>=total?'+'+Math.floor(gap/total)+' LAP':'+'+(gap/leader.speed).toFixed(3),227,y,first?14:18,first?'#f4e9d2':'#f0ece4','Art Sans',first?'700':'400','right');
 };
 // Passing driver has priority when rows overlap.
 order.filter(c=>!movers.has(c.abbr)).forEach(drawRow);
 order.filter(c=>movers.has(c.abbr)&&!movers.get(c.abbr).win).forEach(drawRow);
 order.filter(c=>movers.get(c.abbr)?.win).forEach(drawRow);
}
function countdownMode(){return renderMode==='start-count'||renderMode==='start-hybrid'}
function headerLap(){
 if(selected==='start'&&simTime<launchTime&&countdownMode())return String(Math.min(5,6-lightsAt(simTime))).padStart(2,'0');
 if(selected==='start'&&simTime>=launchTime&&simTime<launchTime+.35&&countdownMode())return '00';
 if(selected==='start'&&simTime<launchTime)return '00';
 return String(Math.min(58,Math.floor(lapProgress())+1)).padStart(2,'0');
}
function headerLapSuffix(){return selected==='start'&&simTime<launchTime+.35&&countdownMode()?'':'/ 58'}
function renderHeaderRule(x,y,w,progress,mode){
 if(selected==='start'&&(simTime<launchTime||(renderMode==='start-hybrid'&&simTime<launchTime+.35))&&renderMode!=='off'){
  const lit=lightsAt(simTime),gap=renderMode==='start-slots'?9:20;
  const width=renderMode==='start-slots'?Math.min(62,w/8):15;
  const step=width+gap,start=x+w/2-(5*step-gap)/2;
  if(renderMode==='start-count'){
   // Numeric countdown occupies the familiar lap type, with a quiet five-mark indicator.
   for(let i=0;i<5;i++){const px=start+i*step;line(px,y+8,px+11,y+8,i<lit?'#f63825':'#28292a',3)}
  }else if(renderMode==='start-lights'||renderMode==='start-hybrid'){
   for(let i=0;i<5;i++){const px=start+i*step+width/2;ctx.fillStyle=i<lit?'#fa3524':'#28292a';ctx.beginPath();ctx.arc(px,y,8,0,Math.PI*2);ctx.fill();if(i<lit){ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(px,y,13,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}}
  }else{
   for(let i=0;i<5;i++){const px=start+i*step;line(px,y,px+width,y,i<lit?'#ef321f':'#303032',8)}
  }
  return;
 }
 if(selected!=='fingerprint'||renderMode==='off'||renderMode==='fp-baseline'){drawLapDesign(x,y,w,progress,mode);return}
 const step=w/58,complete=Math.floor(progress);
 for(let i=0;i<58;i++){
  const r=raceRecords[i],px=x+i*step,active=clamp(progress-i),col=byCode[r.code].color,caution=r.caution?'#dfb653':'#ef321f';
  if(renderMode==='fp-score'){
   ctx.fillStyle='#222427';ctx.fillRect(px,y-3,step-1.2,6);
   if(active>0){ctx.fillStyle=caution;ctx.fillRect(px,y-3,(step-1.2)*active,6);}
   if(i<complete){ctx.fillStyle=col;ctx.fillRect(px,y+6,step-1.2,3.5);
    for(let k=0;k<r.passes;k++){ctx.fillStyle='#e9dfcb';ctx.fillRect(px+step*.48-1,y-8-k*4,1.7,2.6)}}
  }else if(renderMode==='fp-weave'){
   ctx.fillStyle='#222427';ctx.fillRect(px,y-5,step-1.35,10);
   if(active>0){ctx.fillStyle=col;ctx.globalAlpha=.82;ctx.fillRect(px,y-5,(step-1.35)*active,10);ctx.globalAlpha=1;}
   if(i<complete){ctx.fillStyle=caution;ctx.fillRect(px,y+7,step-1.35,2);for(let k=0;k<r.passes;k++){ctx.fillStyle='#e8dfcc';ctx.fillRect(px+step*.18+k*step*.22,y-9,1.2,2)}}
  }else{
   ctx.fillStyle='#242426';ctx.fillRect(px,y,step-1,2);
   if(active>0){ctx.fillStyle=caution;ctx.fillRect(px,y,(step-1)*active,2)}
   if(i<complete){const height=5+r.passes*3.1;ctx.fillStyle=col;ctx.fillRect(px+1,y+5,step-3,height);if(r.caution){ctx.fillStyle='#dfb653';ctx.fillRect(px+1,y-5,step-3,3)}}
  }
 }
}
function renderStripes(){
 const mode=selected==='bauhaus'?renderMode:'off',state=accentState(simTime);
 const base='#ef321f',cream='#eee3cc',col=mode==='off'?base:state.color;
 // Fixed diagonal motif. Every whole stripe has one color; ivory is independent.
 let weight=90,shift=0,secondShift=0;
 if(mode==='stripe-weight'){
  const power=state.kind==='caution'?.78:state.kind==='winner'?1:state.kind==='final'?.5:0;
  const last=state.kind==='caution'?3.5:state.kind==='winner'?14:state.kind==='final'?10.8:simTime;
  const ease=smooth((simTime-last)/.8);weight+=40*power*ease;shift=18*power*ease;
 }
 if(mode==='stripe-flip'){
  const w=state.kind==='caution'?smooth((simTime-3.5)/.7):state.kind==='winner'?smooth((simTime-14)/.7):0;
  shift=65*w;secondShift=-50*w;
 }
 poly([[1590-shift,H],[1590-shift+weight,H],[W,840-shift],[W,840-weight-shift]],col);
 poly([[1760+secondShift,H],[1825+secondShift,H],[W,985+secondShift],[W,920+secondShift]],cream);
}
function drawCautionRoad(t){
 const a=fade(t,3.5,8,.5);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#dcb653';ctx.globalAlpha=.88*a;ctx.lineWidth=5.5;ctx.stroke(centerPath);ctx.restore();
}
function sculptedTrail(c,mode,opacity,factor){
 const u=smooth(clamp((c.speedNow-22)/72));
 const seconds=(mode==='speed-ink'?1.45+4.4*u:mode==='speed-blade'?.9+3.05*u:1.0+3.8*u)/factor;
 const hist=c.history.filter(e=>simTime-e.t<=seconds);
 if(hist.length<2)return;
 const style=mode==='speed-blade'?{halo:12,body:5.6,core:1.3,energy:.88}:mode==='speed-ink'?{halo:21,body:8.5,core:2.4,energy:.84}:{halo:15,body:5.0,core:1.65,energy:.9};
 const stride=Math.max(1,Math.ceil((hist.length-1)/13));
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=1;i<hist.length;i+=stride){
  const end=Math.min(hist.length-1,i+stride-1),a=hist[i-1],b=hist[end],v=smooth(clamp(((b.v||26)-22)/72)),age=clamp(1-(simTime-b.t)/seconds);
  // The trail encodes historical speed at each point, so braking compresses
  // the live head but the last straight's high-speed signature decays behind it.
  const w=(.50+.65*v)*(.32+.68*age),alpha=opacity*Math.pow(age,1.55)*(.38+.62*v);
  const layers=[[style.halo,.14*capped(v+.3),c.color],[style.body,.49,c.color],[style.core,style.energy,mode==='speed-blade'?'#f5eedb':c.color]];
  ctx.beginPath();ctx.moveTo(a.x,a.y);for(let j=i;j<=end;j++)ctx.lineTo(hist[j].x,hist[j].y);
  for(const [width,energy,ink] of layers){ctx.lineWidth=Math.max(.45,width*w);ctx.strokeStyle=ink;ctx.globalAlpha=clamp(alpha*energy);ctx.stroke()}
 }
 ctx.restore();
}
const capped=x=>clamp(x);
// Same original artwork coordinates; focus is a presentation camera, never a geometry edit.
// The output is rendered directly at enlarged resolution, rather than stretching a screenshot.
let detailMode=true,focusTarget='auto',focusCheckpoint=2.5,playUntil=null;
const focusPanel=el('focusPanels'),focusCaption=el('focusCaption');
let detailCards=[];
function project(p,f){const c=Math.cos(f.a),s=Math.sin(f.a);return {x:f.tx+f.z*(p.x*c-p.y*s),y:f.ty+f.z*(p.x*s+p.y*c)}}
function rect(x,y,w,h,kind,caption,actors=null){
 return {x,y,w,h,kind,caption,actors};
}
function cropAround(points,minW,minH,kind,caption,actors=null,margin=30){
 const loX=Math.min(...points.map(p=>p.x)),hiX=Math.max(...points.map(p=>p.x)),loY=Math.min(...points.map(p=>p.y)),hiY=Math.max(...points.map(p=>p.y));
 const ratio=minW/minH;
 let w=Math.max(minW,hiX-loX+2*margin,(hiY-loY+2*margin)*ratio);
 w=Math.min(w,mw,mh*ratio);const h=w/ratio;
 const x=clamp((loX+hiX-w)/2,left,W-w),y=clamp((loY+hiY-h)/2,mapTop,H-h);
 return rect(x,y,w,h,kind,caption,actors);
}
function nearestPass(t){return passFixtures.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a)}
function focusFor(){
 const f=frameFor(sharedFrame),p=q=>project(q,f);
 if(selected==='framing')return rect(left,mapTop,mw,mh,'map','Full circuit only · compare scale and rotation without the title or standings.');
 if(selected==='standings'){
  const e=nearestPass(simTime),start=Math.max(0,e.a-2);
  const h=start===0?281:258,w=250,y=start===0?0:23+start*43;
  return rect(0,y,w,h,'rank',`P${e.a+1} / P${e.b+1} · enlarged standings rows. Replay the pass to see the row transitions.`,[]);
 }
 if(selected==='fingerprint')return rect(760,3,1160,110,'header','Header only · compare the lap pattern, passing marks and caution colors.',[]);
 if(selected==='bauhaus')return rect(1460,620,460,460,'square','Lower-right corner · compare the stripe’s color, width and geometric motion.',[]);
 if(selected==='start'){
  if(focusTarget!=='grid')return rect(760,3,1160,110,'header','Header only · compare apertures, countdown and engraved lights. Switch to Grid detail to inspect the actual launch.',[]);
  const pts=cars.map(c=>p(c.p));pts.push(p(sample(finishD)));
  return cropAround(pts,400,410,'square','Starting grid · all 22 cars and the timing line, tracking the launching field.',null,40);
 }
 if(selected==='memory'){
  const historic=focusTarget==='history'||simTime<2.5;
  if(historic){
   const e=memoryGroups(simTime).sort((a,b)=>b.count-a.count)[0],q=p(sample(e.d));
   return cropAround([q],285,200,'detail',`${e.count} recorded passes in this cluster · moving cars hidden for a clean view of the accumulated marks.`,[],50);
  }
  const e=nearestPass(simTime),q=p(sample(passDistance(e)));
  const pair=[cars[e.a],cars[e.b]];
  // Centre the camera on the geographic event, not a car. The permanent mark
  // stays still, and the two racing cars are free to move out of the frame.
  return cropAround([q],360,245,'detail',`Overtake: ${pair[1].abbr} / ${pair[0].abbr} · only the two cars involved are shown; the recorded location stays fixed.`,pair.map(c=>c.abbr),55);
 }
 if(selected==='speed'){
  const c=byCode.PIA,points=c.history.filter(e=>simTime-e.t<=6.1).map(e=>p(e));points.push(p(c.p));
  return cropAround(points,420,260,'detail','PIA only · the camera follows the longest candidate trail. Each variant uses exactly the same speed and position.',[c.abbr],38);
 }
 if(selected==='finish'){
  if(focusTarget==='circuit'||simTime>=victoryEnd)return rect(left,mapTop,mw,mh,'map','Full circuit · the finished winner-color ribbon and any remaining cars.');
  const head=p(winningCar.p),points=[head,...winningCar.history.filter(e=>simTime-e.t<=.75).map(e=>p(e))];
  for(const c of racePasses(simTime))points.push(p(c.p));
  return cropAround(points,515,310,'detail','Winner detail · the ribbon follows the winner and unfinished cars keep their own lights above it.',null,45);
 }
 return rect(0,0,W,H,'map','Full artwork.');
}
function optionsForFocus(){
 const g=getGroup(),base={mode:'off',label:'A · Accepted design',sub:'No added effect'};
 if(view==='a')return [base];
 const option=(o,i)=>({mode:o[0],label:o[1],sub:'Variant',index:i});
 if(view==='all')return [base,...g.opts.filter(o=>o[0]!=='fp-baseline').map(option)];
 const o=g.opts.find(x=>x[0]===choice),b=option(o,g.opts.indexOf(o));
 return view==='b'?[b]:[base,b];
}
function rebuildFocus(){
 focusPanel.replaceChildren();detailCards=[];
 for(const v of optionsForFocus()){
  const card=document.createElement('section');card.className='focusCard';card.dataset.mode=v.mode;
  const heading=document.createElement('div');heading.className='focusHeading';
  const title=document.createElement('strong');title.textContent=v.label;
  const tag=document.createElement('span');tag.className='focusTag';tag.textContent=v.mode==='off'?'Baseline':(v.mode===choice?'Selected':'');
  heading.append(title,tag);card.append(heading);
  const cv=document.createElement('canvas');cv.width=1;cv.height=1;cv.setAttribute('aria-label',v.label+' focused animation');card.append(cv);
  if(v.mode!=='off'&&view==='all'){
   const b=document.createElement('button');b.className='choose';b.textContent=v.mode===choice?'Selected':'Compare this';b.disabled=v.mode===choice;
   b.onclick=()=>{choice=v.mode;choices[selected]=choice;setView('split');displayControls();};heading.append(b);
  }
  focusPanel.append(card);detailCards.push({mode:v.mode,canvas:cv});
 }
 focusPanel.dataset.view=view;
}
function renderFocus(scene){
 const crop=focusFor();
 focusPanel.dataset.kind=crop.kind;
 if(focusCaption.textContent!==crop.caption)focusCaption.textContent=crop.caption;
 // Native detail rendering: header/standings/marks are drawn at higher resolution.
 const px=crop.kind==='header'?1600:crop.kind==='rank'?650:crop.kind==='square'?900:1100;
 const py=Math.round(px*crop.h/crop.w);
 for(const v of detailCards){
  if(v.canvas.width!==px||v.canvas.height!==py){v.canvas.width=px;v.canvas.height=py;}
  renderScene(v.canvas,scene,v.mode,crop);
 }
 return crop;
}
function displayFocusTargets(){
 const opts=selected==='start'?[['auto','Start lights / countdown'],['grid','Grid detail']]:selected==='memory'?[['auto','Follow latest overtake'],['history','Historical pass cluster']]:selected==='finish'?[['auto','Follow winner'],['circuit','Entire circuit']]:[];
 const sel=el('focusTarget');sel.replaceChildren();
 for(const [v,name] of opts){const o=document.createElement('option');o.value=v;o.textContent=name;sel.append(o)}
 sel.hidden=opts.length===0||!detailMode;
 if(!opts.some(x=>x[0]===focusTarget))focusTarget='auto';sel.value=focusTarget;
}
function syncView(){
 if(!detailMode&&view==='all')view='split';
 el('panels').hidden=detailMode;focusPanel.hidden=!detailMode;focusCaption.hidden=!detailMode;
 el('panels').dataset.view=view;
 document.querySelectorAll('button[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.disabled=b.dataset.view==='all'&&!detailMode});
 document.querySelectorAll('button[data-detail]').forEach(b=>b.classList.toggle('active',(b.dataset.detail==='focus')===detailMode));
 displayFocusTargets();
 if(detailMode)rebuildFocus();
 mark();
}
function replayEvent(){
 const p=focusCheckpoint,span=selected==='start'||selected==='speed'?[0,selected==='start'?9:12.5]:[Math.max(0,p-2.2),Math.min(clipDuration(),p+2.4)];
 if(selected==='framing'||selected==='fingerprint')span[1]=clipDuration();
 clock=span[0];playUntil=span[1];playing=true;el('play').textContent='Pause';mark();
}
function renderScene(canvas,scene,mode,detail=null){
 ctx=canvas.getContext('2d',{alpha:false});
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(detail){const z=canvas.width/detail.w;ctx.setTransform(z,0,0,z,-detail.x*z,-detail.y*z);}
 const visible=detail&&Array.isArray(detail.actors)?cars.filter(c=>detail.actors.includes(c.abbr)):cars;
 renderMode=mode;activeFrame=frameFor(selected==='framing'?(mode==='off'?'frame-original':mode):sharedFrame);
 backdrop(preferred);
 ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();applyFrame(activeFrame);
 if(selected==='memory'&&mode!=='off')drawMemory(mode,simTime);
 if(selected==='pit')pitLighting(mode,simTime);
 if(selected==='sector'){timingMark(sector1);sectorLighting(mode,simTime);}
 if(selected==='final')finalLighting(mode,simTime);
 if(selected==='finish')finishLighting(mode,simTime);
 if(selected==='bauhaus'&&simTime>=3.5&&simTime<8)drawCautionRoad(simTime);
 finishMarker();
 for(const c of visible){
  const opacity=drivableOpacity(mode,c,simTime);if(opacity<.001)continue;
  // After crossing, the winner's persistent ribbon replaces its normal trail.
  if(selected==='finish'&&mode==='finish-winner'&&c===winningCar&&simTime>=finishCrossing)continue;
  const d=trailProfile(c);
  // Hide tunnel traces; the actual car follows the tunnel in A and B. Do not draw a shortcut across it.
  const h=c.history;
  if(selected==='pit'&&c.abbr==='PIA'){
    const lastHidden=h.findLastIndex(p=>p.tunnel);
    c.history=lastHidden>=0?h.slice(lastHidden+1):h;
  }
  if(selected==='speed'&&mode!=='off')sculptedTrail(c,mode,opacity,scene.factor);else if(selected!=='start'||simTime>=launchTime)drawTrail(c,'silk',d.seconds/scene.factor,{...preferred,energy:d.energy*opacity,widthScale:d.widthScale});c.history=h;
 }
 const leader=currentLeader();
 for(const c of visible){const opacity=drivableOpacity(mode,c,simTime);if(opacity<.001)continue;const size=selected==='start'&&simTime<launchTime?13.5:c===leader?17*1.17:17,p=finishCarPoint(c,mode,simTime);ctx.save();ctx.globalAlpha=opacity;carSprite(c,p,size);if(!p.tunnel)brakeLight(c,p,preferred.brake,size);ctx.restore();}
 const leaderOpacity=drivableOpacity(mode,leader,simTime);
 if(visible.includes(leader)&&leaderOpacity>.001&&!(selected==='start'&&simTime<launchTime)){ctx.save();ctx.globalAlpha=leaderOpacity;leaderGlyph(leader,finishCarPoint(leader,mode,simTime),preferred.leader,17);ctx.restore();}
 if(selected==='sector'&&mode!=='off')recordLabel(sector1,byCode.VER.color,fade(simTime,3,7.5,.4));
 ctx.restore();ctx.setTransform(1,0,0,1,0,0);
}
function stateLabel(){
 if(selected==='memory')return `${memoryEvents(simTime).length} recorded overtakes · ${Math.min(3,passFixtures.filter(e=>e.t<=simTime).length)} new passes`;
 if(selected==='standings')return `${passFixtures.filter(e=>e.t<=simTime).length} / 3 scripted positional exchanges`;
 if(selected==='framing')return `Uniform scale · full circuit remains visible`;
 if(selected==='fingerprint')return `${Math.floor(eventLapProgress())} / 58 completed laps · ${raceRecords.slice(0,Math.floor(eventLapProgress())).reduce((a,v)=>a+v.passes,0)} passes`;
 if(selected==='bauhaus')return accentState(simTime).label;
 if(selected==='start')return simTime<launchTime?`Grid · ${lightsAt(simTime)} of 5 red lights`:'Lights out · lap 1';
 if(selected==='speed')return `PIA · ${Math.round(byCode.PIA.speedNow/94*315)} km/h (illustrative) · ${byCode.PIA.brake>.2?'braking':'running'}`;
 return clock<finishCrossing?'Approaching checkered start/finish line':clock<victoryEnd?`VER wins · Victory lap ${Math.round(ribbonProgress(simTime)*100)}% · ${finishedCount(simTime)} / ${cars.length} classified`: 'Victory lap complete · winner-color circuit';
}
function update(){
 const scene=setScene(clock);
 const crop=detailMode?renderFocus(scene):null;
 if(!detailMode&&view!=='b'){renderScene(canvasA,scene,'off');el('screenA').classList.add('loaded');}
 if(!detailMode&&view!=='a'){renderScene(canvasB,scene,choice);el('screenB').classList.add('loaded');}
 el('timeline').value=clock;el('timeReadout').textContent=clock.toFixed(1)+'s / '+clipDuration()+'s';
 el('lapReadout').textContent=stateLabel();el('brakeReadout').textContent='P1 '+currentLeader().abbr;
 window.__phase42={preferredChoices:{memory:'memory-etch',standings:'stand-accent',fingerprint:'fp-baseline',bauhaus:'stripe-flip',start:'start-hybrid',finish:'finish-winner'},openChoices:['framing','speed'],startDisplay:headerLap(),detailMode,crop,focusTarget,focusOptions:detailCards.map(x=>x.mode),frame:frameFor(selected==='framing'?choice:sharedFrame),memoryCount:memoryEvents(simTime).length,lights:lightsAt(simTime),accent:accentState(simTime),leader:currentLeader().abbr,rank:raceOrder().map(c=>c.abbr),speed:byCode.PIA.speedNow,scenario:selected,variant:choice,time:simTime,view,focused:detailMode,workingMap:preferred.road,workingMotion:'expressive',lap:Math.min(58,Math.floor(eventLapProgress())+1),finishCrossed:selected==='finish'&&simTime>=finishCrossing,visibleCarsB:cars.filter(c=>drivableOpacity(choice,c,simTime)>.001).map(c=>c.abbr),finishedCount:selected==='finish'?finishedCount(simTime):0,crossingTimes:selected==='finish'?crossingTimes:null,finishOpacities:selected==='finish'?Object.fromEntries(cars.map(c=>[c.abbr,drivableOpacity(choice,c,simTime)])):null,ribbonProgress:selected==='finish'?ribbonProgress(simTime):0,victoryEnd,finishLastCrossing,passCars:selected==='finish'?racePasses(simTime).map(c=>c.abbr):[],pulse:selected==='final'?finalStrength(simTime,choice):0,positions:Object.fromEntries(cars.map(c=>[c.abbr,{d:c.d,x:c.p.x,y:c.p.y,v:c.speedNow,tunnel:!!c.p.tunnel}])),drawCount:++drawCount};
}
function mark(){dirty=true}
function fitPanels(){const top=el('panels').getBoundingClientRect().top+window.scrollY;el('panels').style.setProperty('--available-height',Math.max(210,innerHeight-top-42)+'px');}
new ResizeObserver(fitPanels).observe(document.querySelector('.controls'));window.addEventListener('resize',fitPanels);
function displayControls(){
 const g=getGroup();el('timeline').max=clipDuration();el('description').textContent=g.desc;el('variant').innerHTML='';
 for(const [v,label] of g.opts){const o=document.createElement('option');o.value=v;o.textContent=label;el('variant').append(o);}
 el('variant').value=choice;el('variantHeading').textContent=g.opts.find(x=>x[0]===choice)[1];el('headingA').textContent='A — Accepted design';el('tagA').textContent='Same motion · no new effect';
 el('frameSelect').disabled=selected==='framing';el('frameSelect').value=sharedFrame;
 const jumpRow=el('finishJumps');jumpRow.replaceChildren();jumpRow.hidden=false;
 for(const [label,t] of g.moments){const b=document.createElement('button');b.textContent=label;b.dataset.moment=t;b.onclick=()=>{clock=t;focusCheckpoint=t;pause();mark()};jumpRow.append(b)}
 document.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('active',b.dataset.group===selected));syncView();
}
function pause(){playing=false;playUntil=null;el('play').textContent='Play'}
for(const g of groups){const b=document.createElement('button');b.dataset.group=g.key;b.textContent=g.name;b.onclick=()=>{selected=g.key;choice=choices[g.key];focusTarget='auto';clock=g.peak;focusCheckpoint=g.peak;pause();displayControls();};el('tabs').append(b);}
el('variant').onchange=e=>{choice=e.target.value;choices[selected]=choice;displayControls()};
el('frameSelect').onchange=e=>{sharedFrame=e.target.value;mark()};
el('focusTarget').onchange=e=>{focusTarget=e.target.value;mark()};
el('replayEvent').onclick=replayEvent;
document.querySelectorAll('button[data-detail]').forEach(b=>b.onclick=()=>{detailMode=b.dataset.detail==='focus';syncView()});
el('saveFrame').onclick=()=>{const c=view==='a'?canvasA:canvasB;renderScene(c,setScene(clock),view==='a'?'off':choice);c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Yas-Marina-'+selected+'-'+Math.round(clock*10)/10+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')};
function setView(v){view=v;syncView();}
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
function toggle(){if(!playing&&clock>=clipDuration()-.01)clock=0;playUntil=null;playing=!playing;el('play').textContent=playing?'Pause':'Play';mark();}
el('play').onclick=toggle;el('reset').onclick=()=>{clock=0;focusCheckpoint=0;pause();mark()};
el('timeline').oninput=e=>{clock=Number(e.target.value);focusCheckpoint=clock;mark()};el('timeline').max=clipDuration();
el('jump').onclick=()=>{clock=getGroup().peak;focusCheckpoint=clock;pause();mark()};

el('speed').onchange=e=>{rate=Number(e.target.value)};
el('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else (detailMode?focusPanel:el('panels')).requestFullscreen()};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.toLowerCase()==='a')setView('a');if(e.key.toLowerCase()==='b')setView('b');if(e.key.toLowerCase()==='c'){detailMode=true;setView('all')}if(e.key.toLowerCase()==='f'){detailMode=!detailMode;syncView()}});
displayControls();fitPanels();
let last=performance.now(),lastRender=0;
function tick(now){
 const dt=Math.max(0,(now-last)/1000);last=now;if(playing){const stop=playUntil??clipDuration();clock=Math.min(stop,clock+dt*rate);mark();if(clock>=stop)pause();}
 if(map.complete&&map.naturalWidth&&titleArt.complete&&Object.values(mapImages).every(im=>im.complete&&im.naturalWidth)&&document.fonts.status==='loaded'&&dirty&&now-lastRender>=15){try{update();dirty=false;lastRender=now;}catch(e){el('error').textContent=e.message;pause();dirty=false;console.error(e);}}
 requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=performance.now()});requestAnimationFrame(tick);
})();

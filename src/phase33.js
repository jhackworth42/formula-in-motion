// Phase 3.3: isolated event-light experiments. Every race event is a scripted design fixture.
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
 {key:'pit',name:'Pit stop',desc:'Approved: a quiet team-color glow at the pit box when the car stops.',opts:[['pit-box','03 · Pit-box glow (approved)']],peak:7.7},
 {key:'sector',name:'Sector record',desc:'Fastest split of one sector across the field, not the fastest full lap. Watch VER cross S1 at 3s.',opts:[['sector-trace','01 · Completed sector lights up'],['sector-mark','02 · Split-line flare'],['sector-follow','03 · Record follows the car']],peak:4.1},
 {key:'final',name:'Final lap',desc:'Lap 58 lights the entire circuit, immediately and continuously. Compare steady illumination with a slow pulse.',opts:[['final-steady','01 · Full-circuit steady glow'],['final-pulse','02 · Full-circuit pulse']],peak:12.9},
 {key:'finish',name:'Race finish',desc:'The winner keeps driving a victory lap, painting the road in team color. Unfinished cars and trails remain above the ribbon until they cross.',opts:[['finish-winner','01 · Victory lap · persistent team-color ribbon']],peak:9}
];
let selected='finish',choice='finish-winner',view='split',focused=false,playing=false,rate=1,clock=2.5,dirty=true,drawCount=0;
const choices=Object.fromEntries(groups.map(g=>[g.key,g.opts[0][0]]));
choices.final='final-pulse';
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
function scenario(key,t){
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
 if(selected==='finish')finishLighting(mode,simTime);
 finishMarker();
 for(const c of cars){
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
  drawTrail(c,'silk',d.seconds/scene.factor,{...preferred,energy:d.energy*opacity,widthScale:d.widthScale});c.history=h;
 }
 const leader=currentLeader();
 for(const c of cars){const opacity=drivableOpacity(mode,c,simTime);if(opacity<.001)continue;const size=c===leader?17*1.17:17,p=finishCarPoint(c,mode,simTime);ctx.save();ctx.globalAlpha=opacity;carSprite(c,p,size);if(!p.tunnel)brakeLight(c,p,preferred.brake,size);ctx.restore();}
 const leaderOpacity=drivableOpacity(mode,leader,simTime);
 if(leaderOpacity>.001){ctx.save();ctx.globalAlpha=leaderOpacity;leaderGlyph(leader,finishCarPoint(leader,mode,simTime),preferred.leader,17);ctx.restore();}
 if(selected==='sector'&&mode!=='off')recordLabel(sector1,byCode.VER.color,fade(simTime,3,7.5,.4));
 ctx.restore();if(focused)ctx.restore();
}
function stateLabel(){
 if(selected==='pit')return clock<2?'PIA · approaching pit entry':clock<7?'PIA · pit lane':clock<=9.5?'PIA · stationary at pit box':clock<15.5?'PIA · pit exit':'PIA · back on circuit';
 if(selected==='sector')return clock<3?'VER · approaching S1 timing line':clock<7.5?'VER · S1 fastest split of race (demo)':'Normal race lighting';
 if(selected==='final')return clock<3?'Lap 57 / 58':'Lap 58 / 58 · compressed final lap';
 return clock<finishCrossing?'Approaching checkered start/finish line':clock<victoryEnd?`VER wins · Victory lap ${Math.round(ribbonProgress(simTime)*100)}% · ${finishedCount(simTime)} / ${cars.length} classified`: 'Victory lap complete · winner-color circuit';
}
function update(){
 const scene=setScene(clock);
 if(view!=='b'){renderScene(canvasA,scene,'off');el('screenA').classList.add('loaded');}
 if(view!=='a'){renderScene(canvasB,scene,choice);el('screenB').classList.add('loaded');}
 el('timeline').value=clock;el('timeReadout').textContent=clock.toFixed(1)+'s / '+clipDuration()+'s';
 el('lapReadout').textContent=stateLabel();el('brakeReadout').textContent='P1 '+currentLeader().abbr;
 window.__phase3={scenario:selected,variant:choice,time:simTime,view,focused,workingMap:preferred.road,workingMotion:'expressive',lap:Math.min(58,Math.floor(eventLapProgress())+1),finishCrossed:selected==='finish'&&simTime>=finishCrossing,visibleCarsB:cars.filter(c=>drivableOpacity(choice,c,simTime)>.001).map(c=>c.abbr),finishedCount:selected==='finish'?finishedCount(simTime):0,crossingTimes:selected==='finish'?crossingTimes:null,finishOpacities:selected==='finish'?Object.fromEntries(cars.map(c=>[c.abbr,drivableOpacity(choice,c,simTime)])):null,ribbonProgress:selected==='finish'?ribbonProgress(simTime):0,victoryEnd,finishLastCrossing,passCars:selected==='finish'?racePasses(simTime).map(c=>c.abbr):[],pulse:selected==='final'?finalStrength(simTime,choice):0,positions:Object.fromEntries(cars.map(c=>[c.abbr,{d:c.d,x:c.p.x,y:c.p.y,v:c.speedNow,tunnel:!!c.p.tunnel}])),drawCount:++drawCount};
}
function mark(){dirty=true}
function fitPanels(){const top=el('panels').getBoundingClientRect().top+window.scrollY;el('panels').style.setProperty('--available-height',Math.max(210,innerHeight-top-42)+'px');}
new ResizeObserver(fitPanels).observe(document.querySelector('.controls'));window.addEventListener('resize',fitPanels);
function displayControls(){
 const g=getGroup();el('timeline').max=clipDuration();el('finishJumps').hidden=selected!=='finish';el('description').textContent=g.desc;el('variant').innerHTML='';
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
function toggle(){if(!playing&&clock>=clipDuration()-.01)clock=0;playing=!playing;el('play').textContent=playing?'Pause':'Play';mark();}
el('play').onclick=toggle;el('reset').onclick=()=>{clock=0;mark()};
el('timeline').oninput=e=>{clock=Number(e.target.value);mark()};el('timeline').max=clipDuration();
el('jump').onclick=()=>{clock=getGroup().peak;pause();mark()};
for(const b of document.querySelectorAll('[data-finish-time]'))b.onclick=()=>{clock=Number(b.dataset.finishTime);pause();mark();};
el('speed').onchange=e=>{rate=Number(e.target.value)};
el('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('panels').requestFullscreen()};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.toLowerCase()==='a')setView('a');if(e.key.toLowerCase()==='b')setView('b');});
displayControls();setView('split');fitPanels();
let last=performance.now(),lastRender=0;
function tick(now){
 const dt=Math.max(0,(now-last)/1000);last=now;if(playing){clock=Math.min(clipDuration(),clock+dt*rate);mark();if(clock>=clipDuration())pause();}
 if(map.complete&&map.naturalWidth&&titleArt.complete&&Object.values(mapImages).every(im=>im.complete&&im.naturalWidth)&&document.fonts.status==='loaded'&&dirty&&now-lastRender>=15){try{update();dirty=false;lastRender=now;}catch(e){el('error').textContent=e.message;pause();dirty=false;console.error(e);}}
 requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=performance.now()});requestAnimationFrame(tick);
})();

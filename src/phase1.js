/* Phase 1: isolated synchronized design comparison. */
(()=>{
let ctx;const el=id=>document.getElementById(id);
const W=1920,H=1080, left=250,mapTop=138, mw=W-left,mh=H-mapTop, zoom=1.34, ox=left+(mw-1600*zoom)/2, oy=mapTop+(mh-900*zoom)/2;
const map=new Image();map.src=DATA.svg;
const titleArt=new Image();titleArt.src=BRAND.title.src;
function logoImage(src){const img=new Image();img.src=src;return img}
const logos=Object.fromEntries(Object.entries(BRAND.logos).map(([id,asset])=>[id,{...asset,img:logoImage(asset.src),creamImg:logoImage(asset.cream),originalImg:logoImage(asset.original)}]));
const customLogos={};
if(typeof FontFace!=='undefined'&&document.fonts){
  for(const [key,family,style,weight] of [['regular','Art Sans','normal','400'],['bold','Art Sans','normal','700'],['lap','Art Lap','italic','700']]){
    const face=new FontFace(family,'url("'+BRAND.fonts[key]+'")',{style,weight});
    document.fonts.add(face);face.load().catch(()=>{});
  }
}
const path=DATA.route.map(([x,y])=>[ox+x*zoom,oy+y*zoom]);
const dist=[0];for(let i=1;i<path.length;i++)dist.push(dist[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
const total=dist.at(-1);
function point(d){d=(d%total+total)%total;let lo=0,hi=dist.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(dist[mid]<=d)lo=mid;else hi=mid}const a=path[lo],b=path[lo+1],t=(d-dist[lo])/(dist[lo+1]-dist[lo]||1);return{x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t}}
function sample(d){const p=point(d),a=point(d-2.1),b=point(d+2.1);return {...p,a:Math.atan2(b.y-a.y,b.x-a.x)}}
const teams=[['VER','#367cff','red-bull-racing'],['PIA','#ff8c24','mclaren'],['NOR','#ff8c24','mclaren'],['LEC','#ff352e','ferrari'],['HAM','#ff352e','ferrari'],['RUS','#3de6dc','mercedes'],['ANT','#3de6dc','mercedes'],['ALO','#19ba88','aston-martin'],['STR','#19ba88','aston-martin'],['SAI','#65b6ff','williams'],['ALB','#65b6ff','williams'],['GAS','#e77bbd','alpine'],['COL','#e77bbd','alpine'],['HUL','#d9d9d9','audi'],['BOR','#d9d9d9','audi'],['LAW','#8eafff','racing-bull'],['HAD','#367cff','red-bull-racing'],['BEA','#e9e7dd','haas'],['CAM','#e9e7dd','haas'],['PER','#b6b6b6','cadillac'],['BOT','#b6b6b6','cadillac'],['LIN','#8eafff','racing-bull']];
let cars=teams.map((t,i)=>({abbr:t[0],color:t[1],mark:t[2],d:total*.8-total*i/22+(Math.sin(i*2.1)*25),speed:total/88*(.95+(.5+.5*Math.sin(i*2.39996))*.1),history:[]}));

function chosenLogo(team){return logos[team]}
function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function text(t,x,y,s,color='#f1e6cc',font='Art Sans',weight='400',align='left',italic=false){ctx.fillStyle=color;ctx.font=(italic?'italic ':'')+weight+' '+s+'px '+(font==='Arial'?'Art Sans, Arial, sans-serif':font+', Arial, sans-serif');ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(t,x,y)}
function poly(pts,color){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
// Design preview only: seeded example safety-car laps, not historical race events.
const demoSafetyLaps=new Set([14,15,16,31,32]);
const leaderStart=cars[0].d;
function raceOrder(){return [...cars].sort((a,b)=>b.d-a.d)}
function currentLeader(){return cars.reduce((leader,c)=>c.d>leader.d?c:leader,cars[0])}
function lapProgress(){return Math.min(58,48.86+(currentLeader().d-leaderStart)/total);}
function engravedLapRule(x,y,w,progress){
  const step=w/58;
  ctx.save();ctx.lineCap='butt';
  line(x,y,x+w,y,'#242426',7);
  for(let i=0;i<58;i++){
    const filled=Math.max(0,Math.min(1,progress-i));
    if(filled>0)line(x+i*step,y,x+(i+filled)*step,y,demoSafetyLaps.has(i+1)?'#dba54d':'#f33c24',7);
  }
  for(let i=1;i<58;i++)line(x+i*step,y-3.5,x+i*step,y+3.5,'rgba(0,0,0,.27)',.75);
  ctx.restore();
}
function backdrop(options){
ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();if(map.complete&&map.naturalWidth)ctx.drawImage(map,ox,oy,1600*zoom,900*zoom);ctx.restore();
drawRoad(options.road);
ctx.fillStyle='#000';ctx.fillRect(0,0,W,mapTop);ctx.fillRect(0,0,left,H);
const titleX=279,titleY=11,titleH=79,titleW=titleH*BRAND.title.ratio;
if(titleArt.complete&&titleArt.naturalWidth)ctx.drawImage(titleArt,titleX,titleY,titleW,titleH);else text('abu dhabi',titleX,90,88,'#f4e9d2','Art Sans','700');
text('Y A S   M A R I N A   C I R C U I T',titleX+2,123,19,'#f1e6cc','Art Sans','700');
const lap=String(Math.min(58,Math.floor(lapProgress())+1));
const lapRight=1739, suffixRight=1894;
ctx.font='italic 700 112px Art Lap, Arial, sans-serif';
const lapLeft=lapRight-ctx.measureText(lap.padStart(2,'0')).width;
const ruleStart=titleX+titleW+30,ruleEnd=lapLeft-34;
drawLapDesign(ruleStart,48,Math.max(80,ruleEnd-ruleStart),lapProgress(),options.history);
text(lap,lapRight,95,112,'#ff321b','Art Lap','700','right',true);
text('/ 58',suffixRight,91,60,'#f1e6cc','Art Lap','700','right',true);
poly([[1590,H],[1680,H],[W,840],[W,750]],'#ef321f');poly([[1760,H],[1825,H],[W,985],[W,920]],'#eee3cc');
line(246,12,246,1065,'#d2c7ad',2);line(23,19,226,19,'#d2c7ad',1);
const order=raceOrder(),leader=order[0];
order.forEach((c,i)=>{let y=53+i*43;const first=i===0;
if(first){ctx.fillStyle='#111b25';ctx.fillRect(15,y-28,217,38);ctx.fillStyle=c.color;ctx.fillRect(15,y-28,3,38);}
text(String(i+1),24,y,19,'#f0ece4','Arial',first?'700':'500');const logo=chosenLogo(c.mark);if(logo&&logo.img.complete&&logo.img.naturalWidth){const scale=Math.min(33/logo.w,24/logo.h),w=logo.w*scale,h=logo.h*scale;ctx.drawImage(logo.img,71-w/2,y-8-h/2,w,h);}else{ctx.fillStyle=c.color;ctx.fillRect(68,y-16,6,16);}
text(c.abbr,103,y,20,'#f0ece4','Art Sans','700');
const gap=leader.d-c.d;const gapText=first?'LEADER':gap>=total?'+'+Math.floor(gap/total)+' LAP':'+'+(gap/leader.speed).toFixed(3);
text(gapText,227,y,first?14:18,first?'#f4e9d2':'#f0ece4','Art Sans',first?'700':'400','right');line(24,y+11,226,y+11,'#1b1b1c',.75)});

line(23,1007,226,1007,'#d2c7ad',1);let se=15+Math.floor(simTime),mins=30+Math.floor(se/60),hour=18+Math.floor(mins/60);text(String(hour%24).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')+':'+String(se%60).padStart(2,'0')+' GST',24,options.date?1039:1052,25,'#f1e6cc','Arial','700');if(options.date)text('06 DECEMBER 2026',24,1064,15,'#bdb4a2','Art Sans','700');
text('© OpenStreetMap',1560,H-12,11,'#6c6c6c','Arial','400','right');
}
function drawTrail(car,style,secs,options={}){
if(style==='none')return;let hist=car.history.filter(e=>simTime-e.t<=secs);if(hist.length<2)return;
const rails=options.road==='rails'?[-5,5]:style==='dual'?[-1.8,1.8]:style==='triple'?[-2.3,0,2.3]:style==='comet'?[-2,0,2]:[0];
function stroke(off,glow,thickness,opacity,ink=car.color){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.shadowColor=ink;ctx.shadowBlur=glow;let stride=Math.max(1,Math.ceil(hist.length/14));for(let i=1;i<hist.length;i+=stride){const end=Math.min(hist.length-1,i+stride-1),a=hist[i-1],u=Math.max(0,1-(simTime-hist[end].t)/secs);ctx.globalAlpha=opacity*Math.pow(u,style==='gradient'?1.2:1.75);ctx.lineWidth=Math.max(.35,thickness*(.2+.8*u));ctx.beginPath();ctx.moveTo(a.x-Math.sin(a.a)*off,a.y+Math.cos(a.a)*off);for(let j=i;j<=end;j++){const b=hist[j];ctx.lineTo(b.x-Math.sin(b.a)*off,b.y+Math.cos(b.a)*off)}ctx.stroke()}ctx.restore()}
if(style==='silk'||style==='comet'||style==='gradient')stroke(0,10,9,.22);
for(const off of rails)stroke(off,style==='filament'?4:6,options.road==='rails'?2.3:style==='silk'?3.4:style==='comet'?2.3:1.8,.95);
if(options.leader==='double'&&car===currentLeader()){stroke(-5.5,5,2.0,.95,'#f5e9cf');stroke(5.5,5,2.0,.95,car.color);}

}
function drawCar(c,p,style,size){
ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.scale(size/22,size/22);let col=c.color;ctx.lineJoin='round';ctx.lineCap='round';
if(style==='wing'){
  // A single luminous spindle with two wing endplates; no wheels or miniature livery.
  ctx.shadowColor=col;ctx.shadowBlur=3;
  shapeWing();ctx.restore();return;
}
function shapeWing(){
  ctx.fillStyle=col;ctx.beginPath();
  ctx.moveTo(-8.5,-.8);ctx.lineTo(-4,-2);ctx.lineTo(2,-1.45);ctx.lineTo(8.8,0);
  ctx.lineTo(2,1.45);ctx.lineTo(-4,2);ctx.lineTo(-8.5,.8);ctx.closePath();ctx.fill();
  ctx.strokeStyle=col;ctx.lineWidth=1.55;ctx.lineCap='square';
  for(const [x,span,hook] of [[-9,4.6,1.8],[9,5.4,-1.2]]){
    ctx.beginPath();ctx.moveTo(x+hook,-span);ctx.lineTo(x,-span);ctx.lineTo(x,span);ctx.lineTo(x+hook,span);ctx.stroke();
  }
  ctx.shadowBlur=0;ctx.fillStyle='#f4e9d2';ctx.fillRect(-3,-.55,7,1.1);
}
const isOutline=style==='outline'||style==='sculpture';const glow=style==='sculpture'?5:style==='outline'?2:style==='hybrid'?2:0;
function shape(points,fill,stroke=null,lw=.7){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
ctx.shadowBlur=0;for(const x of [-7.2,6.2])for(const y of [-5.4,5.4]){ctx.fillStyle='#09090a';ctx.strokeStyle=isOutline?col:'#7b7b7b';ctx.lineWidth=.45;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x-2,y-1.7,4,3.4,.6);else ctx.rect(x-2,y-1.7,4,3.4);ctx.fill();ctx.stroke()}
ctx.shadowBlur=glow;ctx.shadowColor=col;
let fill=isOutline?'#08090b':col,stroke=isOutline?col:style==='hybrid'?'#f5f0d9':null;
shape([[-9,-2.7],[-3,-3.6],[.5,-2.7],[4.6,-1.2],[10,-.8],[10,.8],[4.6,1.2],[.5,2.7],[-3,3.6],[-9,2.7]],fill,stroke,1);
shape([[-10.5,-5],[-8.5,-5],[-8.5,5],[-10.5,5]],fill,stroke,.8);shape([[8,-5.4],[10.4,-6.1],[10.8,-4],[10.8,4],[10.4,6.1],[8,5.4]],fill,stroke,.8);
ctx.shadowBlur=0;ctx.fillStyle='#08090a';ctx.beginPath();ctx.ellipse(-1,0,2,1.35,0,0,Math.PI*2);ctx.fill();
if(style==='sculpture'){ctx.strokeStyle='#f9f5e3';ctx.lineWidth=.4;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-3,0);ctx.moveTo(2,0);ctx.lineTo(9,0);ctx.stroke()}
ctx.restore()
}
function drawLeader(c,p,mode,size){
  if(mode==='off')return;
  ctx.save();ctx.strokeStyle='#f4e9d2';ctx.lineWidth=1.5;ctx.shadowColor=c.color;ctx.shadowBlur=7;
  ctx.beginPath();ctx.arc(p.x,p.y,Math.max(10,size*.75),0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;
  if(mode==='label'){
    const w=80,h=25,nx=-Math.sin(p.a),ny=Math.cos(p.a),radius=Math.max(10,size*.75);
    const candidates=[[nx,ny],[-nx,-ny],[Math.cos(p.a),Math.sin(p.a)],[-Math.cos(p.a),-Math.sin(p.a)]].map(([u,v])=>{
      const offset=radius+9+Math.abs(u)*w/2+Math.abs(v)*h/2;
      return {x:p.x+u*offset-w/2,y:p.y+v*offset-h/2};
    });
    let {x,y}=candidates.find(q=>q.x>=left+8&&q.x+w<=W-8&&q.y>=mapTop+8&&q.y+h<=H-8)||candidates[0];
    x=Math.max(left+8,Math.min(W-w-8,x));y=Math.max(mapTop+8,Math.min(H-h-8,y));
    const tx=Math.max(x,Math.min(x+w,p.x)),ty=Math.max(y,Math.min(y+h,p.y)),dd=Math.hypot(tx-p.x,ty-p.y)||1;
    line(p.x+(tx-p.x)*radius/dd,p.y+(ty-p.y)*radius/dd,tx,ty,'#c8bda6',1);
    ctx.fillStyle='#090b0d';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#c8bda6';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);ctx.fillStyle=c.color;ctx.fillRect(x,y,3,h);
    text('P1  '+c.abbr,x+w/2+1,y+17,14,'#f4e9d2','Art Sans','700','center');
  }
  ctx.restore();
}
// The approved map and line stay untouched. These are opt-in styling layers.
const centerPath=new Path2D();path.forEach(([x,y],i)=>i?centerPath.lineTo(x,y):centerPath.moveTo(x,y));centerPath.closePath();
function railPath(off){
  const p=new Path2D();for(let i=0;i<=Math.ceil(total/5);i++){const q=sample(total*i/Math.ceil(total/5));const x=q.x-Math.sin(q.a)*off,y=q.y+Math.cos(q.a)*off;i?p.lineTo(x,y):p.moveTo(x,y);}p.closePath();return p;
}
const edgeL=railPath(-6.8),edgeR=railPath(6.8);
function drawRoad(mode){
 if(mode==='off')return;ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle='#292b2d';ctx.lineWidth=22;ctx.stroke(centerPath);
 ctx.strokeStyle='#0b0e12';ctx.lineWidth=17;ctx.stroke(centerPath);
 ctx.strokeStyle=mode==='rails'?'#807865':'#665f52';ctx.lineWidth=1.3;ctx.stroke(edgeL);ctx.stroke(edgeR);
 if(mode==='asphalt'){ctx.strokeStyle='#e7dcc4';ctx.lineWidth=1.35;ctx.stroke(centerPath);}
 ctx.restore();
}
// Explicit fictional prehistory fixture; subsequent completed lap entries come from the deterministic simulation.
const seedRuns=[['VER',11],['LEC',7],['PIA',12],['VER',9],['NOR',9]];
const completedDemo=seedRuns.flatMap(([code,n])=>Array(n).fill(code));
const carByCode=Object.fromEntries(cars.map(c=>[c.abbr,c]));
function drawLapDesign(x,y,w,progress,mode){
 if(mode==='off'){engravedLapRule(x,y,w,progress);return}
 const step=w/58, n=Math.floor(progress);
 if(mode==='under'){engravedLapRule(x,y,w,progress);line(x,y+11,x+w,y+11,'#242426',3);}
 else {line(x,y,x+w,y,'#242426',7);}
 const sy=mode==='under'?y+11:y,thick=mode==='under'?3:7;
 for(let i=0;i<n;i++){const code=completedAt(i), c=carByCode[code];if(c)line(x+i*step,sy,x+(i+1)*step-.6,sy,c.color,thick)}
 if(mode==='integrated'){
  const fraction=progress-n;if(fraction>0)line(x+n*step,y,x+(n+fraction)*step,y,'#f33c24',7);
  for(const lap of demoSafetyLaps)if(lap<=n)line(x+(lap-1)*step,y+10,x+lap*step,y+10,'#dba54d',2);
 }
}
function completedAt(i){return i<completedDemo.length?completedDemo[i]:lapEvents.find(e=>e.lap===i+1&&e.frame<=frameIndex)?.code;}
function leaderGlyph(c,p,mode,size){
 if(mode==='ring'||mode==='label'||mode==='off'){drawLeader(c,p,mode,size);return;}
 if(mode==='double'){return;}
 const nx=-Math.sin(p.a),ny=Math.cos(p.a),r=13;
 const candidates=[[nx,ny],[-nx,-ny],[1,0],[-1,0]].map(([u,v])=>({x:p.x+u*32,y:p.y+v*32}));
 let q=candidates.find(pt=>pt.x>left+24&&pt.x<W-24&&pt.y>mapTop+24&&pt.y<H-24)||candidates[0];
 const x=Math.max(left+24,Math.min(W-24,q.x)),y=Math.max(mapTop+24,Math.min(H-24,q.y));
 ctx.save();ctx.lineWidth=1.2;
 line(p.x,p.y,x,y,'#b4a98f',1);
 if(mode==='seal'){
  ctx.fillStyle='#090b0d';ctx.strokeStyle=c.color;ctx.beginPath();ctx.arc(x,y,r+2,0,Math.PI*2);ctx.fill();ctx.stroke();
  text('P1',x,y+5,14,'#f4e9d2','Art Sans','700','center');
 }else if(mode==='wingP1'){
  poly([[x-19,y-10],[x+21,y-10],[x+13,y+10],[x-24,y+10]],'#090b0d');
  poly([[x-19,y-10],[x-14,y-10],[x-19,y+10],[x-24,y+10]],c.color);
  line(x-18,y-10,x+21,y-10,'#f4e9d2',1.3);line(x-24,y+10,x+13,y+10,'#f4e9d2',1.3);
  text('P1',x-1,y+5,15,'#f4e9d2','Art Sans','700','center',true);
 }else{
  ctx.fillStyle='#090b0d';ctx.fillRect(x-19,y-11,38,22);ctx.strokeStyle='#f4e9d2';ctx.strokeRect(x-19,y-11,38,22);
  ctx.fillStyle=c.color;ctx.fillRect(x-19,y-11,4,22);text('P1',x+2,y+5,15,'#f4e9d2','Art Sans','700','center');
 }
 ctx.restore();
}
function brakeLight(c,p,mode){
 if(mode==='off'||c.brake<.07)return;
 const b=c.brake;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
 if(mode==='core'||mode==='both'){
   ctx.shadowColor=c.color;ctx.shadowBlur=13*b;ctx.strokeStyle=c.color;ctx.globalAlpha=.7*b;ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(2,0);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fbf1d9';ctx.globalAlpha=b;ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(1,0);ctx.stroke();
 }
 if(mode==='cross'||mode==='both'){ctx.shadowColor=c.color;ctx.shadowBlur=7;ctx.strokeStyle=c.color;ctx.globalAlpha=b*.85;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,-7);ctx.lineTo(-5,7);ctx.stroke();ctx.globalAlpha=b*.25;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(-7,8);ctx.stroke();}
 ctx.restore();
}
// Fixed-step replay shared by both canvases. Data is explicitly fictional, never historical telemetry.
const fps=30,duration=50,frameCount=duration*fps,states=[],lapEvents=[];
let simTime=0,frameIndex=0;
let previousLap=Math.floor(48.86),state=cars.map(c=>({d:c.d,v:c.speed,b:0}));
for(let f=0;f<=frameCount;f++){
 states.push(state.map(q=>({...q})));
 const lead=state.reduce((best,q,i)=>q.d>state[best].d?i:best,0),lap=Math.floor(48.86+(state[lead].d-leaderStart)/total);
 if(lap>previousLap){for(let l=previousLap+1;l<=lap;l++)lapEvents.push({lap:l,code:cars[lead].abbr,frame:f});previousLap=lap;}
 const time=f/fps;
 state=state.map((q,i)=>{
  const a=sample(q.d),b=sample(q.d+14),curve=Math.abs(Math.atan2(Math.sin(b.a-a.a),Math.cos(b.a-a.a)));
  // Seeded demo braking zones at known times, staggered by car; smooth deceleration.
  const phase=(time+i*1.1)%14, scripted=phase>=5&&phase<7?Math.sin((phase-5)*Math.PI/2)*.40:0;
  const target=cars[i].speed*(1-Math.min(.48,curve*.8))*(1-scripted);
  const v=q.v+(target-q.v)*.10;
  const intensity=Math.min(1,Math.max(0,(q.v-v)/Math.max(.001,cars[i].speed)*40));
  return {d:q.d+v/fps,v,b:Math.max(intensity,q.b*.91)};
 });
}
function setFrame(f){
 frameIndex=Math.max(0,Math.min(frameCount,Math.round(f)));simTime=frameIndex/fps;
 const current=states[frameIndex];
 for(let i=0;i<cars.length;i++){
  const c=cars[i],q=current[i];c.d=q.d;c.brake=q.b;c.history=[];
  for(let j=frameIndex-120;j<=frameIndex;j+=2){
   const d=j<0?states[0][i].d+cars[i].speed*j/fps:states[j][i].d;
   c.history.push({...sample(d),t:j/fps});
  }
 }
}
const baseline=Object.freeze({road:'off',leader:'ring',history:'off',brake:'off',date:false});
const groups=[
 {key:'road',label:'Road lighting',desc:'Same exact circuit; choose the road bed and moving rails.',opts:[['asphalt','Illuminated asphalt'],['rails','Dual light rails']]},
 {key:'leader',label:'P1 identity',desc:'One leader, one signature. Compare these original P1 marks and the double trail.',opts:[['seal','P1 circular seal'],['wingP1','P1 racing wing'],['block','P1 geometric block'],['double','Ivory + team double trail']]},
 {key:'history',label:'Lap leadership',desc:'Fictional lap-leader history; the next completed lap is recorded live in the demo.',opts:[['under','Secondary team-color strip'],['integrated','Integrated color rule']]},
 {key:'brake',label:'Braking',desc:'Team color never changes. Compare trail compression and local light cues.',opts:[['core','Compress + white-hot core'],['cross','Team-color cross beam'],['both','Compression + cross beam']]},
 {key:'date',label:'Race date',desc:'Date underneath the local clock, using the existing typographic hierarchy.',opts:[['true','06 DECEMBER 2026']]},
 {key:'mix',label:'Combine favorites',desc:'Mix individual options; the original stays on the left.',opts:[]}
];
let selected='road',choice='asphalt',view='split',playing=false,rate=1,clock=0,dirty=true;
const settings={road:'asphalt',leader:'double',history:'under',brake:'core',date:true};
const canvasA=el('artA'),canvasB=el('artB');
function optsB(){if(selected==='mix')return {...settings};return {...baseline,[selected]:selected==='date'?true:choice};}
function render(canvas,options){
 ctx=canvas.getContext('2d');backdrop(options);const leader=currentLeader();
 for(const c of cars){let seconds=4;if(options.brake==='core'||options.brake==='both')seconds=Math.max(.75,4*(1-.72*c.brake));drawTrail(c,'silk',seconds,options);}
 for(const c of cars){const p=sample(c.d);brakeLight(c,p,options.brake);drawCar(c,p,'hybrid',c===leader?17*1.17:17);}
 leaderGlyph(leader,sample(leader.d),options.leader,17);
}
function update(){
 setFrame(clock*fps); const B=optsB();render(canvasA,baseline);render(canvasB,B);
 el('timeline').value=clock;el('timeReadout').textContent=clock.toFixed(1)+'s / '+duration+'s';
 el('lapReadout').textContent='Lap '+(Math.floor(lapProgress())+1)+' / 58 · P1 '+currentLeader().abbr;
 el('brakeReadout').textContent=selected==='brake'?'Demo braking: '+cars.filter(c=>c.brake>.3).length+' cars':'';
 el('screenA').classList.add('loaded');el('screenB').classList.add('loaded');
 window.__phase1={frame:frameIndex,leader:currentLeader().abbr,options:B,lap:Math.floor(lapProgress())+1,lapEvents:lapEvents.filter(e=>e.frame<=frameIndex),braking:cars.filter(c=>c.brake>.3).map(c=>c.abbr)};
}
function mark(){dirty=true;}
function displayControls(){
 const g=groups.find(x=>x.key===selected);el('description').textContent=g.desc;
 el('variant').innerHTML='';for(const [v,label] of g.opts){const o=document.createElement('option');o.value=v;o.textContent=label;el('variant').append(o);}
 el('variant').value=choice;el('variant').hidden=selected==='mix';el('mix').hidden=selected!=='mix';
 el('variantHeading').textContent=selected==='mix'?'Mixed preview':g.opts.find(x=>x[0]===choice)?.[1]||g.label;
 document.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('active',b.dataset.group===selected));mark();
}
for(const g of groups){const b=document.createElement('button');b.textContent=g.label;b.dataset.group=g.key;b.onclick=()=>{selected=g.key;choice=g.opts[0]?.[0]||'';displayControls()};el('tabs').append(b);}
el('variant').onchange=e=>{choice=e.target.value;displayControls()};
for(const g of groups.filter(x=>x.key!=='mix')){
 const label=document.createElement('label');label.textContent=g.label;const select=document.createElement('select');
 for(const [v,t] of [['off','Original'],...g.opts]){const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);}
 select.value=g.key==='date'?'true':settings[g.key];select.onchange=()=>{settings[g.key]=g.key==='date'?select.value==='true':g.key==='leader'&&select.value==='off'?'ring':select.value;mark()};label.append(select);el('mix').append(label);
}
function setView(v){view=v;el('panels').dataset.view=v;document.querySelectorAll('[data-view]').forEach(b=>{if(b.tagName==='BUTTON')b.classList.toggle('active',b.dataset.view===v)});}
document.querySelectorAll('button[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
function toggle(){playing=!playing;if(playing&&clock>=duration)clock=0;el('play').textContent=playing?'Pause':'Play';mark();}
el('play').onclick=toggle;
el('reset').onclick=()=>{clock=0;mark()};
el('timeline').oninput=e=>{clock=Number(e.target.value);mark()};
el('speed').onchange=e=>{rate=Number(e.target.value)};
el('jump').onclick=()=>{clock=selected==='brake'?5.7:selected==='history'?Math.min(duration,(lapEvents[0]?.frame||300)/fps+1):15;mark()};
el('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('panels').requestFullscreen()};
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.toLowerCase()==='a')setView('a');if(e.key.toLowerCase()==='b')setView('b');});
displayControls();setView('split');
let last=performance.now(),lastRender=0;
function tick(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;if(playing){clock+=dt*rate;if(clock>=duration){clock=duration;playing=false;el('play').textContent='Play';}mark();}
 if(map.complete&&map.naturalWidth&&titleArt.complete&&document.fonts.status==='loaded'&&dirty&&now-lastRender>=33){try{update();dirty=false;lastRender=now;}catch(e){el('error').textContent=e.message;playing=false;dirty=false;}}
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
})();

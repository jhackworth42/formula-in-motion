const canvas=document.getElementById('art'),ctx=canvas.getContext('2d');
const W=1920,H=1080, left=250,mapTop=138, mw=W-left,mh=H-mapTop, zoom=1.34, ox=left+(mw-1600*zoom)/2, oy=mapTop+(mh-900*zoom)/2;
const map=new Image();map.src=DATA.svg;
const titleArt=new Image();titleArt.src=BRAND.title.src;
const logos=Object.fromEntries(Object.entries(BRAND.logos).map(([id,asset])=>{
  const img=new Image();img.src=asset.src;return [id,{img,...asset}];
}));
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
const cars=teams.map((t,i)=>({abbr:t[0],color:t[1],mark:t[2],d:total*.8-total*i/22+(Math.sin(i*2.1)*25),speed:total/88*(.95+(.5+.5*Math.sin(i*2.39996))*.1),history:[]}));
const presets=[['Wing glyph','wing','filament'],['01 Single filament','solid','filament'],['02 Silk fade','solid','silk'],['03 Neon outline','outline','filament'],['04 Dual rail','outline','dual'],['05 Light sculpture','sculpture','filament'],['06 Speed comet','sculpture','comet'],['07 Triple filament','hybrid','triple'],['08 Time gradient','solid','gradient']];
const el=id=>document.getElementById(id);
const buttons=presets.map((p,i)=>{const b=document.createElement('button');b.textContent=p[0];b.onclick=()=>{el('car').value=p[1];el('trail').value=p[2];sync();};el('presets').append(b);return b;});
function sync(){buttons.forEach((b,i)=>b.classList.toggle('active',presets[i][1]===el('car').value&&presets[i][2]===el('trail').value));el('sizeLabel').textContent=el('size').value+' px';el('lengthLabel').textContent=el('length').value+' s';el('speedLabel').textContent=el('speed').value+'×'}
for(const id of ['car','trail','size','length','speed'])el(id).addEventListener('input',sync);
el('car').value='wing';el('trail').value='filament';sync();
let paused=false;el('pause').onclick=()=>{paused=!paused;el('pause').textContent=paused?'Resume':'Pause'};el('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else el('screen').requestFullscreen()};
function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function text(t,x,y,s,color='#f1e6cc',font='Art Sans',weight='400',align='left',italic=false){ctx.fillStyle=color;ctx.font=(italic?'italic ':'')+weight+' '+s+'px '+(font==='Arial'?'Art Sans, Arial, sans-serif':font+', Arial, sans-serif');ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(t,x,y)}
function poly(pts,color){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
// Design preview only: seeded example safety-car laps, not historical race events.
const demoSafetyLaps=new Set([14,15,16,31,32]);
const leaderStart=cars[0].d;
function lapProgress(){return Math.min(58,49+(cars[0].d-leaderStart)/total);}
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
function backdrop(){
ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.rect(left,mapTop,mw,mh);ctx.clip();if(map.complete&&map.naturalWidth)ctx.drawImage(map,ox,oy,1600*zoom,900*zoom);ctx.restore();
ctx.fillStyle='#000';ctx.fillRect(0,0,W,mapTop);ctx.fillRect(0,0,left,H);
const titleX=279,titleY=11,titleH=79,titleW=titleH*BRAND.title.ratio;
if(titleArt.complete&&titleArt.naturalWidth)ctx.drawImage(titleArt,titleX,titleY,titleW,titleH);else text('abu dhabi',titleX,90,88,'#f4e9d2','Art Sans','700');
text('Y A S   M A R I N A   C I R C U I T',titleX+2,123,19,'#f1e6cc','Art Sans','700');
const lap=String(Math.min(58,Math.floor(lapProgress())+1));
const lapRight=1739, suffixRight=1894;
ctx.font='italic 700 112px Art Lap, Arial, sans-serif';
const lapLeft=lapRight-ctx.measureText(lap.padStart(2,'0')).width;
const ruleStart=titleX+titleW+30,ruleEnd=lapLeft-34;
engravedLapRule(ruleStart,48,Math.max(80,ruleEnd-ruleStart),lapProgress());
text(lap,lapRight,95,112,'#ff321b','Art Lap','700','right',true);
text('/ 58',suffixRight,91,60,'#f1e6cc','Art Lap','700','right',true);
poly([[1606,1018],[1852,664],[1910,664],[1667,1018]],'#ef321f');poly([[1740,1055],[1900,820],[1920,820],[1920,874],[1803,1055]],'#eee3cc');
line(246,12,246,1065,'#d2c7ad',2);line(23,19,226,19,'#d2c7ad',1);
cars.forEach((c,i)=>{let y=53+i*43; text(String(i+1),24,y,19,'#f0ece4','Arial','500');const logo=logos[c.mark];if(logo&&logo.img.complete&&logo.img.naturalWidth){const scale=Math.min(33/logo.w,24/logo.h),w=logo.w*scale,h=logo.h*scale;ctx.drawImage(logo.img,71-w/2,y-8-h/2,w,h);}else{ctx.fillStyle=c.color;ctx.fillRect(68,y-16,6,16);}text(c.abbr,103,y,20,'#f0ece4','Art Sans','700');text(i===0?'—':('+'+(2.1*i+Math.sin(i)*.37).toFixed(3)),227,y,18,'#f0ece4','Arial','400','right');line(24,y+11,226,y+11,'#1b1b1c',.75)});
line(23,1007,226,1007,'#d2c7ad',1);let se=15+Math.floor(simTime),mins=30+Math.floor(se/60),hour=18+Math.floor(mins/60);text(String(hour%24).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')+':'+String(se%60).padStart(2,'0')+' GST',24,1052,25,'#f1e6cc','Arial','700');
text('© OpenStreetMap',W-15,H-12,11,'#6c6c6c','Arial','400','right');
}
function drawTrail(car,style,secs){
if(style==='none')return;let hist=car.history.filter(e=>simTime-e.t<=secs);if(hist.length<2)return;
const rails=style==='dual'?[-1.8,1.8]:style==='triple'?[-2.3,0,2.3]:style==='comet'?[-2,0,2]:[0];
function stroke(off,glow,thickness,opacity){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=car.color;ctx.shadowColor=car.color;ctx.shadowBlur=glow;let stride=Math.max(1,Math.ceil(hist.length/14));for(let i=1;i<hist.length;i+=stride){const end=Math.min(hist.length-1,i+stride-1),a=hist[i-1],u=Math.max(0,1-(simTime-hist[end].t)/secs);ctx.globalAlpha=opacity*Math.pow(u,style==='gradient'?1.2:1.75);ctx.lineWidth=Math.max(.35,thickness*(.2+.8*u));ctx.beginPath();ctx.moveTo(a.x-Math.sin(a.a)*off,a.y+Math.cos(a.a)*off);for(let j=i;j<=end;j++){const b=hist[j];ctx.lineTo(b.x-Math.sin(b.a)*off,b.y+Math.cos(b.a)*off)}ctx.stroke()}ctx.restore()}
if(style==='silk'||style==='comet'||style==='gradient')stroke(0,10,9,.22);
for(const off of rails)stroke(off,style==='filament'?4:6,style==='silk'?3.4:style==='comet'?2.3:1.8,.95);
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
let simTime=0,last=performance.now(),sampleAt=0;
for(const c of cars){for(let n=120;n>=0;n--){let t=-n/30;const p=sample(c.d+c.speed*t);c.history.push({...p,t})}}
function tick(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(!paused){let delta=dt*Number(el('speed').value);simTime+=delta;for(let i=0;i<cars.length;i++){const c=cars[i];let p=sample(c.d),ahead=sample(c.d+14);let curve=Math.abs(Math.atan2(Math.sin(ahead.a-p.a),Math.cos(ahead.a-p.a)));c.d+=c.speed*delta*(1-Math.min(.48,curve*.8));}if(simTime-sampleAt>=1/45){for(const c of cars){c.history.push({...sample(c.d),t:simTime});while(c.history.length&&simTime-c.history[0].t>8.5)c.history.shift()}sampleAt=simTime}}
if(!map.complete||!map.naturalWidth){requestAnimationFrame(tick);return}
try{backdrop();let style=el('car').value,trail=el('trail').value,secs=+el('length').value,size=+el('size').value;for(const c of cars)drawTrail(c,trail,secs);for(const c of cars)drawCar(c,sample(c.d),style,size);
el('screen').classList.add('running');el('status').textContent=paused?'Replay paused':'Live simulated preview · change a preset below';
}catch(e){el('screen').classList.remove('running');el('status').textContent='Static preview · Motion renderer unavailable: '+e.message;return}
requestAnimationFrame(tick)}
requestAnimationFrame(tick);

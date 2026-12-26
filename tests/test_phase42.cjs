const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(process.argv[2]||__dirname+'/../src/phase42.js','utf8');
function extract(start,end){const a=src.indexOf(start),b=src.indexOf(end,a);assert(a>=0&&b>a);return src.slice(a,b);}
let circles=[],calls=0;
const ctx={fillStyle:'',globalAlpha:1,beginPath(){},arc(x,y,r){this.arcData={x,y,r}},fill(){circles.push({...this.arcData,ink:this.fillStyle,alpha:this.globalAlpha})},fillRect(){}};
const env=vm.createContext({ctx,clamp:x=>Math.max(0,Math.min(1,x)),drawLapDesign(){calls++},line(){},console});
vm.runInContext("let selected='start',simTime=0,renderMode='start-hybrid';const launchTime=5.5;const lapProgress=()=>simTime<launchTime?0:0.2;"+extract('function lightsAt(t)','function velocityFixture')+extract('function countdownMode()','function renderStripes()'),env);
for (const [t,num,lit,suffix] of [[0,'05',0,''],[.5,'05',1,''],[1.5,'04',2,''],[2.5,'03',3,''],[3.5,'02',4,''],[4.5,'01',5,''],[5.5,'00',0,''],[5.9,'01',0,'/ 58'],[8,'01',0,'/ 58']]){
 circles=[];calls=0;
 vm.runInContext('simTime='+t,env);
 assert.equal(vm.runInContext('headerLap()',env),num);
 assert.equal(vm.runInContext('headerLapSuffix()',env),suffix);
 vm.runInContext("renderHeaderRule(700,48,850,0,'under')",env);
 if(t<5.85){assert.equal(circles.filter(a=>a.r===8).length,5);assert.equal(circles.filter(a=>a.r===8&&a.ink==='#fa3524').length,lit);assert.equal(calls,0);}
 else {assert.equal(circles.length,0);assert.equal(calls,1);}
 console.log(t,num,lit,suffix||'countdown');
}
vm.runInContext("selected='fingerprint';renderMode='fp-baseline';simTime=10;renderHeaderRule(750,48,900,30,'under')",env);
assert.equal(calls,2);
for(const [key,value] of Object.entries({memory:'memory-etch',standings:'stand-accent',fingerprint:'fp-baseline',bauhaus:'stripe-flip',start:'start-hybrid',finish:'finish-winner'}))assert(src.includes("choices."+key+"='"+value+"'"),key);
console.log('Hybrid lighting/countdown, return to normal header, original fingerprint and preferred defaults verified.');

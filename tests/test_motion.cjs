const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path'),root=path.resolve(__dirname,'..');
let queued,operations=[];
const context=new Proxy({}, {get:(target,key)=>key in target?target[key]:(...args)=>operations.push([key,...args])});
const elements=new Map();
const get=id=>{if(!elements.has(id))elements.set(id,{value:({car:'wing',trail:'filament',size:'11',length:'1.5',speed:'1'})[id]||'',classList:{toggle(){},add(){},remove(){}},append(){},addEventListener(){},getContext(){return context}});return elements.get(id)};
const sandbox={console,document:{getElementById:get,createElement:()=>get('button'+elements.size)},Image:class {complete=true;naturalWidth=1600;},performance:{now:()=>0},requestAnimationFrame:fn=>queued=fn,DATA:{route:JSON.parse(fs.readFileSync(path.join(root,'data/route.json'))).route,svg:'test'}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'src/studio.js'),'utf8'),sandbox);
queued(16);
assert.match(get('status').textContent,/Live simulated preview/);
assert.equal(get('car').value,'wing');
assert.equal(vm.runInContext('Math.floor(lapProgress())+1',sandbox),50);
assert(operations.some(x=>x[0]==='fillText'&&x[1]==='50'));
for(const style of ['solid','outline','sculpture','hybrid','wing']){get('car').value=style;queued(32);assert.match(get('status').textContent,/Live simulated preview/)}
vm.runInContext('cars[0].d=leaderStart+total*2.1',sandbox);
assert.equal(vm.runInContext('Math.floor(lapProgress())+1',sandbox),52);
queued(48);assert(operations.some(x=>x[0]==='fillText'&&x[1]==='52'));
console.log('Motion smoke test passed (mock canvas; not a visual browser test)');

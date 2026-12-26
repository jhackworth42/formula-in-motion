"""Offline browser smoke test. Requires playwright; optional Chromium executable argument."""
from pathlib import Path
import sys, json, math
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
raw=json.loads((root/'data/pit-lane.json').read_text())['segments']
route=json.loads((root/'data/route.json').read_text())['route']
assert len(raw)==3 and raw[1]['tunnel']
assert raw[0]['points'][0] in route and raw[-1]['points'][-1] in route
assert raw[0]['points'][-1]==raw[1]['points'][0] and raw[1]['points'][-1]==raw[2]['points'][0]
options={'pit':['pit-box'],'sector':['sector-trace','sector-mark','sector-follow'],'final':['final-steady','final-pulse'],'finish':['finish-winner']}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1600,'height':1000})
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto((root/'dist/phase33.html').as_uri())
 pg.wait_for_function('!!window.__phase3',timeout=30000)
 state=lambda:pg.evaluate('window.__phase3')
 snap=lambda:pg.evaluate("['artA','artB'].map(id=>document.getElementById(id).toDataURL())")
 def seek(t):
  pg.locator('#timeline').evaluate('(e,t)=>{e.value=t;e.dispatchEvent(new Event("input"))}',t)
  pg.wait_for_function('t=>Math.abs(window.__phase3.time-t)<.04',arg=t)
 for key,variants in options.items():
  pg.locator(f'[data-group="{key}"]').click()
  pg.wait_for_function('x=>window.__phase3.scenario===x',arg=key)
  base,first=snap()
  if key=='pit':assert state()['variant']=='pit-box'
  seen=set()
  for opt in variants:
   pg.locator('#variant').select_option(opt)
   pg.wait_for_function('x=>window.__phase3.variant===x',arg=opt)
   a,b=snap()
   assert a==base and a!=b,(key,opt)
   seen.add(b)
   pg.screenshot(path=f'/tmp/f1p33-{opt}.png')
  assert len(seen)==len(variants)
  assert state()['workingMap']=='map-ink' and state()['workingMotion']=='expressive'
  seek(0);a,b=snap();assert a==b,key
  print(key,'distinct variant(s) and matching no-event baseline',flush=True)
 pg.locator('[data-group="pit"]').click();pg.wait_for_function('window.__phase3.scenario==="pit"')
 seek(7.2);stop1=state()['positions']['PIA'];seek(9.2);stop2=state()['positions']['PIA'];assert stop1==stop2 and stop1['v']==0
 tunnel=False
 for t in [11.5,12,12.5,13,13.5,14]:
  seek(t);tunnel=tunnel or state()['positions']['PIA']['tunnel']
 assert tunnel
 pg.locator('[data-group="final"]').click();pg.wait_for_function('window.__phase3.scenario==="final"')
 seek(0);assert state()['lap']==57
 seek(4);assert state()['lap']==58 and state()['pulse']>.6
 seek(15);assert state()['pulse']>.6
 # Check visible brightening around the geographically projected route, not only near P1.
 coverage=pg.evaluate("""route=>{
  const a=document.getElementById('artA').getContext('2d'),b=document.getElementById('artB').getContext('2d');
  let changed=0,n=0; const zoom=1.34,ox=250+(1670-1600*zoom)/2,oy=138+(942-900*zoom)/2;
  for(let i=0;i<route.length;i+=3){
   const [x,y]=route[i],sx=Math.round(ox+x*zoom),sy=Math.round(oy+y*zoom);
   if(sx<250||sx>=1920||sy<138||sy>=1080)continue;
   const A=a.getImageData(sx-5,sy-5,11,11).data,B=b.getImageData(sx-5,sy-5,11,11).data;
   let bright=0; for(let k=0;k<A.length;k+=4){if(B[k]+B[k+1]+B[k+2]-A[k]-A[k+1]-A[k+2]>18)bright++;}
   if(bright>=5)changed++;
   n++;
  }
  return changed/n;
 }""",route)
 assert coverage>.90,coverage
 pg.locator('[data-group="finish"]').click();pg.wait_for_function('window.__phase3.scenario==="finish"')
 assert pg.locator('#timeline').get_attribute('max')=='27'
 seek(2.9);a,b=snap();assert a==b and len(state()['visibleCarsB'])==22 and state()['ribbonProgress']==0
 prev=0; passes=set()
 for t in [3.1,4.0,7.0,8.4,8.7,9.0,12.0,15.0,18.0,21.6,24.0]:
  seek(t);st=state()
  assert st['ribbonProgress']>=prev,(t,st['ribbonProgress'],prev)
  if t<=21.6:assert st['ribbonProgress']>prev
  prev=st['ribbonProgress']
  for code,crossing in st['crossingTimes'].items():
   alpha=st['finishOpacities'][code]
   if code=='VER':
    if st['time']<st['victoryEnd']:assert alpha==1,(t,alpha)
    elif st['time']>=st['victoryEnd']+.81:assert alpha==0
   else:
    if st['time']<crossing:assert alpha==1,(code,t,crossing,alpha)
    if st['time']>=crossing+.81:assert alpha==0,(code,t,crossing,alpha)
  assert st['finishedCount']==sum(st['time']>=cross-.00001 for cross in st['crossingTimes'].values())
  for code in st['passCars']:
   assert code in st['visibleCarsB'] and 'VER' in st['visibleCarsB'] and st['time']<st['crossingTimes'][code]
   passes.add(code)
  if t==9:assert 1<len(st['visibleCarsB'])<22 and 'VER' in st['visibleCarsB'] and 0<st['ribbonProgress']<1
  if t==21.6:assert st['finishedCount']==22 and 'VER' in st['visibleCarsB']
  if t==24:assert st['visibleCarsB']==[] and st['ribbonProgress']==1
 assert passes, 'No overlapping unfinished car demonstrated'
 pg.locator('[data-finish-time="8.7"]').click();pg.wait_for_function('window.__phase3.time>8.6&&window.__phase3.time<8.8')
 assert state()['passCars']
 pg.locator('#artB').screenshot(path='/tmp/f1p33-overlap.png')
 pg.locator('[data-finish-time="24"]').click();pg.wait_for_function('window.__phase3.time>23.9')
 assert state()['visibleCarsB']==[] and state()['ribbonProgress']==1
 pg.locator('#artB').screenshot(path='/tmp/f1p33-finish-complete.png')
 print('Final-lap route brightening coverage:',round(coverage,3),flush=True)
 print('Passes with both winner and unfinished car visible:',sorted(passes),flush=True)
 pg.locator('#reset').click();pg.locator('#play').click();pg.wait_for_function('window.__phase3.time>0.5')
 pg.locator('#play').click();assert not errs and not pg.locator('#error').inner_text()
 print('Pit stop, tunnel, final lap counter, individual crossing fade, persistent winner-driven ribbon, and playback verified.',flush=True)
 browser.close()

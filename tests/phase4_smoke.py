"""Offline browser test for experimental generative designs. Run with Playwright Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,math
root=Path(__file__).resolve().parents[1]
variants={
 'framing':['frame-tight','frame-tilt','frame-immersive'],
 'memory':['memory-etch','memory-halo','memory-density'],
 'standings':['stand-slide','stand-accent','stand-ink'],
 'fingerprint':['fp-score','fp-weave','fp-stamp'],
 'bauhaus':['stripe-solid','stripe-weight','stripe-flip'],
 'start':['start-lights','start-count','start-slots'],
 'speed':['speed-silk','speed-blade','speed-ink'],
 'finish':['finish-winner']
}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1600,'height':1000},accept_downloads=True)
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto((root/'dist/phase4.html').as_uri())
 pg.wait_for_function('!!window.__phase4',timeout=30000)
 state=lambda:pg.evaluate('window.__phase4')
 def snapshot():
  return pg.evaluate("['artA','artB'].map(id=>document.getElementById(id).toDataURL())")
 def choose(key):
  pg.locator(f'[data-group="{key}"]').click()
  pg.wait_for_function('k=>window.__phase4.scenario===k',arg=key)
 def select(opt):
  pg.locator('#variant').select_option(opt)
  pg.wait_for_function('v=>window.__phase4.variant===v',arg=opt)
 def seek(t):
  pg.locator('#timeline').evaluate('(e,t)=>{e.value=t;e.dispatchEvent(new Event("input"))}',t)
  pg.wait_for_function('t=>Math.abs(window.__phase4.time-t)<.04',arg=t)
 route=json.loads((root/'data/route.json').read_text())['route']
 for key,opts in variants.items():
  choose(key)
  a0,b0=snapshot();seen=set()
  for opt in opts:
   select(opt)
   a,b=snapshot()
   assert a==a0,(key,opt,'baseline changed')
   assert a!=b,(key,opt,'no visual difference')
   seen.add(b)
   pg.locator('#artB').screenshot(path=f'/tmp/f1p4-{opt}.png')
   if key=='framing':
    fr=state()['frame'];c=math.cos(fr['a']);s=math.sin(fr['a']);z=fr['z']
    for x,y in route:
     px=250+(1670-1600*1.34)/2+x*1.34;py=138+(942-900*1.34)/2+y*1.34
     X=z*(px*c-py*s)+fr['tx'];Y=z*(px*s+py*c)+fr['ty']
     assert 265<X<1905 and 153<Y<1065,(opt,X,Y)
  assert len(seen)==len(opts),(key,len(seen))
  print(key,'distinct variants',len(seen),flush=True)
 choose('memory');seek(0);n=state()['memoryCount'];seek(6);assert state()['memoryCount']==n+1
 seek(10);assert state()['memoryCount']==n+2;seek(14);assert state()['memoryCount']==n+3
 choose('standings');seek(4);pre=state()['rank'];seek(6);post=state()['rank'];assert pre[1:3]==post[1:3][::-1]
 seek(10);assert state()['rank'][5:7]==pre[5:7][::-1]
 seek(14);assert state()['rank'][11:13]==pre[11:13][::-1]
 choose('start');seek(0);start=state()['positions'];seek(4.5);assert state()['lights']==5 and state()['positions']==start
 seek(6.5);assert state()['lights']==0 and state()['positions']['VER']['d']>start['VER']['d']
 choose('bauhaus');seek(1);assert state()['accent']['kind']=='normal'
 seek(5.5);assert state()['accent']['kind']=='caution';seek(15);assert state()['accent']['kind']=='winner'
 choose('speed');seek(1);slow=state()['speed'];seek(7.3);fast=state()['speed'];seek(11.8);assert fast>slow*2 and state()['speed']<fast/2
 choose('finish');seek(8.7);assert state()['passCars'] and state()['ribbonProgress']>0 and 'VER' in state()['visibleCarsB']
 seek(24);assert state()['ribbonProgress']==1 and not state()['visibleCarsB']
 choose('framing');select('frame-immersive');pg.locator('[data-view="b"]').click();pg.wait_for_function('window.__phase4.view==="b"')
 with pg.expect_download() as download:pg.locator('#saveFrame').click()
 assert download.value.suggested_filename.endswith('.png')
 pg.locator('#reset').click();pg.locator('#play').click();pg.wait_for_function('window.__phase4.time>.5');pg.locator('#play').click()
 assert not errs and not pg.locator('#error').inner_text(),errs
 print('All route fits, cumulative pass memory, actual standings swaps, grid launch, state colors, speed fixture, victory lap, snapshot and playback verified.',flush=True)
 browser.close()

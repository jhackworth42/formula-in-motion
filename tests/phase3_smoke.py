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
options={'pit':['pit-lane','pit-chase','pit-box'],'sector':['sector-wave','sector-team','sector-edge'],'final':['final-edge','final-center','final-reveal'],'finish':['finish-wave','finish-gold','finish-double']}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1600,'height':1000})
 errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto((root/'dist/phase3.html').as_uri())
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
  seen=set()
  for opt in variants:
   pg.locator('#variant').select_option(opt)
   pg.wait_for_function('x=>window.__phase3.variant===x',arg=opt)
   a,b=snap()
   assert a==base and a!=b,(key,opt)
   seen.add(b)
   pg.screenshot(path=f'/tmp/f1p3-{opt}.png')
  assert len(seen)==3
  assert state()['workingMap']=='map-ink' and state()['workingMotion']=='expressive'
  seek(0);a,b=snap();assert a==b,key
  print(key,'three distinct variants and matching no-event baseline',flush=True)
 pg.locator('[data-group="pit"]').click();pg.wait_for_function('window.__phase3.scenario==="pit"')
 seek(7.2);stop1=state()['positions']['PIA'];seek(9.2);stop2=state()['positions']['PIA'];assert stop1==stop2 and stop1['v']==0
 tunnel=False
 for t in [11.5,12,12.5,13,13.5,14]:
  seek(t);tunnel=tunnel or state()['positions']['PIA']['tunnel']
 assert tunnel
 pg.locator('[data-group="final"]').click();pg.wait_for_function('window.__phase3.scenario==="final"')
 seek(0);assert state()['lap']==57
 seek(4);assert state()['lap']==58
 pg.locator('[data-group="finish"]').click();pg.wait_for_function('window.__phase3.scenario==="finish"')
 seek(17);a,b=snap();assert a==b
 pg.locator('#reset').click();pg.locator('#play').click();pg.wait_for_function('window.__phase3.time>0.5')
 pg.locator('#play').click();assert not errs and not pg.locator('#error').inner_text()
 print('Pit stop, tunnel, final lap counter, finish fade, and playback verified.',flush=True)
 browser.close()

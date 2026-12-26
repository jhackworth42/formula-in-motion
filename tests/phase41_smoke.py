"""Verify the focused lab without touching the original artwork composition."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[1]
groups={'framing':'map','memory':'detail','standings':'rank','fingerprint':'header','bauhaus':'square','start':'header','speed':'detail','finish':'detail'}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1600,'height':1000},accept_downloads=True)
 errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto((root/'dist/phase41.html').as_uri())
 pg.wait_for_function('!!window.__phase41',timeout=30000)
 state=lambda:pg.evaluate('window.__phase41')
 def seek(t):
  pg.locator('#timeline').evaluate('(e,t)=>{e.value=t;e.dispatchEvent(new Event("input"))}',t)
  pg.wait_for_function('t=>Math.abs(window.__phase41.time-t)<.04',arg=t)
 def choose(k):
  pg.locator(f'[data-group="{k}"]').click()
  pg.wait_for_function('k=>window.__phase41.scenario===k',arg=k)
 assert state()['detailMode'] and state()['view']=='all' and state()['scenario']=='memory'
 for key,kind in groups.items():
  choose(key)
  st=state();assert st['crop']['kind']==kind,(key,st['crop'])
  assert len(st['focusOptions'])== (2 if key=='finish' else 4)
  imgs=pg.evaluate("Array.from(document.querySelectorAll('.focusCard canvas')).map(x=>x.toDataURL())")
  assert len(set(imgs))==len(imgs),(key,len(set(imgs)),len(imgs))
  assert all(x['width']>100 for x in pg.locator('.focusCard canvas').evaluate_all('xs=>xs.map(x=>({width:x.width,height:x.height}))'))
  if key=='framing':assert st['crop']['actors'] is None
  if key=='speed':assert st['crop']['actors']==['PIA']
  if key=='memory':assert len(st['crop']['actors'])==2
  pg.screenshot(path=f'/tmp/f1p41-{key}.png',full_page=True)
  print(key,'focused options',len(imgs),flush=True)
 choose('memory');pg.locator('#focusTarget').select_option('history')
 pg.wait_for_function("window.__phase41.focusTarget==='history'")
 assert state()['crop']['actors']==[]
 pg.locator('#focusTarget').select_option('auto');pg.wait_for_function("window.__phase41.focusTarget==='auto'")
 choose('standings');seek(9.15);assert state()['crop']['y']>100;seek(13.15);assert state()['crop']['y']>350
 choose('start');pg.locator('#focusTarget').select_option('grid')
 pg.wait_for_function("window.__phase41.focusTarget==='grid'&&window.__phase41.crop.kind==='square'")
 seek(4.5);grid=state()['crop'];seek(8);assert grid!=state()['crop']
 choose('speed');seek(1);c1=state()['crop'];seek(7.3);assert c1!=state()['crop']
 pg.locator('#replayEvent').click();pg.wait_for_function("window.__phase41.time>.5&&window.__phase41.time<3")
 pg.locator('#play').click()
 # Choose a gallery option; A/B and selected full composition remain in sync.
 choose('memory');pg.locator('.focusCard[data-mode="memory-halo"] button').click()
 pg.wait_for_function("window.__phase41.variant==='memory-halo'&&window.__phase41.view==='split'")
 assert state()['focusOptions']==['off','memory-halo']
 pg.locator('[data-detail="art"]').click();pg.wait_for_function("!window.__phase41.detailMode")
 assert pg.locator('#panels').is_visible() and not pg.locator('#focusPanels').is_visible()
 # Compare original Phase 4 B with identical motion, variant and timestamp.
 h=pg.evaluate("document.getElementById('artB').toDataURL()")
 old=browser.new_page(viewport={'width':1600,'height':1000})
 old.goto((root/'dist/phase4.html').as_uri());old.wait_for_function('!!window.__phase4')
 old.locator('[data-group="memory"]').click();old.wait_for_function("window.__phase4.scenario==='memory'")
 old.locator('#variant').select_option('memory-halo');old.wait_for_function("window.__phase4.variant==='memory-halo'")
 assert h==old.evaluate("document.getElementById('artB').toDataURL()"),'Full artwork changed'
 pg.locator('[data-detail="focus"]').click();pg.wait_for_function('window.__phase41.detailMode')
 with pg.expect_download() as download:pg.locator('#saveFrame').click()
 assert download.value.suggested_filename.endswith('.png')
 assert not errors and not pg.locator('#error').inner_text(),errors
 print('Verified synchronized gallery, event-specific focus, replay controls, full-art pixel parity and snapshot.',flush=True)
 browser.close()

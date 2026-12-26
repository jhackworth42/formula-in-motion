"""Smoke-test offline map and speed comparisons, accepted event previews and persistence across tabs."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1600,'height':1000});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto((Path(__file__).resolve().parents[1]/'dist/phase21.html').as_uri())
 pg.wait_for_function('!!window.__phase2',timeout=30000)
 get=lambda:pg.evaluate('window.__phase2')
 snap=lambda:pg.evaluate("['artA','artB'].map(id=>document.getElementById(id).toDataURL())")
 a,b0=snap();seen=set()
 assert get()['scenario']=='map' and get()['variant']=='map-ink' and get()['workingMap']=='map-ink' and get()['workingMotion']=='expressive'
 for opt in ['map-clean','map-ink','map-wire','map-planes','map-silver']:
  pg.locator('#variant').select_option(opt);pg.wait_for_function('x=>window.__phase2.variant===x',arg=opt)
  aa,bb=snap();assert aa==a and aa!=bb;seen.add(bb)
  pg.screenshot(path=f'/tmp/f121-{opt}.png')
 assert len(seen)==5
 pg.locator('#useChoice').click();pg.wait_for_function("window.__phase2.workingMap==='map-silver'")
 pg.locator('[data-group="speed"]').click();pg.wait_for_function("window.__phase2.scenario==='speed'")
 low=get()
 pg.locator('#jump').click();pg.wait_for_function('window.__phase2.time>7')
 high=get();assert high['speed']>low['speed']*2 and high['profile']['seconds']>low['profile']['seconds']
 a,b=snap();assert a!=b
 for opt in ['balanced','expressive']:
  pg.locator('#variant').select_option(opt);pg.wait_for_function('x=>window.__phase2.variant===x',arg=opt)
  pg.screenshot(path=f'/tmp/f121-{opt}.png')
 pg.locator('#useChoice').click();pg.wait_for_function("window.__phase2.workingMotion==='expressive'")
 for scene in ['pass','lead','safety','aero','duel']:
  pg.locator(f'[data-group="{scene}"]').click();pg.locator('#jump').click()
  pg.wait_for_function('x=>window.__phase2.scenario===x&&window.__phase2.time>0',arg=scene)
  a,b=snap();assert a!=b,scene
  pg.screenshot(path=f'/tmp/f121-{scene}.png')
  print(scene,'OK',flush=True)
 assert pg.locator('[data-group="marina"]').count()==0
 assert not errs and not pg.locator('#error').inner_text(),(errs,pg.locator('#error').inner_text())
 print('Five distinct maps; verified speed response',round(low['speed'],1),round(high['speed'],1),'; all accepted event previews OK.',flush=True)
 browser.close()

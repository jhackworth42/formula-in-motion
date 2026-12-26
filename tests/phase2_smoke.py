from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':1600,'height':1000});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
 pg.goto((Path(__file__).resolve().parents[1]/'dist/phase2.html').as_uri())
 pg.wait_for_function('!!window.__phase2',timeout=30000)
 for scene,opts in [('pass',['ring','arcs','road']),('lead',['accent','transfer']),('safety',['amber','segments']),('aero',['twin','wing']),('duel',['bright','length']),('marina',['silk','ripple'])]:
  pg.locator(f'[data-group="{scene}"]').click();pg.locator('#jump').click()
  pg.wait_for_function('s=>window.__phase2.scenario===s&&window.__phase2.time>0',arg=scene)
  state=pg.evaluate('window.__phase2')
  print(scene,'peak',state['time'],'leader',state['leader'],'anchor',state['marinaAnchor'],flush=True)
  a=pg.evaluate("document.getElementById('artA').toDataURL()")
  hashes=set()
  for opt in opts:
   pg.locator('#variant').select_option(opt)
   pg.wait_for_function('v=>window.__phase2.variant===v',arg=opt)
   aa,bb=pg.evaluate("['artA','artB'].map(id=>document.getElementById(id).toDataURL())")
   assert a==aa and aa!=bb, (scene,opt)
   hashes.add(bb)

  assert len(hashes)==len(opts),(scene,'variants identical')
  if scene!='safety':
   pg.locator('#zoomView').click();pg.wait_for_function('!window.__phase2.focused')

 # At full circuit, reflection is the only changed layer and can affect water pixels only.
 pg.locator('[data-group="marina"]').click();pg.locator('#jump').click()
 pg.wait_for_function("window.__phase2.scenario==='marina'&&window.__phase2.time>0")
 pg.locator('#zoomView').click();pg.wait_for_function('!window.__phase2.focused')
 water=pg.evaluate("""()=>{
 const a=document.getElementById('artA').getContext('2d').getImageData(0,0,1920,1080).data;
 const b=document.getElementById('artB').getContext('2d').getImageData(0,0,1920,1080).data;
 let changed=0,outside=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){changed++;if(a[i]!==8||a[i+1]!==29||a[i+2]!==50)outside++;}}
 return {changed,outside};
 }""")
 assert water['changed']>0 and water['outside']==0,water
 print('Water mask verified',water,flush=True)
 pg.locator('[data-group="lead"]').click();pg.wait_for_function("window.__phase2.scenario==='lead'&&window.__phase2.frame===0")
 assert pg.evaluate('window.__phase2.leader')=='VER'
 pg.locator('#jump').click();pg.wait_for_function("window.__phase2.leader==='PIA'")
 pg.locator('#play').click();pg.wait_for_function('window.__phase2.time>5.3')
 pg.locator('#play').click();pg.locator('#reset').click();pg.wait_for_function('window.__phase2.frame===0')
 assert pg.evaluate('window.__phase2.leader')=='VER'
 print('Leader transfer, play/pause, restart OK',flush=True)
 print('errors',errs,pg.locator('#error').inner_text(),flush=True)
 assert not errs and not pg.locator('#error').inner_text()
 b.close()

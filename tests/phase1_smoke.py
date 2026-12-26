"""Offline Chromium smoke test. Run python scripts/build_phase1.py first."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1600,'height':1000})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1]/'dist/phase1.html').as_uri())
    page.wait_for_function('!!window.__phase1')
    state=lambda:page.evaluate('window.__phase1')
    assert state()['options']=={'road':'asphalt','leader':'wingP1','history':'under','brake':'blend','date':True}
    assert state()['view']=='b'
    page.locator('button[data-view="split"]').click()
    page.wait_for_function("window.__phase1.view==='split'")
    def snapshot():return page.evaluate("['artA','artB'].map(id=>document.getElementById(id).toDataURL())")
    baseline,initial=snapshot()
    assert baseline!=initial
    for group,opts in [('road',['asphalt','rails']),('leader',['seal','wingP1','block','double']),('history',['under','integrated']),('date',['true'])]:
        page.locator(f'[data-group="{group}"]').click()
        for opt in opts:
            page.locator('#variant').select_option(opt)
            page.wait_for_function('([g,v])=>window.__phase1.options[g]===v',arg=[group,True if group=='date' else opt])
            assert snapshot()[0]==baseline
        print(group,'OK',flush=True)
    page.locator('[data-group="brake"]').click()
    page.locator('#jump').click()
    page.wait_for_function('window.__phase1.frame===window.__phase1.labPeak')
    assert snapshot()[0]!=snapshot()[1]
    print('full-map braking comparison OK',flush=True)
    page.locator('[data-group="lab"]').click()
    page.wait_for_function('window.__phase1.lab')
    page.locator('#jump').click()
    page.wait_for_function('window.__phase1.frame===window.__phase1.labPeak')
    assert state()['labBrake']>.8
    a,first=snapshot()
    b_variants=set()
    for opt in ['ember','satin','blend']:
        page.locator('#variant').select_option(opt)
        page.wait_for_function('v=>window.__phase1.options.brake===v',arg=opt)
        x,y=snapshot()
        assert x==a and x!=y
        b_variants.add(y)
    assert len(b_variants)==3
    before=state()['frame']
    page.locator('#play').click()
    page.wait_for_function('f=>window.__phase1.frame>f+5',arg=before)
    page.locator('#play').click()
    page.locator('#reset').click()
    page.wait_for_function('Math.abs(window.__phase1.frame-window.__phase1.labStart*30)<1')
    print('isolated peak, three distinct treatments, shared motion and lab restart OK',flush=True)
    page.locator('[data-group="history"]').click()
    page.locator('#jump').click()
    page.wait_for_function('!window.__phase1.lab&&window.__phase1.lapEvents.length>0')
    page.locator('[data-group="mix"]').click()
    page.wait_for_function("window.__phase1.options.leader==='wingP1'")
    page.locator('button[data-view="b"]').click()
    page.locator('#reset').click()
    page.wait_for_function("window.__phase1.frame===0&&window.__phase1.view==='b'")
    page.locator('#speed').select_option('3')
    page.locator('#play').click()
    page.wait_for_function('window.__phase1.frame>8')
    page.locator('#play').click()
    page.locator('#reset').click()
    page.wait_for_function('window.__phase1.frame===0')
    assert snapshot()[1]==initial
    page.screenshot(path='/tmp/f1-phase11-default.png')
    assert not errors,errors
    assert not page.locator('#error').inner_text()
    print('Playback, live lap history, defaults, reset and no browser errors OK.',flush=True)
    browser.close()

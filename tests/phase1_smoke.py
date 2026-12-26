"""Offline chromium smoke test. Run build_phase1.py first."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1] if len(sys.argv)>1 else None,args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1600,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1]/'dist/phase1.html').as_uri())
    page.wait_for_function('!!window.__phase1')
    def snapshot(): return page.evaluate("['artA','artB'].map(id=>document.getElementById(id).toDataURL())")
    baseline, initial = snapshot()
    assert baseline!=initial
    for group, opts in [('road',['asphalt','rails']),('leader',['seal','wingP1','block','double']),('history',['under','integrated']),('brake',['core','cross','both']),('date',['true'])]:
        page.locator(f'[data-group="{group}"]').click()
        for opt in opts:
            page.locator('#variant').select_option(opt)
            expected=True if group=='date' else opt
            page.wait_for_function('([g,v])=>window.__phase1.options[g]===v',arg=[group,expected])
            assert snapshot()[0]==baseline, f'Baseline unexpectedly changed: {group}/{opt}'
        print(group, 'OK', flush=True)
    page.locator('[data-group="brake"]').click()
    page.locator('#jump').click()
    page.wait_for_function('window.__phase1.frame>100 && window.__phase1.braking.length>0')
    assert snapshot()[0]!=snapshot()[1]
    page.locator('[data-group="history"]').click()
    page.locator('#jump').click()
    page.wait_for_function('window.__phase1.lapEvents.length>0')
    page.locator('[data-group="mix"]').click()
    page.wait_for_function("window.__phase1.options.leader==='double' && window.__phase1.options.date")
    page.locator('button[data-view="b"]').click()
    assert page.locator('#panels').get_attribute('data-view')=='b'
    page.screenshot(path='/tmp/f1-phase1-mixed.png')
    before=page.evaluate('window.__phase1.frame')
    page.locator('#play').click()
    page.wait_for_function('f=>window.__phase1.frame>f+5',arg=before)
    page.locator('#play').click()
    page.locator('#reset').click()
    page.wait_for_function('window.__phase1.frame===0')
    assert snapshot()[0]==baseline
    assert not errors, errors
    assert not page.locator('#error').inner_text()
    print('Playback, live lap history, braking cue, mixed settings, fullscreen-sized view and deterministic reset OK.')
    browser.close()

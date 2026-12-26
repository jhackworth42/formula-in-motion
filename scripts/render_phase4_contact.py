"""Render a contact sheet from the actual offline Phase 4 canvas. No redrawing or geometry substitution."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,html
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist/phase4-start-concepts.png'
exe=sys.argv[2] if len(sys.argv)>2 else None
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=exe,args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1920,'height':1080})
 pg.goto((root/'dist/phase4.html').as_uri())
 pg.wait_for_function('!!window.__phase4')
 pg.locator('[data-group="start"]').click()
 pg.wait_for_function("window.__phase4.scenario==='start'")
 def capture(v,t):
  pg.locator('#variant').select_option(v)
  pg.locator('#timeline').evaluate('(e,t)=>{e.value=t;e.dispatchEvent(new Event("input"))}',t)
  pg.wait_for_function('x=>window.__phase4.variant===x[0]&&Math.abs(window.__phase4.time-x[1])<.04',arg=[v,t])
  return pg.evaluate("document.getElementById('artB').toDataURL('image/png')")
 panels=[
 ('01','Five red apertures','The start lights sit quietly in the header.',capture('start-lights',4.5)),
 ('02','Numeric countdown','The large lap counter temporarily becomes 05 → 01 → 00.',capture('start-count',1.5)),
 ('03','Engraved starting lights','Five red segments echo the existing lap line.',capture('start-slots',4.5)),
 ('04','Lights out','The normal race artwork takes over as the grid launches.',capture('start-lights',8.0)),
 ]
 page=browser.new_page(viewport={'width':1920,'height':1250})
 cards=''.join(f'<section><img src="{data}"><div><b>{n}</b><strong>{html.escape(name)}</strong><small>{html.escape(caption)}</small></div></section>' for n,name,caption,data in panels)
 page.set_content(f'''<!doctype html><meta charset="utf-8"><style>
 *{{box-sizing:border-box}}body{{margin:0;background:#181a1d;color:#eee6d3;font-family:Arial,sans-serif;padding:24px}}
 header{{margin:0 0 17px;font-size:24px;font-weight:700;letter-spacing:-.5px}}header span{{font-size:14px;font-weight:400;color:#8d9696;margin-left:20px}}
 main{{display:grid;grid-template-columns:1fr 1fr;gap:20px 18px}}section{{min-width:0}}img{{width:100%;display:block;aspect-ratio:16/9}}section div{{padding:10px 0;display:flex;align-items:baseline;gap:13px}}b{{color:#9da8a7;font-size:15px}}strong{{font-size:19px}}small{{color:#aaa9a2;font-size:13px;margin-left:auto}}
 footer{{color:#9a9b97;font-size:12px;margin-top:10px}}
 </style><header>Formula in Motion · Starting sequence<span>Yas Marina · design studies</span></header><main>{cards}</main><footer>Scripted motion and grid positions · geographic track source: OpenStreetMap contributors.</footer>''')
 page.wait_for_function("Array.from(document.images).every(i=>i.complete&&i.naturalWidth)")
 page.screenshot(path=str(out),full_page=True)
 browser.close()

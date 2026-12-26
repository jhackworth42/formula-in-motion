"""Optional real Chromium smoke test: python tests/browser_smoke.py [path/to/chromium]."""
import hashlib
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if len(sys.argv) > 1:
        kwargs["executable_path"] = sys.argv[1]
    browser = pw.chromium.launch(**kwargs)
    page = browser.new_page(viewport={"width": 1440, "height": 900}, offline=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((root / "dist/index.html").as_uri())
    page.wait_for_function("document.querySelector('#screen').classList.contains('running')")
    page.wait_for_function("document.fonts.status === 'loaded' && document.fonts.size === 3")
    assert page.evaluate("Object.values(logos).every(x=>x.img.complete && x.img.naturalWidth>0)"), "logo loading"
    def frame():
        return hashlib.sha256(page.locator("#art").screenshot()).hexdigest()
    assert page.locator("#pause").is_visible()
    assert page.locator("#pause").bounding_box()["y"] < 90
    assert page.locator("#pause").inner_text() == "Play"
    assert page.evaluate("currentLeader().abbr")=="VER"
    page.locator("#pause").click()
    first=frame()
    page.wait_for_timeout(700)
    assert frame()!=first, "animation did not advance"
    page.locator("#pause").click()
    page.wait_for_timeout(100)
    paused=frame()
    page.wait_for_timeout(500)
    assert frame()==paused, "pause failed"
    page.locator("#car").select_option("solid")
    page.wait_for_timeout(200)
    assert frame()!=paused, "car style change not rendered"
    page.locator("#car").select_option("wing")
    page.locator("#leaderMode").select_option("off")
    page.wait_for_timeout(100)
    no_leader=frame()
    page.locator("#leaderMode").select_option("label")
    page.wait_for_timeout(100)
    assert frame()!=no_leader, "leader mode did not render"
    before=frame()
    page.locator("#logoMode").select_option("cream")
    page.wait_for_timeout(100)
    assert frame()!=before, "emblem mode did not change"
    page.locator("#logoMode").select_option("art")
    import base64
    asset=page.evaluate("BRAND.logos.mclaren.cream")
    page.locator("#logoTeam").select_option("red-bull-racing")
    page.locator("#logoFile").set_input_files({"name":"test.png","mimeType":"image/png","buffer":base64.b64decode(asset.split(",")[1])})
    page.wait_for_function("!!customLogos['red-bull-racing']")
    page.locator("#logoReset").click()
    assert page.evaluate("!customLogos['red-bull-racing']")
    page.locator("#pause").click()
    page.wait_for_timeout(300)
    assert not errors, errors
    print("Browser smoke test passed: top play button, local offline animation, leader markers, emblems, custom PNG, pause, car style.")
    browser.close()

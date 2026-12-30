"""Shoots the landing page's film and close-ups from the live demo (public/demo).

    npm run build && (cd out && python3 -m http.server 4174 &)
    python3 tools/product-shots/shoot.py          # needs playwright, Pillow, and ffmpeg

The page clock is stepped by hand, so every frame is exact however slow the machine is.
"""
import pathlib
import shutil
import subprocess
import tempfile

from PIL import Image
from playwright.sync_api import sync_playwright

URL = "http://localhost:4174/demo/index.html?embed=1&tour=off"
OUT = pathlib.Path(__file__).resolve().parents[2] / "public" / "shots"
FPS = 30
CLEAN = """.rcc-tour,.rcc-tour-pill,.rcc-banner{display:none!important}
*{caret-color:transparent!important} ::-webkit-scrollbar{display:none}"""


def film(browser, tmp):
    page = browser.new_page(viewport={"width": 1120, "height": 700}, device_scale_factor=2, color_scheme="dark")
    page.clock.install()
    page.goto(URL + "#/investigate")
    page.clock.run_for(3000)
    page.wait_for_timeout(500)
    page.add_style_tag(content=CLEAN)
    n, y = 0, 0.0

    def frame(target=None, ease=0.07):
        nonlocal n, y
        if target is not None:
            y += (max(0, page.evaluate(target)) - y) * ease
            page.evaluate(f"scrollTo({{top:{y},behavior:'instant'}})")
        page.screenshot(path=f"{tmp}/{n:04d}.png")
        n += 1
        page.clock.run_for(1000 // FPS)

    for _ in range(14):
        frame()
    page.locator("textarea").first.focus()
    for char in "Why are checkout requests failing?":
        page.keyboard.type(char)
        frame()
    for _ in range(10):
        frame()
    page.get_by_role("button", name="Investigate", exact=True).last.click()
    # While it runs, the message box moves out of the way and the camera follows the newest evidence.
    page.add_style_tag(content="form:has(textarea[placeholder^='Describe the problem']){position:static!important}")
    follow = "(()=>{const a=[...document.querySelectorAll('.messages article')].pop();return a?a.getBoundingClientRect().bottom+scrollY-innerHeight+60:0})()"
    for _ in range(330):
        if page.locator(".verification").count():
            break
        frame(follow)
    answer = "document.querySelector('.verification').getBoundingClientRect().top+scrollY-120"
    for _ in range(110):
        frame(answer, 0.09)
    page.close()
    print("frames", n)
    src = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{tmp}/%04d.png", "-an", "-pix_fmt", "yuv420p"]
    subprocess.run([*src, "-vf", "scale=1920:1200:flags=lanczos", "-c:v", "libx264", "-preset", "veryslow", "-crf", "23", "-movflags", "+faststart", OUT / "film.mp4"], check=True)
    subprocess.run([*src, "-vf", "scale=1920:1200:flags=lanczos", "-c:v", "libsvtav1", "-preset", "4", "-crf", "34", OUT / "film.webm"], check=True)
    shutil.copy(f"{tmp}/0000.png", f"{tmp}/poster.png")
    Image.open(f"{tmp}/poster.png").convert("RGB").resize((1920, 1200), Image.LANCZOS).save(OUT / "film.webp", quality=86, method=6)


def shots(browser):
    for theme in ("dark", "light"):
        page = browser.new_page(viewport={"width": 1120, "height": 900}, device_scale_factor=3, color_scheme=theme)

        def go(where):
            page.goto(URL + where)
            page.wait_for_timeout(2500)
            page.add_style_tag(content=CLEAN + " form:has(textarea){visibility:hidden}")

        def shot(name, first, last=None, pad=0):
            a = page.locator(first).first
            a.scroll_into_view_if_needed()
            a = a.bounding_box()
            z = page.locator(last).first.bounding_box() if last else a
            top = a["y"] + page.evaluate("scrollY") - pad
            bottom = z["y"] + z["height"] + page.evaluate("scrollY") + pad
            tmp = OUT / f"{name}.png"
            page.screenshot(path=tmp, full_page=True, clip={"x": a["x"] - pad, "y": top, "width": a["width"] + 2 * pad, "height": bottom - top})
            im = Image.open(tmp).convert("RGB")
            im.save(OUT / f"{name}-{theme}.webp", lossless=True, method=6)
            tmp.unlink()
            print(name, theme, im.size)

        go("#/overview")
        shot("signals", "section:has(> .section-head #golden-title)")
        shot("attention", ".status-grid > div:first-child")
        # Narrow columns, so the text stays large when a close-up is shown small.
        def column(width):
            page.add_style_tag(content=f".messages article{{width:{width}px!important}}")

        go("#/investigate/7")
        column(440)
        shot("answer", ".markdown h2", ".markdown h2:nth-of-type(2) + p")
        column(300)
        shot("verified", ".verification")
        column(602)
        shot("chart", ".evidence-dash :has(> svg):has-text('pg_stat'), .evidence-dash > div > :nth-child(2)")
        column(470)
        page.locator("details.evidence > summary").first.click()
        page.wait_for_timeout(300)
        shot("evidence", "details.evidence")
        go("#/workflows")
        shot("runbook", ".workflow-detail .run-bar", ".workflow-detail .step-panel")
        go("#/connections")
        shot("models", ".provider-grid")
        page.close()


with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    b = p.chromium.launch()
    OUT.mkdir(exist_ok=True)
    shots(b)
    film(b, tmp)
    b.close()

"""Shoots the landing page's close-ups from the live demo (public/demo).

    npm run build && (cd out && python3 -m http.server 4174 &)
    python3 tools/product-shots/shoot.py          # needs playwright and Pillow
"""
import pathlib

from PIL import Image
from playwright.sync_api import sync_playwright

URL = "http://localhost:4174/demo/index.html?embed=1&tour=off"
OUT = pathlib.Path(__file__).resolve().parents[2] / "public" / "shots"
CLEAN = """.rcc-tour,.rcc-tour-pill,.rcc-banner{display:none!important}
*{caret-color:transparent!important} ::-webkit-scrollbar{display:none}"""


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


with sync_playwright() as p:
    b = p.chromium.launch()
    OUT.mkdir(exist_ok=True)
    shots(b)
    b.close()

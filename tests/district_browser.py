"""python tests/district_browser.py URL で街の配置と保存を検証する。"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        page.goto(url)
        page.wait_for_selector("#game canvas")
        page.evaluate("""localStorage.setItem("packet-town-v1",
          JSON.stringify({1:3,2:3,3:3,4:3,"2026-01-01":3}))""")
        page.reload()
        page.tap("#rank")
        plots = page.locator("#plots button")
        expect(plots).to_have_text(["郵便局", "図書館", "通信塔", "空き地", "空き地"])
        expect(page.locator("#target")).to_contain_text("あと★8")
        for i in [0, 1, 1, 4]:
            plots.nth(i).tap()
        page.reload()
        expect(plots).to_have_text(["図書館", "空き地", "通信塔", "空き地", "郵便局"])
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.evaluate("localStorage.removeItem('packet-town-v1')")
        page.reload()
        expect(page.locator("#target")).to_contain_text("あと★3")
        for i in [6, 7, 8]:
            page.locator("#grid button").nth(i).tap()
        for attempt in range(2):
            page.tap("#run")
            expect(page.locator("dialog")).to_be_visible()
            assert ("郵便局を解放" in page.inner_text("dialog")) == (attempt == 0)
            page.tap("#close")
            expect(page.locator("#plots button:enabled")).to_have_count(1)
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

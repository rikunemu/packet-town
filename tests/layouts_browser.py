"""python tests/layouts_browser.py URL でスマホ幅の保存と復元を確認する。"""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        page.goto(url)
        page.wait_for_selector("#game canvas")
        page.evaluate("""() => {
          localStorage.setItem('packet-town-v1','{"2":3}')
          localStorage.setItem('packet-town-layout-v1-0','invalid')
        }""")
        page.reload()
        expect(page.locator("#rank")).to_have_text("★ 3/30")
        cells = page.locator("#grid button")
        best = page.locator("#best")
        gold = page.locator("#gold")
        cells.nth(6).tap()
        page.select_option("select", "1")
        cells.nth(0).tap()
        page.reload()
        expect(page.locator("select")).to_have_value("1")
        expect(gold).to_contain_text("1G /")
        page.select_option("select", "0")
        expect(gold).to_contain_text("1G /")
        cells.nth(8).tap()
        for tool, cost in [(2, 5), (1, 3)]:
            page.keyboard.press(str(tool))
            cells.nth(7).tap()
            page.tap("#run")
            page.tap("#close")
            expect(best).to_contain_text(f"{cost}G")
        page.tap("#reset")
        page.reload()
        expect(gold).to_contain_text("0G /")
        best.tap()
        expect(gold).to_contain_text("3G /")
        expect(page.locator("#rank")).to_have_text("★ 6/30")
        page.tap("#undo")
        expect(gold).to_contain_text("0G /")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.add_init_script("Storage.prototype.setItem = () => {throw Error('quota')}")
        page.reload()
        expect(page.locator("#storage")).to_be_visible()
        best.tap()
        page.tap("#run")
        expect(page.locator("dialog")).to_be_visible()
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

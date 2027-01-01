"""python tests/ipv4_browser.py URL で練習3面と星の分離を確認する。"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        page.goto(url)
        page.wait_for_selector("#game canvas")
        page.select_option("select", "2")
        page.tap("#training")
        cells = page.locator("#grid button")
        for stage, parts in enumerate(["111", "113", "213"]):
            expect(page.locator("#addresses")).to_contain_text("192.168.1.5/24")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            for i, tool in enumerate(parts, 6):
                page.keyboard.press("1" if stage == 1 else tool)
                cells.nth(i).tap()
            if stage == 1:
                page.tap("#run")
                expect(page.locator("#analysis")).to_contain_text("ルーターが必要")
                page.keyboard.press("3")
                cells.nth(8).tap()
                expect(page.locator("#analysis")).to_be_empty()
            page.tap("#run")
            expect(page.locator("dialog")).to_contain_text("★★★")
            if stage != 1:
                expect(page.locator("dialog")).to_contain_text("ルーター不要")
            if stage != 0:
                expect(page.locator("dialog")).to_contain_text("ルーターが必要")
            page.tap("#next")
        expect(page.locator("select")).to_have_value("2")
        page.reload()
        expect(page.locator("#rank")).to_have_text("★ 0/30")
        expect(page.locator("option").nth(13)).to_contain_text("★★★")
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

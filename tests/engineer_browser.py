"""python tests/engineer_browser.py URL で見本依頼とモード切り替えを確認。"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        page.goto(url)
        page.wait_for_selector("#game canvas")
        page.locator("#grid button").nth(6).tap()
        page.tap("#help")
        expect(page.locator("dialog h2")).to_have_text("配線のコツ")
        page.tap("#close")
        saved = page.evaluate("JSON.stringify(localStorage)")
        page.tap("#engineerMode")
        expect(page.locator("#puzzle")).to_be_hidden()
        expect(page.locator("#jobTitle")).to_contain_text("空きポート")
        page.tap("#startJob")
        page.keyboard.press("t")
        expect(page.locator("dialog")).to_be_hidden()
        page.tap("#testJob")
        report = page.locator("#report")
        expect(report).to_contain_text("未接続")
        page.tap("#retry")
        expect(report).to_be_empty()
        def port(name):
            return page.locator(f'[data-port="{name}"]')

        page.locator("#equipment button").nth(2).tap()
        expect(page.locator("#cables button")).to_have_count(0)
        port("device0").tap()
        port("sw2").tap()
        expect(port("sw2")).to_be_disabled()
        expect(port("device0")).to_be_disabled()
        page.locator("#cables button").first.tap()
        expect(port("sw2")).to_be_enabled()
        expect(port("device0")).to_be_enabled()
        for name in ["sw2", "device0", "device1", "sw3"]:
            port(name).tap()
        page.tap("#testJob")
        expect(report).to_contain_text("スイッチとルーター")
        port("router").tap()
        port("sw1").tap()
        expect(page.locator("#cables button")).to_have_count(3)
        page.tap("#testJob")
        expect(report).to_contain_text("3G超過")
        page.locator("#equipment button").nth(1).tap()
        page.tap("#testJob")
        expect(report).to_contain_text("依頼達成")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.tap("#retry")
        page.tap("#puzzleMode")
        expect(page.locator("#gold")).to_contain_text("1G /")
        assert saved == page.evaluate("JSON.stringify(localStorage)")
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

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
        for device in page.locator("#endpoints button").all():
            device.tap()
        page.tap("#testJob")
        expect(report).to_contain_text("接続先がありません")
        page.locator("#equipment button").nth(2).tap()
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

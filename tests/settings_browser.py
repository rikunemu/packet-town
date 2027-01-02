"""python tests/settings_browser.py URL で端末設定と経路の違いを確認する。"""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        p = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        p.goto(url)
        p.wait_for_selector("#game canvas")
        saved = p.evaluate("JSON.stringify(localStorage)")
        p.tap("#engineerMode")
        p.tap("#startJob")
        p.locator("#equipment button").nth(1).tap()
        for port in ["router", "sw1", "sw2", "device0", "sw3", "device1"]:
            p.tap(f'[data-port="{port}"]')
        p.tap("#settings summary")
        apply = p.locator("#ipForm button")
        route = p.locator("#route")
        destinations = p.locator("#destIps button")
        p.fill("#ip", "192.168.1.255")
        apply.tap()
        expect(p.locator("#ipFeedback")).to_contain_text("ブロードキャスト")
        p.fill("#ip", "192.168.1.5")
        p.fill("#gateway", "")
        apply.tap()
        destinations.first.tap()
        expect(route).to_contain_text("✓ 直接送信")
        destinations.last.tap()
        expect(route).to_contain_text("未設定")
        p.fill("#gateway", "192.168.1.1")
        apply.tap()
        destinations.last.tap()
        expect(route).to_contain_text("✓ 次ホップ → 192.168.1.1")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        p.locator("#hosts button").nth(1).tap()
        expect(p.locator("#ip")).to_have_value("192.168.1.8")
        p.fill("#prefix", "25")
        apply.tap()
        p.tap("#testJob")
        expect(p.locator("#report")).to_contain_text("未達")
        p.tap("#retry")
        p.tap("#testJob")
        expect(p.locator("#report")).to_contain_text("未接続")
        p.tap("#puzzleMode")
        assert saved == p.evaluate("JSON.stringify(localStorage)")
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

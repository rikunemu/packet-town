"""python tests/floor_browser.py URL で端末の選択と移動を確認する。"""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        p = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        p.goto(url)
        p.wait_for_selector("#game canvas")
        p.tap("#engineerMode")
        info = p.locator("#deviceInfo")
        expect(info).to_contain_text("母屋・書斎")
        p.tap('[data-device="2"]')
        expect(info).to_contain_text("予備PC（パソコン）")
        expect(info).to_contain_text("離れ・作業室")
        p.tap("#startJob")
        p.tap('[data-port="device0"]')
        p.tap('[data-port="router"]')
        p.tap('[data-device="0"]')
        p.locator("#destinations button").last.tap()
        expect(info).to_contain_text("仕事用PC（パソコン）")
        expect(info).to_contain_text("離れ・作業室")
        expect(p.locator("#annex button")).to_have_count(2)
        p.tap("#testJob")
        expect(p.locator("#report")).to_contain_text("仕事用PCが家庭内LANに接続")
        expect(p.locator("#report")).to_contain_text("ゲーム機のケーブルが未接続")
        p.tap("#puzzleMode")
        p.tap("#engineerMode")
        expect(info).to_contain_text("離れ・作業室")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

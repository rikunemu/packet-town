"""python tests/daily_browser.py URL で現地日付・星の分離と日替わりの再現性を確認する。"""
import shutil
import sys
from datetime import datetime

from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 360, "height": 800},
                                has_touch=True, timezone_id="Asia/Tokyo")
        page.clock.set_fixed_time(datetime.fromisoformat("2026-12-31T00:05:00+09:00"))
        page.goto(url)
        cells = page.locator("#grid button")
        daily = page.locator("option").nth(10)

        def open_daily(date):
            page.select_option("select", "10")
            expect(page.locator("#goal")).to_contain_text(date)
            return cells.evaluate_all("nodes => nodes.map(n => n.getAttribute('aria-label'))")

        first = open_daily("2026-12-31")
        for i, tool in enumerate("00010000110000102131"):
            if tool != "0":
                page.keyboard.press(tool)
                cells.nth(i).tap()
        page.tap("#run")
        expect(page.locator("dialog")).to_contain_text("★★★", timeout=10000)
        page.tap("#close")
        page.reload()
        assert open_daily("2026-12-31") == first
        expect(daily).to_contain_text("★★★")
        expect(page.locator("#rank")).to_have_text("★ 0/30")
        page.clock.set_fixed_time(datetime.fromisoformat("2027-01-01T00:05:00+09:00"))
        page.select_option("select", "0")
        assert open_daily("2027-01-01") != first
        expect(daily).not_to_contain_text("★")
        page.reload()
        open_daily("2027-01-01")
        expect(daily).not_to_contain_text("★")
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

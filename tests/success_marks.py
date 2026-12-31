"""起動中のプレビューに対して python tests/success_marks.py URL で実行。Playwright と Chromium が必要。"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def test_marks(url):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        page.goto(url)
        cells = page.locator("#grid button")
        for index in (6, 7, 8):
            cells.nth(index).tap()
        page.tap("#run")
        expect(page.locator("dialog")).to_be_visible()
        house = cells.nth(9)
        expect(house).to_have_attribute("data-mark", "✓", timeout=1000)
        page.tap("#close")
        expect(house).to_have_attribute("data-mark", "✓")
        cells.nth(7).tap()
        expect(house).to_have_attribute("data-mark", "")
        page.tap("#undo")
        page.tap("#run")
        page.tap("#next")
        expect(page.locator("select")).to_have_value("1")
        expect(page.locator('#grid [data-mark="✓"]')).to_have_count(0)
        browser.close()


if __name__ == "__main__":
    test_marks(sys.argv[1])

"""python tests/transfer_browser.py URL で独立したブラウザ環境間の引き継ぎを確認。"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def verify(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        source = browser.new_page()
        source.goto(url)
        source.wait_for_selector("#game canvas")
        source.evaluate("""() => {
          localStorage.setItem('packet-town-v1', '{"0":3,"ipv4-0":2,"daily-v2-2026-12-31":3}')
          localStorage.setItem('packet-town-plots-v1','[null,null,0,null,null]')
          const best = Array.from('00000011100000000000',Number)
          const draft = best.slice()
          draft[7] = 0
          localStorage.setItem('packet-town-layout-v1-0',JSON.stringify({best,draft}))
        }""")
        source.reload()
        source.click("#openTransfer")
        code = source.input_value("#outgoing")
        assert code.startswith("PT1.")
        page = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True)
        page.goto(url)
        page.wait_for_selector("#game canvas")
        page.locator("#grid button").nth(6).tap()
        original = page.evaluate("JSON.stringify(localStorage)")
        page.tap("#openTransfer")
        page.fill("#incoming", code[:-1])
        page.tap("#previewCode")
        expect(page.locator("#apply")).to_be_hidden()
        expect(page.locator("#transferStatus")).to_contain_text("確認できません")
        for action in ["cancel", "blocked", "import"]:
            page.fill("#incoming", code)
            page.tap("#previewCode")
            expect(page.locator("#transferStatus")).to_contain_text("本編 ★3")
            if action == "cancel":
                page.tap("#close")
                page.tap("#openTransfer")
            elif action == "blocked":
                page.evaluate("() => { Storage.prototype.setItem = () => {throw Error('quota')} }")
                page.tap("#apply")
                expect(page.locator("#transferStatus")).to_contain_text("保存できません")
                page.reload()
                page.tap("#openTransfer")
            else:
                with page.expect_navigation():
                    page.tap("#apply")
                break
            assert original == page.evaluate("JSON.stringify(localStorage)")
        expect(page.locator("#rank")).to_have_text("★ 3/30")
        expect(page.locator("#gold")).to_contain_text("2G /")
        expect(page.locator("#plots button").nth(2)).to_contain_text("郵便局")
        page.tap("#openTransfer")
        assert page.input_value("#outgoing") == code
        page.tap("#close")
        page.tap("#best")
        expect(page.locator("#gold")).to_contain_text("3G /")
        page.select_option("select", "1")
        for i in [1, 2, 3, 6, 8]:
            page.locator("#grid button").nth(i).tap()
        page.tap("#run")
        expect(page.locator("dialog")).to_contain_text("図書館")
        page.reload()
        expect(page.locator("#rank")).to_have_text("★ 6/30")
        expect(page.locator("#plots button").nth(0)).to_contain_text("図書館")
        browser.close()


if __name__ == "__main__":
    verify(sys.argv[1])

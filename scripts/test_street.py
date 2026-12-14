"""Street View smoke test against a running site. No Google request leaves the browser."""
import os
import sys
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright


def verify(page, action, lang):
    with page.expect_popup() as popup:
        action()
    tab = popup.value
    parsed = urlparse(tab.url)
    params = parse_qs(parsed.query)
    assert parsed.hostname == 'www.google.com' and parsed.path == '/maps/@'
    assert params['api'] == ['1'] and params['map_action'] == ['pano']
    assert params['hl'] == [lang]
    lat, lng = map(float, params['viewpoint'][0].split(','))
    assert 42.78 < lat < 42.92 and -2.76 < lng < -2.58
    tab.close()
    assert page.locator('#streetHelp').is_hidden()
    return lng


def run(browser, base):
    context = browser.new_context()
    context.route('https://www.google.com/**', lambda r: r.fulfill(body='test'))
    page = context.new_page()
    for width, height, lang in [(390,840,'eu'), (1280,790,'es'), (320,680,'es'), (800,390,'eu')]:
        page.set_viewport_size(dict(width=width, height=height))
        page.goto(f'{base}/atlas-02?compare=1&lang={lang}', wait_until='domcontentloaded')
        page.wait_for_selector('#explore select', state='attached')
        street = page.locator('#street')
        street.click()
        page.keyboard.press('Escape')
        assert page.locator('#streetHelp').is_hidden()
        coordinates = []
        for x in (.31, .68):
            street.click()
            assert page.locator('#streetHelp').is_visible()
            coordinates.append(verify(page, lambda: page.mouse.click(width*x,height*.42), lang))
        assert coordinates[0] < coordinates[1]
    page.goto(f'{base}/?lang=es', wait_until='domcontentloaded')
    page.locator('#openStreet').click()
    page.wait_for_selector('#streetHelp')
    verify(page, page.locator('#streetCenter').click, 'es')
    context.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        run(pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH")), sys.argv[1].rstrip('/'))

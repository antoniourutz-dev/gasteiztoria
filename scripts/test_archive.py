"""Public archive, history, sharing and mobile layout smoke tests."""
import os
import sys
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect


def archive(page, base, width):
    page.goto(base + '/?lang=es', wait_until='domcontentloaded')
    expect(page.locator('#coverTitle')).to_contain_text('Vitoria-Gasteiz')
    page.locator('#nextSlide').click()
    expect(page.locator('#coverInfo')).to_contain_text('1963')
    page.locator('#coverInfo').click()
    expect(page.locator('#shotTitle')).to_contain_text('mercado')
    page.locator('#shotDetail .saveItem').click()
    page.keyboard.press('Escape')
    expect(page.locator('#lightbox')).not_to_be_visible()
    page.locator('#openSearch').click()
    page.locator('#query').fill('katedral zaharra')
    expect(page.locator('#results a[href*="place=catedral-vieja"]').first).to_be_visible()
    page.locator('#query').fill('virgen blanca')
    page.locator('#results a[href="#argazkia/virgen-blanca"]').click()
    expect(page.locator('#shotTitle')).to_contain_text('1920')
    page.locator('#shotImage').click()
    expect(page.locator('#shotImage')).to_have_attribute('aria-expanded', 'true')
    page.locator('#lightbox [data-dismiss]').click()
    expect(page.locator('#finder')).not_to_be_visible()
    page.locator('.portals [href="#istorioak"]').click()
    page.locator('#storyCards a').first.click()
    page.locator('.kTop .saveItem').click()
    page.locator('.kLang').click()
    expect(page.locator('html')).to_have_attribute('lang','eu')
    expect(page.locator('.kTop .saveItem')).to_have_attribute('aria-pressed','true')
    page.keyboard.press('Escape')
    expect(page.locator('#kReader')).not_to_be_visible()
    page.locator('#shelf').click()
    expect(page.locator('#savedGrid .tile')).to_have_count(2)
    page.reload(wait_until='domcontentloaded')
    expect(page.locator('#savedGrid .tile')).to_have_count(2)
    page.locator('#savedGrid .saveItem').first.click()
    expect(page.locator('#savedGrid .tile')).to_have_count(1)
    if width <= 980:
        page.locator('#menuToggle').click()
    page.locator('#navigation a[href="#argazkiak"]').click()
    expect(page.locator('#photoGrid .tile')).to_have_count(12)
    page.locator('#morePhotos').click()
    expect(page.locator('#photoGrid .tile')).to_have_count(24)
    page.locator('#photoZone').select_option('olarizu')
    expect(page.locator('#photoGrid .tile')).to_have_count(2)
    page.locator('#photoSort').select_option('old')
    page.locator('#photoGrid a').first.click()
    expect(page.locator('#frameCount')).to_contain_text('1 / 2')
    page.locator('#nextPhoto').click()
    expect(page.locator('#frameCount')).to_contain_text('2 / 2')
    page.locator('#lightbox [data-dismiss]').click()
    expect(page.locator('#photoZone')).to_have_value('olarizu')
    page.locator('#clearPhotos').click()
    page.locator('#photoTerm').fill('qzwx')
    expect(page.locator('#photoGrid .tile')).to_have_count(0)
    page.goto(base + '/istorioak/dato-es.html', wait_until='domcontentloaded')
    page.locator('.crumb .saveItem').click()
    page.locator('#tabs button').last.click()
    page.locator('header a[lang="eu"]').click()
    expect(page.locator('.crumb .saveItem')).to_have_attribute('aria-pressed','true')
    expect(page.locator('#tabs button').last).to_have_attribute('aria-pressed','true')
    page.goto(base + '/?lang=es&dia=dato19#egunez', wait_until='domcontentloaded')
    expect(page.locator('.egBar select')).to_have_value('dato19')
    page.locator('.egBar button').last.click()
    expect(page.locator('.egBar select')).not_to_have_value('dato19')
    page.locator('.brand').click()
    expect(page.locator('#hasiera')).to_be_visible()
    for target in ['hasiera','argazkiak','istorioak','egunez','koadernoak','gordeak']:
        page.evaluate('s=>location.hash=s',target)
        expect(page.locator('#'+target)).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (target,width)


def atlas(page,base,width):
    # Make the failure path deterministic. The archive must work while the
    # optional high-resolution service and the supplementary catalog are down.
    def unavailable(route):
        route.fulfill(status=503, headers={'access-control-allow-origin': '*'})
    page.route('https://www.geo.euskadi.eus/**', unavailable)
    page.route('https://*.supabase.co/**', unavailable)
    page.goto(base+'/atlas-02?compare=1&lang=es',wait_until='domcontentloaded')
    page.wait_for_selector('#explore select',state='attached')
    page.wait_for_function('map.readyForAtlas && other.readyForAtlas')
    expect(page.locator('#issue')).not_to_be_visible()
    page.locator('#left').select_option('1958')
    page.locator('#right').select_option('1989')
    page.locator('#grip').press('ArrowRight')
    expect(page.locator('#grip')).to_have_attribute('aria-valuenow','55')
    expect(page.locator('#yearLabels')).to_have_text('19581989')
    page.locator('#layers').click()
    expect(page.locator('#explore')).to_be_visible()
    page.locator('#marks').check()
    page.locator('#shut').click()
    page.wait_for_function('map.queryRenderedFeatures({layers:["counts"]}).length>0')
    page.locator('#copyMap').click()
    expect(page.locator('#copyStatus')).to_be_visible()
    page.locator('#language').click()
    page.wait_for_selector('#explore select',state='attached')
    q = parse_qs(urlparse(page.url).query)
    assert (q['lang'], q['left'], q['right'], q['split']) == (['eu'],['1958'],['1989'],['55']), q
    expect(page.locator('#grip')).to_have_attribute('aria-valuenow','55')
    page.locator('#hide').click()
    expect(page.locator('#find')).not_to_be_visible()
    page.locator('#restore').click()
    page.locator('#single').click()
    expect(page.locator('#before')).not_to_be_visible()
    page.locator('#placeQuery').fill('catedral vieja')
    page.locator('#placeResults button').first.click()
    expect(page.locator('#info h2').first).to_be_visible()
    page.wait_for_function('!map.isMoving() && map.getZoom()>15')
    expect(page.locator('#sourceNote')).to_contain_text('Tokiko kopia')
    assert page.evaluate('!!map.getSource("base") && !!map.cells.size')
    page.locator('#info header button').last.click()
    expect(page.locator('#info')).not_to_be_visible()
    page.locator('#find a').click()
    expect(page.locator('#coverTitle')).to_contain_text('Gasteiz')


def run(pw, engine, base):
    options = {}
    if engine == 'chromium':
        options['args'] = ['--enable-unsafe-swiftshader']
        if os.getenv('CHROMIUM_PATH'):
            options['executable_path'] = os.environ['CHROMIUM_PATH']
    browser = getattr(pw,engine).launch(**options)
    for width,height in [(390,844),(1366,800),(320,680)]:
        page = browser.new_page(viewport=dict(width=width,height=height), is_mobile=width<760, has_touch=width<760)
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        try:
            archive(page,base,width)
            print(engine,width,'archive OK',flush=True)
            atlas(page,base,width)
            print(engine,width,'atlas OK',flush=True)
            assert not errors, errors
        finally:
            if errors: print(engine,width,errors)
            page.close()
    browser.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in sys.argv[2:] or ['chromium','webkit']:
            run(pw,engine,sys.argv[1].rstrip('/'))

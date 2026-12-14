"""Public archive, history, sharing and mobile layout smoke tests."""
import os
import sys
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect


def snapshot(page, name):
    """Optional screenshots for visual regression review in a local test run."""
    output = os.getenv('ARCHIVE_SNAPSHOTS')
    if output:
        os.makedirs(output, exist_ok=True)
        page.evaluate('document.fonts.ready')
        page.wait_for_function('''() => Array.from(document.images)
            .filter(i => i.checkVisibility() && i.getBoundingClientRect().top < innerHeight &&
                          i.getBoundingClientRect().bottom > 0)
            .every(i => i.complete && i.naturalWidth)''', timeout=5000)
        page.screenshot(path=os.path.join(output, f"{name}-{page.viewport_size['width']}.png"),
                        animations='disabled')


def discoveries(page, base):
    page.goto(base + '/?lang=es', wait_until='domcontentloaded')
    expect(page.locator('#coverDots button')).to_have_count(5)
    expect(page.locator('#coverCaption')).to_contain_text('1920')
    page.locator('.panorama').evaluate("image => image.decode()")
    snapshot(page, 'portada')
    expect(page.locator('#walkList a')).to_have_count(4)
    for i, walk in enumerate(['muinoa','trena','arratsaldea','azoka']):
        params = parse_qs(urlparse(page.locator('#walkList a').nth(i).get_attribute('href')).query)
        assert params['walk'] == [walk] and params['place'][0]

    page.locator('#coverInfo').click()
    expect(page.locator('.related a[href="#kaleak/vg-virgen-blanca"]')).to_be_visible()
    expect(page.locator('.neighbors button').first).to_be_visible()
    snapshot(page, 'postal')
    page.locator('.related a[href="#kaleak/vg-virgen-blanca"]').click()
    expect(page.locator('#kTitle')).to_contain_text('104')
    page.locator('.kLang').click()
    page.keyboard.press('Escape')
    expect(page.locator('#kReader')).not_to_be_visible()
    expect(page.locator('html')).to_have_attribute('lang','eu')
    expect(page.locator('#shotTitle')).to_contain_text('Zuriaren')
    page.keyboard.press('Escape')
    expect(page.locator('#lightbox')).not_to_be_visible()
    page.locator('[data-lang=es]').click()
    page.locator('#coverInfo').press('ArrowRight')
    expect(page.locator('#postYear')).to_have_text('1963')
    page.locator('[data-lang=eu]').click()
    expect(page.locator('#coverCaption')).to_contain_text('Hornidura')
    snapshot(page, 'hasiera')
    page.locator('.coverLinks a[href="#lehen"]').click()
    for i, year in enumerate(['1888', '1932', '1958']):
        page.locator('#tripStops button').nth(i).click()
        expect(page.locator('#thenLabel')).to_have_text(year)
        page.locator('#reveal').press('ArrowRight')
        href = page.locator('#tripMap').get_attribute('href')
        params = parse_qs(urlparse(href).query)
        assert [params[k][0] for k in ['left','right','split','lang']] == [year,'2025','51','eu']
        assert len(params['v'][0].split(',')) == 5
        for selector in ('#historic','#modern'):
            page.locator(selector).evaluate("img => img.decode()")
        if not i:
            snapshot(page, 'compare')
    page.locator('[data-lang=es]').click()
    expect(page.locator('#tripHeading')).to_contain_text('tren')
    expect(page.locator('#reveal')).to_have_value('51')
    page.locator('footer a[href="#ibilaldiak"]').click()
    snapshot(page,'walks')
    page.locator('.portals [href="#argazkiak"]').click()
    page.locator('#eras button').last.click()
    expect(page.locator('#photoGrid a[href="#argazkia/virgen-blanca"]')).to_have_count(0)
    expect(page.locator('#photoGrid a[href="#argazkia/otazu-vista-pueblo-1978"]')).to_be_visible()
    snapshot(page, 'photos')
    page.locator('#clearPhotos').click()
    expect(page.locator('#eras button').first).to_have_attribute('aria-pressed','true')
    page.goto(base+'/?lang=es#istorioak', wait_until='domcontentloaded')
    expect(page.locator('#storyCards a').first).to_be_visible()
    snapshot(page, 'stories')
    page.locator('#storyCards .saveItem').first.click()
    expect(page.locator('#storyCards .saveItem').first).to_have_attribute('aria-pressed','true')
    page.locator('#storyCards .saveItem').first.click()
    page.locator('#moreStories').click()
    expect(page.locator('#storyCards a')).to_have_count(16)
    page.locator('#openSearch').click()
    page.locator('#query').fill('Dato')
    page.locator('#searchKinds button', has_text='Prensa').click()
    expect(page.locator('#results a[href*="dia=dato19"]')).to_be_visible()
    page.locator('#searchKinds button', has_text='Fotos').click()
    expect(page.locator('#results a[href="#argazkia/dato-1911"]')).to_be_visible()
    expect(page.locator('#results a[href*="istorioak/"]')).to_have_count(0)
    snapshot(page, 'search')
    page.keyboard.press('Escape')
    page.goto(base+'/?lang=es&dia=dato19#egunez', wait_until='domcontentloaded')
    expect(page.locator('#egunez h2')).to_be_visible()
    snapshot(page,'newspaper')


def collections(page, base, width):
    """Check links shared by the archive, notebooks, saved shelf and readers."""
    page.goto(base + '/?lang=es#argazkia/virgen-blanca', wait_until='domcontentloaded')
    expect(page.locator('#shotTitle')).to_contain_text('1920')
    page.locator('#shotDetail .saveItem').click()
    page.goto(base + '/?lang=es#gordeak')
    expect(page.locator('#lightbox')).not_to_be_visible()
    expect(page.locator('#savedGrid a')).to_be_visible()
    # These three street stories were missing in the main anthology.
    for story in ['pilota','geltokia','autobusa']:
        page.goto(base+'/?lang=es#kaleak/'+story)
        expect(page.locator('#kTitle')).to_be_visible()
        page.locator('.kTop .saveItem').click()
        page.go_back()
        expect(page.locator('#savedGrid a[href="#kaleak/'+story+'"]')).to_be_visible()
    page.locator('#savedFilters button').nth(1).click()
    expect(page.locator('#savedGrid .tile')).to_have_count(3)
    snapshot(page,'shelf')
    page.locator('#savedFilters button').last.click()
    expect(page.locator('#savedGrid .tile')).to_have_count(1)
    page.locator('#savedFilters button').first.click()
    for _ in range(4):
        page.locator('#savedGrid button').first.click()
    expect(page.locator('.shelfEmpty')).to_be_visible()
    if width<=980:
        page.locator('#menuToggle').click()
        expect(page.locator('#navigation')).to_be_in_viewport()
    page.locator('#navigation a[href="#koadernoak"]').click()
    expect(page.locator('#chaptersList img')).to_have_count(4)
    snapshot(page,'notebooks')
    page.locator('#chaptersList a').first.click()
    expect(page.locator('#atlasa')).to_be_visible()
    expect(page.locator('#guideBar')).to_be_in_viewport()
    page.locator('#stopButtons button').last.click()
    expect(page.locator('#stepCounter')).to_contain_text('3')
    page.locator('#stopImage').click()
    expect(page.locator('.scan')).to_be_visible()
    page.keyboard.press('Escape')
    for section in ['jauziak','historia','industria']:
        page.locator('#guideNext a').click()
        expect(page.locator('#'+section)).to_be_visible()
        expect(page.locator('#guideBar')).to_be_in_viewport()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    expect(page.locator('#industryPanel')).to_be_visible()
    snapshot(page,'industry')
    for i in range(3):
        page.locator('#industryPlaces button').nth(i).click()
        for j, year in enumerate(['1977-78','1984-85']):
            page.locator('#industryYears button').nth(j).click()
            page.wait_for_function("""() => [...document.querySelectorAll('.aerialLayer img')]
              .every(i=>i.complete && i.naturalWidth)""")
            page.locator('#industryReveal').press('ArrowRight')
            url = page.locator('#industryMap').get_attribute('href')
            params = parse_qs(urlparse(url).query)
            assert params['left']==['1958'] and params['right']==[year]
            assert params['split']==[str(51+j)]
    page.locator('[data-lang=eu]').click()
    expect(page.locator('#industryTitle')).to_contain_text('Michelin')
    expect(page.locator('#industryReveal')).to_have_value('52')
    page.locator('[data-lang=es]').click()
    page.locator('#openSearch').click()
    page.locator('#query').fill('cuadernos')
    expect(page.locator('#results a[href="#industria"]')).to_be_visible()
    page.locator('#query').fill('paseos')
    expect(page.locator('#results a[href*="walk="]')).to_have_count(4)
    page.keyboard.press('Escape')
    page.goto(base+'/?lang=es&dia=dato19#egunez')
    page.locator('#egunez figure a').click()
    page.locator('.scanBar button').first.click()
    expect(page.locator('.scanPane')).to_have_class('scanPane magnified')
    page.keyboard.press('Escape')
    expect(page.locator('.egBar select')).to_have_value('dato19')
    page.goto(base+'/istorioak/dato-es.html')
    page.locator('.album .scanLink').first.click()
    expect(page.locator('.scanPane img')).to_be_visible()
    page.keyboard.press('Escape')
    if width <= 1050:
        page.locator('.readingToggle').click()
    page.locator('#readingNav a[href*="#istorioak"]').click()
    expect(page.locator('#hundred')).to_be_visible()
    page.locator('#storyFilter').fill('zzzyyyxxx')
    expect(page.locator('#noStories')).to_be_visible()
    page.locator('#clearStories').click()
    expect(page.locator('#storyCards .tile')).to_have_count(8)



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
    expect(page.locator('figure').first.locator('.openPrint')).to_have_attribute('href','../?lang=es#argazkia/dato-1911')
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
    snapshot(page,'atlas')
    page.locator('#left').select_option('1958')
    page.locator('#right').select_option('1989')
    page.locator('#grip').press('ArrowRight')
    expect(page.locator('#grip')).to_have_attribute('aria-valuenow','55')
    expect(page.locator('#yearLabels')).to_have_text('19581989')
    page.locator('#layers').click()
    expect(page.locator('#explore')).to_be_visible()
    expect(page.locator('#mapTrips a')).to_have_count(4)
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
    page.goto(base+'/atlas-02?lang=es&layer=photos&place=foto%2Fvirgen-blanca', wait_until='domcontentloaded')
    # Complete the flight and the simulated HD failure before leaving the map.
    expect(page.locator('#sourceNote')).to_contain_text('copia local')
    page.wait_for_function('!map.isMoving() && map.getZoom()>15 && !map.getSource("live")')
    page.locator('#info .saveItem').click()
    expect(page.locator('#info .saveItem')).to_have_attribute('aria-pressed','true')
    page.locator('#info .photoActions a').click()
    expect(page.locator('#shotDetail .saveItem')).to_have_attribute('aria-pressed','true')
    page.go_back(wait_until='domcontentloaded')
    # Chromium can restore unrelated anonymous select fields on history traversal.
    page.wait_for_function('map.readyForAtlas && !map.isMoving() && map.getZoom()>15')
    expect(page.locator('#right')).to_have_value('2025')
    assert page.evaluate('map.year') == '2025'
    expect(page.locator('#sourceNote')).to_contain_text('copia local')
    page.wait_for_function('!map.isMoving() && map.getZoom()>15 && !map.getSource("live")')
    page.locator('#find a').click()
    expect(page.locator('#coverTitle')).to_contain_text('Gasteiz')
    page.locator('#walkList a').first.click()
    expect(page.locator('#info .walk b')).to_contain_text('1/5')
    page.wait_for_function('map.readyForAtlas && !map.isMoving() && map.loaded()')
    pin = page.locator('.walkPin[aria-current="step"]').bounding_box()
    info = page.locator('#info').bounding_box()
    assert pin and (pin['y']+pin['height'] < info['y'] or pin['x']+pin['width'] < info['x'])
    expect(page.locator('.walkProgress button')).to_have_count(5)
    snapshot(page, 'walk-stop')
    page.locator('#info .walk button').last.click()
    expect(page.locator('#info .walk b')).to_contain_text('2/5')
    page.wait_for_function('map.readyForAtlas && !map.isMoving() && !map.getSource("live")')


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
            collections(page,base,width)
            print(engine,width,"collections OK",flush=True)
            discoveries(page,base)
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

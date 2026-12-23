"""Public read-only UI regression. Pass a URL or serve site-output locally."""
import contextlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import expect, sync_playwright


class CleanHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path=='/' and parse_qs(urlsplit(self.path).query).get('lang')==['es']:
            self.path='/inicio-es.html'
        if Path(path).suffix == '' and path != '/' and (Path(self.directory)/(path.strip('/')+'.html')).is_file():
            self.path = path+'.html'
        return super().send_head()

    def log_message(self, *_):
        pass


@contextlib.contextmanager
def site():
    if len(sys.argv)>1:
        yield sys.argv[1].rstrip('/')
    else:
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(CleanHandler,directory='site-output')) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try: yield f'http://127.0.0.1:{server.server_port}'
            finally: server.shutdown()


ROUTE={'es':'/es/vitoria-en-10-minutos','eu':'/eu/gasteiz-10-minutuan'}
RECORD={'es':'/es/fichas','eu':'/eu/fitxak'}
WALK={'es':'/es/paseos/muinoa','eu':'/eu/ibilaldiak/muinoa'}
STOPS=['santa-maria','palacios','arquillos','florida-tren','zaramaga-salburua']
QUERY={'es':'Nevera Olave','eu':'Olabe elur-zuloa'}


def activate(el, touch):
    (el.tap if touch else lambda:el.press('Enter'))()


def check_search(page,base,lang,touch):
    page.goto(base+'/?lang='+lang,wait_until='domcontentloaded')
    from test_archive import snapshot
    snapshot(page,'inicio-'+lang)
    for selector in ('#place-lookup','.oleada-cta'):
        box=page.locator(selector).bounding_box()
        assert box and box['y']+box['height']<=page.viewport_size['height'],box
    page.locator('#place-lookup').fill(QUERY[lang])
    activate(page.locator('#buscar-ficha button'),touch)
    first=page.locator('#place-hits li a').first
    expect(first).to_have_attribute('href',RECORD[lang]+'/nevera-olave')
    activate(first,touch)
    expect(page.locator('article h1')).to_contain_text(QUERY[lang])
    expect(page.locator('article h2').filter(has_text='Fuentes' if lang=='es' else 'Iturriak')).to_be_visible()


def check_visit(page,base,lang,touch):
    path=ROUTE[lang]
    other='eu' if lang=='es' else 'es'
    seen=[]
    page.on('request',lambda r:seen.append(urlsplit(r.url).path))
    page.goto(base+'/?lang='+lang,wait_until='domcontentloaded')
    activate(page.locator('.oleada-cta'),touch)
    for i,stop in enumerate(STOPS):
        expect(page.locator('#'+stop)).to_be_visible()
        assert urlsplit(page.url).fragment==stop
        if i==2:
            page.reload(wait_until='domcontentloaded')
            expect(page.locator('#'+stop)).to_be_visible()
            activate(page.locator('.switch'),touch)
            expect(page.locator('#'+stop)).to_be_visible()
            assert urlsplit(page.url).path==ROUTE[other]
        if i==3:
            notebook=page.locator('#'+stop+' .visit-related a')
            expect(notebook).to_have_attribute('href','/es/cuadernos/01' if other=='es' else '/eu/koadernoak/01')
            detail=page.context.new_page()
            try:
                detail.goto(base+(notebook.get_attribute('href') or ''),wait_until='domcontentloaded')
                expect(detail.locator('article h1')).to_have_text('De La Florida a la estación' if other=='es' else 'Floridatik geltokira')
            finally:
                detail.close()
        if i<4: activate(page.locator('#'+stop+' .stop-controls .visit-next'),touch)
    expect(page.locator('#'+STOPS[-1]+' .stop-controls .visit-next')).to_have_attribute('href','/?lang='+other+'#buscar-ficha')
    assert '/atlas-02' not in seen and not any('maplibre' in p for p in seen)
    page.goto(base+path,wait_until='domcontentloaded')
    expect(page.locator('[data-continue]')).to_have_attribute('href','#'+STOPS[-1])


def check_resume_home(page,base,lang,touch):
    home=base+'/?lang='+lang
    entry=page.locator('[data-visit-entry]')
    restart=page.locator('[data-visit-restart]')
    start={'es':'Empezar la visita digital','eu':'Hasi bisita digitala'}
    resume={'es':'Continuar la visita digital','eu':'Jarraitu bisita digitalarekin'}
    page.goto(home,wait_until='domcontentloaded')
    expect(entry).to_contain_text(start[lang])
    expect(restart).to_be_hidden()
    activate(entry,touch)
    expect(page.locator('#santa-maria')).to_be_visible()
    activate(page.locator('#santa-maria .stop-controls .visit-next'),touch)
    expect(page.locator('#palacios h2')).to_be_focused()
    activate(page.locator('#palacios .stop-controls .visit-next'),touch)
    expect(page.locator('#arquillos')).to_be_visible()
    activate(page.locator('.record-bar .wordmark'),touch)
    expect(entry).to_contain_text(resume[lang])
    expect(restart).to_be_visible()
    assert urlsplit(entry.get_attribute('href')).fragment=='arquillos'
    activate(entry,touch)
    expect(page.locator('#arquillos')).to_be_visible()
    activate(page.locator('.record-bar .wordmark'),touch)
    activate(restart,touch)
    expect(page.locator('#santa-maria')).to_be_visible()
    page.goto(base+ROUTE[lang]+'#florida-tren',wait_until='domcontentloaded')
    expect(page.locator('#florida-tren')).to_be_visible()
    page.goto(home,wait_until='domcontentloaded')
    assert urlsplit(entry.get_attribute('href')).fragment=='florida-tren'


def check_return(page,base,lang,touch):
    other='eu' if lang=='es' else 'es'
    page.goto(base+'/?lang='+lang+'#ibilaldiak',wait_until='domcontentloaded')
    activate(page.locator('#walkList a').first,touch)
    page.wait_for_url(base+WALK[lang])
    stop=page.locator('li[id^=parada-] a[href*="casa-cordon"]').first
    value=stop.get_attribute('href').split('parada=')[1]
    activate(stop,touch)
    back=page.locator('article .return').first
    expect(back).to_have_attribute('href',base+WALK[lang]+'#'+value)
    activate(back,touch)
    page.wait_for_url(base+WALK[lang]+'#'+value)
    page.goto(base+ROUTE[lang]+'#palacios',wait_until='domcontentloaded')
    activate(page.locator('#palacios a[href*="casa-cordon"]').first,touch)
    expect(back).to_have_attribute('href',base+ROUTE[lang]+'#palacios')
    activate(page.locator('.switch'),touch)
    expect(back).to_have_attribute('href',base+ROUTE[other]+'#palacios')
    activate(back,touch)
    expect(page.locator('#palacios')).to_be_visible()
    page.goto(base+RECORD[lang]+'/casa-cordon?recorrido=gasteiz10&parada=arquillos',wait_until='networkidle')
    expect(back).to_have_attribute('href',RECORD[lang])


def check_front(page,base,lang,touch):
    from test_archive import snapshot
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    url=base+'/?lang='+lang
    page.goto(url+'#hasiera',wait_until='domcontentloaded')
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(lang,page.url)
    fits()
    expect(page.locator('#todayHeading')).to_be_visible()
    expect(page.locator('#erronka .choices button')).to_have_count(3)
    expect(page.locator('#archivo-entradas')).to_be_hidden()
    page.locator('#place-lookup').fill('Nevera Olabe')
    page.locator('#place-lookup').press('Enter')
    expect(page.locator('#place-hits li strong')).to_have_count(2)
    expect(page.locator('#place-hits a').first).to_have_attribute('href',RECORD[lang]+'/nevera-olave')
    page.locator('#place-lookup').press('Escape')
    expect(page.locator('#place-results')).to_be_hidden()
    page.locator('#place-lookup').fill('xyzzyqq')
    page.locator('#place-lookup').press('Enter')
    expect(page.locator('#place-status')).to_contain_text('No hay' if lang=='es' else 'Ez dago')
    other='eu' if lang=='es' else 'es'
    page.locator('[data-lang='+other+']').click()
    expect(page.locator('#place-lookup')).to_have_value('xyzzyqq')
    expect(page.locator('#place-index')).to_have_attribute('href',RECORD[other])
    expect(page.locator('#coverTitle')).to_contain_text('Vitoria-Gasteiz' if other=='es' else 'kalez kale')
    page.locator('[data-lang='+lang+']').click()
    page.locator('#place-lookup').press('Escape')
    page.locator('#coverInfo').press('Enter')
    expect(page.locator('#shotDetail a[href*="photo.araba.eus"]').first).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#lightbox')).not_to_be_visible()
    page.locator('#gaur').scroll_into_view_if_needed()
    snapshot(page,'hoy-'+lang)
    page.locator('#compareModes [data-split="100"]').click()
    expect(page.locator('#reveal')).to_have_value('100')
    page.locator('#compareModes [data-split="0"]').click()
    expect(page.locator('#reveal')).to_have_value('0')
    page.locator('.pathway[href="#archivo-entradas"]').click()
    expect(page.locator('#archivo-entradas')).to_be_visible()
    expect(page.locator('.collections-list a[href="#gordeak"]')).to_be_visible()
    links=page.locator('.collections-list a').evaluate_all('(links)=>links.map(a=>a.href)')
    assert len(set(links))==len(links)
    fits()
    snapshot(page,'archivo-'+lang)
    page.locator('.brand').click()
    page.locator('.broadcast a').click()
    expect(page.locator('#episode-list li')).to_have_count(30)
    page.locator('#episode-query').fill('montehermoso')
    expect(page.locator('#episode-list a')).to_have_count(1)
    page.locator('#episode-list a').click()
    expect(page.locator('#episode-feature h3')).to_have_text('Montehermoso')
    expect(page.locator('#episode-feature details,.script-chapter')).to_have_count(0)
    fits()
    snapshot(page,'episodio-'+lang)
    page.locator('[data-lang='+other+']').click()
    expect(page.locator('#episode-feature details,.script-chapter')).to_have_count(0)
    page.locator('.place-from-episode').click()
    expect(page.locator('.story-audio button[data-episode="14"]')).to_be_visible()
    fits()
    page.goto(url+'#podcast/15')
    expect(page.locator('#episode-feature h3')).to_contain_text('capítulo 1' if lang=='es' else '1. atala')
    fits()
    snapshot(page,'serie-'+lang)
    page.locator('#openSearch').click()
    page.locator('#query').fill('Montehermoso')
    expect(page.locator('#results a[href*="#podcast/14"]')).to_be_visible()
    page.keyboard.press('Escape')
    assert not errors,errors


def sample_audio(page,fail_once=False):
    # Only for a locally supplied test audio sample. Never commit private audio or signed URLs.
    sample=Path(os.environ['TEST_AUDIO']).read_bytes()
    signed=[]
    def stub(route):
        req=route.request
        headers={'access-control-allow-origin':'*','access-control-allow-headers':'apikey,content-type'}
        if req.method=='OPTIONS':
            return route.fulfill(status=204,headers=headers)
        if req.method=='POST':
            signed.append(req.url)
            if fail_once and len(signed)==1:
                return route.fulfill(status=503,headers=headers)
            return route.fulfill(json={'signedURL':urlsplit(req.url).path.split('/storage/v1')[1]+'?test'},headers=headers)
        route.fulfill(status=200,body=sample,content_type='audio/mpeg',headers=headers)
    page.route('https://*.supabase.co/**',stub)
    return signed


def check_player(page,base):
    from test_archive import snapshot
    signed=sample_audio(page,fail_once=True)
    page.goto(base+'/?lang=es#hasiera')
    assert not signed
    page.locator('#featured-play').click()
    expect(page.locator('.sound-status')).to_contain_text('No se pudo')
    play=page.locator('.sound-bar .play-round')
    play.click()
    expect(play).to_have_attribute('aria-label','Pausar · El pozo de la Virgen Blanca')
    expect(page.locator('.sound-time')).not_to_contain_text('0:00 /')
    page.locator('.sound-bar select').select_option('1.5')
    page.locator('.sound-name').click()
    expect(page.locator('#episode-feature h3')).to_contain_text('Virgen Blanca')
    expect(play).to_have_attribute('aria-label','Pausar · El pozo de la Virgen Blanca')
    snapshot(page,'reproductor')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    # Navigate across real HTML documents without re-signing or restarting.
    page.evaluate('window.startedAt=gtAudio.audio.currentTime')
    page.locator('.place-from-episode').click()
    frame=page.frame_locator('#listening-view')
    expect(frame.locator('article h1')).to_contain_text('Virgen Blanca')
    expect(frame.locator('.story-audio button')).to_contain_text('Pausar')
    expect(frame.locator('.sound-player')).to_have_count(0)
    page.wait_for_function('gtAudio.audio.currentTime>startedAt && !gtAudio.audio.paused')
    assert '/es/fichas/virgen-blanca' in page.url
    snapshot(page,'escucha-ficha')
    frame.locator('.story-audio button').click()
    expect(play).to_have_attribute('aria-label','Continuar · El pozo de la Virgen Blanca')
    frame.locator('.story-audio button').click()
    expect(play).to_have_attribute('aria-label','Pausar · El pozo de la Virgen Blanca')
    frame.locator('.wordmark').click()
    expect(frame.locator('.enter-world')).to_be_visible()
    expect(frame.locator('#featured-play')).to_have_attribute('aria-label','Pausar · El pozo de la Virgen Blanca')
    frame.locator('.enter-world').click()
    expect(frame.locator('#stage')).to_be_visible()
    assert page.evaluate('!gtAudio.audio.paused && gtAudio.audio.playbackRate===1.5')
    page.locator('.sound-name').click()
    expect(frame.locator('#episode-feature h3')).to_contain_text('Virgen Blanca')
    play.click()
    expect(play).to_have_attribute('aria-label','Continuar · El pozo de la Virgen Blanca')
    page.wait_for_function("location.hash==='#podcast/19'")
    page.reload()
    expect(page.locator('#episode-feature .episode-toggle')).to_contain_text('Continuar')
    assert len(signed)==2


def test():
    with site() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
        for lang in ROUTE:
            for width in (390,1366):
                for case in (check_front,check_search,check_visit,check_return,check_resume_home):
                    touch=width==390
                    with browser.new_context(viewport={'width':width,'height':844},has_touch=touch,is_mobile=touch,
                                             geolocation=None,service_workers='block') as context:
                        case(context.new_page(),base,lang,touch)
                        print('PASS',lang,width,case.__name__,flush=True)
            with browser.new_context(viewport={'width':320,'height':568},has_touch=True,is_mobile=True) as context:
                page=context.new_page()
                page.goto(base+'/?lang='+lang,wait_until='domcontentloaded')
                from test_archive import snapshot
                snapshot(page,'inicio-'+lang)
                y=page.locator('.oleada-cta').bounding_box()
                assert y and y['y']+y['height']<=568
                assert page.evaluate('document.documentElement.scrollWidth')<=320
                print('PASS',lang,320,'first CTA and no horizontal overflow',flush=True)
            with browser.new_context(java_script_enabled=False) as context:
                page=context.new_page()
                page.goto(base+'/?lang='+lang,wait_until='domcontentloaded')
                expect(page.locator('html')).to_have_attribute('lang',lang)
                expect(page.locator('#coverTitle')).to_contain_text('Vitoria-Gasteiz' if lang=='es' else 'kalez kale')
                expect(page.locator('meta[property="og:locale"]')).to_have_attribute('content',lang+'_ES')
                expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://gasteiztoria.vercel.app/?lang='+lang)
                page.goto(base+ROUTE[lang],wait_until='domcontentloaded')
                assert page.locator('[data-stop]').count()==5
                assert all(loc.is_visible() for loc in page.locator('[data-stop]').all())
                expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://gasteiztoria.vercel.app'+ROUTE[lang])
                for code, path in ROUTE.items():
                    expect(page.locator(f'link[rel=alternate][hreflang="{code}"]')).to_have_attribute('href','https://gasteiztoria.vercel.app'+path)
                expect(page.locator('meta[property="og:image"]')).to_have_attribute('content',f'https://gasteiztoria.vercel.app/visit-share-{lang}.png')
                print('PASS',lang,'static five stops, canonical and Open Graph',flush=True)
        if os.getenv('TEST_AUDIO'):
            for width in (320,1366):
                with browser.new_context(viewport={'width':width,'height':820},service_workers='block') as context:
                    check_player(context.new_page(),base)
                    print('PASS',width,'player, retry, pause and resume',flush=True)
        browser.close()


if __name__=='__main__':
    test()

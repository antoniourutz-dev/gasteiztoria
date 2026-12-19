"""Public read-only UI regression. Pass a URL or serve site-output locally."""
import contextlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright


class CleanHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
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
    start={'es':'Empezar el recorrido','eu':'Hasi ibilbidea'}
    resume={'es':'Continuar el recorrido','eu':'Jarraitu ibilbidearekin'}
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


def test():
    with site() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
        for lang in ROUTE:
            for width in (390,1366):
                for case in (check_search,check_visit,check_return,check_resume_home):
                    touch=width==390
                    with browser.new_context(viewport={'width':width,'height':844},has_touch=touch,is_mobile=touch,
                                             geolocation=None,service_workers='block') as context:
                        case(context.new_page(),base,lang,touch)
                        print('PASS',lang,width,case.__name__,flush=True)
            with browser.new_context(viewport={'width':320,'height':568},has_touch=True,is_mobile=True) as context:
                page=context.new_page()
                page.goto(base+'/?lang='+lang,wait_until='domcontentloaded')
                y=page.locator('.oleada-cta').bounding_box()
                assert y and y['y']+y['height']<=568
                assert page.evaluate('document.documentElement.scrollWidth')<=320
                print('PASS',lang,320,'first CTA and no horizontal overflow',flush=True)
            with browser.new_context(java_script_enabled=False) as context:
                page=context.new_page()
                page.goto(base+ROUTE[lang],wait_until='domcontentloaded')
                assert page.locator('[data-stop]').count()==5
                assert all(loc.is_visible() for loc in page.locator('[data-stop]').all())
                expect(page.locator('link[rel=canonical]')).to_have_attribute('href','https://gasteiztoria.vercel.app'+ROUTE[lang])
                for code, path in ROUTE.items():
                    expect(page.locator(f'link[rel=alternate][hreflang="{code}"]')).to_have_attribute('href','https://gasteiztoria.vercel.app'+path)
                expect(page.locator('meta[property="og:image"]')).to_have_attribute('content',f'https://gasteiztoria.vercel.app/visit-share-{lang}.png')
                print('PASS',lang,'static five stops, canonical and Open Graph',flush=True)
        browser.close()


if __name__=='__main__':
    test()

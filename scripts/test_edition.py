"""Integration with the complete built edition, including the street engine."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from test_oleada10 import site, sample_audio
from test_archive import snapshot


def metadata_only():
    root = Path('site-output')
    assert not list((root/'podcast').glob('*.json'))
    data, = (root/'3d-assets').glob('paseo-*/data')
    def read(name):
        return json.loads((data/f'{name}.json').read_text())
    episodes = read('episodes')
    assert len(episodes) == 30
    assert all(set(r)=={'id','title','duration','cues','available'} and r['cues'][0]==0 for r in episodes)
    for name in ('almendra','defensa'):
        route = read(name)
        assert all('guion' not in s for s in [route['presentacion'], *route['paradas']])
    assert all('text' not in s for tour in read('tours') for s in tour['stops'])
    assert all('/edition.css' in file.read_text() for file in root.rglob('*.html'))


def daily(page,base):
    urls=set()
    for day in (22,23):
        page.clock.set_fixed_time(datetime(2026,12,day,12,tzinfo=timezone.utc))
        page.goto(base+'/?lang=es')
        link=page.locator('#coverInfo')
        expect(link).to_have_attribute('data-day',f'2026-12-{day}')
        src=page.locator('.panorama').get_attribute('src')
        assert src.endswith(link.get_attribute('href').split('/')[-1]+'.webp')
        assert src not in urls
        urls.add(src)
        page.locator('[data-lang=eu]').click()
        expect(page.locator('.panorama')).to_have_attribute('src',src)
    page.locator('[data-lang=es]').click()
    page.locator('#place-lookup').fill('Adriano VI')
    entry=page.locator('.street-comparison a').first
    expect(entry).to_be_visible()
    snapshot(page,'buscar')
    entry.click()
    expect(page.locator('#esqCornerName')).to_contain_text('Adriano VI')


def sections(page,base):
    for name,route in [
        ('historias','/?lang=es#istorioak'),('leyenda','/es/historias/angel-santa-isabel'),
        ('modistas','/eu/istorioak/modistas-1917'),('teatro','/es/historias/luces-principal'),
        ('diario','/?lang=es#egunez'),('album','/istorioak/dato-es'),('indice','/es/fichas'),
        ('linea','/es/cronologia'),('documentos','/eu/dokumentuak'),('visita','/es/vitoria-en-10-minutos'),
        ('paseos','/?lang=eu#ibilaldiak'),('archivo','/?lang=es#archivo-entradas'),
        ('cuadernos','/?lang=es#koadernoak'),('fototeca','/?lang=es#argazkiak'),
        ('ficha','/eu/fitxak/virgen-blanca'),('esquina','/esquina?lang=es')]:
        page.goto(base+route,wait_until='domcontentloaded')
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(name,page.viewport_size)
        if name=='historias':
            expect(page.locator('#storyCards a[href="#kaleak/angel-santa-isabel"]')).to_be_visible()
        if name in ('modistas','teatro','leyenda'):
            expect(page.locator('article a[href*="vitoria-gasteiz.org"]').first).to_be_visible()
        if name in ('leyenda','visita','historias','album','cuadernos','linea','documentos'):
            snapshot(page,'edition-'+name)
        if name=='ficha' and page.viewport_size['width']<980:
            menu=page.locator('.edition-menu')
            menu.click()
            page.locator('#navigation details').first.locator('summary').click()
            expect(page.locator('#navigation a[href="/3d?lang=eu"]')).to_be_visible()
            page.keyboard.press('Escape')
            expect(menu).to_have_attribute('aria-expanded','false')


def discover(page,base):
    page.goto(base+'/?lang=es')
    page.locator('#place-lookup').fill('urketariak')
    expect(page.locator('.story-matches a').first).to_have_attribute('href','/es/historias/agua-a-domicilio')
    page.locator('#place-index').click()
    expect(page.locator('#find-query')).to_have_value('urketariak')
    expect(page.locator('.find-list li').first).to_contain_text('El agua llegaba en un carro')
    page.locator('.find-bar button').click()
    page.select_option('#find-kind','all')
    page.select_option('#find-area','Adurtza')
    page.check('#find-photo')
    expect(page.locator('.find-list img').first).to_be_visible()
    snapshot(page,'explore')
    page.locator('.switch').click()
    expect(page.locator('#find-area')).to_have_value('Adurtza')
    expect(page.locator('#find-photo')).to_be_checked()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.goto(base+'/eu/istorioak?topic=leyendas')
    expect(page.locator('a[href="/eu/istorioak/fantasma-villasuso"]').first).to_be_visible()
    page.locator('#find-query').fill('qxyzq')
    expect(page.locator('.find-count')).to_contain_text('Ez dago')
    page.goto(base+'/es/historias/castilla-bajo-el-agua')
    expect(page.locator('article .reading-plate img[src*="castilla-inundacion"]')).to_have_count(2)
    snapshot(page,'flood')
    page.goto(base+'/es/fichas/casa-juntas-hijosdalgo-elorriaga')
    expect(page.locator('article img[src="/archivo/59423.jpg"]')).to_be_visible()
    snapshot(page,'elorriaga')
    page.goto(base+'/?lang=eu#kaleak/vg-casa-juntas-hijosdalgo-elorriaga')
    expect(page.locator('#kReader img[src="/archivo/59423.jpg"]')).to_be_attached()
    page.goto(base+'/eu/istorioak/errekaleor-mundo-mejor')
    expect(page.locator('article img[src*="errekaleor"]')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


def collections(page,base):
    signed=sample_audio(page)
    page.goto(base+'/?lang=es#podcast/30')
    expect(page.locator('#episode-list li')).to_have_count(30)
    expect(page.locator('#episode-feature h3')).to_contain_text('Fournier')
    assert not signed
    expect(page.locator('#episode-list [data-episode]')).to_have_count(30)
    expect(page.locator('.sound-pending')).to_have_count(0)
    page.locator('#episode-topic').select_option('ciudad')
    page.locator('#episode-era').select_option('xix')
    expect(page.locator('#episode-list li')).to_have_count(3)
    page.locator('#episode-query').fill('zabalgunea')
    expect(page.locator('#episode-list [data-episode="18"]')).to_be_visible()
    page.locator('[data-lang=eu]').click()
    expect(page.locator('#episode-list li')).to_have_count(1)
    expect(page.locator('#episode-list')).to_contain_text('Zabalgunea eta Florida')
    expect(page.locator('#episode-topic')).to_have_value('ciudad')
    expect(page.locator('#episode-era')).to_have_value('xix')
    page.locator('#episode-query').fill('Fournier')
    expect(page.locator('#episode-list li')).to_have_count(0)
    expect(page.locator('#episode-summary')).to_contain_text('Ez dago')
    page.locator('#episode-reset').click()
    expect(page.locator('#episode-list li')).to_have_count(30)
    page.locator('[data-lang=es]').click()
    expect(page.locator('#episode-feature h3')).to_contain_text('Fournier')
    assert not signed
    page.locator('#episode-feature .episode-toggle').click()
    page.wait_for_function('gtAudio.id === 30 && !gtAudio.audio.paused')
    assert signed[-1].endswith('/episodes/30.mp3')
    page.locator('#podcast a[href="#relatos"]').click()
    expect(page.locator('#special-list .special-card')).to_have_count(2)
    expect(page.locator('#special-list [data-episode]')).to_have_count(0)
    for slug in ['santa-isabel','sacamantecas']:
        page.locator(f'#special-list [data-special="{slug}"]').click()
        page.wait_for_function('slug=>gtAudio.id === slug && !gtAudio.audio.paused',arg=slug)
        assert '/leyends/' in signed[-1] and signed[-1] not in signed[:-1]
        assert page.evaluate("JSON.parse(localStorage['gasteiz.relato.1']).id") == 30
    page.locator('[data-lang=eu]').click()
    expect(page.locator('#relatos h2')).to_have_text('Kontakizun bereziak')
    expect(page.locator('#special-list h3')).to_have_text(['Sacamantecas','Santa Isabel hilerria'])
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.locator('#relatos a[href="#podcast/21"]').click()
    page.locator('#episode-feature .episode-toggle').click()
    page.wait_for_function('gtAudio.id===21 && !gtAudio.audio.paused')
    assert 'episodes-21-' in signed[-1] and len(signed)==4
    page.locator('.sound-bar button').last.click()
    page.goto(base+'/?lang=eu#relatos/santa-isabel')
    expect(page.locator('#special-list h3').first).to_have_text('Santa Isabel hilerria')
    page.locator('#special-list .place-from-episode').first.click()
    expect(page.locator('.story-audio button[data-special="santa-isabel"]')).to_be_visible()
    page.goto(base+'/?lang=es#podcast/29')
    page.locator('#episode-feature .episode-toggle').click()
    page.wait_for_function('gtAudio.id===29 && !gtAudio.audio.paused')
    assert signed[-1].endswith('/episodes/29.mp3')
    page.locator('#openSearch').click()
    page.locator('#query').fill('Sacamantecas')
    for section in ('relatos/sacamantecas','podcast/21'):
        expect(page.locator(f'#results a[href*="#{section}"]')).to_be_visible()


def history(page,base):
    signed=sample_audio(page)
    page.goto(base+'/?lang=es#podcast/19')
    page.locator('.episode-toggle').click()
    page.wait_for_function('!gtAudio.audio.paused')
    page.locator('.place-from-episode').click()
    inner=page.frame_locator('#listening-view')
    expect(inner.locator('article h1')).to_contain_text('Virgen Blanca')
    page.go_back()
    expect(page.locator('#listening-view')).to_have_count(0)
    expect(page.locator('.episode-toggle')).to_contain_text('Pausar')
    page.go_forward()
    expect(inner.locator('.story-audio button')).to_contain_text('Pausar')
    inner.locator('a.atlas-btn').click()
    expect(inner.locator('#lab')).to_be_visible()
    page.wait_for_function("location.pathname==='/atlas-02'")
    page.go_back()
    expect(inner.locator('article h1')).to_contain_text('Virgen Blanca')
    page.wait_for_function("location.pathname==='/es/fichas/virgen-blanca'")
    assert len(signed)==1 and page.evaluate('!gtAudio.audio.paused')
    page.locator('.sound-bar button').last.click()
    expect(page.locator('.sound-player')).to_be_hidden()
    inner.locator('.story-audio button').click()
    expect(page.locator('.sound-player')).to_be_visible()


def tours(page,base):
    signed=sample_audio(page)
    page.add_init_script("""window.__clips=[];
        const AudioCtor=window.Audio;
        window.Audio=class extends AudioCtor {constructor(){super(); window.__clips.push(this)}};""")
    page.goto(base+'/?lang=es#podcast/21')
    page.locator('#episode-feature .episode-toggle').click()
    page.wait_for_function('!gtAudio.audio.paused')
    page.locator('#podcast .audio-nav a[href^="/3d"]').click()
    frame=page.frame_locator('#listening-view')
    expect(frame.locator('#almendra')).to_be_enabled(timeout=20000)
    assert len(signed)==1
    for route in ['almendra','defensa']:
        frame.locator('#'+route).click()
        expect(frame.locator('#miniExit')).to_be_visible(timeout=10000)
        page.wait_for_function("gtAudio.audio.paused && !gtAudio.id")
        page.wait_for_function("""route=>document.querySelector('#listening-view').contentWindow.__clips
            .some(a=>!a.paused && a.src.includes('/web-v1/'+route+'-'))""", arg=route)
        frame.locator('#miniExit').click()
        page.wait_for_function("""document.querySelector('#listening-view').contentWindow.__clips
            .every(a=>a.paused && !a.hasAttribute('src'))""")
    assert all('/almendra-' in path or '/defensa-' in path for path in signed[1:])
    assert page.evaluate("JSON.parse(localStorage['gasteiz.relato.1']).id === 21")


def world(page,base):
    signed=sample_audio(page)
    page.goto(base+'/?lang=es')
    page.locator('.enter-world').click()
    expect(page.locator('#walkBack')).to_be_visible(timeout=20000)
    snapshot(page,'edition-3d')
    page.locator('#walkBack').click()
    expect(page.locator('#walk')).to_be_visible(timeout=40000)
    page.keyboard.press('n')
    expect(page.locator('#listBooks button')).to_have_count(30,timeout=15000)
    page.locator('#bookTopic').select_option('vida')
    page.locator('#bookEra').select_option('actual')
    expect(page.locator('#listBooks button')).to_have_count(1)
    expect(page.locator('#listBooks [data-track="30"]')).to_be_visible()
    page.locator('#bookEra').select_option('')
    page.locator('[data-track="19"]').click()
    expect(page.locator('#lpTitle')).to_contain_text('Virgen Blanca',timeout=12000)
    assert page.evaluate('!gtAudio.audio.paused')
    page.locator('#wAir').click()
    expect(page.locator('.sound-player')).to_be_visible()
    page.locator('#brandLink').click()
    expect(page.frame_locator('#listening-view').locator('#coverTitle')).to_be_visible()
    assert len(signed)==1 and page.evaluate('!gtAudio.audio.paused')


if __name__=='__main__':
    metadata_only()
    with site() as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server','--enable-unsafe-swiftshader'])
        cases=[(discover,320),(discover,1366),(daily,390),(sections,320),(sections,1366)]
        if os.getenv('TEST_AUDIO'):
            cases.extend([(collections,320),(collections,1366),(history,390),(tours,1366),(world,1366)])
        for case,width in cases:
            if os.getenv('ONLY') and case.__name__!=os.getenv('ONLY'):continue
            with browser.new_context(viewport={'width':width,'height':845},service_workers='block') as context:
                page=context.new_page()
                page.set_default_timeout(10000)
                errors=[]
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.on('console',lambda m: print(m.text[:160]) if m.type=='error' else None)
                case(page,base)
                assert not errors,errors
                print('PASS',case.__name__,width,flush=True)

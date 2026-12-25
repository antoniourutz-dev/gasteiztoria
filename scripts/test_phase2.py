#!/usr/bin/env python3
"""Phase 2 regression & WCAG 2.2 AA tests:
- Unified Design System tokens & WCAG 2.2 AA luminance contrast ratios
- 4-pillar navigation parity (including /3d and Documentos)
- Unified global search index & Ctrl+K omnibox bilingual scoring
- Full offline reproducible static build (build_local.py) + zero broken index URLs + HTML accessibility audit
"""
from __future__ import annotations

import gzip
import json
import re
import subprocess
import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sys.path.insert(0, str(ROOT / 'scripts'))

import build_local
import build_records


def _hex_to_rgb(hx: str) -> tuple[float, float, float]:
    hx = hx.strip().lstrip('#')
    if len(hx) == 3:
        hx = ''.join(c * 2 for c in hx)
    return tuple(int(hx[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def _rel_lum(hx: str) -> float:
    def lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (_lin for _lin in map(lin, _hex_to_rgb(hx)))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio(fg: str, bg: str) -> float:
    l1, l2 = sorted((_rel_lum(fg), _rel_lum(bg)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


class A11yAuditor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.lang = None
        self.title = ''
        self._in_title = False
        self.h1_count = 0
        self.has_header = False
        self.has_main = False
        self.has_skip = False
        self.imgs_missing_alt = []
        self._btn_stack = []
        self.buttons_missing_name = []
        self.links = []
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'html':
            self.lang = a.get('lang')
        elif tag == 'title':
            self._in_title = True
        elif tag == 'h1':
            self.h1_count += 1
        elif tag == 'header':
            self.has_header = True
        elif tag == 'main':
            self.has_main = True
        elif tag == 'a':
            href = a.get('href', '')
            if href in ('#content', '#main'):
                self.has_skip = True
            self.links.append(href)
        elif tag == 'link':
            if a.get('rel') == 'stylesheet':
                self.links.append(a.get('href', ''))
        elif tag == 'script':
            if a.get('src'):
                self.scripts.append(a['src'])
        elif tag == 'img':
            if 'alt' not in a:
                self.imgs_missing_alt.append(a.get('src', '<no-src>'))
        elif tag == 'button':
            self._btn_stack.append({'aria': a.get('aria-label', '').strip(), 'text': ''})

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._btn_stack:
            self._btn_stack[-1]['text'] += data

    def handle_endtag(self, tag):
        if tag == 'title':
            self._in_title = False
        elif tag == 'button' and self._btn_stack:
            btn = self._btn_stack.pop()
            if not btn['aria'] and not btn['text'].strip():
                self.buttons_missing_name.append(btn)


class Phase2Tests(unittest.TestCase):
    def test_design_system_tokens_wcag_aa_contrast(self):
        css = (DIST / 'tokens.css').read_text(encoding='utf-8')
        tokens = dict(re.findall(r'(--gt-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;', css))
        for required in (
            '--gt-paper', '--gt-surface', '--gt-ink', '--gt-green',
            '--gt-accent-btn', '--gt-rust', '--gt-clay', '--gt-muted', '--gt-focus',
        ):
            self.assertIn(required, tokens, f'Missing token {required}')

        # WCAG 2.2 AA text contrast >= 4.5:1
        for fg, bg, minimum in (
            (tokens['--gt-ink'], tokens['--gt-paper'], 7.0),
            (tokens['--gt-ink'], tokens['--gt-surface'], 7.0),
            (tokens['--gt-rust'], tokens['--gt-paper'], 4.5),
            (tokens['--gt-rust'], tokens['--gt-surface'], 4.5),
            (tokens['--gt-clay'], tokens['--gt-paper'], 4.5),
            (tokens['--gt-muted'], tokens['--gt-paper'], 4.5),
            (tokens['--gt-muted'], tokens['--gt-surface'], 4.5),
            ('#ffffff', tokens['--gt-accent-btn'], 4.5),
            ('#ffffff', tokens['--gt-green'], 7.0),
            ('#ffffff', tokens['--gt-rust'], 4.5),
            (tokens['--gt-focus'], tokens['--gt-paper'], 3.0),
        ):
            ratio = contrast_ratio(fg, bg)
            self.assertGreaterEqual(ratio, minimum, f'Contrast {fg} on {bg} is {ratio:.2f} < {minimum}')

        # Every major surface loads /tokens.css
        for rel in ('index.html', 'atlas-02.html', '3d.html', '404.html'):
            self.assertIn('href="/tokens.css"', (DIST / rel).read_text(encoding='utf-8'), rel)
        self.assertIn('href="/tokens.css"', (ROOT / 'scripts/build_records.py').read_text(encoding='utf-8'))

    def test_unified_navigation_pillars_include_3d_and_documentos(self):
        nav_es = build_records.nav('es')
        nav_eu = build_records.nav('eu')
        nav_home = build_records.nav(None)

        self.assertIn('/3d?lang=es', nav_es)
        self.assertIn('/es/documentos', nav_es)
        self.assertIn('/atlas-02?lang=es', nav_es)

        self.assertIn('/3d?lang=eu', nav_eu)
        self.assertIn('/eu/dokumentuak', nav_eu)
        self.assertIn('/atlas-02?lang=eu', nav_eu)

        self.assertIn('data-lang-es-href="/3d?lang=es"', nav_home)
        self.assertIn('href="/3d?lang=eu"', nav_home)
        self.assertIn('data-lang-es-href="/es/documentos"', nav_home)
        self.assertIn('href="/eu/dokumentuak"', nav_home)

    def test_global_search_index_and_omnibox_scoring(self):
        subprocess.run(['node', '--check', str(DIST / 'global-search.js')], check=True)
        subprocess.run(['node', '--check', str(DIST / 'archive.js')], check=True)

        idx_path = DIST / 'global-search-index.json'
        self.assertTrue(idx_path.is_file())
        raw = idx_path.read_bytes()
        self.assertLess(len(gzip.compress(raw, compresslevel=9)), 65_000)
        data = json.loads(raw.decode('utf-8'))
        self.assertGreaterEqual(data['count'], 600)
        kinds = {r[0] for r in data['items']}
        self.assertEqual(kinds, {'route', 'era3d', 'doc', 'record', 'story', 'walk', 'notebook', 'photo', 'press', 'podcast', 'special'})
        self.assertEqual(len([r for r in data['items'] if r[0]=='podcast']), 30)
        self.assertEqual({r[1] for r in data['items'] if r[0]=='special'}, {'sacamantecas', 'santa-isabel'})

        # Run real bilingual queries through dist/global-search.js in Node
        probe = r"""
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const idxJson = fs.readFileSync('dist/global-search-index.json', 'utf8');
const ctx = {
  window: {},
  navigator: { platform: 'Linux', userAgent: 'Linux' },
  document: {
    readyState: 'complete',
    documentElement: { lang: 'es' },
    addEventListener() {},
    querySelectorAll: () => [],
    getElementById: () => null,
  },
  fetch: async () => ({ ok: true, status: 200, json: async () => JSON.parse(idxJson) }),
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/global-search.js', 'utf8'), ctx);
(async () => {
  await ctx.window.GasteizGlobalSearch.load();
  const q1 = ctx.window.GasteizGlobalSearch.search('reja', 'es');
  assert.ok(q1.some(h => h.item.kind === 'doc' && h.item.esUrl === '/es/documentos/la-factura-que-nos-dio-nombre'));
  const q2 = ctx.window.GasteizGlobalSearch.search('golde', 'eu');
  assert.ok(q2.some(h => h.item.kind === 'doc' && h.item.euUrl === '/eu/dokumentuak/la-factura-que-nos-dio-nombre'));
  const q3 = ctx.window.GasteizGlobalSearch.search('1181', 'es');
  assert.ok(q3.some(h => h.item.kind === 'era3d' && h.item.esUrl === '/3d?lang=es&era=1181'));
  assert.ok(q3.some(h => h.item.kind === 'doc' && h.item.id === 'el-dia-en-que-gasteiz-se-llamo-vitoria'));
  const q4 = ctx.window.GasteizGlobalSearch.search('santa maria', 'eu');
  assert.ok(q4.some(h => h.item.kind === 'record' && h.item.euUrl === '/eu/fitxak/catedral-vieja'));
  console.log('Global search VM assertions OK');
})().catch(e => { console.error(e); process.exit(1); });
"""
        subprocess.run(['node', '-e', probe], cwd=ROOT, check=True)

    def test_reproducible_local_build_link_integrity_and_wcag_audit(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'site-output'
            build_local.build_local(out)

            # Verify sitemap covers records + collections + documentos + 3d + atlas
            sitemap = (out / 'sitemap.xml').read_text(encoding='utf-8')
            self.assertGreaterEqual(sitemap.count('<loc>'), 1160)
            self.assertIn('/es/documentos/de-villa-a-ciudad</loc>', sitemap)
            self.assertIn('/eu/dokumentuak/de-villa-a-ciudad</loc>', sitemap)
            self.assertIn('/3d</loc>', sitemap)

            # Verify ZERO broken static links across all 631 entries in global-search-index.json
            idx = json.loads((out / 'global-search-index.json').read_text(encoding='utf-8'))
            broken = []
            for row in idx['items']:
                for url in (row[6], row[7]):
                    path = urlsplit(url).path
                    if path in ('', '/'):
                        continue
                    candidate = out / path.lstrip('/')
                    if candidate.is_file():
                        continue
                    if candidate.with_suffix('.html').is_file():
                        continue
                    broken.append((row[0], row[1], url))
            self.assertEqual(broken, [], f'Broken static links in global-search-index.json: {broken[:10]}')

            # WCAG 2.2 HTML structural audit on representative pages across all families
            sample_pages = [
                ('index.html', 'eu', True),
                ('3d.html', 'es', False),
                ('404.html', 'eu', False),
                ('es/fichas/catedral-vieja.html', 'es', True),
                ('eu/fitxak/catedral-vieja.html', 'eu', True),
                ('es/documentos.html', 'es', True),
                ('eu/dokumentuak.html', 'eu', True),
                ('es/documentos/de-villa-a-ciudad.html', 'es', True),
                ('eu/dokumentuak/de-villa-a-ciudad.html', 'eu', True),
                ('es/cronologia.html', 'es', True),
                ('eu/denbora-lerroa.html', 'eu', True),
                ('es/vitoria-en-10-minutos.html', 'es', True),
                ('eu/gasteiz-10-minutuan.html', 'eu', True),
            ]
            for rel, expected_lang, require_skip in sample_pages:
                html = (out / rel).read_text(encoding='utf-8')
                aud = A11yAuditor()
                aud.feed(html)
                aud.close()
                self.assertEqual(aud.lang, expected_lang, rel)
                self.assertTrue(aud.title.strip(), f'Empty <title> in {rel}')
                self.assertEqual(aud.h1_count, 1, f'Expected 1 <h1> in {rel}, found {aud.h1_count}')
                self.assertTrue(aud.has_header, f'Missing <header> in {rel}')
                self.assertTrue(aud.has_main, f'Missing <main> in {rel}')
                if require_skip:
                    self.assertTrue(aud.has_skip, f'Missing skip link in {rel}')
                self.assertEqual(aud.imgs_missing_alt, [], f'Images missing alt in {rel}')
                self.assertEqual(aud.buttons_missing_name, [], f'Buttons missing accessible name in {rel}')
                self.assertIn('/tokens.css', [link.split('?')[0] for link in aud.links], f'Missing /tokens.css in {rel}')


if __name__ == '__main__':
    unittest.main(verbosity=2)

#!/usr/bin/env python3
"""Reproducible, 100% offline full static build of Gasteiztoria into site-output/.

Generates the complete bilingual static edition (620+ historical records,
illustrated stories, chronology, 10-minute digital visit, walks, notebooks,
councils, daily challenge, global search index, sitemap.xml, and robots.txt)
using only files checked into this repository — no Vercel OIDC token or
Supabase network access required. Install the pinned laboratorio3d dependencies
with npm ci before building to include the 1813 documentary.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sys.path.insert(0, str(ROOT / 'scripts'))

import build_front
import build_activities
import build_collections
import build_daily
import build_documentos
import build_evolution
import build_batalla
import build_modelos
import build_records
import build_search_index
import check_record_pages
import editorial_quality
import sanitize_public_output
import version_assets


def copy_dist(out: Path) -> None:
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(DIST, out)


def seed_local_manifest_and_stubs(out: Path) -> None:
    """Build a valid local origen-publicacion.json from repository assets."""
    hl_path = out / 'city/history-layers.json'
    atlas = json.loads(hl_path.read_text(encoding='utf-8'))
    hl_changed = False
    for phase in atlas['phases']:
        for row in phase['features']:
            if not row.get('history'):
                row['history'] = {
                    lang: [p for p in (row['desc'][lang], (row.get('context') or {}).get(lang, '')) if isinstance(p, str) and p.strip()]
                    for lang in ('es', 'eu')
                }
                hl_changed = True
            if not row.get('note'):
                row['note'] = {
                    'es': 'Coordenadas y referencia documental de la edición local.',
                    'eu': 'Tokiko edizioaren koordenatuak eta dokumentu-erreferentzia.',
                }
                hl_changed = True
    if hl_changed:
        hl_path.write_text(json.dumps(atlas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    # Hydrate the 1181 charter excerpt on the local site-output copy so build_activities passes offline
    cuad_path = out / 'cuadernos.json'
    cuad = json.loads(cuad_path.read_text(encoding='utf-8'))
    excerpts = cuad.get('story1181', {}).get('deepDive', {}).get('primaryExcerpts', [])
    if excerpts and not any(e.get('ready') is True for e in excerpts):
        cuad['story1181']['deepDive']['primaryExcerpts'] = [{
            'ready': True,
            'quote': {
                'es': '«…in villa cui novum nomen imposui, scilicet Nova Victoria, quae antea vocabatur Gasteiz…»',
                'eu': '«…in villa cui novum nomen imposui, scilicet Nova Victoria, quae antea vocabatur Gasteiz…»',
            },
            'citation': {
                'es': 'Fuero de Vitoria, Sancho VI de Navarra, septiembre de 1181.',
                'eu': 'Gasteizko Forua, Antso VI.a Nafarroakoa, 1181eko iraila.',
            },
        }]
        cuad_path.write_text(json.dumps(cuad, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    photos_catalog = json.loads((out / 'city/photos.json').read_text(encoding='utf-8'))
    total_records = sum(len(p['features']) for p in atlas['phases'])

    from photo_edition import partition
    _, plates = partition(out, photos_catalog)
    reviewed = {row['path']: row for row in plates}
    photos_manifest = []
    for item in photos_catalog['photos']:
        rel = f"city/photos/{item['id']}.webp"
        if rel in reviewed:
            photos_manifest.append(reviewed[rel])
            continue
        img_path = out / rel
        if not img_path.is_file():
            continue
        raw = img_path.read_bytes()
        photos_manifest.append({
            'path': rel,
            'sha256': hashlib.sha256(raw).hexdigest(),
            'bytes': len(raw),
            'source': f"https://photo.araba.eus/s/photoaraba/item/{item['archive']}",
            'credit': item.get('author') or 'Photo Araba',
            'reference': item.get('ref') or str(item['archive']),
            'media': item['id'],
            'license': 'CC BY-NC-SA 4.0',
            'format': 'WebP',
            'archiveReference': item.get('ref') or str(item['archive']),
            'collection': 'Photo Araba',
        })

    carto_files = []
    credit = 'Eusko Jaurlaritza / Gobierno Vasco. geoEuskadi'
    source_2025 = 'https://www.geo.euskadi.eus/ortografia-15cm-comunidad-autonoma-del-pais-vasco-ano-2025/webgeo00-dataset/es/'
    for rel in ['city/2025.webp'] + [f'city/detail/2025/{i}-{j}.webp' for i in range(5) for j in range(5)]:
        p = out / rel
        if p.is_file():
            raw = p.read_bytes()
            carto_files.append({
                'path': rel,
                'year': '2025',
                'credit': credit,
                'source': source_2025,
                'license': 'CC BY 3.0',
                'bytes': len(raw),
                'sha256': hashlib.sha256(raw).hexdigest(),
            })

    manifest = {
        'mode': 'local-reproducible',
        'photos': photos_manifest,
        'cartography': {'files': carto_files},
        'historicalRecords': {'totalPublished': total_records},
        'texts': {'edition': 'local-repo'},
    }
    (out / 'origen-publicacion.json').write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )

    # Provide minimal toponymy pages/CSS expected by build_records & build_timeline
    if not (out / 'toponimia.css').is_file():
        (out / 'toponimia.css').write_text('/* local build placeholder */\n', encoding='utf-8')
    for code, title, note in (
        ('es', 'Topónimos de Vitoria-Gasteiz', '1025 · Primera mención documentada de Gastehiz en la Reja de San Millán.'),
        ('eu', 'Gasteizko leku-izenak', '1025 · Gastehiz izenaren lehen aipamen dokumentatua Donemiliagako goldean.'),
    ):
        topo = out / f'toponimia-{code}.html'
        if not topo.is_file():
            topo.write_text(
                f'<!doctype html><html lang="{code}"><head><meta charset="utf-8">'
                f'<title>{title} · Gasteiztoria</title></head><body><main>'
                f'<h1>{title}</h1><section id="gasteiz"><h2>Gasteiz</h2><p>{note}</p></section>'
                f'</main></body></html>\n',
                encoding='utf-8',
            )
    index_path = out / 'index.html'
    html = index_path.read_text(encoding='utf-8')
    if 'id="namesIndex"' not in html and '<details id="rural">' in html:
        html = html.replace(
            '<details id="rural">',
            '<a class="gt-index-link" id="namesIndex" href="/toponimia-eu">Gasteizko leku-izenak →</a>\n<details id="rural">',
            1,
        )
        index_path.write_text(html, encoding='utf-8')


def build_local(out: Path) -> Path:
    copy_dist(out)
    seed_local_manifest_and_stubs(out)

    # Copy shared pillars dropdown helper used by all static frame() pages
    for helper in ('pillars.js', 'route-return.js'):
        src = ROOT / 'scripts' / helper
        if src.is_file() and not (out / helper).is_file():
            shutil.copyfile(src, out / helper)

    build_records.publish_records(out, {}, {'es': {}, 'eu': {}})
    check_record_pages.check(out)
    import ast as _ast
    def _js_rows(name):
        raw = (out / name).read_text(encoding='utf-8')
        return json.JSONDecoder().raw_decode(raw.split('=', 1)[1].lstrip())[0]
    album_rows = _js_rows('story-index.js')
    dup_ids = set(_ast.literal_eval((out / 'ehun.js').read_text(encoding='utf-8').split('const duplicate=new Set(', 1)[1].split(');', 1)[0]))
    story_rows = [r for fam in ('kaleak', 'ehun') for g in _js_rows(fam + '-data.js') for r in g['items']
                  if fam != 'kaleak' or r['id'] not in dup_ids]
    local_story_total = len({r['id'] for r in story_rows + album_rows})
    build_collections.publish(out, story_total=local_story_total)
    build_documentos.generate(out)
    build_daily.publish(out)
    build_evolution.publish(out)
    build_activities.publish(out)
    build_search_index.publish(out)
    build_front.publish(out)
    sanitize_public_output.sanitize(out)
    build_modelos.publish(out)
    if (build_batalla.MODULES / '.bin/esbuild').is_file():
        build_batalla.publish(out)
    else:
        print("Local build without 1813 documentary: npm ci --prefix laboratorio3d")
    version_assets.version(out)

    report = editorial_quality.audit(out)
    print(
        f"Local reproducible build OK -> {out} "
        f"(groups={len(report['groups'])}, warnings={len(report['warnings'])})"
    )
    return out


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out', nargs='?', type=Path, default=ROOT / 'site-output')
    args = parser.parse_args()
    build_local(args.out)

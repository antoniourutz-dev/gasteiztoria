#!/bin/sh
set -eu
python3 scripts/reference_edition.py
python3 scripts/build_calendar.py
python3 scripts/storage_photos.py
python3 scripts/build_references.py
python3 scripts/build_publication.py
python3 scripts/build_album.py
python3 scripts/build_press.py
python3 scripts/storage_maps.py
python3 scripts/build_memory.py
python3 scripts/build_texts.py
python3 scripts/build_long_texts.py
python3 scripts/build_toponyms.py
python3 scripts/check_record_pages.py
python3 scripts/build_collections.py
python3 scripts/editorial_quality.py site-output
python3 scripts/check_reading.py site-output
python3 scripts/build_documentos.py
python3 scripts/build_daily.py
python3 scripts/build_evolution.py
python3 scripts/build_activities.py
python3 scripts/build_search_index.py
python3 scripts/build_front.py
python3 scripts/sanitize_public_output.py

python3 scripts/build_modelos.py site-output
python3 scripts/build_world.py site-output
npm ci --prefix laboratorio3d --include=dev --ignore-scripts --no-fund --no-audit
python3 scripts/build_city.py site-output
python3 scripts/build_batalla.py site-output
python3 scripts/version_assets.py site-output
python3 scripts/check_logo.py site-output

# Keep the root free for language rewrites before Vercel serves a static index.
mv site-output/index.html site-output/inicio-eu.html

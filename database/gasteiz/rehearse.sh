#!/usr/bin/env bash
set -eu
export PYTHONPATH="scripts:${PYTHONPATH:-}"
export TEST_CLUSTER=$(mktemp -d /tmp/gasteizpg.XXXXXXXX)
export PGPASSWORD="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
initdb --encoding=UTF8 --no-locale --auth-local=peer --auth-host=scram-sha-256 --pwfile=<(printf '%s\n' "$PGPASSWORD") -D "$TEST_CLUSTER" >/dev/null
pg_ctl -D "$TEST_CLUSTER" -l "$TEST_CLUSTER/run.log" -o "-k '' -c listen_addresses=127.0.0.1 -p 5447" start
trap 'pg_ctl -D "$TEST_CLUSTER" stop -m fast' EXIT
python scripts/rehearse_editorial.py
pg_dump -h 127.0.0.1 -p 5447 -Fc -f "$TEST_CLUSTER/backup.dump" postgres
createdb -h 127.0.0.1 -p 5447 restore_test
pg_restore -h 127.0.0.1 -p 5447 -d restore_test -e "$TEST_CLUSTER/backup.dump"
for db in postgres restore_test;do
psql -h 127.0.0.1 -p 5447 -At "$db" -c "select count(*),md5(string_agg(body, '|' order by kind,slug,field,lang)) from gasteiz_editorial.translation" > "$TEST_CLUSTER/$db.txt"
done
cmp "$TEST_CLUSTER/postgres.txt" "$TEST_CLUSTER/restore_test.txt"
cat "$TEST_CLUSTER/postgres.txt"
echo "Restore OK"

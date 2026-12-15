-- A small, independent release can go live while the full editorial snapshot stays private.
create table if not exists gasteiz_editorial.event_revision (
  edition text not null, slug text not null, revision text not null,
  title_es text not null, title_eu text not null, body_es text not null, body_eu text not null,
  approved boolean not null default false,
  primary key(revision,slug),
  foreign key(edition,slug) references gasteiz_editorial.event(edition,slug),
  check (revision ~ '^[a-z0-9-]{1,48}$' and char_length(btrim(title_es))>0 and char_length(btrim(title_eu))>0),
  check (not approved or (cardinality(regexp_split_to_array(btrim(body_es),'\s+'))>=65
       and cardinality(regexp_split_to_array(btrim(body_eu),'\s+'))>=65))
);
alter table gasteiz_editorial.event_revision enable row level security;
revoke all on gasteiz_editorial.event_revision from public,anon,authenticated;
create or replace function public.gasteiz_calendar_release(version_id text)
returns table(key text,day text,topic text,story text,title jsonb,body jsonb,name text,url text)
language sql stable security definer set search_path=pg_catalog
as $fn$
  select a.slug, e.attributes->>'day', e.attributes->>'topic',e.attributes->>'story',
    jsonb_build_object('es',a.title_es,'eu',a.title_eu),
    jsonb_build_object('es',a.body_es,'eu',a.body_eu),
    e.attributes->>'name',e.attributes->>'url'
  from gasteiz_editorial.event_revision a join gasteiz_editorial.event e using(edition,slug)
  where a.revision=version_id and a.approved and e.attributes->>'url' like 'https://%'
  order by a.slug
$fn$;
revoke all on function public.gasteiz_calendar_release(text) from public;
grant execute on function public.gasteiz_calendar_release(text) to anon,authenticated;

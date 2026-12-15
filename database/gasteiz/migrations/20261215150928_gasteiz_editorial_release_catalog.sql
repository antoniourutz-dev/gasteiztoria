-- Isolated editorial releases. No access to gasteiz_private.review or existing proposals.
create schema if not exists gasteiz_editorial;
revoke all on schema gasteiz_editorial from public, anon, authenticated;
set local search_path = gasteiz_editorial, pg_catalog;
create table if not exists edition (
 id text primary key check(id ~ '^[0-9a-f]{64}$'),
 state text not null default 'draft' check(state in ('draft','verified','published','archived')),
 created_at timestamptz not null default now()
);
create table if not exists entity (
 edition text references edition(id), kind text, slug text, ordinal integer not null check(ordinal>=0),
 status text not null default 'draft' check(status in ('draft','approved','held')),
 primary key(edition,kind,slug), unique(edition,kind,ordinal)
);
create table if not exists translation (
 edition text, kind text, slug text, field text, lang text check(lang in ('es','eu')), body text not null,
 primary key(edition,kind,slug,field,lang),
 foreign key(edition,kind,slug) references entity
);
create table if not exists relation (
 edition text, subject_type text, subject text, predicate text, position integer check(position>=0),
 target_type text not null, target text not null,
 primary key(edition,subject_type,subject,predicate,position),
 foreign key(edition,subject_type,subject) references entity,
 foreign key(edition,target_type,target) references entity
);
create table if not exists media (
 edition text references edition, path text check(path !~ '(^/|[.][.])'), bucket text not null,
 digest text not null check(digest ~ '^[a-f0-9]{64}$'), bytes bigint not null check(bytes>0),
 author text, signature text, license text, source_url text,
 cleared boolean not null default false,
 primary key(edition,path),
 check(not cleared or (author is not null and signature is not null and license is not null and source_url like 'https://%'))
);
-- Each row has one logical subject. Localized text and cross-links are queried independently.
do $tables$
declare k text;
begin
 foreach k in array array[
 'phase','place','source','photo','zone','story','collection','event','memory','clipping','curiosity',
 'notebook','notebook_stop','walk','walk_stop','council','locality','mural','district','boundary','street',
 'street_name','route','comparison','building','road','poi','geodata','exhibition','notebook_section','press','trip'
 ] loop
 execute format('create table if not exists %I (
 edition text, kind text default %L check (kind=%L), slug text,
 attributes jsonb not null, longitude double precision check(longitude between -180 and 180),
 latitude double precision check(latitude between -90 and 90), on_date date,
 primary key(edition,slug), foreign key (edition,kind,slug) references entity,
 check((longitude is null)=(latitude is null)))',k,k,k);
 end loop;
 for k in select tablename from pg_tables where schemaname='gasteiz_editorial' loop
 execute format('alter table %I enable row level security',k);
 execute format('revoke all on %I from public, anon, authenticated',k);
 end loop;
end
$tables$;
-- Only the build role sees an approved snapshot. No PostgREST write endpoint.
do $role$
begin
 if not exists(select 1 from pg_roles where rolname='gasteiz_build') then
  create role gasteiz_build nologin;
 end if;
end
$role$;
create or replace function gasteiz_editorial.published(p_edition text)
returns table(kind text, slug text, ordinal int, attributes jsonb, translations jsonb, links jsonb)
language plpgsql stable security definer set search_path=pg_catalog,gasteiz_editorial as $fn$
declare k text;
begin
 if not exists(select from edition ed where ed.id=p_edition and ed.state='published') then return; end if;
 if exists(select from entity en where en.edition=p_edition and en.status<>'approved')
 or exists(select from media m where m.edition=p_edition and not m.cleared) then return; end if;
 for k in select distinct en.kind from entity en where en.edition=p_edition loop
 return query execute format('select e.kind,e.slug,e.ordinal,t.attributes,
 (select jsonb_agg(jsonb_build_array(x.field,x.lang,x.body)) from translation x where (x.edition,x.kind,x.slug)=(e.edition,e.kind,e.slug)),
 (select jsonb_agg(jsonb_build_array(r.predicate,r.position,r.target_type,r.target) order by r.predicate,r.position)
 from relation r where (r.edition,r.subject_type,r.subject)=(e.edition,e.kind,e.slug))
 from entity e join %I t using(edition,kind,slug) where e.edition=$1 and e.status=''approved''',k) using p_edition;
 end loop;
 return query select 'media'::text,m.path,0,to_jsonb(m)-'edition',null::jsonb,null::jsonb from media m where m.edition=p_edition and m.cleared;
end
$fn$;
revoke all on function gasteiz_editorial.published(text) from public,anon,authenticated;
grant usage on schema gasteiz_editorial to gasteiz_build;
grant execute on function gasteiz_editorial.published(text) to gasteiz_build;

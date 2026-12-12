set local search_path = pg_catalog, gasteiz_private, gasteiz_gis;
create table gasteiz_private.source (
 id text primary key,title text not null,url text not null,revision timestamptz not null,
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 rights text not null default 'pending' check(rights in ('pending','cleared','restricted'))
);
create table gasteiz_private.entity (
 id text primary key, kind text not null, status text not null default 'draft' check(status in ('draft','review','approved','retired')),
 created_at timestamptz not null default now()
);
create table gasteiz_private.revision (
 entity text references entity, source text references source,section text not null,
 lang text check(lang in ('es','eu')),title text not null,body text not null,
 primary key(entity,source,section,lang),
 search_doc tsvector generated always as (to_tsvector('simple'::regconfig,title || ' ' || body)) stored
);
create index revision_search on revision using gin(search_doc);
create index revision_source on revision(source);
create table gasteiz_private.location (
 entity text references entity,source text references source,locator text not null,
 geom geometry(Geometry,4326) not null check(not st_isempty(geom) and st_isvalid(geom) and st_coveredby(geom,st_makeenvelope(-180,-90,180,90,4326))),
 accuracy text not null, verified boolean not null default false,
 valid_years int4range check(not isempty(valid_years)),primary key(entity,source,locator)
);
create index location_geom on location using gist(geom);
create index location_years on location using gist(valid_years);
create index location_source on location(source);
create table gasteiz_private.atlas_link (
 entity text references entity,atlas_id text,relation text not null,meters numeric check(meters>=0),
 reviewed boolean not null default false,primary key(entity,atlas_id)
);
create index atlas_link_target on atlas_link(atlas_id);
create table gasteiz_private.claim (
 id bigint generated always as identity primary key,entity text not null references entity,
 source text not null references source,locator text not null,statement text not null,
 year_start integer,year_end integer,confidence text not null,
 check(year_start is null or year_end is null or year_end>=year_start),unique(entity,source,locator,statement)
);
create index claim_source on claim(source);
create table gasteiz_private.relationship (
 subject text references entity, predicate text, object text references entity,source text references source,
 locator text not null,valid_years int4range check(not isempty(valid_years)),reviewed boolean not null default false,
 primary key(subject,predicate,object,source,locator),check(subject<>object)
);
create index relationship_target on relationship(object);
create index relationship_source on relationship(source);
revoke all on all tables in schema gasteiz_private from public,anon,authenticated,service_role;
revoke all on all sequences in schema gasteiz_private from public,anon,authenticated,service_role;
alter table gasteiz_private.source enable row level security;
alter table gasteiz_private.entity enable row level security;
alter table gasteiz_private.revision enable row level security;
alter table gasteiz_private.location enable row level security;
alter table gasteiz_private.atlas_link enable row level security;
alter table gasteiz_private.claim enable row level security;
alter table gasteiz_private.relationship enable row level security;

-- Approved public archive identifiers only. This reader grants no access to image objects.
create table if not exists gasteiz_editorial.photo_reference (
 revision text not null, slug text not null, archive integer not null,
 frame integer not null check (frame>=1), total integer not null check (total>=frame),
 media integer not null, source text not null, ref text not null,
 checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
 approved boolean not null default false,
 primary key(revision,slug), unique (revision,media)
);
alter table gasteiz_editorial.photo_reference enable row level security;
revoke all on gasteiz_editorial.photo_reference from public,anon,authenticated;
create or replace function public.gasteiz_photo_references(version_id text)
returns table(slug text,archive integer,frame integer,total integer,media integer,source text,ref text,checksum text)
language sql stable security definer set search_path=pg_catalog
as $fn$
 select p.slug,p.archive,p.frame,p.total,p.media,p.source,p.ref,p.checksum
 from gasteiz_editorial.photo_reference p
 where p.approved and p.revision=version_id order by p.slug
$fn$;
revoke all on function public.gasteiz_photo_references(text) from public;
grant execute on function public.gasteiz_photo_references(text) to anon,authenticated;

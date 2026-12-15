-- Reviewed, field-level publications. No private document, source markup or draft access.
create table if not exists gasteiz_editorial.publication_patch (
 revision text not null,
 slug text not null,
 value jsonb not null,
 approved boolean not null default false,
 primary key (revision, slug)
);
alter table gasteiz_editorial.publication_patch enable row level security;
revoke all on gasteiz_editorial.publication_patch from public,anon,authenticated;
create or replace function public.gasteiz_publication_patch(version_id text)
returns table(slug text, value jsonb)
language sql stable security definer set search_path=pg_catalog
as $$
 select p.slug,p.value from gasteiz_editorial.publication_patch p
 where p.revision=version_id and p.approved order by p.slug
$$;
revoke all on function public.gasteiz_publication_patch(text) from public;
grant execute on function public.gasteiz_publication_patch(text) to anon,authenticated;

select
(select count(*) from gasteiz_private.source) sources,
(select count(*) from gasteiz_private.entity where status='draft') drafts,
(select count(*) from gasteiz_private.revision) revisions,
(select md5(string_agg(md5(body),'' order by entity collate "C")) from gasteiz_private.revision) digest,
(select count(*) from gasteiz_private.location where gasteiz_gis.st_intersects(geom,gasteiz_gis.st_makeenvelope(-2.85,42.7,-2.5,43,4326)) and not verified) points,
(select count(*) from gasteiz_private.claim) claims,
(select count(*) from gasteiz_private.atlas_link) links,
(select count(*) from gasteiz_private.atlas_link where meters>75) anomalies,
(select count(*) from gasteiz_private.revision where search_doc @@ plainto_tsquery('simple','mercado abastos')) hits,
(select count(*) from pg_tables where schemaname='gasteiz_private' and rowsecurity) rls,
(select count(*) from pg_tables cross join (values('anon'),('authenticated'),('service_role')) as r(n) where schemaname='gasteiz_private' and (has_schema_privilege(n,schemaname,'usage') or has_table_privilege(n,schemaname||'.'||tablename,'select,insert,update,delete'))) grants,
(select count(*) from pg_tables where schemaname='public') public_tables,
(select extversion from pg_extension where extname='postgis') postgis;

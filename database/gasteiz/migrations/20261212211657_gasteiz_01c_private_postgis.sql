create schema gasteiz_gis;
revoke all on schema gasteiz_gis from public, anon, authenticated, service_role;
create extension postgis with schema gasteiz_gis;
create schema gasteiz_private;
revoke all on schema gasteiz_private from public, anon, authenticated, service_role;

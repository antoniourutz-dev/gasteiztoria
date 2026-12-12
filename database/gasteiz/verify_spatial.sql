select count(*) as reviewed_records,count(review_point) as anchors, count(l.geom) as original_count, count(*) filter(where gasteiz_gis.st_isvalid(review_point)) valid_points,
count(*) filter(where r.link_decision='hold') held,count(*) filter(where r.spatial_decision='conflict') conflicts,
count(*) filter(where l.verified) certified,
count(*) filter(where abs(gasteiz_gis.st_distance(l.geom::gasteiz_gis.geography,review_point::gasteiz_gis.geography)-original_distance_m)>2) as distance_errors,
(select count(*) from gasteiz_private.atlas_link) as links,
(select count(*) from gasteiz_private.atlas_link where reviewed) as matched,
(select count(*) from gasteiz_private.relationship) as relations,
(select count(*) from gasteiz_private.entity where status='draft') as drafts,
(select rowsecurity from pg_tables where schemaname='gasteiz_private' and tablename='spatial_review') as rls,
(select bool_or(has_table_privilege(n,'gasteiz_private.spatial_review','select,update,insert,delete')) from (values('anon'),('authenticated'),('service_role')) as t(n)) as client_grants
from gasteiz_private.spatial_review r left join gasteiz_private.location l using(entity) where batch='01D';

create table gasteiz_private.spatial_review(
 entity text not null references gasteiz_private.entity(id),
 batch text not null, checked_at timestamptz not null default now(),
 atlas_id text, link_decision text not null check(link_decision in ('identity','context','hold','new','theme')),
 spatial_decision text not null check(spatial_decision in ('label','candidate','context','conflict','unlocated','theme')),
 review_point gasteiz_gis.geometry(Point,4326),
 evidence text[] not null check(cardinality(evidence)>0),
 explanation text not null, original_distance_m integer, atlas_distance_m integer,
 primary key(entity,batch),
 check(review_point is null or (not gasteiz_gis.st_isempty(review_point) and gasteiz_gis.st_x(review_point) between -2.95 and -2.4 and gasteiz_gis.st_y(review_point) between 42.65 and 43.05)),
 check(link_decision not in ('identity','context') or atlas_id is not null)
);
alter table gasteiz_private.spatial_review enable row level security;
revoke all on gasteiz_private.spatial_review from public,anon,authenticated,service_role;
create index spatial_review_gix on gasteiz_private.spatial_review using gist(review_point);
comment on table gasteiz_private.spatial_review is 'Private comparison anchors. Not approved locations. Use link_decision, not atlas_link.reviewed, to distinguish identity from context.';

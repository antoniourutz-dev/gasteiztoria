-- Evidence is advisory. Neither table grants approval or grants web access.
create table if not exists gasteiz_editorial.reuse_review (
 edition text not null, path text not null, evidence text not null check(evidence like 'https://%'),
 basis text not null, recommendation text not null check(recommendation in ('link_only','check_origin','attribution','noncommercial')),
 note text not null, primary key(edition,path),
 foreign key(edition,path) references gasteiz_editorial.media(edition,path)
);
create table if not exists gasteiz_editorial.story_proposal (
 edition text not null, place text not null, story text not null check(story='vg-'||place),
 optional boolean not null, collection text not null, year_label text not null,
 title_es text not null, title_eu text not null, lead_es text not null, lead_eu text not null,
 end_es text not null,end_eu text not null, sources text[] not null check(cardinality(sources)>0),
 primary key(edition,story), foreign key(edition,place) references gasteiz_editorial.place(edition,slug),
 foreign key(edition,collection) references gasteiz_editorial.collection(edition,slug)
);
create table if not exists gasteiz_editorial.copy_review (
 edition text not null, place text not null, history_es text[] not null, history_eu text[] not null,
 sources text[] not null check(cardinality(sources)>0),primary key(edition,place),
 foreign key(edition,place) references gasteiz_editorial.place(edition,slug)
);
alter table gasteiz_editorial.reuse_review enable row level security;
alter table gasteiz_editorial.story_proposal enable row level security;
alter table gasteiz_editorial.copy_review enable row level security;
revoke all on gasteiz_editorial.reuse_review,gasteiz_editorial.story_proposal,gasteiz_editorial.copy_review from public,anon,authenticated,gasteiz_build;

create table gasteiz_private.access_pass (
 digest bytea primary key, label text not null, expires timestamptz not null, revoked boolean not null default false
);
create table gasteiz_private.proposal (
 id uuid primary key default gen_random_uuid(), entity text not null references gasteiz_private.entity,
 editor text not null, created_at timestamptz not null default now(), geom gasteiz_gis.geometry(Point,4326) not null,
 note text not null check(length(btrim(note)) between 4 and 500),
 state text not null default 'pending' check(state in ('pending','accepted','rejected'))
);
create index proposal_entity on gasteiz_private.proposal(entity,created_at desc);
create table gasteiz_private.release (
 entity text,source text,section text,lang text, title text not null check(length(btrim(title))>0),
 summary text not null check(length(btrim(summary)) between 1 and 2000),
 attribution text not null check(length(btrim(attribution))>0),locator text,
 primary key(entity,lang),
 foreign key(entity,source,section,lang) references gasteiz_private.revision,
 foreign key(entity,source,locator) references gasteiz_private.location
);
alter table gasteiz_private.access_pass enable row level security;
alter table gasteiz_private.proposal enable row level security;
alter table gasteiz_private.release enable row level security;
revoke all on gasteiz_private.access_pass,gasteiz_private.proposal,gasteiz_private.release from public,anon,authenticated,service_role;

create function public.gasteiz_catalog() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',r.entity,'lang',r.lang,'title',r.title,'body',r.summary,'credit',r.attribution,'kind',e.kind,
 'point',case when l.verified then jsonb_build_array(gasteiz_gis.st_x(l.geom),gasteiz_gis.st_y(l.geom)) end) order by r.entity,r.lang),'[]'::jsonb)
 from gasteiz_private.release r
 join gasteiz_private.entity e on e.id=r.entity and e.status='approved'
 join gasteiz_private.source s on s.id=r.source and s.rights='cleared'
 left join gasteiz_private.location l on (r.entity,r.source,r.locator)=(l.entity,l.source,l.locator) and l.verified and gasteiz_gis.geometrytype(l.geom)='POINT'
 where r.locator is null or l.geom is not null
$$;
create function public.gasteiz_review(p_pass text,p_id text default null,p_action text default 'list',p_lon double precision default null,p_lat double precision default null,p_note text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who text; until_at timestamptz; answer jsonb;
begin
 select label,expires into who,until_at from gasteiz_private.access_pass
 where digest=sha256(convert_to(p_pass,'UTF8')) and expires>now() and not revoked;
 if not found then raise exception 'Access denied' using errcode='42501';end if;
 if p_action='list' then
 select jsonb_build_object('expires',until_at,'items',coalesce(jsonb_agg(jsonb_build_object(
 'id',e.id,'kind',e.kind,'title',v.title,'lang',v.lang,'atlas',r.atlas_id,'decision',r.spatial_decision,'link',r.link_decision,
 'gap',a.meters,'proposed',exists(select 1 from gasteiz_private.proposal p where p.entity=e.id and p.state='pending')) order by e.id),'[]'::jsonb))
 into answer from gasteiz_private.entity e
 join lateral(select title,lang from gasteiz_private.revision where entity=e.id order by lang,source,section limit 1) v on true
 left join gasteiz_private.spatial_review r on r.entity=e.id and r.batch='01D'
 left join gasteiz_private.atlas_link a on a.entity=e.id and a.atlas_id=r.atlas_id
 where e.status<>'retired';
 elsif p_action='detail' then
 select jsonb_build_object('id',e.id,'body',v.body,'credit',s.title,'section',v.section,'note',r.explanation,'evidence',r.evidence,
 'point',case when l.geom is not null then jsonb_build_array(gasteiz_gis.st_x(l.geom),gasteiz_gis.st_y(l.geom)) end,
 'contrast',case when r.review_point is not null then jsonb_build_array(gasteiz_gis.st_x(r.review_point),gasteiz_gis.st_y(r.review_point)) end,
 'proposal',(select jsonb_build_object('xy',jsonb_build_array(gasteiz_gis.st_x(p.geom),gasteiz_gis.st_y(p.geom)),'note',p.note) from gasteiz_private.proposal p where p.entity=e.id and p.state='pending' order by created_at desc limit 1),
 'related',(select jsonb_agg(case when subject=e.id then object else subject end) from gasteiz_private.relationship where subject=e.id or object=e.id))
 into answer from gasteiz_private.entity e
 join lateral(select body,source,section from gasteiz_private.revision where entity=e.id order by lang,source,section limit 1) v on true
 join gasteiz_private.source s on s.id=v.source
 left join gasteiz_private.spatial_review r on r.entity=e.id and r.batch='01D'
 left join lateral(select geom from gasteiz_private.location where entity=e.id and gasteiz_gis.geometrytype(geom)='POINT' order by source,locator limit 1) l on true
 where e.id=p_id and e.status<>'retired';
 elsif p_action='propose' then
 if not coalesce(p_lon between -2.95 and -2.4 and p_lat between 42.65 and 43.05 and length(btrim(p_note)) between 4 and 500,false)
 or not exists(select 1 from gasteiz_private.spatial_review r join gasteiz_private.entity e on e.id=r.entity where r.batch='01D' and r.entity=p_id and r.spatial_decision<>'theme' and e.status<>'retired')
 then raise exception 'Invalid proposal';end if;
 insert into gasteiz_private.proposal(entity,editor,geom,note) values(p_id,who,gasteiz_gis.st_setsrid(gasteiz_gis.st_makepoint(p_lon,p_lat),4326),btrim(p_note))
 returning jsonb_build_object('id',id,'state',state) into answer;
 else raise exception 'Unknown operation';end if;
 return answer;
end $$;
revoke all on function public.gasteiz_catalog(),public.gasteiz_review(text,text,text,double precision,double precision,text) from public,anon,authenticated,service_role;
grant execute on function public.gasteiz_catalog(),public.gasteiz_review(text,text,text,double precision,double precision,text) to anon,authenticated;
notify pgrst,'reload schema';

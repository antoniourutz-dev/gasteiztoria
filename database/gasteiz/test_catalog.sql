do $test$
declare token text:=gen_random_uuid()::text; test_result jsonb;
begin
 begin
 insert into gasteiz_private.access_pass values(sha256(convert_to(token,'UTF8')),'test',now()+interval '1 minute',false);
 if jsonb_array_length(public.gasteiz_review(token)->'items')<>100 then raise exception 'list';end if;
 if not (public.gasteiz_review(token,'mon-25','detail')->>'body' ilike '%Fournier%') then raise exception 'detail';end if;
 begin perform public.gasteiz_review('bad');raise exception 'unauthorized read';exception when insufficient_privilege then null;end;
 begin perform public.gasteiz_review(token,'mon-25','propose',0,0,'invalid');raise exception 'bounds failure';exception when others then if sqlerrm<>'Invalid proposal' then raise;end if;end;
 perform public.gasteiz_review(token,'mon-25','propose',-2.67,42.84,'Test only');
 if public.gasteiz_review(token,'mon-25','detail')#>>'{proposal,note}' is distinct from 'Test only' then raise exception 'proposal';end if;
 insert into gasteiz_private.source values(token,'test','test',now(),repeat('0',64),'pending');
 insert into gasteiz_private.entity(id,kind) values(token,'test');
 insert into gasteiz_private.revision values(token,token,'test','es','test','private text');
 insert into gasteiz_private.release values(token,token,'test','es','sample','summary','example',null);
 if public.gasteiz_catalog() @> jsonb_build_array(jsonb_build_object('id',token)) then raise exception 'draft leak';end if;
 update gasteiz_private.entity set status='approved' where id=token;
 if public.gasteiz_catalog() @> jsonb_build_array(jsonb_build_object('id',token)) then raise exception 'rights leak';end if;
 update gasteiz_private.source set rights='cleared' where id=token;
 select x into test_result from jsonb_array_elements(public.gasteiz_catalog()) x where x->>'id'=token;
 if test_result->>'body' is distinct from 'summary' then raise exception 'public summary';end if;
 raise exception using errcode='ZX999';
 exception when sqlstate 'ZX999' then null;
 end;
end $test$;
select public.gasteiz_catalog() as published,(select count(*) from gasteiz_private.proposal) proposals,(select version from supabase_migrations.schema_migrations where name='gasteiz_01e_catalog_review') migration;

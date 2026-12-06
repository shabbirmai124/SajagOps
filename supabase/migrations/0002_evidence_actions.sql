create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
create trigger properties_touch before update on public.properties for each row execute function public.touch_updated_at();
create trigger contractors_touch before update on public.contractors for each row execute function public.touch_updated_at();
create trigger obligations_touch before update on public.obligations for each row execute function public.touch_updated_at();
create trigger actions_touch before update on public.actions for each row execute function public.touch_updated_at();
create or replace function public.prevent_evidence_source_mutation() returns trigger language plpgsql set search_path='' as $$ begin if new.storage_path<>old.storage_path or new.sha256<>old.sha256 or new.original_filename<>old.original_filename or new.byte_size<>old.byte_size then raise exception 'Original evidence file metadata is immutable'; end if; return new; end $$;
create trigger evidence_source_immutable before update on public.evidence for each row execute function public.prevent_evidence_source_mutation();
create or replace function public.record_audit_event() returns trigger language plpgsql security definer set search_path='' as $$
declare org_id uuid; entity uuid; action_name text;
begin
 if tg_op='DELETE' then org_id:=old.organisation_id; entity:=old.id; action_name:=tg_table_name||'.deleted';
 elsif tg_op='UPDATE' then org_id:=new.organisation_id; entity:=new.id; action_name:=tg_table_name||'.updated';
 else org_id:=new.organisation_id; entity:=new.id; action_name:=tg_table_name||'.created'; end if;
 insert into public.audit_logs(organisation_id,actor_id,action,entity_type,entity_id,details) values(org_id,auth.uid(),action_name,tg_table_name,entity,jsonb_build_object('operation',tg_op));
 return coalesce(new,old);
end $$;
create trigger properties_audit after insert or update or delete on public.properties for each row execute function public.record_audit_event();
create trigger contractors_audit after insert or update or delete on public.contractors for each row execute function public.record_audit_event();
create trigger assets_audit after insert or update or delete on public.assets for each row execute function public.record_audit_event();
create trigger obligations_audit after insert or update or delete on public.obligations for each row execute function public.record_audit_event();
create trigger evidence_audit after insert or update or delete on public.evidence for each row execute function public.record_audit_event();
create trigger actions_audit after insert or update or delete on public.actions for each row execute function public.record_audit_event();

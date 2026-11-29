begin;

-- Links a parent to a student by the student's 8-character parent link code
-- (US-13). Linking the same pair again is a no-op. Returns the student's id.
create or replace function public.link_parent_to_student(
  p_parent_id uuid,
  p_code text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid;
begin
  select s.user_id into v_student_id
  from public.students s
  where s.parent_link_code = upper(trim(p_code));

  if v_student_id is null then
    raise exception 'invalid_code';
  end if;

  insert into public.parent_students (parent_id, student_id)
  values (p_parent_id, v_student_id)
  on conflict (parent_id, student_id) do nothing;

  -- Parents edit these settings (US-09), so the row must exist.
  insert into public.game_settings (student_id)
  values (v_student_id)
  on conflict (student_id) do nothing;

  return v_student_id;
end;
$$;

revoke execute on function public.link_parent_to_student(uuid, text)
  from public, anon, authenticated;
grant execute on function public.link_parent_to_student(uuid, text)
  to service_role;

-- Backfill: every existing student gets a game_settings row.
insert into public.game_settings (student_id)
select s.user_id from public.students s
on conflict (student_id) do nothing;

commit;

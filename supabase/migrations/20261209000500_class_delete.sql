-- Deleting classrooms (Dec 9, 2026).
--
-- A teacher can delete an archived classroom, and an archived classroom is
-- deleted automatically 30 days after it was archived. Students are never
-- deleted with it: they keep their character, XP, worlds and reports, lose the
-- classroom (students.classroom_id becomes null) and can join a new classroom
-- with its code. The classroom's report row is deleted with it (cascade).

-- 1. When was the classroom archived? Set and cleared by a trigger.
alter table public.classrooms
  add column archived_at timestamptz;

update public.classrooms
set archived_at = now()
where not is_active and archived_at is null;

create or replace function public.set_classroom_archived_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.is_active then
    new.archived_at := null;
  elsif old.is_active or old.archived_at is null then
    new.archived_at := now();
  end if;
  return new;
end;
$$;

create trigger classrooms_archived_at
  before update of is_active on public.classrooms
  for each row execute function public.set_classroom_archived_at();

-- 2. Students outlive their classroom.
alter table public.students
  alter column classroom_id drop not null;

alter table public.students
  drop constraint students_classroom_id_fkey;

alter table public.students
  add constraint students_classroom_id_fkey
  foreign key (classroom_id) references public.classrooms (class_id)
  on delete set null;

-- 3. Deletes classrooms archived more than 30 days ago; returns how many.
-- Called by the backend (service_role) before it lists classrooms.
create or replace function public.purge_expired_classrooms()
returns integer language plpgsql set search_path = '' as $$
declare v_count integer;
begin
  delete from public.classrooms
  where not is_active
    and archived_at < now() - interval '30 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.purge_expired_classrooms()
  from public, anon, authenticated;
grant execute on function public.purge_expired_classrooms()
  to service_role;

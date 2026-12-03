drop policy "read health docs" on storage.objects;

create policy "health viewer reads health docs" on storage.objects for select
using (
  bucket_id = 'health-docs'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'health_viewer'
);

drop policy "staff read all" on public.students;

create policy "staff read all" on public.students for select
using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'));

create or replace function public.get_student(sid uuid) returns public.students
language sql security invoker set search_path = '' as $$
  select * from public.students where id = sid
$$;

revoke execute on function public.get_student(uuid) from public, anon;
grant execute on function public.get_student(uuid) to authenticated;

revoke update on public.students from authenticated;
grant update (first_name, last_name) on public.students to authenticated;

drop policy "guardian links self" on public.guardians;

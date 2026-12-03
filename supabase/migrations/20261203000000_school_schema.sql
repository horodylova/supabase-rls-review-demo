create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  grade int not null,
  enrollment_status text not null default 'pending',
  staff_notes text
);

alter table public.families enable row level security;
alter table public.guardians enable row level security;
alter table public.students enable row level security;

create policy "guardian reads own family" on public.families for select
using (id in (select family_id from public.guardians where user_id = auth.uid()));

create policy "guardian reads own links" on public.guardians for select
using (user_id = auth.uid());

create policy "guardian links self" on public.guardians for insert
with check (user_id = auth.uid());

create policy "guardian reads own" on students for select
using (family_id in (select family_id from guardians where user_id = auth.uid()));

create policy "guardian updates own" on students for update
using (family_id in (select family_id from guardians where user_id = auth.uid()));

create policy "staff read all" on students for select
using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'staff');

create function get_student(sid uuid) returns students
language sql security definer as $$ select * from students where id = sid $$;

insert into storage.buckets (id, name, public) values ('health-docs', 'health-docs', false);

create policy "read health docs" on storage.objects for select
using (bucket_id = 'health-docs' and auth.role() = 'authenticated');

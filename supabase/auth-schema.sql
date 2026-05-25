-- GroundWork auth schema — run in Supabase > SQL Editor

-- ─── Profiles ────────────────────────────────────────────────────
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text default 'crew' check (role in ('admin', 'foreman', 'crew')),
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "profiles: read all"      on profiles for select to authenticated using (true);
create policy "profiles: update own"    on profiles for update to authenticated using (auth.uid() = id);
create policy "profiles: insert own"    on profiles for insert to authenticated with check (auth.uid() = id);

-- Auto-create profile on signup. First user automatically becomes admin.
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when (select count(*) from public.profiles) = 0 then 'admin' else 'crew' end
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── RLS on data tables ───────────────────────────────────────────
-- Authenticated users get full access for now.
-- Replace with role-specific delete policies when ready.

alter table categories              enable row level security;
alter table equipment               enable row level security;
alter table maintenance_tasks       enable row level security;
alter table maintenance_completions enable row level security;
alter table supplies                enable row level security;
alter table audit_log               enable row level security;
alter table settings                enable row level security;

create policy "auth:all" on categories              for all to authenticated using (true) with check (true);
create policy "auth:all" on equipment               for all to authenticated using (true) with check (true);
create policy "auth:all" on maintenance_tasks       for all to authenticated using (true) with check (true);
create policy "auth:all" on maintenance_completions for all to authenticated using (true) with check (true);
create policy "auth:all" on supplies                for all to authenticated using (true) with check (true);
create policy "auth:all" on audit_log               for all to authenticated using (true) with check (true);
create policy "auth:all" on settings                for all to authenticated using (true) with check (true);

-- GroundWork schema — run this in Supabase > SQL Editor
-- Drops and recreates all tables cleanly.

drop table if exists daily_checkouts         cascade;
drop table if exists work_orders             cascade;
drop table if exists fuel_log                cascade;
drop table if exists maintenance_completions cascade;
drop table if exists maintenance_tasks        cascade;
drop table if exists equipment                cascade;
drop table if exists categories               cascade;
drop table if exists supplies                 cascade;
drop table if exists audit_log               cascade;
drop table if exists settings                cascade;
drop table if exists profiles                cascade;

-- ─── Tables ───────────────────────────────────────────────────────

-- Mirrors auth.users; auto-populated by trigger below
create table profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text not null default 'crew' check (role in ('admin', 'foreman', 'crew')),
  created_at timestamptz default now()
);

create table categories (
  id    uuid primary key default gen_random_uuid(),
  name  text not null,
  emoji text,
  color text
);

create table equipment (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  asset_id    text,
  category_id uuid references categories(id) on delete set null,
  status      text default 'operational',
  make        text,
  model       text,
  year        int,
  serial      text,
  plate       text,
  color       text,
  value       numeric,
  purch_date  date,
  insurance   text,
  warranty    date,
  hours       numeric,
  fuel        text,
  assigned    text,
  location    text,
  notes       text,
  tags        text[] default '{}',
  img         text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create table maintenance_tasks (
  id          uuid primary key default gen_random_uuid(),
  eq_id       uuid references equipment(id) on delete cascade,
  name        text not null,
  type        text,
  freq        text,
  last_date   date,
  last_hours  numeric,
  int_hours   numeric,
  notes       text,
  est_cost    numeric
);

create table maintenance_completions (
  id       uuid primary key default gen_random_uuid(),
  task_id  uuid references maintenance_tasks(id) on delete cascade,
  date     date not null,
  hours    numeric,
  cost     numeric,
  tech     text,
  notes    text,
  ts       timestamptz default now()
);

create table supplies (
  id       uuid primary key default gen_random_uuid(),
  name     text not null,
  cat      text,
  unit     text,
  stock    numeric default 0,
  reorder  numeric,
  cost     numeric,
  supplier text,
  compat   text,
  location text
);

create table work_orders (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  eq_id        uuid references equipment(id) on delete set null,
  status       text not null default 'open' check (status in ('open','in_progress','completed','cancelled')),
  priority     text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  assigned_to  text,
  due_date     date,
  cost         numeric,
  notes        text,
  created_by   text,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

create table fuel_log (
  id         uuid primary key default gen_random_uuid(),
  eq_id      uuid references equipment(id) on delete cascade,
  date       date not null,
  gallons    numeric not null,
  price_gal  numeric,
  total      numeric,
  hours      numeric,
  filled_by  text,
  notes      text,
  ts         timestamptz default now()
);

create table audit_log (
  id     uuid primary key default gen_random_uuid(),
  type   text,
  name   text,
  detail text,
  ts     timestamptz default now(),
  src    text default 'user'
);

create table daily_checkouts (
  id              uuid primary key default gen_random_uuid(),
  date            date not null default current_date,
  item_name       text not null,
  eq_id           uuid references equipment(id) on delete set null,
  quantity        int not null default 1,
  taken_by        text,
  notes           text,
  checked_out_at  timestamptz not null default now(),
  returned_at     timestamptz
);

create table settings (
  id        int primary key default 1,
  due_days  int default 7,
  due_hours int default 10,
  constraint single_row check (id = 1)
);

insert into settings (id, due_days, due_hours) values (1, 7, 10);

-- ─── Permissions ─────────────────────────────────────────────────
grant usage  on schema public to anon, authenticated;
grant all    on all tables    in schema public to anon, authenticated;
grant all    on all sequences in schema public to anon, authenticated;

-- ─── RLS ──────────────────────────────────────────────────────────
alter table profiles                enable row level security;
alter table categories              enable row level security;
alter table equipment               enable row level security;
alter table maintenance_tasks       enable row level security;
alter table maintenance_completions enable row level security;
alter table supplies                enable row level security;
alter table work_orders             enable row level security;
alter table fuel_log                enable row level security;
alter table audit_log               enable row level security;
alter table daily_checkouts         enable row level security;
alter table settings                enable row level security;

-- Role helper: SECURITY DEFINER so it reads profiles without hitting RLS
create or replace function public.my_role()
returns text language sql security definer stable
as $$ select role from public.profiles where id = auth.uid() $$;

-- profiles: everyone reads; users update own name (not role); admin updates anything
create policy "profiles_select"       on profiles for select to authenticated using (true);
create policy "profiles_update_own"   on profiles for update to authenticated
  using  (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());
create policy "profiles_update_admin" on profiles for update to authenticated
  using  (public.my_role() = 'admin');

-- categories: all read; foreman+ write
create policy "categories_select" on categories for select to authenticated using (true);
create policy "categories_insert" on categories for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "categories_update" on categories for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "categories_delete" on categories for delete to authenticated using  (public.my_role() in ('admin','foreman'));

-- equipment: all read; foreman+ write
create policy "equipment_select" on equipment for select to authenticated using (true);
create policy "equipment_insert" on equipment for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "equipment_update" on equipment for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "equipment_delete" on equipment for delete to authenticated using  (public.my_role() in ('admin','foreman'));

-- maintenance_tasks: all read; foreman+ write
create policy "maint_tasks_select" on maintenance_tasks for select to authenticated using (true);
create policy "maint_tasks_insert" on maintenance_tasks for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "maint_tasks_update" on maintenance_tasks for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "maint_tasks_delete" on maintenance_tasks for delete to authenticated using  (public.my_role() in ('admin','foreman'));

-- maintenance_completions: all read; foreman+ insert; admin delete
create policy "maint_comp_select" on maintenance_completions for select to authenticated using (true);
create policy "maint_comp_insert" on maintenance_completions for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "maint_comp_update" on maintenance_completions for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "maint_comp_delete" on maintenance_completions for delete to authenticated using  (public.my_role() = 'admin');

-- supplies: all read; foreman+ write
create policy "supplies_select" on supplies for select to authenticated using (true);
create policy "supplies_insert" on supplies for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "supplies_update" on supplies for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "supplies_delete" on supplies for delete to authenticated using  (public.my_role() in ('admin','foreman'));

-- work_orders: all read; foreman+ write; admin delete
create policy "work_orders_select" on work_orders for select to authenticated using (true);
create policy "work_orders_insert" on work_orders for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "work_orders_update" on work_orders for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "work_orders_delete" on work_orders for delete to authenticated using  (public.my_role() = 'admin');

-- fuel_log: all read; foreman+ write
create policy "fuel_log_select" on fuel_log for select to authenticated using (true);
create policy "fuel_log_insert" on fuel_log for insert to authenticated with check (public.my_role() in ('admin','foreman'));
create policy "fuel_log_update" on fuel_log for update to authenticated using  (public.my_role() in ('admin','foreman'));
create policy "fuel_log_delete" on fuel_log for delete to authenticated using  (public.my_role() in ('admin','foreman'));

-- audit_log: all read + insert (app logs on every action); admin-only delete (clear log)
create policy "audit_select" on audit_log for select to authenticated using (true);
create policy "audit_insert" on audit_log for insert to authenticated with check (true);
create policy "audit_delete" on audit_log for delete to authenticated using  (public.my_role() = 'admin');

-- daily_checkouts: all read + insert; all update (return); foreman+ delete
create policy "checkouts_select" on daily_checkouts for select to authenticated using (true);
create policy "checkouts_insert" on daily_checkouts for insert to authenticated with check (true);
create policy "checkouts_update" on daily_checkouts for update to authenticated using (true);
create policy "checkouts_delete" on daily_checkouts for delete to authenticated using (public.my_role() in ('admin','foreman'));

-- settings: all read; admin-only write
create policy "settings_select" on settings for select to authenticated using (true);
create policy "settings_insert" on settings for insert to authenticated with check (public.my_role() = 'admin');
create policy "settings_update" on settings for update to authenticated using  (public.my_role() = 'admin');

-- ─── Auto-create profile on signup ────────────────────────────────
-- First user becomes admin; everyone after defaults to crew.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  assigned_role text;
begin
  select case when count(*) = 0 then 'admin' else 'crew' end
  into assigned_role
  from public.profiles;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    assigned_role
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

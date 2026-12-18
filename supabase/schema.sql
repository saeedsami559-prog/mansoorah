-- Mansoorah database schema for Supabase.
-- Run once: Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE).

-- E-mail that automatically becomes the admin when it signs up on the website.
create or replace function public.admin_email() returns text
language sql immutable as $$ select 'saeedsami559@gmail.com'::text $$;

-- Every admin e-mail (the team's working admin account plus the contact address).
create or replace function public.is_admin_email(e text) returns boolean
language sql immutable as $$
  select lower(coalesce(e, '')) in ('saeedsami559@gmail.com', 'saeedsami466@gmail.com')
$$;

-- ---------- Profiles (one per account) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'technician', 'admin')),
  created_at timestamptz not null default now()
);

-- The last 8 digits identify an Omani mobile, whatever the format (+968 9xxx xxxx, 9xxxxxxx …).
create or replace function public.phone_key(p text) returns text
language sql immutable as $$
  select nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 8), '')
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  requested text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
begin
  -- One phone number per account (checked before the safety net below, so the sign-up is refused).
  if public.phone_key(new.raw_user_meta_data ->> 'phone') is not null
     and not public.is_admin_email(new.email)
     and exists (select 1 from public.profiles
                 where public.phone_key(phone) = public.phone_key(new.raw_user_meta_data ->> 'phone')) then
    raise exception 'phone_taken';
  end if;
  begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    case
      when public.is_admin_email(new.email) then 'admin'
      when requested in ('technician', 'shop') then requested
      else 'customer'
    end
  )
  on conflict (id) do nothing;
  exception when others then
    -- Never block a sign-up because of the profile row; the app creates it on first login if missing.
    raise warning 'handle_new_user failed for %: %', new.email, sqlerrm;
  end;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- ---------- Bookings ----------
create table if not exists public.bookings (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  tech_id text not null,
  date date not null,
  slot text not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'cancelled')),
  total numeric(8, 3) not null check (total >= 0),
  payment text not null check (payment in ('omannet', 'card', 'thawani', 'cash')),
  customer jsonb not null,
  rating jsonb,
  completed_at date,
  created_at timestamptz not null default now()
);
create index if not exists bookings_user_idx on public.bookings (user_id);

-- ---------- Requests: technician applications, partner requests, contact messages ----------
create table if not exists public.requests (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('technician', 'partner-retail', 'partner-landlord', 'contact')),
  payload jsonb not null,
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);

-- ---------- Row-level security ----------
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.requests enable row level security;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

-- Self-heal: a user whose profile row is missing may create it, but never as admin.
drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own" on public.profiles
  for insert with check (
    id = auth.uid() and role in ('customer', 'technician', 'shop') and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- Users may only change their name and phone, never their role.
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;

drop policy if exists "bookings: insert own" on public.bookings;
create policy "bookings: insert own" on public.bookings
  for insert to authenticated with check (user_id = auth.uid() and status = 'upcoming' and rating is null);

drop policy if exists "bookings: read own or admin" on public.bookings;
create policy "bookings: read own or admin" on public.bookings
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "bookings: update own or admin" on public.bookings;
create policy "bookings: update own or admin" on public.bookings
  for update using (user_id = auth.uid() or public.is_admin());
revoke update on public.bookings from authenticated, anon;
grant update (status, date, slot, rating, completed_at) on public.bookings to authenticated;

-- Customers can only cancel, reschedule or rate their own completed bookings;
-- only the admin can mark a booking as completed.
create or replace function public.guard_booking_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if new.status = 'completed' and old.status <> 'completed' then
    raise exception 'Only the admin can mark a booking as completed';
  end if;
  if new.rating is distinct from old.rating and old.status <> 'completed' then
    raise exception 'Only completed bookings can be rated';
  end if;
  if old.status = 'cancelled' then
    raise exception 'Cancelled bookings cannot be changed';
  end if;
  return new;
end $$;
drop trigger if exists bookings_guard on public.bookings;
create trigger bookings_guard before update on public.bookings
  for each row execute function public.guard_booking_update();

drop policy if exists "requests: anyone can submit" on public.requests;
create policy "requests: anyone can submit" on public.requests
  for insert to anon, authenticated with check (
    status = 'new' and (user_id is null or user_id = auth.uid()) and pg_column_size(payload) < 8000
  );

drop policy if exists "requests: admin reads" on public.requests;
create policy "requests: admin reads" on public.requests
  for select using (public.is_admin());

drop policy if exists "requests: admin updates" on public.requests;
create policy "requests: admin updates" on public.requests
  for update using (public.is_admin());

-- If the admin account already existed before this script ran, promote it now.
insert into public.profiles (id, email, role)
select id, email, 'admin' from auth.users where public.is_admin_email(email)
on conflict (id) do update set role = 'admin';

-- =====================================================================
-- v1.1 – Admin site editor, trusted prices, booking stages
-- =====================================================================

-- ---------- Catalogue: the authoritative price (and optional text) per service ----------
create table if not exists public.catalog (
  slug text primary key,
  price numeric(8, 3) not null check (price >= 0),
  active boolean not null default true,
  title jsonb,          -- optional { "en": "...", "ar": "..." } override
  short jsonb,          -- optional { "en": "...", "ar": "..." } override
  updated_at timestamptz not null default now()
);
insert into public.catalog (slug, price) values
  ('smart-door-lock', 25), ('security-cameras', 30), ('video-doorbell', 18), ('smart-lighting', 20),
  ('iot-hub', 20), ('wifi-network', 15), ('smart-ac-controller', 12), ('tech-repair', 10),
  ('new-home-smart-starter', 55)
on conflict (slug) do nothing;

alter table public.catalog enable row level security;
drop policy if exists "catalog: anyone reads" on public.catalog;
create policy "catalog: anyone reads" on public.catalog for select using (true);
drop policy if exists "catalog: admin writes" on public.catalog;
create policy "catalog: admin writes" on public.catalog for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Site content edited from /admin (technician bios, availability, announcement) ----------
create table if not exists public.site_content (
  key text primary key check (key in ('technicians', 'announcement')),
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "site_content: anyone reads" on public.site_content;
create policy "site_content: anyone reads" on public.site_content for select using (true);
drop policy if exists "site_content: admin writes" on public.site_content;
create policy "site_content: admin writes" on public.site_content for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Booking stages (tracking timeline) ----------
alter table public.bookings add column if not exists stage text not null default 'requested'
  check (stage in ('requested', 'confirmed', 'on_the_way', 'done'));
-- Customers keep the same column rights as before (stage is admin-only via the guard below).
grant update (stage) on public.bookings to authenticated;

-- A booking's total must equal the catalogue price of an active service (no client-side price tampering).
create or replace function public.check_booking_price() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  expected numeric;
begin
  select price into expected from public.catalog where slug = new.slug and active;
  if expected is null then raise exception 'Unknown or inactive service %', new.slug; end if;
  if new.total <> expected then raise exception 'Price mismatch for %: expected %', new.slug, expected; end if;
  new.stage := 'requested';
  return new;
end $$;
drop trigger if exists bookings_price_check on public.bookings;
create trigger bookings_price_check before insert on public.bookings
  for each row execute function public.check_booking_price();

-- Only the admin moves a booking through its stages.
create or replace function public.guard_booking_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    if new.status = 'completed' then new.stage := 'done'; end if;
    return new;
  end if;
  if new.stage is distinct from old.stage then
    raise exception 'Only the admin can change the booking stage';
  end if;
  if new.status = 'completed' and old.status <> 'completed' then
    raise exception 'Only the admin can mark a booking as completed';
  end if;
  if new.rating is distinct from old.rating and old.status <> 'completed' then
    raise exception 'Only completed bookings can be rated';
  end if;
  if old.status = 'cancelled' then
    raise exception 'Cancelled bookings cannot be changed';
  end if;
  return new;
end $$;

-- ---------- Explicit API permissions ----------
-- Needed when the project was created with "Grant API access to new tables automatically" switched off.
-- Row-level security above still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert on public.bookings to authenticated;
grant insert on public.requests to anon, authenticated;
grant select, update on public.requests to authenticated;
grant select on public.catalog, public.site_content to anon, authenticated;
grant insert, update, delete on public.catalog, public.site_content to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Make the Data API see the new tables right away.
notify pgrst, 'reload schema';

-- =====================================================================
-- v1.2 – Technician dashboard, verified reviews, live booking updates
-- =====================================================================

-- ---------- Link a technician account to a technician profile (set by the admin) ----------
alter table public.profiles add column if not exists tech_id text;
grant update (tech_id) on public.profiles to authenticated;

drop policy if exists "profiles: admin updates" on public.profiles;
create policy "profiles: admin updates" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tech_id is distinct from old.tech_id and not public.is_admin() then
    raise exception 'Only the admin can link a technician profile';
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.my_tech_id() returns text
language sql stable security definer set search_path = public as $$
  select tech_id from public.profiles where id = auth.uid() and role = 'technician'
$$;
grant execute on function public.my_tech_id() to authenticated;

-- Technicians see and move forward the jobs assigned to their profile.
drop policy if exists "bookings: technician reads own jobs" on public.bookings;
create policy "bookings: technician reads own jobs" on public.bookings
  for select using (tech_id = public.my_tech_id());
drop policy if exists "bookings: technician updates own jobs" on public.bookings;
create policy "bookings: technician updates own jobs" on public.bookings
  for update using (tech_id = public.my_tech_id());

create or replace function public.guard_booking_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    if new.status = 'completed' then new.stage := 'done'; end if;
    return new;
  end if;
  -- The assigned technician: only the stage (and completing the job).
  if old.tech_id = public.my_tech_id() and old.user_id <> auth.uid() then
    if new.date is distinct from old.date or new.slot is distinct from old.slot
       or new.rating is distinct from old.rating or new.total is distinct from old.total
       or new.customer is distinct from old.customer or new.status = 'cancelled' then
      raise exception 'Technicians can only move a job through its stages';
    end if;
    if old.status <> 'upcoming' then raise exception 'This job is closed'; end if;
    if new.stage = 'done' or new.status = 'completed' then
      new.stage := 'done';
      new.status := 'completed';
      new.completed_at := coalesce(new.completed_at, current_date);
    end if;
    return new;
  end if;
  if new.stage is distinct from old.stage then
    raise exception 'Only the admin can change the booking stage';
  end if;
  if new.status = 'completed' and old.status <> 'completed' then
    raise exception 'Only the admin can mark a booking as completed';
  end if;
  if new.rating is distinct from old.rating and old.status <> 'completed' then
    raise exception 'Only completed bookings can be rated';
  end if;
  if old.status = 'cancelled' then
    raise exception 'Cancelled bookings cannot be changed';
  end if;
  return new;
end $$;

-- ---------- Verified reviews: ratings from completed bookings, first name only ----------
create or replace function public.public_reviews(p_tech text)
returns table (stars int, text text, at text, name text, slug text)
language sql stable security definer set search_path = public as $$
  select (rating ->> 'stars')::int,
         coalesce(rating ->> 'text', ''),
         coalesce(rating ->> 'at', completed_at::text, created_at::text),
         split_part(coalesce(customer ->> 'name', ''), ' ', 1),
         slug
  from public.bookings
  where tech_id = p_tech and rating is not null and status = 'completed'
  order by coalesce(rating ->> 'at', created_at::text) desc
  limit 20
$$;
grant execute on function public.public_reviews(text) to anon, authenticated;

-- ---------- Live updates (the customer's bookings list follows stage changes) ----------
do $$
begin
  alter publication supabase_realtime add table public.bookings;
exception when others then null;
end $$;

-- ---------- Live dashboard: totals only, no names, phones or addresses ----------
create or replace function public.public_stats()
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'bookings', (select count(*) from public.bookings),
    'completed', (select count(*) from public.bookings where status = 'completed'),
    'upcoming', (select count(*) from public.bookings where status = 'upcoming'),
    'cancelled', (select count(*) from public.bookings where status = 'cancelled'),
    'customers', (select count(*) from public.profiles where role = 'customer'),
    'ratings', (select count(*) from public.bookings where rating is not null),
    'avg_rating', (select round(avg((rating ->> 'stars')::numeric), 2) from public.bookings where rating is not null),
    'applications', (select count(*) from public.requests where kind = 'technician'),
    'partners', (select count(*) from public.requests where kind in ('partner-retail', 'partner-landlord')),
    'by_region', coalesce((select jsonb_object_agg(g, n) from (
        select coalesce(customer ->> 'governorate', 'other') g, count(*) n from public.bookings group by 1) x), '{}'::jsonb),
    'by_service', coalesce((select jsonb_object_agg(slug, n) from (
        select slug, count(*) n from public.bookings group by 1) y), '{}'::jsonb),
    'days', (select jsonb_agg(coalesce(n, 0) order by d) from (
        select d::date, (select count(*) from public.bookings b where b.created_at::date = d::date) n
        from generate_series(current_date - 13, current_date, interval '1 day') d) z)
  )
$$;
grant execute on function public.public_stats() to anon, authenticated;

-- ---------- Web push: each device that turned alerts on (the push function sends to them) ----------
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own push read" on public.push_subscriptions;
create policy "own push read" on public.push_subscriptions
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "own push insert" on public.push_subscriptions;
create policy "own push insert" on public.push_subscriptions
  for insert with check (user_id = auth.uid());
drop policy if exists "own push update" on public.push_subscriptions;
create policy "own push update" on public.push_subscriptions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own push delete" on public.push_subscriptions;
create policy "own push delete" on public.push_subscriptions
  for delete using (user_id = auth.uid());

-- ---------- Admin-only files (the pitch deck): private bucket, admin account only ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('admin-files', 'admin-files', false, 52428800)
on conflict (id) do update set public = false;

drop policy if exists "admin files read" on storage.objects;
create policy "admin files read" on storage.objects
  for select to authenticated using (bucket_id = 'admin-files' and public.is_admin());
drop policy if exists "admin files insert" on storage.objects;
create policy "admin files insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'admin-files' and public.is_admin());
drop policy if exists "admin files update" on storage.objects;
create policy "admin files update" on storage.objects
  for update to authenticated using (bucket_id = 'admin-files' and public.is_admin());
drop policy if exists "admin files delete" on storage.objects;
create policy "admin files delete" on storage.objects
  for delete to authenticated using (bucket_id = 'admin-files' and public.is_admin());

-- =====================================================================
-- v1.4 – Shop accounts (partner repair shops) and roles set by the admin
-- =====================================================================
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('customer', 'technician', 'shop', 'admin'));
-- Technician profiles that work for this shop (set by the admin).
alter table public.profiles add column if not exists shop_techs text[] not null default '{}';
grant update (role, shop_techs) on public.profiles to authenticated;

create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and (
    new.tech_id is distinct from old.tech_id
    or new.role is distinct from old.role
    or new.shop_techs is distinct from old.shop_techs
  ) then
    raise exception 'Only the admin can change roles and links';
  end if;
  -- The admin role comes only from the admin e-mail list.
  if new.role = 'admin' and not public.is_admin_email(new.email) then
    raise exception 'This account cannot be an admin';
  end if;
  return new;
end $$;

create or replace function public.my_shop_techs() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(shop_techs, '{}') from public.profiles where id = auth.uid() and role = 'shop'
$$;
grant execute on function public.my_shop_techs() to authenticated;

-- A shop sees the jobs of its own technicians (read only).
drop policy if exists "bookings: shop reads its technicians' jobs" on public.bookings;
create policy "bookings: shop reads its technicians' jobs" on public.bookings
  for select using (tech_id = any (public.my_shop_techs()));

-- ---------- v1.5 One phone number per account; technicians cannot book themselves (safe to re-run) ----------
-- (phone_key is defined at the top of this file.)

-- Sign-up asks this first, to show a clear message. It answers only yes or no.
create or replace function public.phone_available(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.phone_key(p) is null or not exists (
    select 1 from public.profiles
    where public.phone_key(phone) = public.phone_key(p) and id is distinct from auth.uid()
  )
$$;
revoke all on function public.phone_available(text) from public;
grant execute on function public.phone_available(text) to anon, authenticated;

-- New or changed numbers must be free. Accounts that already share a number keep working.
create or replace function public.guard_profile_phone() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.phone_key(new.phone) is not null
     and not public.is_admin_email(new.email)
     and (tg_op = 'INSERT' or public.phone_key(new.phone) is distinct from public.phone_key(old.phone))
     and exists (select 1 from public.profiles
                 where id <> new.id and public.phone_key(phone) = public.phone_key(new.phone)) then
    raise exception 'phone_taken';
  end if;
  return new;
end $$;
drop trigger if exists profiles_phone_unique on public.profiles;
create trigger profiles_phone_unique before insert or update of phone on public.profiles
  for each row execute function public.guard_profile_phone();

-- A technician cannot book himself: not from his own account, not with his own number,
-- and not from a second account that carries his number.
create or replace function public.guard_self_booking() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Technician and shop accounts receive work; only customer (and admin) accounts book.
  if exists (select 1 from public.profiles b where b.id = new.user_id and b.role in ('technician', 'shop')) then
    raise exception 'role_cannot_book';
  end if;
  if exists (
    select 1 from public.profiles t
    where t.tech_id = new.tech_id
      and (
        t.id = new.user_id
        or (public.phone_key(t.phone) is not null and (
              public.phone_key(t.phone) = public.phone_key(new.customer ->> 'phone')
              or public.phone_key(t.phone) = (select public.phone_key(c.phone) from public.profiles c where c.id = new.user_id)
            ))
      )
  ) then
    raise exception 'self_booking';
  end if;
  return new;
end $$;
drop trigger if exists bookings_no_self on public.bookings;
create trigger bookings_no_self before insert on public.bookings
  for each row execute function public.guard_self_booking();

-- ---------- Account consistency (safe to re-run) ----------
-- Every sign-in account gets exactly one profile; admins come only from is_admin_email().
insert into public.profiles (id, email, full_name, phone, role)
select u.id, u.email,
       coalesce(u.raw_user_meta_data ->> 'full_name', ''),
       -- A number another account already uses is left empty (one phone number per account).
       case when exists (select 1 from public.profiles x
                         where public.phone_key(x.phone) = public.phone_key(u.raw_user_meta_data ->> 'phone'))
            then '' else coalesce(u.raw_user_meta_data ->> 'phone', '') end,
       case
         when public.is_admin_email(u.email) then 'admin'
         when u.raw_user_meta_data ->> 'role' in ('technician', 'shop') then u.raw_user_meta_data ->> 'role'
         else 'customer'
       end
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Keep the profile e-mail in step with the sign-in e-mail.
update public.profiles p set email = u.email
from auth.users u
where u.id = p.id and p.email is distinct from u.email;

-- Nobody keeps the admin role unless their e-mail is on the admin list.
update public.profiles set role = 'customer'
where role = 'admin' and not public.is_admin_email(email);

notify pgrst, 'reload schema';

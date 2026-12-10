-- =====================================================================
-- אלפון רכסים: מסד הנתונים
-- מריצים פעם אחת ב-Supabase: SQL Editor > New query > מדביקים הכל > Run.
-- בטוח להריץ שוב: הקובץ לא מוחק נתונים קיימים.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- עזרים כלליים ----------

-- משתמש אמיתי: נכנס עם מייל או גוגל (לא רק עבר "אני לא רובוט")
create or replace function public.is_real_user() returns boolean
language sql stable as $$
  select auth.uid() is not null
     and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false;
$$;

-- ---------- מנהלים ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  created_at timestamptz not null default now()
);

-- רשום כמנהל (בלי קשר לאימות הדו-שלבי)
create or replace function public.is_admin_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- מנהל שעבר אימות דו-שלבי בכניסה הזו. רק הוא יכול לנהל.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin_user() and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

-- ---------- משפחות ----------
create or replace function public.valid_vis(v jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(v) = 'object' and not exists (
    select 1 from jsonb_each_text(v) e
    where e.key not in ('addr','home','m1','m2','fax','email') or e.value not in ('p','m','h')
  );
$$;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references auth.users(id) on delete cascade default auth.uid(),
  last_name text not null check (char_length(last_name) between 1 and 40),
  first_name text not null check (char_length(first_name) between 1 and 40),
  street text not null default '' check (char_length(street) <= 60),
  house_num text not null default '' check (char_length(house_num) <= 10),
  home text not null default '' check (char_length(home) <= 20),
  m1 text not null default '' check (char_length(m1) <= 20),
  m1_name text not null default '' check (char_length(m1_name) <= 30),
  m2 text not null default '' check (char_length(m2) <= 20),
  m2_name text not null default '' check (char_length(m2_name) <= 30),
  fax text not null default '' check (char_length(fax) <= 20),
  email text not null default '' check (char_length(email) <= 100),
  vis jsonb not null default '{"addr":"p","home":"m","m1":"m","m2":"m","fax":"m","email":"m"}'::jsonb check (public.valid_vis(vis)),
  in_print boolean not null default true,
  print_phones boolean not null default true,
  wants_updates boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  consent_at timestamptz,
  policy_version text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists families_status_last on public.families (status, last_name);

-- שמירה על הכללים: משתמש רגיל לא יכול לאשר את עצמו.
-- שינוי שם או כתובת מחזיר את הרשומה לאישור מנהל.
create or replace function public.families_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.owner_id := auth.uid();
    new.consent_at := now();
    new.created_at := now();
  else
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
    new.consent_at := old.consent_at;
    new.status := old.status;
    if (new.last_name, new.first_name, new.street, new.house_num)
       is distinct from (old.last_name, old.first_name, old.street, old.house_num) then
      new.status := 'pending';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists families_guard on public.families;
create trigger families_guard before insert or update on public.families
  for each row execute function public.families_guard();

-- ---------- עסקים ----------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null default auth.uid(),
  name text not null check (char_length(name) between 1 and 60),
  cat text not null default 'pro' check (cat in ('pro','food','books','pc','move','edu','car','other')),
  role text not null default '' check (char_length(role) <= 60),
  descr text not null default '' check (char_length(descr) <= 120),
  address text not null default '' check (char_length(address) <= 80),
  phone text not null check (char_length(phone) between 9 and 20),
  web text not null default '' check (char_length(web) <= 200 and (web = '' or web ~* '^https?://')),
  logo_path text not null default '' check (char_length(logo_path) <= 200),
  plan text not null default 'basic' check (plan in ('basic','promoted')),
  sponsored boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected','paused')),
  paid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.businesses_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.status := 'pending';
    new.sponsored := false;
    new.paid_until := null;
    new.created_at := now();
  else
    new.owner_id := old.owner_id;
    new.status := old.status;
    new.sponsored := old.sponsored;
    new.paid_until := old.paid_until;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists businesses_guard on public.businesses;
create trigger businesses_guard before insert or update on public.businesses
  for each row execute function public.businesses_guard();

-- ---------- הזמנות אלפון מודפס ----------
create table if not exists public.print_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null check (char_length(phone) between 9 and 20),
  address text not null check (char_length(address) between 1 and 120),
  copies int not null default 1 check (copies between 1 and 5),
  status text not null default 'new' check (status in ('new','paid','sent','cancelled')),
  created_at timestamptz not null default now()
);

create or replace function public.print_orders_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if (select count(*) from public.print_orders where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
    raise exception 'too_many_orders';
  end if;
  new.user_id := auth.uid();
  new.status := 'new';
  new.created_at := now();
  return new;
end $$;
drop trigger if exists print_orders_guard on public.print_orders;
create trigger print_orders_guard before insert on public.print_orders
  for each row execute function public.print_orders_guard();

-- ---------- הגדרות האתר ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.settings (id, data) values (1, '{
  "adSeconds": 8,
  "heroSeconds": 6,
  "printReq": {"enabled": false, "price": "", "payLink": "", "shipMsg": "האלפון המודפס יישלח בדואר אחרי סגירת ההזמנות."},
  "bizPrice": "",
  "bizPayLink": "",
  "subPrice": "",
  "subLink": "",
  "contactEmail": ""
}'::jsonb) on conflict (id) do nothing;

-- ---------- פרסומות ----------
create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  line text not null default '' check (char_length(line) <= 120),
  phone text not null default '' check (char_length(phone) <= 20),
  link text not null default '' check (char_length(link) <= 200 and (link = '' or link ~* '^https?://')),
  image_path text not null default '' check (char_length(image_path) <= 200),
  slots text[] not null default '{A,B,C,D,side}',
  active boolean not null default true,
  starts date,
  ends date,
  created_at timestamptz not null default now()
);

-- ---------- תמונות לראש העמוד ----------
create table if not exists public.hero_images (
  id uuid primary key default gen_random_uuid(),
  path text not null check (char_length(path) <= 200),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- מנויים (חיפוש לפי רחוב) ----------
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  until date not null,
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

-- ---------- יומן פעולות (אי אפשר למחוק ממנו) ----------
create table if not exists public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor uuid default auth.uid(),
  actor_email text default (auth.jwt() ->> 'email'),
  action text not null,
  target text not null default '',
  details jsonb not null default '{}'::jsonb
);

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r jsonb;
  v_target text;
  v_details jsonb := '{}'::jsonb;
begin
  if not public.is_admin_user() then return null; end if;
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  if tg_op = 'DELETE' then
    v_target := coalesce(r ->> 'id', '');
  else
    v_target := coalesce(r ->> 'name', nullif(concat_ws(', ', r ->> 'last_name', r ->> 'first_name'), ''), r ->> 'email', r ->> 'id', '');
    if r ? 'status' then v_details := jsonb_build_object('status', r ->> 'status'); end if;
  end if;
  insert into public.audit_log (action, target, details)
  values (tg_table_name || ':' || lower(tg_op), left(v_target, 120), v_details);
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['families','businesses','print_orders','settings','ads','hero_images','subscriptions','admins'] loop
    execute format('drop trigger if exists audit on public.%I', t);
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t);
  end loop;
end $$;

-- פעולה ידנית ביומן (הדפסה, ייצוא)
create or replace function public.log_action(p_action text, p_target text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  insert into public.audit_log (action, target) values (left(p_action, 60), left(coalesce(p_target, ''), 120));
end $$;

-- ---------- הגבלת קצב: נגד איסוף אוטומטי ----------
create table if not exists public.rate_hits (
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_user_at on public.rate_hits (user_id, at);

-- ---------- חיפוש באלפון ----------
-- השרת מחליט מה כל מבקר רואה. טלפונים וכתובות יוצאים מהשרת רק אחרי אימות.
create or replace function public.alfon_norm(t text) returns text
language sql immutable as $$
  select regexp_replace(translate(coalesce(t, ''), 'ךםןףץ', 'כמנפצ'), '[֑-ׇ"''״׳.\sוי-]', '', 'g');
$$;

create or replace function public.can_see(v text, member boolean) returns boolean
language sql immutable as $$
  select coalesce(v, 'h') = 'p' or (coalesce(v, 'h') = 'm' and member);
$$;

create or replace function public.viewer_kind() returns text
language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return 'guest'; end if;
  if public.is_admin() then return 'paid'; end if;
  if not public.is_real_user() then return 'human'; end if;
  if exists (select 1 from public.subscriptions where user_id = v_uid and until >= current_date) then return 'paid'; end if;
  if exists (select 1 from public.families where owner_id = v_uid and status = 'approved') then return 'member'; end if;
  return 'human';
end $$;

create or replace function public.alfon_search(
  p_q text default '', p_letter text default '', p_street text default '',
  p_limit int default 50, p_offset int default 0
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_kind text := public.viewer_kind();
  v_human boolean := v_kind <> 'guest';
  v_member boolean := v_kind in ('member', 'paid');
  v_paid boolean := v_kind = 'paid';
  v_nq text := public.alfon_norm(left(coalesce(p_q, ''), 60));
  v_total int;
  v_rows jsonb;
begin
  p_limit := least(greatest(coalesce(p_limit, 50), 1), 50);
  p_offset := greatest(coalesce(p_offset, 0), 0);
  if v_human then
    if (select count(*) from public.rate_hits where user_id = v_uid and at > now() - interval '10 minutes') >= 200 then
      raise exception 'rate_limited';
    end if;
    insert into public.rate_hits (user_id) values (v_uid);
    if random() < 0.01 then delete from public.rate_hits where at < now() - interval '1 day'; end if;
  end if;
  if not v_paid then p_street := ''; end if;

  with m as (
    select f.* from public.families f
    where f.status = 'approved'
      and (v_nq = ''
        or public.alfon_norm(f.last_name) like '%' || v_nq || '%'
        or public.alfon_norm(f.first_name) like '%' || v_nq || '%'
        or public.alfon_norm(f.last_name || f.first_name) like '%' || v_nq || '%'
        or public.alfon_norm(f.first_name || f.last_name) like '%' || v_nq || '%'
        or (v_paid and public.alfon_norm(f.street) like '%' || v_nq || '%'))
      and (coalesce(p_letter, '') = '' or left(f.last_name, 1) = p_letter)
      and (coalesce(p_street, '') = '' or f.street = p_street)
  ), page as (
    select m.*, row_number() over (order by m.last_name, m.first_name, m.id) as rn
    from m order by m.last_name, m.first_name, m.id
    limit p_limit offset p_offset
  )
  select (select count(*) from m),
    coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', p.id, 'last', p.last_name, 'first', p.first_name,
      'street', case when v_human and public.can_see(p.vis ->> 'addr', v_member) and p.street <> '' then p.street end,
      'num', case when v_human and public.can_see(p.vis ->> 'addr', v_member) and p.street <> '' then p.house_num end,
      'home', case when v_human and public.can_see(p.vis ->> 'home', v_member) and p.home <> '' then p.home end,
      'm1', case when v_human and public.can_see(p.vis ->> 'm1', v_member) and p.m1 <> '' then p.m1 end,
      'm1n', case when v_human and public.can_see(p.vis ->> 'm1', v_member) and p.m1 <> '' then p.m1_name end,
      'm2', case when v_human and public.can_see(p.vis ->> 'm2', v_member) and p.m2 <> '' then p.m2 end,
      'm2n', case when v_human and public.can_see(p.vis ->> 'm2', v_member) and p.m2 <> '' then p.m2_name end,
      'fax', case when v_human and public.can_see(p.vis ->> 'fax', v_member) and p.fax <> '' then p.fax end,
      'email', case when v_human and public.can_see(p.vis ->> 'email', v_member) and p.email <> '' then p.email end,
      'locked', v_human and (
        (p.home <> '' and not public.can_see(p.vis ->> 'home', v_member)) or
        (p.m1 <> '' and not public.can_see(p.vis ->> 'm1', v_member)) or
        (p.m2 <> '' and not public.can_see(p.vis ->> 'm2', v_member)))
    )) order by p.rn) from page p), '[]'::jsonb)
  into v_total, v_rows;

  return jsonb_build_object('total', v_total, 'rows', v_rows, 'viewer', v_kind);
end $$;

-- אותיות שיש בהן משפחות, ומספר המשפחות באלפון
create or replace function public.alfon_letters() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'total', (select count(*) from public.families where status = 'approved'),
    'letters', coalesce((select jsonb_agg(distinct left(last_name, 1)) from public.families where status = 'approved'), '[]'::jsonb)
  );
$$;

-- מצב המבקר הנוכחי
create or replace function public.me_status() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'kind', public.viewer_kind(),
    'real', public.is_real_user(),
    'admin_user', public.is_admin_user(),
    'sub_until', (select until from public.subscriptions where user_id = auth.uid())
  );
$$;

-- עסקים מאושרים, לכל מבקר
create or replace function public.public_businesses() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'name', name, 'cat', cat, 'role', role, 'descr', descr, 'address', address,
    'phone', phone, 'web', web, 'logo_path', logo_path, 'sponsored', sponsored
  ) order by sponsored desc, name), '[]'::jsonb)
  from public.businesses where status = 'approved';
$$;

-- ---------- פעולות מנהל לפי מייל ----------
create or replace function public.admin_add_subscription(p_email text, p_until date, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email));
  if v_uid is null then raise exception 'user_not_found'; end if;
  insert into public.subscriptions (user_id, email, until, note) values (v_uid, lower(trim(p_email)), p_until, coalesce(p_note, ''))
  on conflict (user_id) do update set until = excluded.until, note = excluded.note;
end $$;

create or replace function public.admin_add_admin(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email));
  if v_uid is null then raise exception 'user_not_found'; end if;
  insert into public.admins (user_id, email) values (v_uid, lower(trim(p_email))) on conflict (user_id) do nothing;
end $$;

-- ---------- הרשאות ----------
alter table public.admins enable row level security;
alter table public.families enable row level security;
alter table public.businesses enable row level security;
alter table public.print_orders enable row level security;
alter table public.settings enable row level security;
alter table public.ads enable row level security;
alter table public.hero_images enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_log enable row level security;
alter table public.rate_hits enable row level security;

-- מנהלים
drop policy if exists "admins read" on public.admins;
create policy "admins read" on public.admins for select to authenticated using (public.is_admin());
drop policy if exists "admins delete" on public.admins;
create policy "admins delete" on public.admins for delete to authenticated using (public.is_admin() and user_id <> auth.uid());

-- משפחות: כל משפחה רואה ועורכת רק את עצמה. מנהל רואה הכל.
drop policy if exists "family read own" on public.families;
create policy "family read own" on public.families for select to authenticated
  using (owner_id = auth.uid() or public.is_admin());
drop policy if exists "family insert" on public.families;
create policy "family insert" on public.families for insert to authenticated
  with check (public.is_real_user() or public.is_admin());
drop policy if exists "family update own" on public.families;
create policy "family update own" on public.families for update to authenticated
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists "family delete own" on public.families;
create policy "family delete own" on public.families for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- עסקים
drop policy if exists "business read own" on public.businesses;
create policy "business read own" on public.businesses for select to authenticated
  using (owner_id = auth.uid() or public.is_admin());
drop policy if exists "business insert" on public.businesses;
create policy "business insert" on public.businesses for insert to authenticated
  with check (public.is_real_user() or public.is_admin());
drop policy if exists "business update own" on public.businesses;
create policy "business update own" on public.businesses for update to authenticated
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists "business delete own" on public.businesses;
create policy "business delete own" on public.businesses for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- הזמנות: כל מי שעבר אימות יכול להזמין. רק מנהל רואה את כל ההזמנות.
drop policy if exists "orders insert" on public.print_orders;
create policy "orders insert" on public.print_orders for insert to authenticated with check (auth.uid() is not null);
drop policy if exists "orders read" on public.print_orders;
create policy "orders read" on public.print_orders for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "orders admin update" on public.print_orders;
create policy "orders admin update" on public.print_orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "orders admin delete" on public.print_orders;
create policy "orders admin delete" on public.print_orders for delete to authenticated using (public.is_admin());

-- הגדרות: כולם קוראים, רק מנהל משנה
drop policy if exists "settings read" on public.settings;
create policy "settings read" on public.settings for select to anon, authenticated using (true);
drop policy if exists "settings admin" on public.settings;
create policy "settings admin" on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- פרסומות: כולם רואים פרסומות פעילות, רק מנהל מנהל
drop policy if exists "ads read" on public.ads;
create policy "ads read" on public.ads for select to anon, authenticated using (
  (active and (starts is null or starts <= current_date) and (ends is null or ends >= current_date)) or public.is_admin());
drop policy if exists "ads admin" on public.ads;
create policy "ads admin" on public.ads for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- תמונות ראש העמוד
drop policy if exists "hero read" on public.hero_images;
create policy "hero read" on public.hero_images for select to anon, authenticated using (true);
drop policy if exists "hero admin" on public.hero_images;
create policy "hero admin" on public.hero_images for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- מנויים
drop policy if exists "subs read" on public.subscriptions;
create policy "subs read" on public.subscriptions for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "subs admin" on public.subscriptions;
create policy "subs admin" on public.subscriptions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- יומן: רק קריאה, ורק למנהל. אין מדיניות של עדכון או מחיקה, ולכן אף אחד לא יכול למחוק.
drop policy if exists "log read" on public.audit_log;
create policy "log read" on public.audit_log for select to authenticated using (public.is_admin());

-- גישה לטבלאות דרך האתר. מה שכל אחד רואה בפועל נקבע בכללים שלמעלה.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.settings, public.ads, public.hero_images to anon;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.alfon_search(text, text, text, int, int) to anon, authenticated;
grant execute on function public.alfon_letters() to anon, authenticated;
grant execute on function public.me_status() to anon, authenticated;
grant execute on function public.public_businesses() to anon, authenticated;

-- פונקציות מנהל: לא נגישות לאורחים (ובתוכן הן בודקות שוב שזה מנהל)
revoke execute on function public.log_action(text, text) from public, anon;
revoke execute on function public.admin_add_subscription(text, date, text) from public, anon;
revoke execute on function public.admin_add_admin(text) from public, anon;
grant execute on function public.log_action(text, text) to authenticated;
grant execute on function public.admin_add_subscription(text, date, text) to authenticated;
grant execute on function public.admin_add_admin(text) to authenticated;

-- ---------- קבצים: לוגואים, פרסומות ותמונות ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 512000, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 512000, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "media read" on storage.objects;
create policy "media read" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "media admin write" on storage.objects;
create policy "media admin write" on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media business logo" on storage.objects;
create policy "media business logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_real_user()
    and (storage.foldername(name))[1] = 'logos' and (storage.foldername(name))[2] = auth.uid()::text);

-- =====================================================================
-- אחרי שנכנסתם לאתר בפעם הראשונה עם המייל שלכם, הופכים אותו למנהל.
-- מחליפים את המייל בשורה הבאה, מסירים את שני המקפים מתחילתה, ומריצים רק אותה:
-- insert into public.admins (user_id, email) select id, email from auth.users where email = 'your@email.com';
-- =====================================================================

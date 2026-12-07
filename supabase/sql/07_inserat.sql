-- 07. Своя площадка объявлений «Grätzl Inserat» (docs/23)

create table if not exists public.inserat_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'private' check (kind in ('private','agent','developer')),
  display_name text not null check (length(display_name) between 2 and 80),
  company text, phone text, gisa text,
  verified text not null default 'email' check (verified in ('email','phone','checked')),
  terms_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now());

create table if not exists public.inserate (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','review','live','rejected','paused','expired')),
  reject_reason text,
  deal text check (deal in ('rent','buy')),
  kind text check (kind in ('apartment','house','dg','townhouse','wg_whole','wg_room','room')),
  title text check (length(title) <= 90), description text check (length(description) <= 6000),
  street text, house_no text, zip text, district int check (district between 1 and 23),
  lng double precision, lat double precision, show_exact boolean default true,
  top text, floor int, floors_total int,
  area numeric, rooms numeric, bedrooms int, bathrooms int, toilets int, wc_separate boolean,
  rooms_detail jsonb default '[]', outdoor jsonb default '{}',
  year_built int, condition text, energy_class text, hwb numeric, fgee numeric, heating text,
  price numeric, rent_net numeric, bk numeric, heating_cost numeric, vat numeric,
  included text[] default '{}', deposit numeric, deposit_months numeric,
  commission numeric, commission_note text, abloese numeric, reserve numeric,
  lease text check (lease in ('open','fixed')), lease_until date, available_from date, min_months int,
  wg jsonb default '{}',
  furnished text check (furnished in ('no','part','full')), furniture text[] default '{}',
  pets text check (pets in ('yes','no','ask')), painting text check (painting in ('yes','no','ask')), smoking boolean,
  features text[] default '{}',
  nearby jsonb default '[]',
  photos jsonb default '[]', plans jsonb default '[]',
  show_phone boolean default false,
  views int default 0,
  created_at timestamptz default now(), updated_at timestamptz default now(),
  submitted_at timestamptz, published_at timestamptz, expires_at timestamptz);
create index if not exists inserate_owner on public.inserate(owner);
create index if not exists inserate_status on public.inserate(status);

create table if not exists public.inserat_requests (
  id uuid primary key default gen_random_uuid(),
  inserat_id uuid not null references public.inserate(id) on delete cascade,
  sender uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null, email text not null, phone text, message text not null check (length(message) <= 2000),
  created_at timestamptz default now(), read_at timestamptz);

create table if not exists public.inserat_reports (
  id uuid primary key default gen_random_uuid(),
  inserat_id uuid not null references public.inserate(id) on delete cascade,
  reporter uuid default auth.uid(),
  reason text not null check (reason in ('scam','wrong','gone','duplicate','other')),
  note text check (length(note) <= 1000), created_at timestamptz default now(),
  handled_at timestamptz, decision text);

alter table public.inserat_profiles enable row level security;
alter table public.inserate enable row level security;
alter table public.inserat_requests enable row level security;
alter table public.inserat_reports enable row level security;

create or replace function private.ins_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce(private.is_admin(), false) $$;

create policy prof_own on public.inserat_profiles for all to authenticated
  using (user_id = auth.uid() or private.ins_admin()) with check (user_id = auth.uid() or private.ins_admin());

create policy ins_read on public.inserate for select to anon, authenticated
  using (status = 'live' or owner = auth.uid() or private.ins_admin());
create policy ins_insert on public.inserate for insert to authenticated with check (owner = auth.uid());
create policy ins_update on public.inserate for update to authenticated
  using (owner = auth.uid() or private.ins_admin()) with check (owner = auth.uid() or private.ins_admin());
create policy ins_delete on public.inserate for delete to authenticated using (owner = auth.uid() or private.ins_admin());

create policy req_insert on public.inserat_requests for insert to authenticated with check (sender = auth.uid());
create policy req_read on public.inserat_requests for select to authenticated using (
  sender = auth.uid() or private.ins_admin() or exists (select 1 from public.inserate i where i.id = inserat_id and i.owner = auth.uid()));
create policy req_mark on public.inserat_requests for update to authenticated using (
  exists (select 1 from public.inserate i where i.id = inserat_id and i.owner = auth.uid()));

create policy rep_insert on public.inserat_reports for insert to anon, authenticated with check (true);
create policy rep_admin on public.inserat_reports for select to authenticated using (private.ins_admin());
create policy rep_admin_upd on public.inserat_reports for update to authenticated using (private.ins_admin());

-- владелец не может сам опубликовать; правка опубликованного → снова на проверку; лимиты
create or replace function private.ins_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare adm boolean := private.ins_admin(); n int;
begin
  if tg_op = 'UPDATE' and current_setting('ins.bump', true) = '1' then return new; end if;
  new.updated_at := now();
  if tg_op = 'INSERT' then
    select count(*) into n from inserate where owner = new.owner;
    if not adm and n >= 20 then raise exception 'Слишком много объявлений'; end if;
    new.views := 0; new.published_at := null; new.expires_at := null; new.reject_reason := null;
    if not adm and new.status not in ('draft','review') then new.status := 'draft'; end if;
  else
    if not adm then
      new.owner := old.owner; new.views := old.views; new.reject_reason := case when new.status = 'review' then null else old.reject_reason end;
      new.published_at := old.published_at; new.expires_at := old.expires_at;
      if new.status = 'live' and old.status <> 'live' and not (old.status = 'paused' and old.published_at is not null and old.expires_at > now()) then new.status := old.status; end if;
      if new.status not in ('draft','review','paused','live') then new.status := old.status; end if;
      if old.status = 'live' and new.status = 'live' and (
           new.price is distinct from old.price or new.rent_net is distinct from old.rent_net
        or new.lng is distinct from old.lng or new.lat is distinct from old.lat
        or new.photos is distinct from old.photos or new.title is distinct from old.title
        or new.description is distinct from old.description) then new.status := 'review'; end if;
      if old.status = 'paused' and new.status = 'live' and old.published_at is null then new.status := 'paused'; end if;
    end if;
  end if;
  if new.status = 'review' and (tg_op = 'INSERT' or old.status <> 'review') then
    new.submitted_at := now();
    if not adm then
      select count(*) into n from inserate where owner = new.owner and status in ('review','live') and id <> new.id;
      if n >= 3 and not exists (select 1 from inserat_profiles p where p.user_id = new.owner and p.kind <> 'private') then
        raise exception 'Частное лицо может держать до 3 активных объявлений'; end if;
    end if;
  end if;
  if new.status = 'live' and (tg_op = 'INSERT' or old.status <> 'live') and adm then
    new.published_at := coalesce(new.published_at, now()); new.expires_at := now() + interval '60 days';
  end if;
  return new;
end $$;
drop trigger if exists ins_guard on public.inserate;
create trigger ins_guard before insert or update on public.inserate for each row execute function private.ins_guard();

create or replace function private.prof_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not private.ins_admin() then new.verified := case when tg_op = 'INSERT' then 'email' else old.verified end; end if;
  return new;
end $$;
drop trigger if exists prof_guard on public.inserat_profiles;
create trigger prof_guard before insert or update on public.inserat_profiles for each row execute function private.prof_guard();

-- ближайшее к точке: транспорт, магазины, школы, врачи, парки, спорт
create or replace function public.inserat_nearby(p_lng double precision, p_lat double precision)
returns jsonb language sql stable security definer set search_path = public, extensions as $$
  with pt as (select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography g),
  mp as (
    select m.layer, m.sub, m.name, round(st_distance(m.g::geography, pt.g))::int d
    from map_points m, pt where st_dwithin(m.g::geography, pt.g, 1200)
      and m.layer in ('stop','school','kiga','doc','fit','play','pool','sport','hosp')),
  shops as (
    select o.kind, o.brand, o.name, round(st_distance(o.g::geography, pt.g))::int d
    from osm_poi o, pt where st_dwithin(o.g::geography, pt.g, 1000) and o.kind in ('shop','pharmacy')),
  green as (
    select gg.name, gg.area_m2, round(st_distance(gg.geom::geography, pt.g))::int d
    from geo_green gg, pt where st_dwithin(gg.geom::geography, pt.g, 1000) and gg.area_m2 > 5000),
  items as (
    (select 'transit' cat, case sub when 'u' then 'U-Bahn' when 's' then 'S-Bahn' when 'tram' then 'Straßenbahn' else 'Bus' end typ,
       name, min(d) d from mp where layer = 'stop' group by 2, 3 order by min(d))
    union all (select 'shop', coalesce(nullif(brand,'Другие'), 'Supermarkt'), coalesce(name, brand), min(d) from shops where kind = 'shop' group by 2, 3)
    union all (select 'pharmacy', 'Apotheke', coalesce(name,'Apotheke'), min(d) from shops where kind = 'pharmacy' group by 2, 3)
    union all (select case layer when 'school' then 'school' when 'kiga' then 'kiga' when 'doc' then 'doctor' when 'hosp' then 'doctor'
                 when 'play' then 'play' else 'sport' end,
               case layer when 'school' then 'Schule' when 'kiga' then 'Kindergarten' when 'doc' then 'Arzt' when 'hosp' then 'Spital'
                 when 'play' then 'Spielplatz' when 'fit' then 'Fitnessstudio' when 'pool' then 'Bad' else 'Sport' end,
               coalesce(name, '—'), min(d) from mp where layer <> 'stop' group by 1, 2, 3)
    union all (select 'park', 'Park', coalesce(name, 'Grünfläche'), min(d) from green group by 2, 3)),
  ranked as (select *, row_number() over (partition by cat, case when cat = 'transit' then typ else '' end order by d) rn from items)
  select coalesce(jsonb_agg(jsonb_build_object('cat', cat, 'type', typ, 'name', name, 'm', d, 'min', greatest(1, round(d / 80.0)::int)) order by cat, d), '[]')
  from ranked where rn <= case cat when 'transit' then 2 when 'shop' then 6 when 'doctor' then 3 else 2 end;
$$;
revoke execute on function public.inserat_nearby(double precision, double precision) from public, anon;
grant execute on function public.inserat_nearby(double precision, double precision) to authenticated;

create or replace function public.ins_is_admin() returns boolean language sql stable security definer set search_path = public as $$ select private.ins_admin() $$;
grant execute on function public.ins_is_admin() to authenticated;
create or replace function public.inserat_owner_info(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', p.display_name, 'kind', p.kind, 'verified', p.verified, 'company', p.company,
    'phone', case when i.show_phone then p.phone end, 'since', p.created_at)
  from inserate i join inserat_profiles p on p.user_id = i.owner
  where i.id = p_id and (i.status = 'live' or i.owner = auth.uid() or private.ins_admin()) $$;
grant execute on function public.inserat_owner_info(uuid) to anon, authenticated;
-- просмотры: обходит ins_guard через флаг ins.bump
create or replace function public.inserat_view(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('ins.bump', '1', true);
  update inserate set views = views + 1 where id = p_id and status = 'live' and owner is distinct from auth.uid();
  perform set_config('ins.bump', '', true);
end $$;
grant execute on function public.inserat_view(uuid) to anon, authenticated;

-- хранилище фото и планов: публичное чтение, запись только в свою папку
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inserate', 'inserate', true, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy ins_files_write on storage.objects for insert to authenticated
  with check (bucket_id = 'inserate' and (storage.foldername(name))[1] = auth.uid()::text);
create policy ins_files_update on storage.objects for update to authenticated
  using (bucket_id = 'inserate' and (storage.foldername(name))[1] = auth.uid()::text);
create policy ins_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'inserate' and ((storage.foldername(name))[1] = auth.uid()::text or private.ins_admin()));
-- удаление через API требует права чтения своих файлов
create policy ins_files_read_own on storage.objects for select to authenticated
  using (bucket_id = 'inserate' and ((storage.foldername(name))[1] = auth.uid()::text or private.ins_admin()));

-- 10. Тарифы для размещения (решение 7.12.2026): ищущим всё бесплатно, публикация объявлений — по тарифу.
-- Применено миграцией inserat_plans. Оплата пока вручную: админ включает тариф в разделе «Проверка».
alter table public.inserat_profiles add column if not exists plan text check (plan in ('private','agent','developer')),
  add column if not exists plan_until date;
create table if not exists public.inserat_plan_requests (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan text not null check (plan in ('private','agent','developer')), period text check (period in ('month','year')),
  note text check (length(note) <= 500), created_at timestamptz default now(), handled_at timestamptz);
alter table public.inserat_plan_requests enable row level security;
-- RLS: вставить свою заявку; читать свои (админ — все); обновлять — только админ
-- private.prof_guard: не-админ не может менять verified / plan / plan_until
-- public.inserat_plan_active(uuid): plan задан и plan_until >= сегодня
-- private.ins_guard: при отправке на проверку без тарифа → 'Чтобы опубликовать объявление, нужен тариф';
--   тариф private → не больше 3 объявлений в статусах review/live
-- Владельцам уже опубликованных объявлений выдан тариф на 30 дней.

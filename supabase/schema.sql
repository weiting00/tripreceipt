-- TripReceipt Align 雲端同步（Supabase Auth 版）
-- 在 Supabase SQL Editor 執行一次即可。

create table if not exists public.app_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

drop policy if exists "workspace read" on public.app_state;
drop policy if exists "workspace insert" on public.app_state;
drop policy if exists "workspace update" on public.app_state;
drop policy if exists "app_state_select_own" on public.app_state;
drop policy if exists "app_state_insert_own" on public.app_state;
drop policy if exists "app_state_update_own" on public.app_state;

create policy "app_state_select_own" on public.app_state
  for select using (auth.uid() = user_id);
create policy "app_state_insert_own" on public.app_state
  for insert with check (auth.uid() = user_id);
create policy "app_state_update_own" on public.app_state
  for update using (auth.uid() = user_id);

-- 圖片 bucket（私有）：路徑規則 {user_id}/{imageId}.jpg
insert into storage.buckets (id, name, public)
values ('receipt-images', 'receipt-images', false)
on conflict (id) do nothing;

drop policy if exists "receipt images read" on storage.objects;
drop policy if exists "receipt images insert" on storage.objects;
drop policy if exists "receipt images update" on storage.objects;
drop policy if exists "receipt images read own" on storage.objects;
drop policy if exists "receipt images insert own" on storage.objects;
drop policy if exists "receipt images update own" on storage.objects;

create policy "receipt images read own" on storage.objects
  for select using (bucket_id = 'receipt-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "receipt images insert own" on storage.objects
  for insert with check (bucket_id = 'receipt-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "receipt images update own" on storage.objects
  for update using (bucket_id = 'receipt-images' and auth.uid()::text = (storage.foldername(name))[1]);

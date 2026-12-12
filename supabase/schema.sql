-- Run this ONCE in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run

-- 1) Portfolios table (one portfolio per user). Only the backend (service role key) reads/writes it.
create table if not exists public.portfolios (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  slug       text unique not null,
  data       jsonb not null,
  template   text not null,
  theme      text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists portfolios_slug_idx on public.portfolios (slug);

-- Row level security ON with no policies = browsers using the anon key cannot touch this table.
alter table public.portfolios enable row level security;

-- 2) Public image bucket (profile photo, college logo, project pictures)
insert into storage.buckets (id, name, public)
values ('portfolio-images', 'portfolio-images', true)
on conflict (id) do nothing;

-- Anyone can view images (portfolios are public pages)
drop policy if exists "portfolio images are public" on storage.objects;
create policy "portfolio images are public" on storage.objects
  for select using (bucket_id = 'portfolio-images');

-- Logged-in users can upload/replace/delete ONLY inside their own folder (<user-id>/...)
drop policy if exists "users upload own images" on storage.objects;
create policy "users upload own images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users update own images" on storage.objects;
create policy "users update own images" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users delete own images" on storage.objects;
create policy "users delete own images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio-images' and (storage.foldername(name))[1] = auth.uid()::text);

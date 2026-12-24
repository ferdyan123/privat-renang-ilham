-- Landing page: jalankan SEKALI di Supabase → SQL Editor. Aman kalau kejalan dua kali.
-- Cuma nambah tabel & bucket baru, data yang sudah ada nggak disentuh.

create table if not exists public.lp_media (
  id uuid primary key default gen_random_uuid(),
  jenis text not null check (jenis in ('foto', 'testimoni')),
  url text not null,
  path text not null,
  keterangan text,
  lebar integer not null default 4,
  tinggi integer not null default 3,
  urutan integer not null default 0,
  tampil boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lp_setting (
  id text primary key default 'default' check (id = 'default'),
  judul text,
  subjudul text,
  nomor_wa text,
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.lp_media, public.lp_setting to anon, authenticated;

-- Dashboard ini akses database pakai anon key, jadi izinnya ikut pola itu.
alter table public.lp_media enable row level security;
alter table public.lp_setting enable row level security;
drop policy if exists "lp_media akses app" on public.lp_media;
create policy "lp_media akses app" on public.lp_media for all to anon, authenticated using (true) with check (true);
drop policy if exists "lp_setting akses app" on public.lp_setting;
create policy "lp_setting akses app" on public.lp_setting for all to anon, authenticated using (true) with check (true);

-- Bucket foto: publik, cuma gambar JPG, maks 5 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('landing', 'landing', true, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "landing lihat" on storage.objects;
create policy "landing lihat" on storage.objects for select to anon, authenticated using (bucket_id = 'landing');
drop policy if exists "landing upload" on storage.objects;
create policy "landing upload" on storage.objects for insert to anon, authenticated with check (bucket_id = 'landing');
drop policy if exists "landing hapus" on storage.objects;
create policy "landing hapus" on storage.objects for delete to anon, authenticated using (bucket_id = 'landing');

notify pgrst, 'reload schema';

-- Jalankan SEKALI di Supabase: SQL Editor -> New query -> tempel semua -> Run.
-- Aman dijalankan ulang.

-- ========== Tabel ==========
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  since date
);
create table if not exists memories (
  id text primary key,
  title text not null,
  date date not null,
  story_mochi text not null default '',
  story_amoy text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists photos (
  id text primary key,
  memory_id text not null references memories(id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now()
);
create table if not exists events (
  id text primary key,
  title text not null,
  date date not null,
  at_time text not null default '',
  who text not null default 'both',
  yearly boolean not null default false,
  note text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists money (
  id text primary key,
  type text not null,
  amount numeric not null,
  cat text not null default '',
  date date not null,
  who text not null default 'both',
  note text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists chat (
  id text primary key,
  from_who text not null,
  text text not null,
  ts bigint not null
);

-- ========== Keamanan: hanya user yang sudah login yang boleh baca/tulis ==========
do $$
declare t text;
begin
  foreach t in array array['settings','memories','photos','events','money','chat'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "kita_all" on %I', t);
    execute format('create policy "kita_all" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ========== Penyimpanan foto ==========
insert into storage.buckets (id, name, public)
values ('kita-photos', 'kita-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "kita_photos_insert" on storage.objects;
drop policy if exists "kita_photos_update" on storage.objects;
drop policy if exists "kita_photos_delete" on storage.objects;
create policy "kita_photos_insert" on storage.objects for insert to authenticated with check (bucket_id = 'kita-photos');
create policy "kita_photos_update" on storage.objects for update to authenticated using (bucket_id = 'kita-photos');
create policy "kita_photos_delete" on storage.objects for delete to authenticated using (bucket_id = 'kita-photos');

-- ========== Realtime (pasangan langsung melihat perubahan) ==========
do $$
declare t text;
begin
  foreach t in array array['settings','memories','photos','events','money','chat'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

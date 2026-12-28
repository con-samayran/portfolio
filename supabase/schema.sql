-- ============================================================================
-- Samayran Dual-Portfolio — Supabase Schema & Storage Setup
-- Paste this entire script into Supabase -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Site Settings (JSONB single-row store)
create table if not exists public.site_settings (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);

-- 2. Portfolio Projects (UI/UX Design & Video Editing)
create table if not exists public.projects (
  id text primary key,
  category text not null check (category in ('uiux', 'video')),
  title text not null,
  description text not null default '',
  tool_tag text not null default '',
  client_year text not null default '',
  media_url text not null default '',
  media_type text not null default 'none' check (media_type in ('image', 'video', 'embed', 'none')),
  external_url text not null default '',
  problem text not null default '',
  process text not null default '',
  outcome text not null default '',
  metrics text not null default '',
  figma_url text not null default '',
  aspect_ratio text not null default '16:9' check (aspect_ratio in ('16:9', '9:16')),
  duration text not null default '',
  role text not null default '',
  color_grade_note text not null default '',
  featured boolean not null default false,
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz default now()
);

-- Safe migrations for existing deployments
alter table public.projects add column if not exists problem text not null default '';
alter table public.projects add column if not exists process text not null default '';
alter table public.projects add column if not exists outcome text not null default '';
alter table public.projects add column if not exists metrics text not null default '';
alter table public.projects add column if not exists figma_url text not null default '';
alter table public.projects add column if not exists aspect_ratio text not null default '16:9';
alter table public.projects add column if not exists duration text not null default '';
alter table public.projects add column if not exists role text not null default '';
alter table public.projects add column if not exists color_grade_note text not null default '';
alter table public.projects add column if not exists thumbnail_url text not null default '';
alter table public.projects add column if not exists comparison_enabled boolean not null default false;
alter table public.projects add column if not exists comparison_title text not null default '';
alter table public.projects add column if not exists comparison_description text not null default '';
alter table public.projects add column if not exists comparison_tool text not null default '';
alter table public.projects add column if not exists before_image_url text not null default '';
alter table public.projects add column if not exists after_image_url text not null default '';
alter table public.projects add column if not exists before_label text not null default 'RAW';
alter table public.projects add column if not exists after_label text not null default 'GRADED';
alter table public.projects add column if not exists comparison_meta text not null default '';
alter table public.projects add column if not exists desktop_preview_enabled boolean not null default true;
alter table public.projects add column if not exists mobile_preview_enabled boolean not null default true;
alter table public.projects add column if not exists default_preview_device text not null default 'web';
alter table public.projects add column if not exists desktop_screenshots jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists mobile_screenshots jsonb not null default '[]'::jsonb;

-- 3. Resume Configuration
create table if not exists public.resume_config (
  id text primary key,
  file_name text not null,
  file_url text not null default '',
  file_type text not null default 'none' check (file_type in ('pdf', 'doc', 'docx', 'link', 'none')),
  updated_at timestamptz default now()
);

-- 4. Real-Time Analytics Events
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('visit', 'tab_switch', 'video_play', 'resume_download', 'inquiry')),
  tab text check (tab in ('uiux', 'video')),
  detail text not null default '',
  event_date date not null default current_date,
  created_at timestamptz default now()
);

-- 5. Contact Inquiries
create table if not exists public.inquiries (
  id text primary key,
  name text not null,
  email text not null,
  discipline text not null check (discipline in ('uiux', 'video')),
  message text not null,
  created_at timestamptz default now()
);

-- 6. Public Storage Bucket for Uploaded Videos, Screenshots & Resume
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

-- Allow public read access to uploaded portfolio media
drop policy if exists "Public Read Portfolio Media" on storage.objects;
create policy "Public Read Portfolio Media"
  on storage.objects for select
  using (bucket_id = 'portfolio-media');

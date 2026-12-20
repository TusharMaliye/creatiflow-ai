-- CreatiFlow AI - Supabase Database Schema & Row Level Security (RLS)
-- Applied cleanly via migration or Supabase Dashboard -> SQL Editor.

-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES TABLE
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null default 'Creative Director',
  role text not null default 'Designer & Builder',
  avatar_url text,
  default_mode text not null default 'image' check (default_mode in ('image', 'video')),
  default_aspect_ratio text not null default '16:9',
  default_style text not null default 'cinematic',
  ask_before_generating boolean not null default true,
  review_before_generating boolean not null default false,
  selected_agent_model text,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users can delete their own profile" on public.profiles;
create policy "Users can delete their own profile"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id);

-- ============================================================================
-- 2. CONVERSATIONS TABLE
-- ============================================================================
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New creative session',
  mode text not null default 'image' check (mode in ('image', 'video')),
  fal_conversation_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_user_updated
  on public.conversations (user_id, updated_at desc);

alter table public.conversations enable row level security;
revoke all on public.conversations from anon;
grant select, insert, update, delete on public.conversations to authenticated;

drop policy if exists "Users can view their own conversations" on public.conversations;
create policy "Users can view their own conversations"
  on public.conversations for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own conversations" on public.conversations;
create policy "Users can create their own conversations"
  on public.conversations for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own conversations" on public.conversations;
create policy "Users can update their own conversations"
  on public.conversations for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own conversations" on public.conversations;
create policy "Users can delete their own conversations"
  on public.conversations for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. MESSAGES TABLE
-- ============================================================================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  mode text check (mode in ('image', 'video')),
  aspect_ratio text,
  style text,
  attachments jsonb not null default '[]'::jsonb,
  fal_response_id text,
  status text default 'completed',
  phase text,
  activities jsonb not null default '[]'::jsonb,
  pending_inputs jsonb not null default '[]'::jsonb,
  usage jsonb,
  error text,
  error_code text,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at asc);

create index if not exists idx_messages_user_id
  on public.messages (user_id);

alter table public.messages enable row level security;
revoke all on public.messages from anon;
grant select, insert, update, delete on public.messages to authenticated;

drop policy if exists "Users can view their own messages" on public.messages;
create policy "Users can view their own messages"
  on public.messages for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own messages" on public.messages;
create policy "Users can insert their own messages"
  on public.messages for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can update their own messages" on public.messages;
create policy "Users can update their own messages"
  on public.messages for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own messages" on public.messages;
create policy "Users can delete their own messages"
  on public.messages for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 4. GENERATIONS TABLE
-- ============================================================================
create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  message_id uuid references public.messages(id) on delete set null,
  generation_type text not null check (generation_type in ('image', 'video')),
  prompt text not null,
  model_name text not null,
  output_url text not null default '',
  mime_type text,
  aspect_ratio text,
  style text,
  duration_seconds integer,
  artifact_id text,
  status text not null default 'queued' check (status in ('queued', 'in_progress', 'completed', 'failed', 'cancelled')),
  error text,
  created_at timestamptz not null default now()
);

create index if not exists idx_generations_user_created
  on public.generations (user_id, created_at desc);

create index if not exists idx_generations_conversation
  on public.generations (conversation_id);

create index if not exists idx_generations_message_id
  on public.generations (message_id);

alter table public.generations enable row level security;
revoke all on public.generations from anon;
grant select, insert, update, delete on public.generations to authenticated;

drop policy if exists "Users can view their own generations" on public.generations;
create policy "Users can view their own generations"
  on public.generations for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own generations" on public.generations;
create policy "Users can insert their own generations"
  on public.generations for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users can update their own generations" on public.generations;
create policy "Users can update their own generations"
  on public.generations for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own generations" on public.generations;
create policy "Users can delete their own generations"
  on public.generations for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 5. TRIGGERS: updated_at & automatic profile creation on signup
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      split_part(coalesce(new.email, 'Creator'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any users who signed up before this migration ran
insert into public.profiles (id, email, display_name)
select
  u.id,
  u.email,
  coalesce(
    u.raw_user_meta_data ->> 'display_name',
    u.raw_user_meta_data ->> 'full_name',
    split_part(coalesce(u.email, 'Creator'), '@', 1)
  )
from auth.users u
on conflict (id) do nothing;

-- ============================================================================
-- 6. SUPABASE STORAGE: Reference images & videos bucket + RLS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'references',
  'references',
  true,
  52428800, -- 50 MB max
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do nothing;

-- Public read access allows fal.ai servers to fetch uploaded reference URLs.
-- Writes/updates/deletes are strictly scoped to the owning user's folder: {auth.uid()}/...
drop policy if exists "Public can read reference media" on storage.objects;
create policy "Public can read reference media"
  on storage.objects for select
  using (bucket_id = 'references');

drop policy if exists "Users can upload their own reference media" on storage.objects;
create policy "Users can upload their own reference media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'references'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update their own reference media" on storage.objects;
create policy "Users can update their own reference media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'references'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'references'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete their own reference media" on storage.objects;
create policy "Users can delete their own reference media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'references'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';


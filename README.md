# My Planner

Small React + Vite planner app that syncs tasks/goals to Supabase.

Prerequisites
- Node.js (16+)
- npm
- A Supabase project (you'll need the project URL and anon key)

Quick start

1. Install dependencies

```bash
npm install
```

2. Run the dev server

```bash
npm run dev
```

3. Open http://localhost:5173

Supabase setup
- In `src/App.jsx` replace `SUPABASE_URL` and `SUPABASE_KEY` with your project URL and anon key (or wire them into a safer env/config).
- Create a custom `users` table plus RPC functions for signup/login. Run this whole script in the Supabase SQL editor:

```sql
create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

drop function if exists public.register_user(text, text);
drop function if exists public.authenticate_user(text, text);

create or replace function public.register_user(p_email text, p_password text)
returns table (id uuid, email text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  return query
  insert into public.users (email, password_hash)
  values (lower(trim(p_email)), extensions.crypt(p_password, extensions.gen_salt('bf')))
  returning public.users.id, public.users.email, public.users.created_at;
exception when unique_violation then
  raise exception 'Email already exists';
end;
$$;

create or replace function public.authenticate_user(p_email text, p_password text)
returns table (id uuid, email text, created_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  return query
  select u.id, u.email, u.created_at
  from public.users as u
  where u.email = lower(trim(p_email))
    and u.password_hash = extensions.crypt(p_password, u.password_hash)
  limit 1;
end;
$$;

alter table public.tasks add column if not exists user_id uuid;
alter table public.goals add column if not exists user_id uuid;

alter table public.tasks disable row level security;
alter table public.goals disable row level security;
```

If you still get `relation "public.users" does not exist`, it means the table creation did not run successfully. Run the script again and confirm `public.users` appears in the Supabase table editor.

Security note: this replaces Supabase Auth with a custom app login flow. It is fine for a small private app, but if you want stronger security later, move login/signup to a backend and re-enable row-level security.

Troubleshooting
- Blank page / nothing in Console: open DevTools → Console. The app logs `"[main.jsx] module loaded — mounting App"` when the client module runs. If you don't see it, confirm the script `/src/main.jsx` is served by Vite.
- Adding tasks fails with error about RLS: make sure you ran the SQL above and that each row has a `user_id` from the custom `users` table.
- Network errors: check DevTools → Network for failed requests (Supabase endpoints, manifest, icons).

If you want, I can add environment variable support, a safer Supabase auth flow, or move inserts to a secure server endpoint.

License
- (none) — private project

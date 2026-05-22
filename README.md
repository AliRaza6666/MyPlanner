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
- If your table uses Row Level Security (RLS), add a policy to allow inserts while developing. Run in Supabase SQL editor (dev only):

```sql
DROP POLICY IF EXISTS allow_insert_for_dev ON public.tasks;

CREATE POLICY allow_insert_for_dev
  ON public.tasks
  FOR INSERT
  TO public
  WITH CHECK (true);
```

Or to quickly test, disable RLS (dev only):

```sql
ALTER TABLE public.tasks DISABLE ROW LEVEL SECURITY;
```

Security note: the permissive policy above is for development only. For production, require authenticated users (check `auth.uid()` or `auth.role()`), or perform writes from a secure server using the Supabase service role key.

Troubleshooting
- Blank page / nothing in Console: open DevTools → Console. The app logs `"[main.jsx] module loaded — mounting App"` when the client module runs. If you don't see it, confirm the script `/src/main.jsx` is served by Vite.
- Adding tasks fails with error about RLS: see the SQL above and add a proper INSERT policy or enable authentication.
- Network errors: check DevTools → Network for failed requests (Supabase endpoints, manifest, icons).

If you want, I can add environment variable support, a safer Supabase auth flow, or move inserts to a secure server endpoint.

License
- (none) — private project

# TaskFlow

A small task manager. Create an account, add tasks, and move them across a board from **To do** to **In progress** to **Done**.

## Features

- Register, log in and log out (Supabase Auth)
- Protected dashboard: logged-out visitors are redirected to the login page
- Create, read, update and delete tasks
- Move tasks between statuses and track overall progress
- Each user sees only their own tasks (Postgres row-level security)
- Responsive layout

## Tech stack

Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Auth and Postgres), deployed on Vercel.

## Run it locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project and run `supabase/schema.sql` in the SQL Editor.
3. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key.
4. Start the dev server:

   ```bash
   npm run dev
   ```

Open http://localhost:3000.

## Deploy

1. Push the repository to GitHub and import it in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables.
3. In Supabase, open Authentication, then URL Configuration. Set the Site URL to your Vercel URL and add `https://your-app.vercel.app/**` to the Redirect URLs.

## Project structure

```
app/
  page.tsx            redirects to the dashboard
  login/              login page
  register/           register page
  dashboard/          protected task board
components/           AuthForm, TaskCard, Logo
lib/supabase/         browser and server Supabase clients
lib/status.ts         task status labels and actions
types/task.ts         Task and TaskStatus types
proxy.ts              route protection
supabase/schema.sql   database table and security policy
```

## How AI was used

An AI assistant helped plan the architecture, explain Next.js and Supabase concepts, debug setup errors and review the code.

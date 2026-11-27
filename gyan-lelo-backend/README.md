# Gyan Lelo – Backend (Node + Express + TypeScript)

## Run on Windows (Command Prompt or PowerShell)
    cd gyan-lelo-backend
    npm install
    copy .env.example .env
    notepad .env          (set AI_API_KEY and AI_MODEL, save)
    npm run dev           (http://localhost:5000)

Check it: open http://localhost:5000/api/health  -> {"ok":true,"aiConfigured":true}

## Connect the frontend
In the frontend folder: `copy .env.example .env` (contains VITE_API_URL=http://localhost:5000), then restart `npm run dev`.

## Endpoints (all POST, JSON, under /api/ai)
| Route | Body | Response |
|---|---|---|
| /quiz | topic, count(1-20), difficulty | { questions:[{q,options,answer,why}] } |
| /doubt | question, history[], subject?, level?, language? (English/Hindi/Hinglish) | { answer } |
| /roadmap | goal, level?, hoursPerWeek?, targetDate? (YYYY-MM-DD) | { title, summary, milestones:[{title,weeks,description,tasks[],resources[]}] } |
| /interview | mode, role, questions[], answers[] | { report } |
| /voice | question | { answer } |
GET /api/health

## AI providers
AI_PROVIDER=anthropic (default) or openai (any OpenAI-compatible API: set AI_BASE_URL). Keys never leave the server.

## Built in
Zod validation, 100 KB body limit, 30 requests/min rate limit on /api/ai, Helmet, CORS limited to CLIENT_ORIGIN, JSON output validated (one retry), prompt-injection wrapping of user text, upstream errors hidden from the browser.

## Phase 1: Supabase auth + profiles
### One-time Supabase setup
1. Create a free project at https://supabase.com.
2. SQL Editor -> New query -> paste all of `supabase/migrations/0001_phase1_profiles_skills.sql` -> Run.
3. Authentication -> URL Configuration: Site URL `http://localhost:5173`; Redirect URLs add `http://localhost:5173/app` and `http://localhost:5173/reset-password`.
4. Authentication -> Providers -> Email: keep "Confirm email" ON (email verification).
5. Project Settings -> API: copy the Project URL and the **anon public** key.
6. Put them in `backend\.env` as SUPABASE_URL and SUPABASE_ANON_KEY, and in the frontend `.env` as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
The service-role key is not used anywhere. Never put it in either project.
Supabase's free built-in email sender is rate limited (a few emails per hour); for heavy testing add custom SMTP under Authentication -> SMTP.

### New endpoints (need `Authorization: Bearer <login token>`)
| Route | Purpose |
|---|---|
| GET /api/profiles/me | profile + skills + availability |
| PUT /api/profiles/me | save profile (validated), marks onboarding complete |
| GET /api/skills | skill catalogue |
All /api/ai/* routes now also require login (401 otherwise).

### Security notes
- The backend verifies every token with Supabase Auth and queries with the user's own token, so Row Level Security applies.
- `profiles.role` cannot be changed by users (column privileges). Admin role must be set manually in the SQL editor.
- Profile save replaces skills/availability in several steps (not one transaction); a failure midway can leave partial data until the user saves again.

## Not built yet
Skill exchange, sessions, PDF upload, persistent AI history, admin dashboard, rate limits on profile routes.

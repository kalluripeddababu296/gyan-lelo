# Deploying Gyan Lelo

1. Supabase SQL Editor: run migrations in order: 0001, both 0002 files, 0003, 0004.
2. Backend on Render (Web Service, root: gyan-lelo-backend)
   - Build: `npm install && npm run build`   Start: `npm start`
   - Env vars: see gyan-lelo-backend/.env.example (use JAAS_PRIVATE_KEY, leave JAAS_PRIVATE_KEY_FILE empty; do not set PORT)
   - Check https://<render-url>/api/health
3. Frontend on Vercel (root: gyan-lelo, framework Vite)
   - Build: `npm run build`   Output: `dist`
   - Env vars: VITE_API_URL (Render URL), VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
4. Back on Render: set CLIENT_ORIGIN to the Vercel URL, redeploy.
5. Supabase > Authentication > URL Configuration: Site URL = Vercel URL; Redirect URLs add
   <vercel-url>/app and <vercel-url>/reset-password

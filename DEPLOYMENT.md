# ATLAS — Deployment Guide

This guide explains how to deploy ATLAS to production. Production account requests go to the Vercel function in `frontend/api/auth`.
Vercel serves the catalog and recommendations from `frontend/api/catalog.js`.
Production does not depend on the standalone FastAPI host or a Hugging Face Space.

## Production catalog

- Configure `TMDB_API_KEY` as a server-only production secret. Redeploy after changing it.
  Check `/api/catalog?action=details&id=27205` for source TMDB. A snapshot response
  indicates an upstream failure or missing key. Episode data needs live TMDB.
- Rebuild the fallback data with `python backend/app/export_catalog.py` after updating
  trusted model artifacts. The compressed server file contains titles and ranked
  neighbours. Ranking combines reciprocal ranks using the saved content and
  collaborative weights. New titles use TMDB recommendations when available.
- Playback uses sandboxed VidSrc.pk frames after a viewer selects a source.
  The server checks provider availability at /api/sources. If that feed fails,
  the client keeps the tested list. Studio uploads are scoped to their title.
- To refresh frontend/src/services/samples.json, test the pinned player in a
  clean browser. Check Inception (27205), Game of Thrones (1399 S2 E2),
  Squid Game (93405 S1 E1) and Fullmetal Alchemist Brotherhood (31911 S1 E1).
  Sample a second title per category, including Solo Leveling (127532),
  Queen of Tears (215720), Severance (95396), Interstellar (157336) and
  Renegade Immortal (223911). Compare the runtime against the selected episode.
  Include only advancing long-form video. Record width, height and approximate
  seconds to first frame (elapsed time less playback time). Retry failures once.
- Use the exact path under samples.json for a measured title or episode.
  A null value removes a pinned source that failed the test. A three-value
  array records decoded width, height and estimated startup seconds. Keep
  category examples separate from measurements of the selected title.
  The hardsubs section uses the same format with the corresponding provider ID.
- /api/torrents resolves TMDB external IDs and fetches Torrentio metadata on demand.
  An empty list and a provider outage have separate UI states. Magnets can
  reference whole packs. The viewer selects files in their own client.
- /api/donghua uses a fixed TMDB season to AnimeXin series mapping and looks up
  exact numbered episodes. Add a mapping only after checking episode order.
  Only allowlisted English hardsub embeds are accepted. Site HTML stays server-side.
- Torrent playback starts only after a mode is chosen. WebTorrent uses the
  same-origin /atlas-swarm.js worker for video byte ranges and WebRTC peers.
  Keep this file accessible as JavaScript and do not cache media responses.
  Browser seed checks query WebSocket trackers. Standard TCP and UDP peers
  cannot connect to the browser directly. No local service is contacted.
- Run `node --test tests/*.test.js` in frontend with TMDB_API_KEY set to include
  the live integration test. Vite development reads it from backend/.env.


## Production accounts

- Use `frontend` as the Vercel project root. Configure server-only production secrets
  `DATABASE_URL` (Supabase transaction pooler URI, port 6543, TLS verified)
  and `JWT_SECRET` (at least 32 random bytes encoded as hex). Never prefix secrets with VITE_.
- The database role needs schema usage and SELECT on public.users, INSERT on
  id, username, email and password_hash, and UPDATE on username, avatar_url,
  preferences and liked_movie_ids. Restrict RLS policies to this role.
  Use the existing users table described in backend/app/database.py.
- `VITE_API_URL` is only used for local FastAPI accounts. Leave `VITE_AUTH_API_URL` unset for
  same-origin production accounts. Local Vite uses FastAPI by default.
- /api/donghua uses a fixed TMDB season to AnimeXin series mapping and looks up
  exact numbered episodes. Add a mapping only after checking episode order.
  Only allowlisted English hardsub embeds are accepted. Site HTML stays server-side.
- Torrent playback starts only after a mode is chosen. WebTorrent uses the
  same-origin /atlas-swarm.js worker for video byte ranges and WebRTC peers.
  Keep this file accessible as JavaScript and do not cache media responses.
  Browser seed checks query WebSocket trackers. Standard TCP and UDP peers
  cannot connect to the browser directly. No local service is contacted.
- Run `node --test tests/auth.test.js` and `npm run build` from frontend.
  Check `GET /api/auth/health` after deployment. A 503 means check the project
  status, pooler, schema permissions and server secrets. Resume a paused
  project before retrying. Rotating the signing key signs all sessions out.
- Monitor the health endpoint for failures. If the database plan allows
  inactivity pauses, use an always-on plan when continuous uptime is required.
- For a separate production FastAPI deployment set `ATLAS_PRODUCTION=1`,
  `DATABASE_URL` and a separate `JWT_SECRET`. Do not commit local databases.

## Standalone FastAPI setup

ATLAS is split into two components:
1. **Frontend**: A React Single Page Application (SPA) built with Vite and Tailwind CSS. (Deployed to **Vercel**).
2. **Backend**: A Python FastAPI service that runs a Hybrid ML Recommendation engine. (Deployed to **Render** or **Railway**).

---

## Architecture Overview

```mermaid
graph TD
    User([User Browser]) -->|Loads Frontend| Vercel[Vercel CDN]
    User -->|Sends Requests| API[FastAPI Backend on Render/Railway]
    
    subgraph Databases
        API -->|Production DB| PG[(Supabase/Neon PostgreSQL Cloud)]
        API -.->|Local Development DB| SQLite[(Local SQLite backend/atlas.db)]
    end
    
    API -->|Loads ML Models| Disk[(GitHub Git LFS Storage)]
    API -->|Fetches Details| TMDB[(TMDB API)]
```

---

## Phase 1: Preparing Large ML Models (Too Large for Standard Git)

The backend loads a `similarity.pkl` file (364MB) and several other pickled matrices/models. Standard Git hosting services (like GitHub) limit single file uploads to 100MB.

### Option A: Using Git LFS (Large File Storage) — Recommended
If you host your code on GitHub:
1. Install Git LFS on your local machine:
   ```bash
   git lfs install
   ```
2. Track pickle files in the models folder:
   ```bash
   git lfs track "backend/models/*.pkl"
   ```
3. Ensure `.gitattributes` is added and committed:
   ```bash
   git add .gitattributes
   git commit -m "Configure Git LFS for model files"
   ```
4. Commit and push your models:
   ```bash
   git add backend/models/
   git commit -m "Add pre-trained ML models"
   git push origin main
   ```

---

## Phase 1.5: Setting up a Free Database on Supabase

To keep user accounts and library likes saved forever on Render's **Free Tier** (which doesn't support persistent disk volumes), we configure the app to use a free cloud PostgreSQL database hosted on **Supabase**.

1. Go to [Supabase](https://supabase.com/) and click **Sign Up** (or log in with GitHub).
2. Click **New Project** and select your Organization.
3. Configure your project details:
   * **Project Name**: `atlas-db`
   * **Database Password**: Set a strong password (avoid special characters like `@` or `#` to simplify URL formatting, or write it down).
   * **Region**: Select the same region you plan to use for your Render service (e.g. Oregon `us-west-2` or Frankfurt `eu-central-1`) to minimize database query latency.
   * **Pricing**: Select the **Free Tier**.
4. Click **Create new project** and wait 1–2 minutes for the database to provision.
5. Once ready, go to the left sidebar, click the **Project Settings** (gear icon ⚙️) or **Database** settings.
6. Look for **Connection Strings** and select the **URI** format. It will look like this:
   ```text
   postgresql://postgres:[YOUR-PASSWORD]@db.xxxxxx.supabase.co:5432/postgres
   ```
7. Copy this string and replace `[YOUR-PASSWORD]` with your actual database password. This is your `DATABASE_URL`!

---

## Phase 2: Deploying the Python Backend

We recommend **Render** or **Railway** for hosting the backend. These platforms support Python runtimes and allow enough RAM to hold the ML models in memory.

### Deploying on Render (Web Service - Free Plan)
1. Log in to [Render](https://render.com) and click **New > Web Service**.
2. Connect your GitHub repository containing ATLAS.
3. Configure the service:
   - **Name**: `atlas-backend`
   - **Root Directory**: `backend` (Important: Set this to the backend subdirectory)
   - **Language**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type**: Select the **Free** tier (or Starter if you want to bypass the 15-minute inactivity sleep).
4. Click **Advanced** and add these **Environment Variables**:
   - `TMDB_API_KEY`: `79910371eaf79efa2334bc70e5877804` (Your TMDB API key)
   - `DATABASE_URL`: `postgresql://postgres:your_password@db.xxxxxx.supabase.co:5432/postgres` (The Supabase URI copied in Phase 1.5)
   - `PYTHON_VERSION`: `3.10.x` or higher
5. *Note: Since we are using Supabase PostgreSQL, we **do not** need to mount a persistent disk. Render's Free tier will work perfectly without losing any user data!*
6. Click **Create Web Service**. Render will boot up your environment and run the backend. Copy your deployed web service URL (e.g., `https://atlas-backend.onrender.com`).

---

## Phase 3: Deploying the React Frontend on Vercel

The frontend connects directly to your deployed backend.

1. Log in to [Vercel](https://vercel.com) and click **Add New > Project**.
2. Select your ATLAS GitHub repository.
3. Configure the Project:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend` (Important: Select the `frontend` folder)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add **Environment Variables**:
   - Under Environment Variables, add:
     - **Key**: `VITE_API_URL`
     - **Value**: `https://your-backend-url.onrender.com` (Do not include a trailing slash)
5. Click **Deploy**.
6. Once deployed, Vercel will give you a domain (e.g., `https://semester-project-frontend.vercel.app`).

### Verify SPA Routing
We have already created a [vercel.json](file:///c:/Users/GNG/Documents/Shamail/New%20Atlas/Atlas/frontend/vercel.json) in your frontend directory:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
Vercel automatically detects this configuration, allowing routes like `/login` or `/library` to load properly even when a user refreshes the page.

---

## Local Development (Post-Migration)

Your project is still 100% runnable locally!
- When running locally (e.g. via `start.bat`), `DATABASE_URL` and `VITE_API_URL` are undefined.
- The frontend will automatically fall back to `http://localhost:8000`.
- The backend database will fall back to using SQLite and create the local `backend/atlas.db` in the repository root.

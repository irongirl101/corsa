# CORSA // 2026

A community-based Formula 1 prediction space built on **`django-try`**.

Inspired by the high-octane editorial aesthetic of [landonorris.com](https://landonorris.com) (deep graphite `#111112`, warm off-white `#F4F4ED`, electric lime `#D2FF00`, and bold condensed display typography).

---

## Tech Stack

- **Frontend:** Remix (React + TypeScript + Tailwind CSS)
- **Backend:** Django + Django REST Framework (DRF)
- **Database:** PostgreSQL 16 (with automatic SQLite fallback if `POSTGRES_HOST` is unset)
- **Analysis Engine:** Python weighted scoring & dynamic pre-FP1 reward bands (`backend/predictions/scoring.py`)
- **F1 Data Source:** OpenF1 API (`https://api.openf1.org/v1`) with curated 2026 grid & track fallback

---

## Current Status (Core MVP)

### Implemented
- **Verified sign-in:** Google and Discord OAuth identities, session-backed site access, and per-account predictor profiles.
- **Weekly Predictions (3-Slot Cap):** Enforces up to **2 race-related** picks (`POSITION`, `QUALI_POSITION`, `CRASHES`, `DOTD`, `DNF_DNS`) and **1 out-of-pocket** wildcard (`TECHNICAL`, `LIFESTYLE`, `RANDOM_DROP`) per race weekend, with `1x` / `1.5x` / `2.25x` stake multipliers.
- **Yearly Championship Vault:** Season-long WDC & WCC predictions hidden from other predictors until season end.
- **Python Analysis & Dynamic Scoring Engine:**
  - Combines historical driver finish at the track, qualifying pace/position, track overtaking difficulty, DNF rate, and grid penalties into a `0–100` confidence index.
  - Maps the index + stake level + track reward multiplier into dynamic reward bands (`FAVORITE`, `CONTENDER`, `UNDERDOG`).
  - Live preview endpoint (`POST /api/predictions/preview-score/`) updates potential points as you configure your pick.
- **Searchable Leaderboard:** Global and group standings (`Global Paddock`, `Papaya Sector`) with handle/name search (`?q=`), streaks, and weekly/yearly point breakdowns.
- **OpenF1 Sync & Seed Command:** `python manage.py seed_corsa` populates constructors, drivers, tracks, 4 race weekends, leaderboard groups, and demo predictors.

### Planned Next
- Dedicated **Track Spaces** (circuit telemetry, past winners, fastest laps)
- **Blog** for newcomers
- **Customizable Profiles** & end-of-season **Digital WCC-style Trophy**
- Community **Forums** & **Redis** caching

---

## Project Structure

```text
corsa/
├── docker-compose.yml        # PostgreSQL 16 + Django + Remix
├── .env.example              # Environment template
├── backend/
│   ├── corsa_project/        # Django settings & root URLs
│   └── predictions/          # Models, scoring engine, OpenF1 client, DRF API, seed command
└── frontend/
    └── app/
        ├── root.tsx          # Layout & navigation
        ├── lib/api.ts        # Typed API client
        └── routes/
            ├── _index.tsx    # Paddock hub & dynamic reward bands
            ├── predictions.tsx
            └── leaderboard.tsx
```

---

## Running Locally

### Option 1: Docker Compose (Recommended)
```bash
cp .env.example .env
docker compose up --build
```
- **Remix Frontend:** `http://localhost:5173`
- **Django API:** `http://localhost:8000/api/health/`
- **Run tests:** `docker compose exec backend python manage.py test`

### Option 2: Without Docker (macOS + Homebrew PostgreSQL)

1. **Start PostgreSQL & create DB:**
   ```bash
   brew install postgresql@16
   brew services start postgresql@16
   createuser -s corsa
   createdb -O corsa corsa
   psql -d corsa -c "ALTER USER corsa WITH PASSWORD 'corsa_dev_password';"
   ```

2. **Configure `.env`:**
   ```bash
   cp .env.example .env
   # Set POSTGRES_HOST=localhost (and update DATABASE_URL to use localhost)
   ```

3. **Start Django Backend:**
   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   python manage.py makemigrations
   python manage.py migrate
   python manage.py seed_corsa
   python manage.py runserver 8000
   ```

4. **Start Remix Frontend (new terminal):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open **`http://localhost:5173`**.

---

   ## OAuth Setup

   Register OAuth applications with Google and Discord, then add their credentials to the ignored local `.env` file:

   ```dotenv
   GOOGLE_OAUTH_CLIENT_ID=...
   GOOGLE_OAUTH_CLIENT_SECRET=...
   DISCORD_OAUTH_CLIENT_ID=...
   DISCORD_OAUTH_CLIENT_SECRET=...
   ```

   Register these callback URLs with each provider:

   - Google: `http://localhost:8000/accounts/google/login/callback/`
   - Discord: `http://localhost:8000/accounts/discord/login/callback/`

   If you use `127.0.0.1` instead of `localhost`, use that same host for the frontend, API, and provider callback URLs. The browser session cookie is host-scoped. OAuth secrets belong only in `.env`, never in source control.

   ---

## Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health/` | Health check & active database engine |
| `GET` | `/api/weekends/` | Race weekends, track stats, and dynamic reward pools |
| `GET` | `/api/drivers/` | Active F1 grid & historical pace metrics |
| `POST` | `/api/predictions/preview-score/` | Live analysis engine confidence & reward preview |
| `GET` / `POST` | `/api/predictions/weekly/` | List or submit weekly predictions (2 race + 1 OOP) |
| `GET` / `POST` | `/api/predictions/yearly/` | List or seal hidden WDC/WCC predictions |
| `POST` | `/api/weekends/<id>/score/` | Score a weekend against race results |
| `GET` | `/api/leaderboard/` | Searchable standings (`?q=`, `?group=`) |
| `POST` | `/api/sync/openf1/` | Sync driver metadata from OpenF1 (with fallback) |

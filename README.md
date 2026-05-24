# LeadRadar

AI-powered lead generation engine. Find people who need your product or service across Reddit, Twitter, HackerNews and IndieHackers, instantly.

## How It Works

1. Type what you're selling, for example `find website clients`
2. AI expands your query into 15+ smart search variations
3. Searches 4 platforms simultaneously
4. Scores every result by buying intent using Claude AI
5. Shows ranked leads with personalized DM openers ready to copy

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688)
![Python](https://img.shields.io/badge/Python-3.11-blue)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E)
![Redis](https://img.shields.io/badge/Redis-Celery-red)
![Claude AI](https://img.shields.io/badge/Claude-AI-orange)

## Architecture

```text
Browser
  |
  v
Next.js Frontend
  |
  v
FastAPI Backend  --->  Redis  --->  Celery Worker
                              |
                              v
          Reddit API / Twitter API / HN API / IndieHackers
                              |
                              v
                       Claude AI scoring
                              |
                              v
                      Supabase PostgreSQL
```

## Setup

1. Clone the repo:

```bash
git clone https://github.com/kesava-bobbili/leadradar
cd leadradar
```

2. Create your env file:

```bash
cp .env.example .env
```

3. Fill in your API keys in `.env`.

4. Run the database SQL in your Supabase SQL editor:

```text
supabase/schema.sql
supabase/seed.sql
```

5. Start everything:

```bash
docker-compose up --build
```

6. Open:

```text
http://localhost:3000
```

## API Keys Needed

- Supabase: supabase.com -> new project -> Settings -> API
- Anthropic: console.anthropic.com -> API Keys
- Reddit: reddit.com/prefs/apps -> create app with script type
- Twitter: developer.twitter.com -> free Basic tier

The backend handles missing platform credentials gracefully during development. Search services with missing credentials return empty results instead of crashing.

## Deploy

- Frontend: Vercel, connect GitHub repo and set `NEXT_PUBLIC_*` env vars
- Backend: Railway, connect GitHub repo, set backend env vars, add Redis plugin
- Database: Supabase hosted PostgreSQL, run `supabase/schema.sql`

## Useful Commands

```bash
docker-compose up --build
curl http://localhost:8000/
curl -X POST http://localhost:8000/api/search -H "Content-Type: application/json" -d "{\"query\":\"find people who need a website built\",\"platforms\":[\"hackernews\"]}"
```

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS searches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  original_query TEXT NOT NULL,
  expanded_queries JSONB,
  platforms TEXT[] DEFAULT ARRAY['reddit','twitter','hackernews','indiehackers'],
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending','processing','done','failed')),
  progress INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  search_id UUID REFERENCES searches(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  platform TEXT NOT NULL,
  username TEXT,
  post_title TEXT,
  post_content TEXT,
  post_url TEXT UNIQUE,
  subreddit TEXT,
  posted_at TIMESTAMPTZ,
  buying_intent_score INTEGER DEFAULT 0,
  urgency_score INTEGER DEFAULT 0,
  budget_signal_score INTEGER DEFAULT 0,
  overall_score INTEGER DEFAULT 0,
  intent_type TEXT,
  one_line_summary TEXT,
  budget_mentioned TEXT,
  dm_opener TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'new'
    CHECK (status IN ('new','contacted','interested','negotiating','closed','ignored')),
  notes TEXT,
  saved_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(lead_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_leads_search_id ON leads(search_id);
CREATE INDEX IF NOT EXISTS idx_leads_overall_score ON leads(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_leads_platform ON leads(platform);
CREATE INDEX IF NOT EXISTS idx_saved_leads_user_id ON saved_leads(user_id);
CREATE INDEX IF NOT EXISTS idx_searches_status ON searches(status);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_own_read" ON users;
DROP POLICY IF EXISTS "users_own_insert" ON users;
DROP POLICY IF EXISTS "searches_public_read" ON searches;
DROP POLICY IF EXISTS "searches_insert" ON searches;
DROP POLICY IF EXISTS "searches_update" ON searches;
DROP POLICY IF EXISTS "leads_public_read" ON leads;
DROP POLICY IF EXISTS "leads_insert" ON leads;
DROP POLICY IF EXISTS "saved_own" ON saved_leads;
DROP POLICY IF EXISTS "saved_own_insert" ON saved_leads;
DROP POLICY IF EXISTS "saved_own_update" ON saved_leads;
DROP POLICY IF EXISTS "saved_own_delete" ON saved_leads;

CREATE POLICY "users_own_read" ON users FOR SELECT USING (auth.uid()::text = id::text);
CREATE POLICY "users_own_insert" ON users FOR INSERT WITH CHECK (auth.uid()::text = id::text);

CREATE POLICY "searches_public_read" ON searches FOR SELECT USING (true);
CREATE POLICY "searches_insert" ON searches FOR INSERT WITH CHECK (true);
CREATE POLICY "searches_update" ON searches FOR UPDATE USING (true);

CREATE POLICY "leads_public_read" ON leads FOR SELECT USING (true);
CREATE POLICY "leads_insert" ON leads FOR INSERT WITH CHECK (true);

CREATE POLICY "saved_own" ON saved_leads FOR SELECT USING (auth.uid()::text = user_id::text);
CREATE POLICY "saved_own_insert" ON saved_leads FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);
CREATE POLICY "saved_own_update" ON saved_leads FOR UPDATE USING (auth.uid()::text = user_id::text);
CREATE POLICY "saved_own_delete" ON saved_leads FOR DELETE USING (auth.uid()::text = user_id::text);

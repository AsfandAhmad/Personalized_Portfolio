-- ═══════════════════════════════════════════════════════════════
-- Asfand Ahmed Portfolio - Supabase Database Setup
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ═══════════════════════════════════════════════════════════════

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── About Table ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS about (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  tagline TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  photo_url TEXT DEFAULT '',
  resume_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Skills Table ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS skills (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Core',
  level INTEGER NOT NULL DEFAULT 50 CHECK (level >= 0 AND level <= 100),
  "order" INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Projects Table ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  live_url TEXT DEFAULT '',
  github_url TEXT DEFAULT '',
  technologies TEXT[] DEFAULT '{}',
  featured BOOLEAN DEFAULT FALSE,
  impact TEXT DEFAULT '',
  learnings TEXT DEFAULT '',
  "order" INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Experience Table ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS experience (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  description TEXT DEFAULT '',
  start_date DATE,
  end_date DATE,
  current BOOLEAN DEFAULT FALSE,
  "order" INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Certifications Table ────────────────────────────────────
CREATE TABLE IF NOT EXISTS certifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  issuer TEXT NOT NULL DEFAULT '',
  date TEXT DEFAULT '',
  url TEXT DEFAULT '',
  badge TEXT DEFAULT '🏅',
  "order" INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Blog Posts Table ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  slug TEXT UNIQUE DEFAULT '',
  description TEXT DEFAULT '',
  content TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  published BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Contact Messages Table ──────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  subject TEXT DEFAULT '',
  message TEXT DEFAULT '',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Chatbot Logs Table ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS chatbot_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id TEXT DEFAULT '',
  user_message TEXT DEFAULT '',
  bot_response TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── Site Settings (one JSON row, edited in Admin > Site settings) ──
CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);


-- Access rules. Visitors may read public content only. Messages, chat logs and
-- every write go through the website's server, which uses the service-role key.
DO $$
DECLARE
  t TEXT;
  p RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY['about','skills','projects','experience','certifications','blog_posts','site_settings','messages','chatbot_logs'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    IF t NOT IN ('messages', 'chatbot_logs', 'blog_posts') THEN
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT USING (true)', 'Public read ' || t, t);
      EXECUTE format('GRANT SELECT ON public.%I TO anon, authenticated', t);
    END IF;
  END LOOP;
END $$;

-- Drafts stay private; only published posts are readable.
CREATE POLICY "Public read published posts" ON public.blog_posts FOR SELECT USING (published);
GRANT SELECT ON public.blog_posts TO anon, authenticated;

-- Flood protection. However many servers or addresses an attack uses, the
-- database accepts at most 60 contact messages and 400 chat rows per 10 minutes.
CREATE INDEX IF NOT EXISTS messages_created_at_idx ON public.messages (created_at);
CREATE INDEX IF NOT EXISTS chatbot_logs_created_at_idx ON public.chatbot_logs (created_at);

CREATE OR REPLACE FUNCTION public.limit_inserts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  recent INTEGER;
BEGIN
  EXECUTE format('SELECT count(*) FROM (SELECT 1 FROM public.%I WHERE created_at > now() - make_interval(mins => %s) LIMIT %s) r', TG_TABLE_NAME, COALESCE(TG_ARGV[1], '10')::int, TG_ARGV[0]::int) INTO recent;
  IF recent >= TG_ARGV[0]::int THEN
    RAISE EXCEPTION 'Too many new rows, please try again later';
  END IF;
  NEW.created_at := now(); -- a sender cannot backdate rows to dodge the limit
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS limit_messages ON public.messages;
CREATE TRIGGER limit_messages BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.limit_inserts(60);
DROP TRIGGER IF EXISTS limit_chatbot_logs ON public.chatbot_logs;
CREATE TRIGGER limit_chatbot_logs BEFORE INSERT ON public.chatbot_logs FOR EACH ROW EXECUTE FUNCTION public.limit_inserts(400);
-- And at most 300 messages and 3000 chat rows in any 24 hours.
DROP TRIGGER IF EXISTS limit_messages_day ON public.messages;
CREATE TRIGGER limit_messages_day BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.limit_inserts(300, 1440);
DROP TRIGGER IF EXISTS limit_chatbot_logs_day ON public.chatbot_logs;
CREATE TRIGGER limit_chatbot_logs_day BEFORE INSERT ON public.chatbot_logs FOR EACH ROW EXECUTE FUNCTION public.limit_inserts(3000, 1440);

-- ─── Shared rate limits (see scripts/rate-limits.sql) ──
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limits_expires_at_idx ON public.rate_limits (expires_at);

-- No policies: only the website's server (service-role key) can use it.
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.rate_limits TO service_role;

-- Counts one hit and answers whether the visitor is still within the limit.
CREATE OR REPLACE FUNCTION public.hit_limit(p_key TEXT, p_max INTEGER, p_seconds INTEGER)
RETURNS BOOLEAN LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  n INTEGER;
BEGIN
  IF random() < 0.02 THEN
    DELETE FROM public.rate_limits WHERE expires_at < now();
  END IF;
  INSERT INTO public.rate_limits AS r (key, hits, expires_at)
  VALUES (p_key, 1, now() + make_interval(secs => p_seconds))
  ON CONFLICT (key) DO UPDATE SET
    hits = CASE WHEN r.expires_at < now() THEN 1 ELSE r.hits + 1 END,
    expires_at = CASE WHEN r.expires_at < now() THEN excluded.expires_at ELSE r.expires_at END
  RETURNING hits INTO n;
  RETURN n <= p_max;
END $$;
REVOKE ALL ON FUNCTION public.hit_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hit_limit(TEXT, INTEGER, INTEGER) TO service_role;


-- ═══════════════════════════════════════════════════════════════
-- Auto-update updated_at timestamp
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER about_updated_at BEFORE UPDATE ON about FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER skills_updated_at BEFORE UPDATE ON skills FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER experience_updated_at BEFORE UPDATE ON experience FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER certifications_updated_at BEFORE UPDATE ON certifications FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER blog_posts_updated_at BEFORE UPDATE ON blog_posts FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ═══════════════════════════════════════════════════════════════
-- Done! Tables are ready. Seed data via: node scripts/setup-database.js
-- ═══════════════════════════════════════════════════════════════

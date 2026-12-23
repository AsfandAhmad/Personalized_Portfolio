-- Database update for the v6 redesign. Safe to run more than once, and it does
-- not change or delete any of your content.
--   1. Adds the site_settings table used by Admin > Site settings.
--   2. Stops the public key from reading messages and chat logs or changing data.
--   3. Limits how fast messages and chat logs can be added.
--
-- BEFORE RUNNING: the deployed site must have SUPABASE_SERVICE_ROLE_KEY set in
-- Vercel, otherwise admin saves, the contact form and chat logs will stop working.
-- Run in Supabase: Dashboard > SQL Editor.

BEGIN;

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

COMMIT;

-- Make the API notice the new table straight away.
NOTIFY pgrst, 'reload schema';

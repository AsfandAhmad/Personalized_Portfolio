-- Database update for the v6 redesign. Safe to run more than once, and it does
-- not change or delete any of your content.
--   1. Adds the site_settings table used by Admin > Site settings.
--   2. Stops the public key from reading messages and chat logs or changing data.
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

COMMIT;

-- Make the API notice the new table straight away.
NOTIFY pgrst, 'reload schema';

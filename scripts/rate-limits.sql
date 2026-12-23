-- Shared rate limits. Safe to run more than once; does not touch your content.
-- Vercel runs many copies of the site at once. This table lets them all share
-- one count per visitor, so "10 submissions a day" holds everywhere.
-- Visitor addresses are stored only as a scrambled code, never as a plain IP.
-- Run in Supabase: Dashboard > SQL Editor.

BEGIN;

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

-- Overall ceilings, however many addresses an attack uses.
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

NOTIFY pgrst, 'reload schema';

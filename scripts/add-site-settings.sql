-- Adds ONE new table for the values edited in Admin > Site settings:
-- home stats, education, headings, contact details, chatbot answers, theme
-- colours and motion switches. No existing table is changed.
-- Run once in Supabase: Dashboard > SQL Editor.

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- Visitors can read. Writes only work through the server's service-role key.
DROP POLICY IF EXISTS "Public read site_settings" ON site_settings;
CREATE POLICY "Public read site_settings" ON site_settings FOR SELECT USING (true);

GRANT SELECT ON site_settings TO anon, authenticated;
GRANT ALL ON site_settings TO service_role;

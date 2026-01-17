-- Create certificates table for game completion verification
CREATE TABLE IF NOT EXISTS public.certificates (
  id TEXT PRIMARY KEY,
  browser_session_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  game_id TEXT NOT NULL,
  game_name TEXT,
  discipline TEXT NOT NULL,
  centre TEXT NOT NULL,
  is_master BOOLEAN DEFAULT FALSE,
  issued_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(browser_session_id, game_id)
);

-- Enable Row Level Security
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Allow public read access for certificate verification
CREATE POLICY "Allow public read for verification"
  ON public.certificates FOR SELECT 
  TO anon, authenticated 
  USING (true);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_certificates_browser_game 
  ON public.certificates(browser_session_id, game_id);
-- Create certificates table with stars tracking
CREATE TABLE public.certificates (
  id TEXT PRIMARY KEY,
  browser_session_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  game_id TEXT NOT NULL,
  game_name TEXT,
  discipline TEXT NOT NULL,
  centre TEXT NOT NULL,
  is_master BOOLEAN DEFAULT false,
  stars_earned INTEGER DEFAULT 45,
  max_stars INTEGER DEFAULT 45,
  issued_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(browser_session_id, game_id)
);

-- Enable RLS
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Allow public read access for certificate verification
CREATE POLICY "Anyone can verify certificates"
ON public.certificates
FOR SELECT
USING (true);

-- Allow insert from edge functions (service role)
CREATE POLICY "Service role can insert certificates"
ON public.certificates
FOR INSERT
WITH CHECK (true);

-- Allow update from edge functions (service role)
CREATE POLICY "Service role can update certificates"
ON public.certificates
FOR UPDATE
USING (true);
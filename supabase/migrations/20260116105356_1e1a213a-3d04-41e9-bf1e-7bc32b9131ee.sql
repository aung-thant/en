-- Create certificates table for storing certificate data
CREATE TABLE public.certificates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  certificate_id TEXT NOT NULL UNIQUE,
  player_name TEXT NOT NULL,
  game_name TEXT NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0,
  issued_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Allow public read access for certificate verification
CREATE POLICY "Certificates are publicly viewable" 
ON public.certificates 
FOR SELECT 
USING (true);

-- Allow public insert for certificate generation (called by edge function with service role)
CREATE POLICY "Allow insert from edge functions" 
ON public.certificates 
FOR INSERT 
WITH CHECK (true);
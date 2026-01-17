-- Add all missing columns to certificates table
ALTER TABLE public.certificates 
ADD COLUMN IF NOT EXISTS game_id TEXT,
ADD COLUMN IF NOT EXISTS discipline TEXT,
ADD COLUMN IF NOT EXISTS centre TEXT,
ADD COLUMN IF NOT EXISTS is_master BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS stars_earned INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_stars INTEGER DEFAULT 0;

-- Drop the old certificate_id column if it exists (we use 'id' as TEXT now)
-- First we need to handle the primary key
ALTER TABLE public.certificates DROP CONSTRAINT IF EXISTS certificates_pkey;
ALTER TABLE public.certificates DROP COLUMN IF EXISTS certificate_id;

-- Modify id column to be TEXT instead of UUID
ALTER TABLE public.certificates ALTER COLUMN id DROP DEFAULT;
ALTER TABLE public.certificates ALTER COLUMN id TYPE TEXT USING id::TEXT;
ALTER TABLE public.certificates ADD PRIMARY KEY (id);
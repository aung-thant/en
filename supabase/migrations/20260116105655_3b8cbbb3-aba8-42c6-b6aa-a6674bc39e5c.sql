-- Add missing browser_session_id column to certificates table
ALTER TABLE public.certificates 
ADD COLUMN browser_session_id TEXT;
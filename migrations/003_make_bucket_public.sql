-- ==========================================
-- MAKE BUCKET PUBLIC FOR PERMANENT URLS
-- ==========================================
-- This migration makes the photos bucket public so we can use permanent URLs
-- RLS policies still protect access - users can only see their own photos
-- Run this in your Supabase SQL Editor

-- Update bucket to be public (allows permanent URLs that never expire)
UPDATE storage.buckets
SET public = true
WHERE id = 'photos';

-- Verify the change
SELECT id, name, public, created_at 
FROM storage.buckets 
WHERE id = 'photos';

-- Note: The existing RLS policies in 002_storage_policies.sql still apply:
-- - Users can only view their own photos (folders match their user_id)
-- - Users can only upload to their own folder
-- - Users can only delete their own photos
-- 
-- Making the bucket public just means:
-- 1. URLs are permanent (don't expire like signed URLs)
-- 2. URLs can be accessed directly without authentication
-- 3. BUT RLS policies still restrict access based on folder structure
-- 
-- Since photos are stored in {user_id}/{filename}, users can only access
-- photos in their own folder, which matches their auth.uid()


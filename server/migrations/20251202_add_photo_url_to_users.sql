-- Migration: Add photo_url column to users table
-- Date: 2025-12-02
-- Description: Adds photo_url column to users table for storing user profile photos

-- Add photo_url column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Optionally copy existing photo URLs from trainers table to users table
-- This ensures trainers' photos are accessible from the users table
UPDATE users u
SET photo_url = t.photo_url
FROM trainers t
WHERE u.id = t.user_id AND t.photo_url IS NOT NULL AND u.photo_url IS NULL;

-- Create an index for better performance
CREATE INDEX IF NOT EXISTS idx_users_photo_url ON users(photo_url) WHERE photo_url IS NOT NULL;

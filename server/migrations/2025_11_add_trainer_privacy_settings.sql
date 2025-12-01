-- Migration: Add Trainer Privacy Settings and Extended Profile Fields
-- Date: November 2025
-- Purpose: Support privacy toggles and extended trainer profile information

-- Create trainer_privacy_settings table
CREATE TABLE IF NOT EXISTS trainer_privacy_settings (
  id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  show_phone BOOLEAN DEFAULT TRUE,
  show_email BOOLEAN DEFAULT TRUE,
  show_photo BOOLEAN DEFAULT TRUE,
  show_rating BOOLEAN DEFAULT TRUE,
  show_availability BOOLEAN DEFAULT TRUE,
  show_hourly_rate BOOLEAN DEFAULT TRUE,
  allow_direct_messages BOOLEAN DEFAULT TRUE,
  allow_profile_views BOOLEAN DEFAULT TRUE,
  show_profile_in_search BOOLEAN DEFAULT TRUE,
  show_reviews BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(trainer_id)
);

-- Add extended profile fields to trainers table if they don't exist
ALTER TABLE trainers
ADD COLUMN IF NOT EXISTS years_experience INTEGER DEFAULT NULL,
ADD COLUMN IF NOT EXISTS domain_focus VARCHAR(255) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS certifications TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_trainer_privacy_settings_trainer_id 
ON trainer_privacy_settings(trainer_id);

-- Create index on trainers for better query performance
CREATE INDEX IF NOT EXISTS idx_trainers_user_id 
ON trainers(user_id);

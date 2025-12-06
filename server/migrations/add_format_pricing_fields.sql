-- Add format, price_per_day, and hours_per_day columns to trainings table
ALTER TABLE trainings 
ADD COLUMN IF NOT EXISTS format VARCHAR(50),
ADD COLUMN IF NOT EXISTS price_per_day NUMERIC(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS hours_per_day INTEGER DEFAULT 0;

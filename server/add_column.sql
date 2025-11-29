-- Add can_create_trainings column to trainers table
ALTER TABLE trainers 
ADD COLUMN IF NOT EXISTS can_create_trainings BOOLEAN DEFAULT TRUE;

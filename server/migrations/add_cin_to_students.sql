-- Add CIN column to students table
-- Migration: Add CIN field for student identification

-- Add CIN column to students table
ALTER TABLE students 
ADD COLUMN cin VARCHAR(8);

-- Add unique constraint to ensure no duplicate CINs
ALTER TABLE students 
ADD CONSTRAINT students_cin_unique UNIQUE (cin);

-- Add check constraint to ensure CIN is exactly 8 digits (optional, validation also done in backend)
ALTER TABLE students 
ADD CONSTRAINT students_cin_format CHECK (cin ~ '^[0-9]{8}$' OR cin IS NULL);

-- Create index for faster lookups
CREATE INDEX idx_students_cin ON students(cin);

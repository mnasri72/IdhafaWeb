-- Add columns to trainers table
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS specialties_details JSONB;
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS domain_focus VARCHAR(255);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS certifications TEXT;
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS instagram VARCHAR(255);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS facebook VARCHAR(255);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS linkedin VARCHAR(255);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(255);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS address VARCHAR(500);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS phone2 VARCHAR(20);
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS years_experience INTEGER;
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS availability_date DATE;
ALTER TABLE trainers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Fix trainer_documents table
CREATE TABLE IF NOT EXISTS trainer_documents (
    id SERIAL PRIMARY KEY,
    trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
    type VARCHAR(100) NOT NULL,
    title VARCHAR(255),
    file_url VARCHAR(500) NOT NULL,
    is_visible BOOLEAN DEFAULT TRUE,
    is_downloadable BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add columns if table exists but is missing them
ALTER TABLE trainer_documents ADD COLUMN IF NOT EXISTS type VARCHAR(100);
ALTER TABLE trainer_documents ADD COLUMN IF NOT EXISTS title VARCHAR(255);
ALTER TABLE trainer_documents ADD COLUMN IF NOT EXISTS is_visible BOOLEAN DEFAULT TRUE;
ALTER TABLE trainer_documents ADD COLUMN IF NOT EXISTS is_downloadable BOOLEAN DEFAULT FALSE;
ALTER TABLE trainer_documents ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE trainer_documents ADD COLUMN IF NOT EXISTS file_url VARCHAR(500);

-- Handle column renaming/migration if needed (safe approach)
DO $$
BEGIN
    -- If document_type exists but type doesn't (or is null), copy it
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trainer_documents' AND column_name = 'document_type') THEN
        UPDATE trainer_documents SET type = document_type WHERE type IS NULL;
    END IF;

    -- If document_url exists but file_url doesn't (or is null), copy it
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trainer_documents' AND column_name = 'document_url') THEN
        UPDATE trainer_documents SET file_url = document_url WHERE file_url IS NULL;
    END IF;
END $$;

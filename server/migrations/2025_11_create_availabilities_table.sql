-- Create trainer availabilities table
CREATE TABLE IF NOT EXISTS trainer_availabilities (
  id SERIAL PRIMARY KEY,
  trainer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  available BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(trainer_id, date)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_trainer_availabilities_trainer_id ON trainer_availabilities(trainer_id);
CREATE INDEX IF NOT EXISTS idx_trainer_availabilities_date ON trainer_availabilities(date);
CREATE INDEX IF NOT EXISTS idx_trainer_availabilities_trainer_date ON trainer_availabilities(trainer_id, date);

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_trainer_availabilities_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_trainer_availabilities_timestamp_trigger ON trainer_availabilities;
CREATE TRIGGER update_trainer_availabilities_timestamp_trigger
BEFORE UPDATE ON trainer_availabilities
FOR EACH ROW
EXECUTE FUNCTION update_trainer_availabilities_timestamp();

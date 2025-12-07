CREATE TABLE IF NOT EXISTS trainer_portfolio_projects (
  id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  year INTEGER,
  description TEXT,
  tags TEXT[],
  image_url VARCHAR(512),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add index on trainer_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_trainer_portfolio_trainer_id ON trainer_portfolio_projects(trainer_id);

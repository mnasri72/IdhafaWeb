ALTER TABLE companies ADD COLUMN IF NOT EXISTS awaiting_activation BOOLEAN DEFAULT false;

-- Migration: Create Reviews Table for Trainer Ratings and Reviews
-- Date: November 2025
-- Purpose: Store reviews, ratings, and feedback from companies/students

-- Drop existing table if it exists (to reset)
DROP TABLE IF EXISTS reviews CASCADE;

-- Create reviews table
CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  rating DECIMAL(3,1) NOT NULL CHECK (rating >= 0 AND rating <= 5),
  comment TEXT NOT NULL,
  author_name VARCHAR(255),
  company_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_reviews_trainer_id ON reviews(trainer_id);
CREATE INDEX idx_reviews_company_id ON reviews(company_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_created_at ON reviews(created_at DESC);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_reviews_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_reviews_updated_at ON reviews;
CREATE TRIGGER trigger_reviews_updated_at
BEFORE UPDATE ON reviews
FOR EACH ROW
EXECUTE FUNCTION update_reviews_timestamp();

-- Insert sample reviews for testing
INSERT INTO reviews (trainer_id, user_id, rating, comment, author_name, company_name)
VALUES 
  (1, 2, 5.0, 'Excellent formateur! Très pédagogue et patient. Les cours sont bien structurés et faciles à comprendre.', 'Ahmed Khalil', 'Tech Solutions Tunisia'),
  (1, 3, 4.5, 'Formation de haute qualité. Le formateur explique bien les concepts complexes. Je recommande vivement!', 'Fatima Ben Ahmed', 'Digital Innovations SARL'),
  (1, 4, 5.0, 'Meilleur formateur que j''ai jamais eu. Professionnel, dévoué et toujours disponible pour répondre aux questions.', 'Mohamed Saïd', 'Smart Business Group'),
  (1, 5, 4.0, 'Bonne formation avec des exemples pratiques. Pourrait ajouter plus de cas d''étude en temps réel.', 'Layla Mansouri', 'Web Development Co.'),
  (1, 6, 5.0, 'Formation transformatrice! J''ai appris énormément de choses utiles que j''utilise maintenant au travail.', 'Karim Belkhir', 'Enterprise Solutions LLC'),
  (1, 7, 4.0, 'Très professionnels et compétents. Les supports de cours sont bien préparés et faciles à suivre.', 'Nadia Rouissi', 'Data Analytics Hub');

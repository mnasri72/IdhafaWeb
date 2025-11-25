-- ============================================================
-- AL-IDHAFA Platform Database Migration Script
-- Database: idhafa_sou
-- Created: November 12, 2025
-- ============================================================

-- ============================================================
-- 1. CREATE USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('student', 'company', 'trainer', 'admin')),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    cin VARCHAR(20),
    is_verified BOOLEAN DEFAULT FALSE,
    is_approved BOOLEAN DEFAULT FALSE,
    subscription_status VARCHAR(50) DEFAULT 'free',
    subscription_expires_at TIMESTAMP,
    free_consultations_used INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 2. CREATE COMPANIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    company_name VARCHAR(255) NOT NULL,
    fiscal_id VARCHAR(50) UNIQUE NOT NULL,
    logo_url VARCHAR(500),
    nom_utilisateur VARCHAR(255),
    domain VARCHAR(255),
    domaine_activites VARCHAR(255),
    address_1 VARCHAR(500),
    address_2 VARCHAR(500),
    phone_1 VARCHAR(20),
    phone_2 VARCHAR(20),
    email_1 VARCHAR(255),
    email_2 VARCHAR(255),
    responsible_name VARCHAR(255),
    responsible_title VARCHAR(255),
    responsible_email VARCHAR(255),
    responsible_phone VARCHAR(20),
    company_type VARCHAR(100)[],
    statut_abonnement VARCHAR(100) DEFAULT 'Test Gratuit',
    consultations_restantes_formateur_detail INTEGER DEFAULT 10,
    communications_restantes_formateur INTEGER DEFAULT 10,
    consultations_restantes_appels_offres INTEGER DEFAULT 10,
    date_fin_abonnement_gratuit DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 3. CREATE TRAINERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS trainers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    specialties TEXT[],
    domaine VARCHAR(255),
    mots_cles TEXT[],
    cv_url VARCHAR(500),
    cv_malek_url VARCHAR(500),
    badge_malek_url VARCHAR(500),
    photo_url TEXT,
    has_cv_malek BOOLEAN DEFAULT FALSE,
    hourly_rate DECIMAL(10, 2),
    availability_status VARCHAR(50) DEFAULT 'available',
    available_from DATE,
    intervention_count INTEGER DEFAULT 0,
    rating DECIMAL(3, 2) DEFAULT 0,
    total_reviews INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 4. CREATE STUDENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    student_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 5. CREATE TRAINING CATEGORIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS training_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 6. CREATE TRAININGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS trainings (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    slug VARCHAR(500) UNIQUE NOT NULL,
    description TEXT,
    objectives TEXT,
    pedagogical_objectives TEXT,
    content TEXT,
    methods TEXT,
    methodology TEXT,
    category_id INTEGER REFERENCES training_categories(id),
    level VARCHAR(50) CHECK (level IN ('beginner', 'intermediate', 'advanced', 'expert')),
    type VARCHAR(50) CHECK (type IN ('continue', 'a_la_carte')),
    duration_days INTEGER,
    duration_hours INTEGER,
    price DECIMAL(10, 2),
    status VARCHAR(50) DEFAULT 'scheduled',
    scheduled_date DATE,
    pdf_url VARCHAR(500),
    image_url TEXT,
    views INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 7. CREATE TRAINING TRAINERS TABLE (MANY-TO-MANY)
-- ============================================================
CREATE TABLE IF NOT EXISTS training_trainers (
    training_id INTEGER REFERENCES trainings(id) ON DELETE CASCADE,
    trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
    PRIMARY KEY (training_id, trainer_id)
);

-- ============================================================
-- 8. CREATE TENDER CATEGORIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS tender_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    parent_id INTEGER REFERENCES tender_categories(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 9. CREATE TENDERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS tenders (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    description TEXT,
    category_id INTEGER REFERENCES tender_categories(id),
    company_id INTEGER REFERENCES companies(id),
    location VARCHAR(255),
    deadline DATE,
    status VARCHAR(50) DEFAULT 'active',
    views INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 10. CREATE REVIEWS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    reviewer_id INTEGER REFERENCES users(id),
    reviewee_id INTEGER REFERENCES users(id),
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- 11. CREATE INVITATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS invitations (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER REFERENCES users(id),
    receiver_id INTEGER REFERENCES users(id),
    status VARCHAR(50) DEFAULT 'pending',
    message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP
);

-- ============================================================
-- 12. CREATE PROFILE VIEWS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS profile_views (
    id SERIAL PRIMARY KEY,
    viewer_id INTEGER REFERENCES users(id),
    viewed_id INTEGER REFERENCES users(id),
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- INSERT ADMIN USER
-- ============================================================
-- Password: admin123 (bcrypt hashed)
INSERT INTO users (email, password, role, first_name, last_name, is_verified, is_approved)
VALUES ('admin@idhafa.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'admin', 'Admin', 'IDHAFA', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

-- ============================================================
-- INSERT TRAINING CATEGORIES
-- ============================================================
INSERT INTO training_categories (name, slug) VALUES 
('Développement Web', 'developpement-web'),
('Développement Mobile', 'developpement-mobile'),
('Data Science', 'data-science'),
('Intelligence Artificielle', 'intelligence-artificielle'),
('Cybersécurité', 'cybersecurite'),
('Cloud Computing', 'cloud-computing'),
('DevOps', 'devops'),
('Design UI/UX', 'design-ui-ux'),
('Gestion de Projet', 'gestion-de-projet'),
('Marketing Digital', 'marketing-digital')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- INSERT TENDER CATEGORIES
-- ============================================================
INSERT INTO tender_categories (name, slug) VALUES 
('Agriculture', 'agriculture'),
('Bâtiment', 'batiment'),
('Electrique, Electronique et Automatisme', 'electrique-electronique-automatisme'),
('Environnement', 'environnement'),
('Equipements et Fournitures Industriels', 'equipements-fournitures-industriels'),
('Génie Logiciel (Informatique)', 'genie-logiciel-informatique'),
('Matériels et Équipements Informatique', 'materiels-equipements-informatique'),
('Services Informatiques et Conseils', 'services-informatiques-conseils'),
('Travaux Public', 'travaux-public'),
('Équipements et Fournitures de Sécurité et Contrôle', 'equipements-fournitures-securite-controle')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- INSERT SAMPLE TRAINERS
-- ============================================================
-- Trainer 1: Samir Khalil
-- Password: trainer123 (bcrypt hashed)
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('samir.khalil@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Samir', 'Khalil', '+216 20 123 456', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

-- Get the trainer user id and insert into trainers table
INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
SELECT id, ARRAY['Angular', 'React', 'Node.js', 'TypeScript'], 4.8, 37, 'available', 187.45
FROM users WHERE email = 'samir.khalil@example.com' AND id NOT IN (SELECT user_id FROM trainers)
LIMIT 1;

-- Trainer 2: Fatma Ben Ali
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('fatma.ben@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Fatma', 'Ben Ali', '+216 22 456 789', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
SELECT id, ARRAY['Python', 'Data Science', 'Machine Learning', 'TensorFlow'], 4.9, 42, 'available', 215.32
FROM users WHERE email = 'fatma.ben@example.com' AND id NOT IN (SELECT user_id FROM trainers)
LIMIT 1;

-- Trainer 3: Mohamed Gharbi
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('mohamed.gharbi@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Mohamed', 'Gharbi', '+216 98 765 432', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
SELECT id, ARRAY['Cybersécurité', 'Ethical Hacking', 'Pentesting', 'OWASP'], 4.7, 28, 'available', 195.87
FROM users WHERE email = 'mohamed.gharbi@example.com' AND id NOT IN (SELECT user_id FROM trainers)
LIMIT 1;

-- Trainer 4: Amira Sassi
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('amira.sassi@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Amira', 'Sassi', '+216 25 987 654', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
SELECT id, ARRAY['UI/UX Design', 'Figma', 'Adobe XD', 'Design Thinking'], 4.9, 35, 'available', 202.15
FROM users WHERE email = 'amira.sassi@example.com' AND id NOT IN (SELECT user_id FROM trainers)
LIMIT 1;

-- Trainer 5: Karim Trabelsi
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('karim.trabelsi@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Karim', 'Trabelsi', '+216 29 111 222', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
SELECT id, ARRAY['DevOps', 'Docker', 'Kubernetes', 'CI/CD', 'AWS'], 4.6, 31, 'available', 189.56
FROM users WHERE email = 'karim.trabelsi@example.com' AND id NOT IN (SELECT user_id FROM trainers)
LIMIT 1;

-- Trainer 6: Leila Mezghani
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('leila.mezghani@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'trainer', 'Leila', 'Mezghani', '+216 23 333 444', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
SELECT id, ARRAY['Gestion de Projet', 'Scrum', 'Agile', 'Product Management'], 4.8, 25, 'available', 176.23
FROM users WHERE email = 'leila.mezghani@example.com' AND id NOT IN (SELECT user_id FROM trainers)
LIMIT 1;

-- ============================================================
-- INSERT SAMPLE TRAININGS
-- ============================================================
INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'React pour Débutants - Créez votre première application',
    'react-pour-debutants',
    'Apprenez les bases de React et créez votre première application web moderne. Formation pratique avec projets réels.',
    'Maîtriser les concepts fondamentaux de React, comprendre les composants et le state management, créer des applications interactives.',
    'Savoir structurer un projet React, créer des composants réutilisables, gérer l''état et les props.',
    'Introduction à React, JSX et syntaxe, Composants fonctionnels et classes, Props et State, Hooks (useState, useEffect), React Router, Gestion des formulaires, API REST integration',
    'Alternance cours/ateliers, étude de cas, codes reviews',
    'Quiz par module, mini-projet évalué, feedback personnalisé',
    (SELECT id FROM training_categories WHERE slug = 'developpement-web'),
    'beginner', 'continue', 3, 299.99, 'scheduled', CURRENT_DATE + INTERVAL '15 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_hours, price, status, scheduled_date)
VALUES 
(
    'Node.js Avancé et APIs REST',
    'nodejs-avance-apis-rest',
    'Maîtrisez les concepts avancés de Node.js et créez des APIs REST robustes et sécurisées.',
    'Créer des APIs REST professionnelles, gérer l''authentification JWT, optimiser les performances, déployer en production.',
    'Concevoir une architecture backend scalable, implémenter la sécurité, gérer les erreurs efficacement.',
    'Express.js avancé, Middleware personnalisés, Authentication JWT, Validation des données, Database Integration (MongoDB/PostgreSQL), Error handling, Tests unitaires, Déploiement',
    'Projets pratiques, pair programming, code reviews',
    'Évaluation continue, projet final, présentation',
    (SELECT id FROM training_categories WHERE slug = 'developpement-web'),
    'advanced', 'continue', 60, 499.99, 'scheduled', CURRENT_DATE + INTERVAL '20 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Python pour Data Science et Machine Learning',
    'python-data-science-ml',
    'Analysez et visualisez des données avec Python, Pandas et Matplotlib. Créez vos premiers modèles de Machine Learning.',
    'Maîtriser l''analyse de données avec Python, créer des visualisations professionnelles, comprendre les algorithmes ML.',
    'Nettoyer et préparer les données, créer des graphiques pertinents, entraîner des modèles prédictifs.',
    'Python basics, NumPy et calcul matriciel, Pandas pour l''analyse, Matplotlib et Seaborn, Data cleaning, Feature engineering, Scikit-learn, Algorithmes ML, Model evaluation',
    'Notebooks interactifs, datasets réels, projets guidés',
    'Exercices pratiques, mini-projets, évaluation finale',
    (SELECT id FROM training_categories WHERE slug = 'data-science'),
    'beginner', 'continue', 5, 450.00, 'scheduled', CURRENT_DATE + INTERVAL '10 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Intelligence Artificielle - Deep Learning avec TensorFlow',
    'ia-deep-learning-tensorflow',
    'Découvrez le Deep Learning et créez des réseaux de neurones avec TensorFlow et Keras.',
    'Comprendre les réseaux de neurones, implémenter des CNN et RNN, déployer des modèles IA.',
    'Concevoir des architectures de réseaux, entraîner des modèles complexes, optimiser les performances.',
    'Introduction au Deep Learning, Réseaux de neurones, TensorFlow et Keras, CNN pour la vision, RNN et LSTM, Transfer Learning, Déploiement de modèles',
    'Projets pratiques, GPU training, cas d''usage réels',
    'Projet fil rouge, évaluations techniques, présentation',
    (SELECT id FROM training_categories WHERE slug = 'intelligence-artificielle'),
    'advanced', 'continue', 5, 699.00, 'scheduled', CURRENT_DATE + INTERVAL '25 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Cybersécurité - Ethical Hacking et Pentesting',
    'cybersecurite-ethical-hacking',
    'Protégez vos applications et systèmes contre les menaces. Apprenez les techniques d''ethical hacking.',
    'Comprendre les vulnérabilités courantes, réaliser des tests de pénétration, sécuriser les applications.',
    'Identifier les failles de sécurité, exploiter les vulnérabilités éthiquement, proposer des correctifs.',
    'Security fundamentals, OWASP Top 10, Reconnaissance et scanning, Exploitation de vulnérabilités, Web application security, Network security, Cryptographie, Secure coding practices',
    'Labs pratiques, environnements virtuels, CTF challenges',
    'Tests pratiques, rapport de pentest, certification',
    (SELECT id FROM training_categories WHERE slug = 'cybersecurite'),
    'intermediate', 'a_la_carte', 4, 550.00, 'scheduled', CURRENT_DATE + INTERVAL '18 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Design UI/UX avec Figma - Du concept au prototype',
    'design-ui-ux-figma',
    'Créez des interfaces utilisateur modernes et intuitives avec Figma. Maîtrisez le design thinking.',
    'Maîtriser Figma, comprendre les principes UX, créer des prototypes interactifs, conduire des tests utilisateurs.',
    'Concevoir des wireframes, créer des design systems, prototyper des interactions.',
    'Figma fundamentals, Design principles, Typography et couleurs, Wireframing, Prototyping interactif, Design systems, User research, Usability testing, Collaboration',
    'Ateliers créatifs, critiques de design, projets clients',
    'Portfolio de projets, présentation finale, peer review',
    (SELECT id FROM training_categories WHERE slug = 'design-ui-ux'),
    'beginner', 'continue', 4, 380.00, 'scheduled', CURRENT_DATE + INTERVAL '12 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'DevOps - Docker, Kubernetes et CI/CD',
    'devops-docker-kubernetes',
    'Automatisez vos déploiements avec Docker, Kubernetes et les pipelines CI/CD.',
    'Containeriser des applications, orchestrer avec Kubernetes, mettre en place des pipelines CI/CD.',
    'Créer des Dockerfiles, déployer sur Kubernetes, automatiser les tests et déploiements.',
    'Introduction DevOps, Docker fundamentals, Docker Compose, Kubernetes architecture, Pods et Services, CI/CD avec GitLab/GitHub Actions, Monitoring et logging',
    'Labs pratiques, projets d''infrastructure, troubleshooting',
    'Projet d''infrastructure complète, évaluation continue',
    (SELECT id FROM training_categories WHERE slug = 'devops'),
    'intermediate', 'continue', 5, 599.00, 'scheduled', CURRENT_DATE + INTERVAL '22 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Gestion de Projet Agile - Scrum Master',
    'gestion-projet-agile-scrum',
    'Maîtrisez les méthodes Agile et devenez Scrum Master certifié.',
    'Comprendre les principes Agile, faciliter les cérémonies Scrum, gérer une équipe Agile.',
    'Planifier des sprints, animer les daily standups, gérer le backlog produit.',
    'Manifeste Agile, Framework Scrum, Rôles et responsabilités, Cérémonies Scrum, User stories, Estimation, Velocity, Outils Agile (Jira, Trello), Préparation certification',
    'Simulations, jeux de rôle, cas pratiques',
    'Évaluation continue, examen blanc, certification',
    (SELECT id FROM training_categories WHERE slug = 'gestion-de-projet'),
    'intermediate', 'continue', 3, 420.00, 'scheduled', CURRENT_DATE + INTERVAL '8 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Cloud Computing avec AWS - Solutions Architect',
    'cloud-aws-solutions-architect',
    'Concevez et déployez des infrastructures cloud sur AWS. Préparez la certification AWS.',
    'Maîtriser les services AWS, concevoir des architectures scalables, optimiser les coûts.',
    'Déployer des applications sur AWS, configurer la haute disponibilité, sécuriser l''infrastructure.',
    'AWS fundamentals, EC2 et Auto Scaling, S3 et stockage, RDS et bases de données, VPC et networking, IAM et sécurité, Lambda et serverless, CloudFormation',
    'Labs AWS, projets d''architecture, études de cas',
    'Projet d''infrastructure, examen blanc AWS',
    (SELECT id FROM training_categories WHERE slug = 'cloud-computing'),
    'advanced', 'continue', 5, 750.00, 'scheduled', CURRENT_DATE + INTERVAL '30 days'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO trainings (title, slug, description, objectives, pedagogical_objectives, content, methods, methodology, category_id, level, type, duration_days, price, status, scheduled_date)
VALUES 
(
    'Marketing Digital et SEO',
    'marketing-digital-seo',
    'Boostez votre visibilité en ligne avec le marketing digital et le référencement SEO.',
    'Maîtriser les techniques SEO, créer des campagnes publicitaires, analyser les performances.',
    'Optimiser un site pour le SEO, gérer des campagnes Google Ads, analyser le ROI.',
    'Fondamentaux du marketing digital, SEO on-page et off-page, Google Analytics, Google Ads, Social media marketing, Email marketing, Content marketing, Conversion optimization',
    'Études de cas réels, projets clients, outils professionnels',
    'Projet de campagne complète, présentation des résultats',
    (SELECT id FROM training_categories WHERE slug = 'marketing-digital'),
    'beginner', 'a_la_carte', 4, 390.00, 'scheduled', CURRENT_DATE + INTERVAL '14 days'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- ASSOCIATE TRAINERS WITH TRAININGS
-- ============================================================
INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'samir.khalil@example.com')
WHERE t.slug = 'react-pour-debutants'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'samir.khalil@example.com')
WHERE t.slug = 'nodejs-avance-apis-rest'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'fatma.ben@example.com')
WHERE t.slug = 'python-data-science-ml'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'fatma.ben@example.com')
WHERE t.slug = 'ia-deep-learning-tensorflow'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'mohamed.gharbi@example.com')
WHERE t.slug = 'cybersecurite-ethical-hacking'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'amira.sassi@example.com')
WHERE t.slug = 'design-ui-ux-figma'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'karim.trabelsi@example.com')
WHERE t.slug = 'devops-docker-kubernetes'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'leila.mezghani@example.com')
WHERE t.slug = 'gestion-projet-agile-scrum'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'karim.trabelsi@example.com')
WHERE t.slug = 'cloud-aws-solutions-architect'
ON CONFLICT DO NOTHING;

INSERT INTO training_trainers (training_id, trainer_id)
SELECT 
    t.id,
    tr.id
FROM trainings t
JOIN trainers tr ON tr.user_id = (SELECT id FROM users WHERE email = 'amira.sassi@example.com')
WHERE t.slug = 'marketing-digital-seo'
ON CONFLICT DO NOTHING;

-- ============================================================
-- INSERT SAMPLE COMPANY
-- ============================================================
-- Password: company123 (bcrypt hashed)
INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
VALUES ('techcorp@example.com', '$2a$10$JLCiWWZ8.MZJJbiFj.LpROP0JNLsM.qHiHHvFmFbN4WvN9V1Lh8zK', 'company', 'Tech', 'Corp', '+216 71 123 456', TRUE, TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO companies (user_id, company_name, fiscal_id, domain, address_1)
SELECT id, 'TechCorp Solutions', '1234567A', 'Informatique', 'Avenue Habib Bourguiba, Tunis'
FROM users WHERE email = 'techcorp@example.com' AND id NOT IN (SELECT user_id FROM companies)
LIMIT 1
ON CONFLICT (fiscal_id) DO NOTHING;

-- ============================================================
-- INSERT SAMPLE TENDERS
-- ============================================================
INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Développement d''une application web de gestion RH',
    'Nous recherchons un prestataire pour développer une application web complète de gestion des ressources humaines incluant: gestion des employés, congés, absences, évaluations, paie. Technologies souhaitées: React/Node.js, base de données PostgreSQL, authentification sécurisée.',
    tc.id,
    c.id,
    'Tunis',
    CURRENT_DATE + INTERVAL '30 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'genie-logiciel-informatique' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Formation en cybersécurité pour équipe IT (10 personnes)',
    'Formation intensive de 5 jours pour notre équipe IT sur les bonnes pratiques de cybersécurité, protection des données, ethical hacking, et conformité GDPR. Niveau intermédiaire à avancé. Préférence pour formation sur site à Sfax.',
    tc.id,
    c.id,
    'Sfax',
    CURRENT_DATE + INTERVAL '15 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'services-informatiques-conseils' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Acquisition de matériel informatique - 20 postes de travail',
    'Achat de 20 ordinateurs portables professionnels avec configuration: Intel i5 11ème génération minimum, 16GB RAM, 512GB SSD, écran 15.6", Windows 11 Pro. Livraison et installation incluses. Garantie 3 ans sur site.',
    tc.id,
    c.id,
    'Sousse',
    CURRENT_DATE + INTERVAL '20 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'materiels-equipements-informatique' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Mise en place d''une infrastructure Cloud AWS',
    'Migration de notre infrastructure on-premise vers AWS. Besoin d''un architecte cloud pour concevoir et déployer une infrastructure haute disponibilité avec: EC2, RDS, S3, CloudFront, VPC. Formation de l''équipe incluse.',
    tc.id,
    c.id,
    'Tunis',
    CURRENT_DATE + INTERVAL '45 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'services-informatiques-conseils' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Audit de sécurité et test de pénétration',
    'Audit complet de sécurité de nos applications web et infrastructure. Test de pénétration (pentest) avec rapport détaillé des vulnérabilités et recommandations. Certification OSCP ou CEH requise.',
    tc.id,
    c.id,
    'Tunis',
    CURRENT_DATE + INTERVAL '25 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'services-informatiques-conseils' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Développement application mobile iOS et Android',
    'Création d''une application mobile e-commerce avec: catalogue produits, panier, paiement en ligne, suivi commandes, notifications push. Design moderne et UX optimisée. React Native ou Flutter.',
    tc.id,
    c.id,
    'Kasserine',
    CURRENT_DATE + INTERVAL '40 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'genie-logiciel-informatique' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
SELECT 
    'Installation système de vidéosurveillance IP',
    'Installation de 15 caméras IP haute résolution avec enregistrement NVR, stockage 30 jours, accès à distance, détection de mouvement. Câblage et configuration réseau inclus.',
    tc.id,
    c.id,
    'Sfax',
    CURRENT_DATE + INTERVAL '18 days',
    'active'
FROM tender_categories tc, companies c
WHERE tc.slug = 'equipements-fournitures-securite-controle' AND c.id = (SELECT id FROM companies LIMIT 1)
ON CONFLICT DO NOTHING;

-- ============================================================
-- MIGRATION COMPLETE
-- ============================================================
-- Summary of inserted data:
-- ✅ 1 Admin user
-- ✅ 6 Trainers
-- ✅ 10 Trainings
-- ✅ 1 Company
-- ✅ 7 Tenders
-- ✅ 10 Training categories
-- ✅ 10 Tender categories
-- ============================================================

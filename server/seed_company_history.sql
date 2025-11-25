-- Script d'initialisation pour peupler l'historique d'une entreprise (user_id = 1, company_id = 1)

-- Ajout de vues de formateurs
INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES
  (1, 2, NOW() - INTERVAL '1 day'),
  (1, 3, NOW() - INTERVAL '2 days');

-- Ajout de vues de formations
INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES
  (1, 101, NOW() - INTERVAL '3 days'),
  (1, 102, NOW() - INTERVAL '4 days');

-- Ajout d'invitations envoyées
INSERT INTO invitations (sender_id, receiver_id, message, status, created_at) VALUES
  (1, 2, 'Invitation à collaborer', 'accepted', NOW() - INTERVAL '2 days'),
  (1, 3, 'Invitation à collaborer', 'pending', NOW() - INTERVAL '1 day');

-- Ajout d'appels d'offres publiés
INSERT INTO tenders (company_id, title, status, created_at, deadline) VALUES
  (1, 'AO Développement Web', 'active', NOW() - INTERVAL '5 days', NOW() + INTERVAL '10 days');

-- Ajout de vues du profil entreprise
INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES
  (2, 1, NOW() - INTERVAL '1 day'),
  (3, 1, NOW() - INTERVAL '2 days');

-- Ajout de consultation de formations
INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES
  (1, 103, NOW() - INTERVAL '1 day');

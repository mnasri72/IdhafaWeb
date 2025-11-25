import pool from './database.js';
import bcrypt from 'bcryptjs';

const seedData = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Get category IDs
    const categoriesResult = await client.query('SELECT id, slug FROM training_categories');
    const categoryMap = {};
    categoriesResult.rows.forEach(cat => {
      categoryMap[cat.slug] = cat.id;
    });

    // Create sample trainers first
    const trainersData = [
      {
        email: 'samir.khalil@example.com',
        password: await bcrypt.hash('trainer123', 10),
        first_name: 'Samir',
        last_name: 'Khalil',
        phone: '+216 20 123 456',
        specialties: ['Angular', 'React', 'Node.js', 'TypeScript'],
        rating: 4.8,
        intervention_count: 37
      },
      {
        email: 'fatma.ben@example.com',
        password: await bcrypt.hash('trainer123', 10),
        first_name: 'Fatma',
        last_name: 'Ben Ali',
        phone: '+216 22 456 789',
        specialties: ['Python', 'Data Science', 'Machine Learning', 'TensorFlow'],
        rating: 4.9,
        intervention_count: 42
      },
      {
        email: 'mohamed.gharbi@example.com',
        password: await bcrypt.hash('trainer123', 10),
        first_name: 'Mohamed',
        last_name: 'Gharbi',
        phone: '+216 98 765 432',
        specialties: ['Cybersécurité', 'Ethical Hacking', 'Pentesting', 'OWASP'],
        rating: 4.7,
        intervention_count: 28
      },
      {
        email: 'amira.sassi@example.com',
        password: await bcrypt.hash('trainer123', 10),
        first_name: 'Amira',
        last_name: 'Sassi',
        phone: '+216 25 987 654',
        specialties: ['UI/UX Design', 'Figma', 'Adobe XD', 'Design Thinking'],
        rating: 4.9,
        intervention_count: 35
      },
      {
        email: 'karim.trabelsi@example.com',
        password: await bcrypt.hash('trainer123', 10),
        first_name: 'Karim',
        last_name: 'Trabelsi',
        phone: '+216 29 111 222',
        specialties: ['DevOps', 'Docker', 'Kubernetes', 'CI/CD', 'AWS'],
        rating: 4.6,
        intervention_count: 31
      },
      {
        email: 'leila.mezghani@example.com',
        password: await bcrypt.hash('trainer123', 10),
        first_name: 'Leila',
        last_name: 'Mezghani',
        phone: '+216 23 333 444',
        specialties: ['Gestion de Projet', 'Scrum', 'Agile', 'Product Management'],
        rating: 4.8,
        intervention_count: 25
      }
    ];

    const trainerIds = [];
    for (const trainer of trainersData) {
      const userResult = await client.query(`
        INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
        VALUES ($1, $2, 'trainer', $3, $4, $5, TRUE, TRUE)
        ON CONFLICT (email) DO NOTHING
        RETURNING id
      `, [trainer.email, trainer.password, trainer.first_name, trainer.last_name, trainer.phone]);

      if (userResult.rows.length > 0) {
        const userId = userResult.rows[0].id;
        const trainerResult = await client.query(`
          INSERT INTO trainers (user_id, specialties, rating, intervention_count, availability_status, hourly_rate)
          VALUES ($1, $2, $3, $4, 'available', $5)
          RETURNING id
        `, [userId, trainer.specialties, trainer.rating, trainer.intervention_count, 150 + Math.random() * 100]);
        
        if (trainerResult.rows.length > 0) {
          trainerIds.push(trainerResult.rows[0].id);
        }
      }
    }

    // Insert sample trainings
    const trainingsData = [
      {
        title: 'React pour Débutants - Créez votre première application',
        slug: 'react-pour-debutants',
        description: 'Apprenez les bases de React et créez votre première application web moderne. Formation pratique avec projets réels.',
        objectives: 'Maîtriser les concepts fondamentaux de React, comprendre les composants et le state management, créer des applications interactives.',
        pedagogical_objectives: 'Savoir structurer un projet React, créer des composants réutilisables, gérer l\'état et les props.',
        content: 'Introduction à React, JSX et syntaxe, Composants fonctionnels et classes, Props et State, Hooks (useState, useEffect), React Router, Gestion des formulaires, API REST integration',
        methods: 'Alternance cours/ateliers, étude de cas, codes reviews',
        methodology: 'Quiz par module, mini-projet évalué, feedback personnalisé',
        category_id: categoryMap['developpement-web'],
        level: 'beginner',
        type: 'continue',
        duration_days: 3,
        price: 299.99,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Node.js Avancé et APIs REST',
        slug: 'nodejs-avance-apis-rest',
        description: 'Maîtrisez les concepts avancés de Node.js et créez des APIs REST robustes et sécurisées.',
        objectives: 'Créer des APIs REST professionnelles, gérer l\'authentification JWT, optimiser les performances, déployer en production.',
        pedagogical_objectives: 'Concevoir une architecture backend scalable, implémenter la sécurité, gérer les erreurs efficacement.',
        content: 'Express.js avancé, Middleware personnalisés, Authentication JWT, Validation des données, Database Integration (MongoDB/PostgreSQL), Error handling, Tests unitaires, Déploiement',
        methods: 'Projets pratiques, pair programming, code reviews',
        methodology: 'Évaluation continue, projet final, présentation',
        category_id: categoryMap['developpement-web'],
        level: 'advanced',
        type: 'continue',
        duration_hours: 60,
        price: 499.99,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Python pour Data Science et Machine Learning',
        slug: 'python-data-science-ml',
        description: 'Analysez et visualisez des données avec Python, Pandas et Matplotlib. Créez vos premiers modèles de Machine Learning.',
        objectives: 'Maîtriser l\'analyse de données avec Python, créer des visualisations professionnelles, comprendre les algorithmes ML.',
        pedagogical_objectives: 'Nettoyer et préparer les données, créer des graphiques pertinents, entraîner des modèles prédictifs.',
        content: 'Python basics, NumPy et calcul matriciel, Pandas pour l\'analyse, Matplotlib et Seaborn, Data cleaning, Feature engineering, Scikit-learn, Algorithmes ML, Model evaluation',
        methods: 'Notebooks interactifs, datasets réels, projets guidés',
        methodology: 'Exercices pratiques, mini-projets, évaluation finale',
        category_id: categoryMap['data-science'],
        level: 'beginner',
        type: 'continue',
        duration_days: 5,
        price: 450.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Intelligence Artificielle - Deep Learning avec TensorFlow',
        slug: 'ia-deep-learning-tensorflow',
        description: 'Découvrez le Deep Learning et créez des réseaux de neurones avec TensorFlow et Keras.',
        objectives: 'Comprendre les réseaux de neurones, implémenter des CNN et RNN, déployer des modèles IA.',
        pedagogical_objectives: 'Concevoir des architectures de réseaux, entraîner des modèles complexes, optimiser les performances.',
        content: 'Introduction au Deep Learning, Réseaux de neurones, TensorFlow et Keras, CNN pour la vision, RNN et LSTM, Transfer Learning, Déploiement de modèles',
        methods: 'Projets pratiques, GPU training, cas d\'usage réels',
        methodology: 'Projet fil rouge, évaluations techniques, présentation',
        category_id: categoryMap['intelligence-artificielle'],
        level: 'advanced',
        type: 'continue',
        duration_days: 5,
        price: 699.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Cybersécurité - Ethical Hacking et Pentesting',
        slug: 'cybersecurite-ethical-hacking',
        description: 'Protégez vos applications et systèmes contre les menaces. Apprenez les techniques d\'ethical hacking.',
        objectives: 'Comprendre les vulnérabilités courantes, réaliser des tests de pénétration, sécuriser les applications.',
        pedagogical_objectives: 'Identifier les failles de sécurité, exploiter les vulnérabilités éthiquement, proposer des correctifs.',
        content: 'Security fundamentals, OWASP Top 10, Reconnaissance et scanning, Exploitation de vulnérabilités, Web application security, Network security, Cryptographie, Secure coding practices',
        methods: 'Labs pratiques, environnements virtuels, CTF challenges',
        methodology: 'Tests pratiques, rapport de pentest, certification',
        category_id: categoryMap['cybersecurite'],
        level: 'intermediate',
        type: 'a_la_carte',
        duration_days: 4,
        price: 550.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Design UI/UX avec Figma - Du concept au prototype',
        slug: 'design-ui-ux-figma',
        description: 'Créez des interfaces utilisateur modernes et intuitives avec Figma. Maîtrisez le design thinking.',
        objectives: 'Maîtriser Figma, comprendre les principes UX, créer des prototypes interactifs, conduire des tests utilisateurs.',
        pedagogical_objectives: 'Concevoir des wireframes, créer des design systems, prototyper des interactions.',
        content: 'Figma fundamentals, Design principles, Typography et couleurs, Wireframing, Prototyping interactif, Design systems, User research, Usability testing, Collaboration',
        methods: 'Ateliers créatifs, critiques de design, projets clients',
        methodology: 'Portfolio de projets, présentation finale, peer review',
        category_id: categoryMap['design-ui-ux'],
        level: 'beginner',
        type: 'continue',
        duration_days: 4,
        price: 380.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'DevOps - Docker, Kubernetes et CI/CD',
        slug: 'devops-docker-kubernetes',
        description: 'Automatisez vos déploiements avec Docker, Kubernetes et les pipelines CI/CD.',
        objectives: 'Containeriser des applications, orchestrer avec Kubernetes, mettre en place des pipelines CI/CD.',
        pedagogical_objectives: 'Créer des Dockerfiles, déployer sur Kubernetes, automatiser les tests et déploiements.',
        content: 'Introduction DevOps, Docker fundamentals, Docker Compose, Kubernetes architecture, Pods et Services, CI/CD avec GitLab/GitHub Actions, Monitoring et logging',
        methods: 'Labs pratiques, projets d\'infrastructure, troubleshooting',
        methodology: 'Projet d\'infrastructure complète, évaluation continue',
        category_id: categoryMap['devops'],
        level: 'intermediate',
        type: 'continue',
        duration_days: 5,
        price: 599.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 22 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Gestion de Projet Agile - Scrum Master',
        slug: 'gestion-projet-agile-scrum',
        description: 'Maîtrisez les méthodes Agile et devenez Scrum Master certifié.',
        objectives: 'Comprendre les principes Agile, faciliter les cérémonies Scrum, gérer une équipe Agile.',
        pedagogical_objectives: 'Planifier des sprints, animer les daily standups, gérer le backlog produit.',
        content: 'Manifeste Agile, Framework Scrum, Rôles et responsabilités, Cérémonies Scrum, User stories, Estimation, Velocity, Outils Agile (Jira, Trello), Préparation certification',
        methods: 'Simulations, jeux de rôle, cas pratiques',
        methodology: 'Évaluation continue, examen blanc, certification',
        category_id: categoryMap['gestion-de-projet'],
        level: 'intermediate',
        type: 'continue',
        duration_days: 3,
        price: 420.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Cloud Computing avec AWS - Solutions Architect',
        slug: 'cloud-aws-solutions-architect',
        description: 'Concevez et déployez des infrastructures cloud sur AWS. Préparez la certification AWS.',
        objectives: 'Maîtriser les services AWS, concevoir des architectures scalables, optimiser les coûts.',
        pedagogical_objectives: 'Déployer des applications sur AWS, configurer la haute disponibilité, sécuriser l\'infrastructure.',
        content: 'AWS fundamentals, EC2 et Auto Scaling, S3 et stockage, RDS et bases de données, VPC et networking, IAM et sécurité, Lambda et serverless, CloudFormation',
        methods: 'Labs AWS, projets d\'architecture, études de cas',
        methodology: 'Projet d\'infrastructure, examen blanc AWS',
        category_id: categoryMap['cloud-computing'],
        level: 'advanced',
        type: 'continue',
        duration_days: 5,
        price: 750.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Marketing Digital et SEO',
        slug: 'marketing-digital-seo',
        description: 'Boostez votre visibilité en ligne avec le marketing digital et le référencement SEO.',
        objectives: 'Maîtriser les techniques SEO, créer des campagnes publicitaires, analyser les performances.',
        pedagogical_objectives: 'Optimiser un site pour le SEO, gérer des campagnes Google Ads, analyser le ROI.',
        content: 'Fondamentaux du marketing digital, SEO on-page et off-page, Google Analytics, Google Ads, Social media marketing, Email marketing, Content marketing, Conversion optimization',
        methods: 'Études de cas réels, projets clients, outils professionnels',
        methodology: 'Projet de campagne complète, présentation des résultats',
        category_id: categoryMap['marketing-digital'],
        level: 'beginner',
        type: 'a_la_carte',
        duration_days: 4,
        price: 390.00,
        status: 'scheduled',
        scheduled_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
      }
    ];

    const trainingIds = [];
    for (const training of trainingsData) {
      const result = await client.query(`
        INSERT INTO trainings (
          title, slug, description, objectives, pedagogical_objectives, content, 
          methods, methodology, category_id, level, type, duration_days, 
          duration_hours, price, status, scheduled_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        ON CONFLICT (slug) DO UPDATE SET views = trainings.views + 1
        RETURNING id
      `, [
        training.title, training.slug, training.description, training.objectives,
        training.pedagogical_objectives, training.content, training.methods,
        training.methodology, training.category_id, training.level, training.type,
        training.duration_days, training.duration_hours || null, training.price,
        training.status, training.scheduled_date
      ]);
      
      if (result.rows.length > 0) {
        trainingIds.push(result.rows[0].id);
      }
    }

    // Associate trainers with trainings
    if (trainingIds.length > 0 && trainerIds.length > 0) {
      for (let i = 0; i < trainingIds.length; i++) {
        const trainerIndex = i % trainerIds.length;
        await client.query(`
          INSERT INTO training_trainers (training_id, trainer_id)
          VALUES ($1, $2)
          ON CONFLICT DO NOTHING
        `, [trainingIds[i], trainerIds[trainerIndex]]);
      }
    }

    // Create sample company
    const companyPassword = await bcrypt.hash('company123', 10);
    const companyUserResult = await client.query(`
      INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
      VALUES ('techcorp@example.com', $1, 'company', 'Tech', 'Corp', '+216 71 123 456', TRUE, TRUE)
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `, [companyPassword]);

    let companyId = null;
    if (companyUserResult.rows.length > 0) {
      const companyResult = await client.query(`
        INSERT INTO companies (user_id, company_name, fiscal_id, domain, address_1)
        VALUES ($1, 'TechCorp Solutions', '1234567A', 'Informatique', 'Avenue Habib Bourguiba, Tunis')
        ON CONFLICT (fiscal_id) DO NOTHING
        RETURNING id
      `, [companyUserResult.rows[0].id]);
      
      if (companyResult.rows.length > 0) {
        companyId = companyResult.rows[0].id;
      }
    }

    // Get tender category IDs
    const tenderCategoriesResult = await client.query('SELECT id, slug FROM tender_categories');
    const tenderCategoryMap = {};
    tenderCategoriesResult.rows.forEach(cat => {
      tenderCategoryMap[cat.slug] = cat.id;
    });

    // Insert sample tenders
    const tendersData = [
      {
        title: 'Développement d\'une application web de gestion RH',
        description: 'Nous recherchons un prestataire pour développer une application web complète de gestion des ressources humaines incluant: gestion des employés, congés, absences, évaluations, paie. Technologies souhaitées: React/Node.js, base de données PostgreSQL, authentification sécurisée.',
        category_id: tenderCategoryMap['genie-logiciel-informatique'],
        location: 'Tunis',
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        company_id: companyId
      },
      {
        title: 'Formation en cybersécurité pour équipe IT (10 personnes)',
        description: 'Formation intensive de 5 jours pour notre équipe IT sur les bonnes pratiques de cybersécurité, protection des données, ethical hacking, et conformité GDPR. Niveau intermédiaire à avancé. Préférence pour formation sur site à Sfax.',
        category_id: tenderCategoryMap['services-informatiques-et-conseils'],
        location: 'Sfax',
        deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        company_id: companyId
      },
      {
        title: 'Acquisition de matériel informatique - 20 postes de travail',
        description: 'Achat de 20 ordinateurs portables professionnels avec configuration: Intel i5 11ème génération minimum, 16GB RAM, 512GB SSD, écran 15.6", Windows 11 Pro. Livraison et installation incluses. Garantie 3 ans sur site.',
        category_id: tenderCategoryMap['materiels-et-equipements-informatique'],
        location: 'Sousse',
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        company_id: companyId
      },
      {
        title: 'Mise en place d\'une infrastructure Cloud AWS',
        description: 'Migration de notre infrastructure on-premise vers AWS. Besoin d\'un architecte cloud pour concevoir et déployer une infrastructure haute disponibilité avec: EC2, RDS, S3, CloudFront, VPC. Formation de l\'équipe incluse.',
        category_id: tenderCategoryMap['services-informatiques-et-conseils'],
        location: 'Tunis',
        deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        company_id: companyId
      },
      {
        title: 'Audit de sécurité et test de pénétration',
        description: 'Audit complet de sécurité de nos applications web et infrastructure. Test de pénétration (pentest) avec rapport détaillé des vulnérabilités et recommandations. Certification OSCP ou CEH requise.',
        category_id: tenderCategoryMap['services-informatiques-et-conseils'],
        location: 'Tunis',
        deadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        company_id: companyId
      },
      {
        title: 'Développement application mobile iOS et Android',
        description: 'Création d\'une application mobile e-commerce avec: catalogue produits, panier, paiement en ligne, suivi commandes, notifications push. Design moderne et UX optimisée. React Native ou Flutter.',
        category_id: tenderCategoryMap['genie-logiciel-informatique'],
        location: 'Kasserine',
        deadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        company_id: companyId
      },
      {
        title: 'Installation système de vidéosurveillance IP',
        description: 'Installation de 15 caméras IP haute résolution avec enregistrement NVR, stockage 30 jours, accès à distance, détection de mouvement. Câblage et configuration réseau inclus.',
        category_id: tenderCategoryMap['equipements-et-fournitures-de-securite-et-controle'],
        location: 'Sfax',
        deadline: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
        company_id: companyId
      }
    ];

    for (const tender of tendersData) {
      await client.query(`
        INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
        VALUES ($1, $2, $3, $4, $5, $6, 'active')
        ON CONFLICT DO NOTHING
      `, [
        tender.title, tender.description, tender.category_id,
        tender.company_id, tender.location, tender.deadline
      ]);
    }

    await client.query('COMMIT');
    console.log('✅ Sample data inserted successfully');
    console.log(`   - ${trainersData.length} formateurs`);
    console.log(`   - ${trainingsData.length} formations`);
    console.log(`   - ${tendersData.length} appels d'offres`);
    console.log('\n📧 Comptes de test créés:');
    console.log('   Formateurs: samir.khalil@example.com / trainer123');
    console.log('   Formateurs: fatma.ben@example.com / trainer123');
    console.log('   Entreprise: techcorp@example.com / company123');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding data:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

seedData()
  .then(() => {
    console.log('✅ Database seeding completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  });
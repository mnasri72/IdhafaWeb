// Mock Data Examples Used in Invitations & Interactions

export const MOCK_RECEIVED_INVITATIONS = [
  {
    id: 1,
    sender_id: 999,
    receiver_id: "req.user.id",
    status: "pending",
    message: "Nous aimerions collaborer avec vous pour notre prochain projet de formation.",
    first_name: "Ahmed",
    last_name: "Bouali",
    email: "ahmed@techsolutions.tn",
    company_name: "Tech Solutions Tunisie",
    created_at: "2025-11-24T10:30:00Z"
  },
  {
    id: 2,
    sender_id: 998,
    receiver_id: "req.user.id",
    status: "pending",
    message: "Intéressé par vos services pour former nos équipes en développement web.",
    first_name: "Fatima",
    last_name: "Ben Hamza",
    email: "fatima@innovtech.tn",
    company_name: "InnovTech",
    created_at: "2025-11-21T14:20:00Z"
  },
  {
    id: 3,
    sender_id: 997,
    receiver_id: "req.user.id",
    status: "accepted",
    message: "Confirmation de collaboration pour la formation en cloud computing.",
    first_name: "Mohamed",
    last_name: "Slimen",
    email: "mohamed@cloudservices.tn",
    company_name: "Cloud Services TN",
    created_at: "2025-11-16T09:15:00Z"
  }
];

export const MOCK_SENT_INVITATIONS = [
  {
    id: 101,
    sender_id: "req.user.id",
    receiver_id: 888,
    status: "pending",
    message: "Souhaitez-vous collaborer sur une formation en machine learning?",
    first_name: "Karim",
    last_name: "Bennani",
    email: "karim@dataexperts.tn",
    company_name: "Data Experts Consulting",
    created_at: "2025-11-23T16:45:00Z"
  },
  {
    id: 102,
    sender_id: "req.user.id",
    receiver_id: 887,
    status: "accepted",
    message: "Merci pour votre intérêt. Commençons par une première session.",
    first_name: "Leila",
    last_name: "Amor",
    email: "leila@devstudio.tn",
    company_name: "Dev Studio",
    created_at: "2025-11-19T11:30:00Z"
  },
  {
    id: 103,
    sender_id: "req.user.id",
    receiver_id: 886,
    status: "rejected",
    message: "Intéressé par une formation en cybersécurité pour votre équipe?",
    first_name: "Nabil",
    last_name: "Hamadi",
    email: "nabil@securetech.tn",
    company_name: "SecureTech Solutions",
    created_at: "2025-11-14T13:00:00Z"
  }
];

export const MOCK_PROFILE_VIEWS = {
  totalViews: 12,
  monthlyViews: 12,
  views: [
    {
      id: 201,
      viewerType: "company",
      viewerName: "Tech Solutions Tunisie",
      date: "2025-11-25T10:30:00Z"
    },
    {
      id: 202,
      viewerType: "company",
      viewerName: "InnovTech",
      date: "2025-11-24T14:20:00Z"
    },
    {
      id: 203,
      viewerType: "company",
      viewerName: "Cloud Services TN",
      date: "2025-11-23T09:15:00Z"
    },
    {
      id: 204,
      viewerType: "company",
      viewerName: "Data Experts Consulting",
      date: "2025-11-22T16:45:00Z"
    },
    {
      id: 205,
      viewerType: "guest",
      viewerName: "Guest User",
      date: "2025-11-21T11:30:00Z"
    }
  ]
};

export const MOCK_COMPANIES_VIEWS = {
  companies: [
    {
      company_id: 999,
      company_name: "Tech Solutions Tunisie",
      user_id: 999,
      view_count: 5,
      last_viewed: "2025-11-25T10:30:00Z"
    },
    {
      company_id: 998,
      company_name: "InnovTech",
      user_id: 998,
      view_count: 3,
      last_viewed: "2025-11-24T14:20:00Z"
    },
    {
      company_id: 997,
      company_name: "Cloud Services TN",
      user_id: 997,
      view_count: 2,
      last_viewed: "2025-11-22T09:15:00Z"
    }
  ]
};

/**
 * When real data exists in the database:
 * - Real data is returned instead of mock data
 * - This only returns mock data when (offset === 0 AND results.length === 0)
 * - So pagination works correctly with real data
 * 
 * This ensures:
 * ✅ UI never shows blank cards
 * ✅ Real data automatically replaces mock when available
 * ✅ Demo experience is realistic with Tunisian context
 * ✅ All data fields match database schema
 */

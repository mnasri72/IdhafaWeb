import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TrainingsProvider } from './context/TrainingsContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import TrainingCatalog from './pages/TrainingCatalog';
import TendersList from './pages/TendersList';
import TrainersList from './pages/TrainersList';
import Dashboard from './pages/Dashboard';
// import StudentProfile from './pages/StudentProfile';
// import Cart from './pages/Cart';
// import Checkout from './pages/Checkout';
import LeaveReview from './pages/LeaveReview';
import DeposerAppelOffre from './pages/DeposerAppelOffre';
import Abonnement from './pages/Abonnement';
import PaiementPackAnnuel from './pages/PaiementPackAnnuel';
import ConfirmationAbonnement from './pages/ConfirmationAbonnement';
import Missions from './pages/Missions';
import AdminDashboard from './pages/AdminDashboard';
import CompanyProfile from './pages/CompanyProfile';
import TrainerProfile from './pages/TrainerProfile';
import Interactions from './pages/Interactions';
import ReviewsPage from './components/ReviewsCard';
import AvailabilityPage from './components/AvailabilityManager';

const routes = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'formations', element: <TrainingCatalog /> },
      { path: 'appels-offres', element: <TendersList /> },
      { path: 'formateurs', element: <TrainersList /> },
      /*
      {
        path: 'cart',
        element: (
          <PrivateRoute>
            <Cart />
          </PrivateRoute>
        ),
      },
      {
        path: 'checkout',
        element: (
          <PrivateRoute>
            <Checkout />
          </PrivateRoute>
        ),
      },
      */
      {
        path: 'leave-review',
        element: (
          <PrivateRoute>
            <LeaveReview />
          </PrivateRoute>
        ),
      },
      {
        path: 'dashboard',
        element: <Dashboard />,
      },
      /*
      {
        path: 'profile',
        element: (
          <PrivateRoute>
            <StudentProfile />
          </PrivateRoute>
        ),
      },
      */
      {
        path: 'deposer-appel-offre',
        element: (
          <PrivateRoute roles={['company']}>
            <DeposerAppelOffre />
          </PrivateRoute>
        ),
      },
      {
        path: 'missions',
        element: <Missions />,
      },
      {
        path: 'abonnement',
        element: (
          <PrivateRoute roles={['company']}>
            <Abonnement />
          </PrivateRoute>
        ),
      },
      {
        path: 'paiement',
        element: (
          <PrivateRoute roles={['company']}>
            <PaiementPackAnnuel />
          </PrivateRoute>
        ),
      },
      {
        path: 'confirmation-abonnement',
        element: (
          <PrivateRoute roles={['company']}>
            <ConfirmationAbonnement />
          </PrivateRoute>
        ),
      },
      // Admin Routes
      {
        path: 'admin',
        element: (
          <PrivateRoute roles={['admin']}>
            <AdminDashboard />
          </PrivateRoute>
        ),
      },
      // Company Routes
      {
        path: 'profile/company',
        element: (
          <PrivateRoute roles={['company']}>
            <CompanyProfile />
          </PrivateRoute>
        ),
      },
      // Trainer Routes
      {
        path: 'profile/trainer',
        element: (
          <PrivateRoute roles={['trainer']}>
            <TrainerProfile />
          </PrivateRoute>
        ),
      },
      {
        path: 'profile/interactions',
        element: (
          <PrivateRoute roles={['trainer']}>
            <Interactions />
          </PrivateRoute>
        ),
      },
      {
        path: 'profile/reviews',
        element: (
          <PrivateRoute roles={['trainer']}>
            <ReviewsPage />
          </PrivateRoute>
        ),
      },
      {
        path: 'profile/availability',
        element: (
          <PrivateRoute roles={['trainer']}>
            <AvailabilityPage />
          </PrivateRoute>
        ),
      },
    ],
  },
];

const router = createBrowserRouter(routes, {
  future: {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
  },
});

function App() {
  return (
    <AuthProvider>
      <TrainingsProvider>
        <RouterProvider
          router={router}
          future={{ v7_startTransition: true }}
        />
      </TrainingsProvider>
    </AuthProvider>
  );
}

export default App;
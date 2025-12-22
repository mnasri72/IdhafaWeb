import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { TrainingsProvider } from './context/TrainingsContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import Register from './pages/Register';
import TrainingCatalog from './pages/TrainingCatalog';
import TendersList from './pages/TendersList';
import TrainersList from './pages/TrainersList';
import Dashboard from './pages/Dashboard';
import Opportunities from './pages/Opportunities';
import StudentProfile from './pages/StudentProfile';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import LeaveReview from './pages/LeaveReview';
import DeposerAppelOffre from './pages/DeposerAppelOffre';
import PaiementPackAnnuel from './pages/PaiementPackAnnuel';
import ConfirmationAbonnement from './pages/ConfirmationAbonnement';
import Missions from './pages/Missions';
import AdminDashboard from './pages/AdminDashboard';
import AdminMessages from './pages/AdminMessages';
import CompanyProfile from './pages/CompanyProfile';
import TrainerProfile from './pages/TrainerProfile';
import Interactions from './pages/Interactions';
import ReviewsPage from './components/ReviewsCard';
import AvailabilityPage from './components/AvailabilityManager';
import CompanyPage from './pages/CompanyPage';
import Chat from './components/Chat';

const routes = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      { path: 'forgot-password', element: <ForgotPassword /> },
      { path: 'register', element: <Register /> },
      { path: 'formations', element: <TrainingCatalog /> },
      { path: 'appels-offres', element: <TendersList /> },
      { path: 'formateurs', element: <TrainersList /> },
      { path: 'opportunites', element: <Opportunities /> },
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
      {
        path: 'leave-review',
        element: (
          <PrivateRoute>
            <LeaveReview />
          </PrivateRoute>
        ),
      },
      {
        path: 'missions',
        element: <Missions />,
      },
      {
        path: 'abonnement',
        element: <Navigate to="/mon-profil" replace />,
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
          <PrivateRoute roles={['admin', 'moderator']}>
            <AdminDashboard />
          </PrivateRoute>
        ),
      },
      {
        path: 'admin/messages',
        element: (
          <PrivateRoute roles={['admin', 'moderator']}>
            <AdminMessages />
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
      // Student Routes
      {
        path: 'profile',
        element: (
          <PrivateRoute roles={['student']}>
            <StudentProfile />
          </PrivateRoute>
        ),
      },
      {
        path: 'company/:id',
        element: <CompanyPage />,
      },
      // Chat Routes (accessible to both company and trainer)
      {
        path: 'chat',
        element: (
          <PrivateRoute roles={['company', 'trainer']}>
            <Chat />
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

// function App
function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <TrainingsProvider>
          <RouterProvider
            router={router}
            future={{ v7_startTransition: true }}
          />
        </TrainingsProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
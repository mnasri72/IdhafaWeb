import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { TrainingsProvider } from './context/TrainingsContext';
import { LayoutProvider } from './context/LayoutContext';
import PrivateRoute from './components/PrivateRoute';
import MainLayout from './components/MainLayout';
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
import Missions from './pages/Missions';
import AboutUs from './pages/AboutUs';
import TermsOfService from './pages/TermsOfService';

import AdminDashboard from './pages/AdminDashboard';
import AdminMessages from './pages/AdminMessages';
import CompanyProfile from './pages/CompanyProfile';
import OrganismeProfile from './pages/OrganismeProfile';
import TrainerProfile from './pages/TrainerProfile';
import Interactions from './pages/Interactions';
import ReviewsPage from './components/ReviewsCard';
import AvailabilityPage from './components/AvailabilityManager';
import CompanyPage from './pages/CompanyPage';
import Chat from './components/Chat';
import FormationDetail from './pages/FormationDetail';
import FormateurDetail from './pages/FormateurDetail';

const routes = [
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      { path: 'forgot-password', element: <ForgotPassword /> },
      { path: 'register', element: <Register /> },
      { path: 'formations', element: <TrainingCatalog /> },
      { path: 'formations/:id', element: <FormationDetail /> },
      { path: 'appels-offres', element: <TendersList /> },
      { path: 'formateurs', element: <TrainersList /> },
      { path: 'formateurs/:id', element: <FormateurDetail /> },
      { path: 'opportunites', element: <Opportunities /> },
      { path: 'missions', element: <Missions /> },
      { path: 'qui-sommes-nous', element: <AboutUs /> },
      { path: 'conditions-generales', element: <TermsOfService /> },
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

      // Organisme Routes
      {
        path: 'profile/organisme',
        element: (
          <PrivateRoute roles={['organisme']}>
            <OrganismeProfile />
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
          <PrivateRoute roles={['company', 'trainer', 'organisme']}>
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
      <LayoutProvider>
        <SocketProvider>
          <TrainingsProvider>
            <RouterProvider
              router={router}
              future={{ v7_startTransition: true }}
            />
          </TrainingsProvider>
        </SocketProvider>
      </LayoutProvider>
    </AuthProvider>
  );
}

export default App;
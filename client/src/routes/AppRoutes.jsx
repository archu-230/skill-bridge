import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import UserLayout from '../layouts/UserLayout';
import LandingPage from '../pages/LandingPage';
import AboutPage from '../pages/AboutPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import VerifyEmailPage from '../pages/auth/VerifyEmailPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import AdminLoginPage from '../pages/admin/AdminLoginPage';
import UserDashboardPage from '../pages/user/UserDashboardPage';
import ProfilePage from '../pages/user/ProfilePage';
import EditProfilePage from '../pages/user/EditProfilePage';
import ManageSkillsPage from '../pages/user/ManageSkillsPage';
import DiscoveryPage from '../pages/user/DiscoveryPage';
import ExchangesPage from '../pages/user/ExchangesPage';
import ChatPage from '../pages/user/ChatPage';
import SessionsPage from '../pages/user/SessionsPage';
import RewardsPage from '../pages/user/RewardsPage';
import NotificationsPage from '../pages/user/NotificationsPage';
import PaidServicesPage from '../pages/user/PaidServicesPage';
import ServiceDetailsPage from '../pages/user/ServiceDetailsPage';
import BookingsPage from '../pages/user/BookingsPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import PublicOnlyRoute from '../components/auth/PublicOnlyRoute';
import NotFoundPage from '../pages/NotFoundPage';

function AppRoutes() {
  return (
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Guest-only auth pages */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
        </Route>

        {/* Protected admin routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Protected user pages */}
      <Route element={<ProtectedRoute allowedRoles={['user', 'admin']} />}>
        <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<UserDashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/edit" element={<EditProfilePage />} />
          <Route path="/skills" element={<ManageSkillsPage />} />
          <Route path="/matches" element={<DiscoveryPage initialTab={0} />} />
          <Route path="/discover" element={<DiscoveryPage initialTab={1} />} />
          <Route path="/exchanges" element={<ExchangesPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/:conversationId" element={<ChatPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/services" element={<PaidServicesPage />} />
          <Route path="/services/:serviceId" element={<ServiceDetailsPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/users/:userId" element={<ProfilePage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;

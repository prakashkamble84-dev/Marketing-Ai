import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Overview from './components/dashboard/Overview';
import Studio from './components/studio/Studio';
import ContentLibrary from './components/library/ContentLibrary';
import CampaignManager from './components/campaigns/CampaignManager';
import Calendar from './components/calendar/Calendar';
import BrandKit from './components/brand/BrandKit';
import IntegrationsHub from './components/integrations/IntegrationsHub';
import TeamManager from './components/team/TeamManager';
import Analytics from './components/analytics/Analytics';
import Billing from './components/billing/Billing';
import Settings from './components/settings/Settings';
import SignIn from './components/auth/SignIn';
import SignUp from './components/auth/SignUp';
import VerifyEmail from './components/auth/VerifyEmail';
import ForgotPassword from './components/auth/ForgotPassword';
import ResetPassword from './components/auth/ResetPassword';
import Onboarding from './components/auth/Onboarding';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicLandingPage from './components/landing/PublicLandingPage';
import PrivacyPolicyPage from './components/legal/PrivacyPolicyPage';
import TermsOfServicePage from './components/legal/TermsOfServicePage';
import { AuthProvider } from './context/AuthContext';
import { BrandProvider } from './context/BrandContext';

export default function App() {
  return (
    <AuthProvider>
      <BrandProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<PublicLandingPage />} />
            <Route path="/login" element={<SignIn />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsOfServicePage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="onboarding" element={<Onboarding />} />
              <Route element={<Layout />}>
                <Route path="overview" element={<Overview />} />
                <Route path="studio" element={<Studio />} />
                <Route path="assets" element={<ContentLibrary />} />
                <Route path="campaigns" element={<CampaignManager />} />
                <Route path="calendar" element={<Calendar />} />
                <Route path="brand-kit" element={<BrandKit />} />
                <Route path="integrations" element={<IntegrationsHub />} />
                <Route path="team" element={<TeamManager />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="billing" element={<Billing />} />
                <Route path="settings" element={<Settings />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </BrandProvider>
    </AuthProvider>
  );
}

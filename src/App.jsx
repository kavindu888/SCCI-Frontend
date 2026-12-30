import { BlacklistPopupHost } from '@/components/ratings/Blacklist';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from 'react-hot-toast';
import { AppDialogHost } from '@/components/common/AppDialog';
import { setPasswordChangeRequiredHandler, setUnauthorizedHandler } from '@/api/client';
import { ThemeProvider } from '@/context/ThemeContext';
import AppShell from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { RequirePermission } from '@/components/layout/ProtectedRoute';
import { RequireModule } from '@/components/layout/RequireModule';
import { PERMISSIONS as P } from '@/lib/permissions';
import LoginPage from '@/pages/LoginPage';
import LoginHandoffVeil from '@/components/login/LoginHandoffVeil';
import ChangePasswordPage from '@/pages/ChangePasswordPage';
import DashboardPage from '@/pages/DashboardPage';
import ParticipantSearchPage from '@/pages/ParticipantSearchPage';
import ParticipantDetailPage from '@/pages/ParticipantDetailPage';
import TransferMembershipPage from '@/pages/TransferMembershipPage';
import NewApplicationPage from '@/pages/NewApplicationPage';
import ApplicationDetailPage from '@/pages/ApplicationDetailPage';
import MemberDetailPage from '@/pages/MemberDetailPage';
import ArrearsReportPage from '@/pages/ArrearsReportPage';
import IntakeWizardPage from '@/pages/IntakeWizardPage';
import TrainingProgrammesPage from '@/pages/TrainingProgrammesPage';
import LobbyingActivitiesPage from '@/pages/LobbyingActivitiesPage';
import ProjectsAndEventsPage from '@/pages/ProjectsAndEventsPage';
import ForeignToursPage from '@/pages/ForeignToursPage';
import ConsultationAssignmentsPage from '@/pages/ConsultationAssignmentsPage';
import JobBankPage from '@/pages/JobBankPage';
import AdminSettingsPage from '@/pages/AdminSettingsPage';
import ScaleBusinessesPage from '@/pages/ScaleBusinessesPage';
import WingDirectoryPage from '@/pages/WingDirectoryPage';
import ServicesPage from '@/pages/ServicesPage';
import RatingsPage from '@/pages/RatingsPage';
import ChamberRolesPage from '@/pages/ChamberRolesPage';
import MissingDetailsPage from '@/pages/MissingDetailsPage';

const guard = (permission, element) => <RequirePermission permission={permission}>{element}</RequirePermission>;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      // Retry only network/5xx failures; a 4xx (403, 404, 422) will not fix itself.
      retry: (count, error) => (!error?.response || error.response.status >= 500) && count < 2,
    },
  },
});

// Lives inside <BrowserRouter> so the 401 handler can navigate without a hard page reload.
function AuthBridge() {
  const navigate = useNavigate();
  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.clear();
      navigate('/login', { replace: true });
    });
    setPasswordChangeRequiredHandler(() => navigate('/change-password', { replace: true }));
  }, [navigate]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthBridge />
          <AppDialogHost />
          <BlacklistPopupHost />
          <LoginHandoffVeil />
          <Toaster
            position="top-right"
            toastOptions={{
              className: 'scci-toast',
              success: { className: 'scci-toast scci-toast-success', iconTheme: { primary: '#2F9E44', secondary: '#fff' } },
              error: { className: 'scci-toast scci-toast-error', iconTheme: { primary: '#C2362F', secondary: '#fff' } },
            }}
          />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="change-password" element={<ChangePasswordPage />} />
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="intake/new" element={<ErrorBoundary><>{guard(P.Participant.Register, <IntakeWizardPage />)}</></ErrorBoundary>} />
                <Route path="participants" element={guard(P.Participant.Search, <ParticipantSearchPage />)} />
                <Route path="participants/:id" element={guard(P.Participant.View, <ParticipantDetailPage />)} />
                <Route path="participants/:id/transfer" element={guard(P.Participant.View, <TransferMembershipPage />)} />
                <Route path="applications/new" element={guard(P.Application.Create, <NewApplicationPage />)} />
                <Route path="applications/:id" element={guard(P.Application.View, <ApplicationDetailPage />)} />
                <Route path="members/:id" element={guard(P.Member.View, <MemberDetailPage />)} />
                {/* Direct navigation is guarded too, not just the hidden sidebar link */}
                <Route path="arrears" element={guard(P.Member.ViewArrears, <ArrearsReportPage />)} />
                {/* ── Sections B through H: only when switched on (Features:Modules:*) ── */}
                <Route path="training-programmes" element={<RequireModule module="Academy">{guard(P.TrainingProgramme.View, <TrainingProgrammesPage />)}</RequireModule>} />
                <Route path="lobbying-activities" element={<RequireModule module="Lobbying">{guard(P.LobbyingActivity.View, <LobbyingActivitiesPage />)}</RequireModule>} />
                <Route path="projects-and-events" element={<RequireModule module="Projects">{guard(P.ProjectAndEvent.View, <ProjectsAndEventsPage />)}</RequireModule>} />
                <Route path="foreign-tours" element={<RequireModule module="Tours">{guard(P.ForeignTour.View, <ForeignToursPage />)}</RequireModule>} />
                <Route path="consultation-assignments" element={<RequireModule module="Consultations">{guard(P.ConsultationAssignment.View, <ConsultationAssignmentsPage />)}</RequireModule>} />
                <Route path="job-bank" element={<RequireModule module="JobBank">{guard(P.JobBank.View, <JobBankPage />)}</RequireModule>} />
                <Route path="ratings" element={guard(P.Rating.Manage, <RatingsPage />)} />
                <Route path="chamber-roles" element={guard(P.ChamberRole.View, <ChamberRolesPage />)} />
                <Route path="missing-details" element={guard(P.Participant.View, <MissingDetailsPage />)} />
                <Route path="services" element={guard(P.Participant.View, <ServicesPage />)} />
                <Route path="wings/:wingType" element={<WingDirectoryPage />} />
                <Route path="scale-businesses" element={guard(P.Admin.Settings, <ScaleBusinessesPage />)} />
                <Route path="admin/settings" element={guard(P.Admin.Settings, <AdminSettingsPage />)} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

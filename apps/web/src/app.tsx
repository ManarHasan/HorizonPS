import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./layout/app-shell";
import { ProtectedRoute } from "./layout/protected-route";
import { AdminDashboard } from "./pages/admin-dashboard";
import { AttendancePage } from "./pages/attendance-page";
import { CandidateDetailPage } from "./pages/candidate-detail-page";
import { CandidatesPage } from "./pages/candidates-page";
import { EmployeeDashboard } from "./pages/employee-dashboard";
import { EmployeesPage } from "./pages/employees-page";
import { JobsPage } from "./pages/jobs-page";
import { LeavePage } from "./pages/leave-page";
import { LoginPage } from "./pages/login-page";
import { ForgotPasswordPage } from "./pages/forgot-password-page";
import { ImplementationPage } from "./pages/implementation-page";
import { ResetPasswordPage } from "./pages/reset-password-page";
import { AcceptInvitePage } from "./pages/accept-invite-page";
import { PlatformAdminPage } from "./pages/platform-admin-page";
import { PayrollPage } from "./pages/payroll-page";
import { MyPayslipsPage } from "./pages/my-payslips-page";
import { PublicApplyPage } from "./pages/public-apply-page";
import { PublicJobsPage } from "./pages/public-jobs-page";
import { ReportsPage } from "./pages/reports-page";
import { SettingsPage } from "./pages/settings-page";
import { SupportPage } from "./pages/support-page";
import { TimesheetPage } from "./pages/timesheet-page";
import { UnauthorizedPage } from "./pages/unauthorized-page";
import { WhatsAppPage } from "./pages/whatsapp-page";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/accept-invite/:token" element={<AcceptInvitePage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/jobs" element={<PublicJobsPage />} />
      <Route path="/jobs/:slug/apply" element={<PublicApplyPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/app" replace />} />
          <Route path="/app" element={<EmployeeDashboard />} />
          <Route path="/app/timesheet" element={<TimesheetPage />} />
          <Route path="/app/payslips" element={<MyPayslipsPage />} />
          <Route path="/app/support" element={<SupportPage />} />
          <Route element={<ProtectedRoute roles={["OWNER", "HR_ADMIN", "MANAGER"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/employees" element={<EmployeesPage />} />
            <Route path="/admin/attendance" element={<AttendancePage />} />
            <Route path="/admin/timesheets" element={<TimesheetPage />} />
            <Route path="/admin/leave" element={<LeavePage />} />
            <Route path="/admin/reports" element={<ReportsPage />} />
            <Route path="/admin/jobs" element={<JobsPage />} />
            <Route path="/admin/candidates" element={<CandidatesPage />} />
            <Route path="/admin/candidates/:id" element={<CandidateDetailPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={["OWNER", "HR_ADMIN"]} />}>
            <Route path="/admin/payroll" element={<PayrollPage />} />
            <Route path="/admin/support" element={<SupportPage admin />} />
            <Route path="/admin/whatsapp" element={<WhatsAppPage />} />
            <Route path="/admin/implementation" element={<ImplementationPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={["PLATFORM_ADMIN"]} />}>
            <Route path="/platform" element={<PlatformAdminPage />} />
            <Route path="/platform/support" element={<SupportPage platform />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

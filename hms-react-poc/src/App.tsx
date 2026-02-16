import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AuthPage from "@/pages/auth/AuthPage";
import Dashboard from "@/pages/dashboard/Dashboard";
import PatientsPage from "@/pages/patients/PatientsPage";
import VisitsPage from "@/pages/visits/VisitsPage";
import ClinicalPage from "@/pages/clinical/ClinicalPage";
import MedicationsPage from "@/pages/medications/MedicationsPage";
import LaboratoryPage from "@/pages/laboratory/LaboratoryPage";
import RadiologyPage from "@/pages/radiology/RadiologyPage";
import BillingPage from "@/pages/billing/BillingPage";
import QueuePage from "@/pages/queue/QueuePage";
import AppointmentsPage from "@/pages/appointments/AppointmentsPage";
import UsersPage from "@/pages/users/UsersPage";
import LabelsPage from "@/pages/labels/LabelsPage";
import PrintersPage from "@/pages/printers/PrintersPage";
import SettingsPage from "@/pages/settings/SettingsPage";
import AuditLogsPage from "@/pages/audit/AuditLogsPage";
import NotFound from "@/pages/NotFound";
import ProfilePage from "@/pages/profile/ProfilePage";
import HospitalsPage from "@/pages/hospitals/HospitalsPage";
import DepartmentsPage from "@/pages/departments/DepartmentsPage";
import WardsPage from "@/pages/wards/WardsPage";
import BedsPage from "@/pages/beds/BedsPage";
import AppFlowPage from "@/pages/app-flow/AppFlowPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Public route */}
          <Route path="/auth" element={<AuthPage />} />

          {/* Protected routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<PatientsPage />} />
            <Route path="/visits" element={<VisitsPage />} />
            <Route path="/clinical" element={<ClinicalPage />} />
            <Route path="/medications" element={<MedicationsPage />} />
            <Route path="/laboratory" element={<LaboratoryPage />} />
            <Route path="/radiology" element={<RadiologyPage />} />
            <Route path="/billing" element={<BillingPage />} />
            <Route path="/queue" element={<QueuePage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/labels" element={<LabelsPage />} />
            <Route path="/printers" element={<PrintersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/hospitals" element={<HospitalsPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/wards" element={<WardsPage />} />
            <Route path="/beds" element={<BedsPage />} />
            <Route path="/app-flow" element={<AppFlowPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { lazy, Suspense, useEffect } from "react";
import { useAuthStore, useUIStore } from "./store/index.js";
import "./i18n/index.js";

// Layouts
import DashboardLayout from "./layouts/DashboardLayout.jsx";

// Pages
const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const LandingPage = lazy(() => import("./pages/LandingPage.jsx"));
const RegisterPage = lazy(() => import("./pages/RegisterPage.jsx"));
const DashboardHome = lazy(() => import("./pages/DashboardHome.jsx"));
const PublishingPage = lazy(() => import("./pages/PublishingPage.jsx"));
const CalendarPage = lazy(() => import("./pages/CalendarPage.jsx"));
const InboxPage = lazy(() => import("./pages/InboxPage.jsx"));
const CrmPage = lazy(() => import("./pages/CrmPage.jsx"));
const ReportsPage = lazy(() => import("./pages/ReportsPage.jsx"));
const AutomationPage = lazy(() => import("./pages/AutomationPage.jsx"));
const OtpPage = lazy(() => import("./pages/OtpPage.jsx"));
const BillingPage = lazy(() => import("./pages/BillingPage.jsx"));
const ReferralsPage = lazy(() => import("./pages/ReferralsPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.jsx"));
const TeamPage = lazy(() => import("./pages/TeamPage.jsx"));
const CampaignsPage = lazy(() => import("./pages/CampaignsPage.jsx"));
const AdsPage = lazy(() => import("./pages/AdsPage.jsx"));
const PipelinePage = lazy(() => import("./pages/PipelinePage.jsx"));
const KnowledgePage = lazy(() => import("./pages/KnowledgePage.jsx"));
const ProductsPage = lazy(() => import("./pages/ProductsPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage.jsx"));

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-7 h-7 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
    </div>
  );
}

// Guard
function PrivateRoute({ children }) {
  const { isAuthenticated, hasHydrated } = useAuthStore();
  if (!hasHydrated) return null;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { isAuthenticated, hasHydrated, user } = useAuthStore();
  if (!hasHydrated) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!["admin", "sub_admin"].includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function PublicHome() {
  const { isAuthenticated, hasHydrated } = useAuthStore();
  if (!hasHydrated) return null;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <LandingPage />;
}

export default function App() {
  const { theme, lang } = useUIStore();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [theme, lang]);

  return (
    <>
      <Toaster
        position={lang === "ar" ? "bottom-left" : "bottom-right"}
        toastOptions={{
          className: "!bg-white dark:!bg-dark-800 !text-dark-900 dark:!text-dark-100 !shadow-card",
          duration: 3500,
          style: { borderRadius: "12px", fontSize: "14px" },
        }}
      />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<PublicHome />} />
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Protected Dashboard */}
          <Route
            path="/dashboard"
            element={<PrivateRoute><DashboardLayout /></PrivateRoute>}
          >
            <Route index       element={<DashboardHome />} />
            <Route path="publish"    element={<PublishingPage />} />
            <Route path="calendar"   element={<CalendarPage />} />
            <Route path="inbox"      element={<InboxPage />} />
            <Route path="crm"        element={<CrmPage />} />
            <Route path="reports"    element={<ReportsPage />} />
            <Route path="pipeline"   element={<PipelinePage />} />
            <Route path="campaigns"  element={<CampaignsPage />} />
            <Route path="ads"        element={<AdsPage />} />
            <Route path="automation" element={<AutomationPage />} />
            <Route path="products"   element={<ProductsPage />} />
            <Route path="knowledge"  element={<KnowledgePage />} />
            <Route path="otp"        element={<OtpPage />} />
            <Route path="billing"    element={<BillingPage />} />
            <Route path="referrals"  element={<ReferralsPage />} />
            <Route path="settings"   element={<SettingsPage />} />
            <Route path="team"       element={<TeamPage />} />
          </Route>

          {/* Admin */}
          <Route
            path="/admin"
            element={<AdminRoute><DashboardLayout /></AdminRoute>}
          >
            <Route index element={<AdminPage />} />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
}

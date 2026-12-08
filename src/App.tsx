import { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BecomeDonorPage } from './pages/BecomeDonorPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmergencyRequestsPage } from './pages/EmergencyRequestsPage';
import { FindDonorPage } from './pages/FindDonorPage';
import { HomePage } from './pages/HomePage';
import { HospitalPortalPage } from './pages/HospitalPortalPage';
import { HospitalRegistrationPage } from './pages/HospitalRegistrationPage';
import { AboutUsPage, ContactUsPage, PrivacyPolicyPage, TermsPage } from './pages/InfoPages';
import { OrganDonationPage } from './pages/OrganDonationPage';
import type { BloodGroup } from './types/lifelink';

function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-xs shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : toast.type === 'error'
                ? 'border-[#FAD4D8] bg-[#FFF0F1] text-[#8E1824]'
                : 'border-slate-200 bg-white text-[#14213D]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {toast.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D62839]" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#14213D]" />
            )}
            <p className="leading-relaxed font-medium">{toast.text}</p>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-slate-500 transition-colors hover:bg-black/5 hover:text-[#14213D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { route, navigate } = useApp();
  const [quickBloodGroup, setQuickBloodGroup] = useState<BloodGroup | ''>('');

  const handleQuickBloodSearch = (bg: BloodGroup) => {
    setQuickBloodGroup(bg);
    navigate('find-blood');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#14213D]">
      <Navbar />
      <main className="flex-1">
        {route === 'home' && <HomePage onQuickSearchBloodGroup={handleQuickBloodSearch} />}
        {route === 'find-blood' && <FindDonorPage initialBloodGroup={quickBloodGroup} />}
        {route === 'become-donor' && <BecomeDonorPage />}
        {route === 'emergency' && <EmergencyRequestsPage />}
        {route === 'organ-donation' && <OrganDonationPage />}
        {route === 'hospital-portal' && <HospitalPortalPage />}
        {route === 'hospital-register' && <HospitalRegistrationPage />}
        {route === 'about' && <AboutUsPage />}
        {route === 'contact' && <ContactUsPage />}
        {route === 'privacy' && <PrivacyPolicyPage />}
        {route === 'terms' && <TermsPage />}
        {route === 'auth' && <AuthPage />}
        {route === 'dashboard' && <DashboardPage />}
        {route === 'admin' && <AdminDashboardPage />}
      </main>
      <Footer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

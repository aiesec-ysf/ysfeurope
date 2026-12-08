import './admin.css';
import { lazy, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Route, Routes } from 'react-router';
import { cn } from '@/lib/cn';
import { AuthProvider } from './auth/AuthProvider';
import LoginPage from './auth/LoginPage';
import { RequireStaff } from './auth/RequireStaff';
import SetPasswordPage from './auth/SetPasswordPage';
import DashboardPage from './dashboard/DashboardPage';
import { AdminLayout } from './layout/AdminLayout';
import { useResolvedTheme } from './lib/prefs';
import { AdminNotFound } from './pages/NotFound';
import { ConfirmHost } from './ui/ConfirmHost';
import { Toaster } from './ui/Toaster';

// Each screen loads when first opened.
const PagesEditor = lazy(() => import('./content/PagesEditor'));
const CopyEditor = lazy(() => import('./content/CopyEditor'));
const CollectionPage = lazy(() => import('./content/CollectionPage'));
const AgendaPage = lazy(() => import('./content/AgendaPage'));
const RegistrationsPage = lazy(() => import('./people/RegistrationsPage'));
const InquiriesPage = lazy(() => import('./people/InquiriesPage'));
const AnalyticsPage = lazy(() => import('./analytics/AnalyticsPage'));
const MediaPage = lazy(() => import('./media/MediaPage'));
const SettingsPage = lazy(() => import('./settings/SettingsPage'));
const ActivityPage = lazy(() => import('./activity/ActivityPage'));

const COLLECTION_ROUTES = [
  ['speakers', 'speakers'],
  ['partners', 'partners'],
  ['packages', 'packages'],
  ['gallery', 'gallery'],
  ['faqs', 'faqs'],
  ['figures', 'figures'],
  ['testimonials', 'testimonials'],
  ['hackathon', 'hackathon'],
  ['menus', 'menus'],
  ['cookies', 'cookies'],
] as const;

const BACKGROUNDS = { light: '#f6f5f9', dark: '#0c0e13' } as const;

/**
 * The admin panel, at /admin. Loaded on its own (code and styles), so visitors of the public
 * site never download it. Search engines are told to skip it.
 */
export default function AdminApp() {
  const theme = useResolvedTheme();

  // The page around the admin (overscroll, the edges behind dialogs) takes its colours too.
  useEffect(() => {
    const root = document.documentElement;
    const previous = {
      scheme: root.style.colorScheme,
      background: document.body.style.backgroundColor,
    };
    root.style.colorScheme = theme;
    document.body.style.backgroundColor = BACKGROUNDS[theme];
    return () => {
      root.style.colorScheme = previous.scheme;
      document.body.style.backgroundColor = previous.background;
    };
  }, [theme]);

  return (
    <div className={cn('admin min-h-svh', theme === 'dark' && 'theme-dark')}>
      <Helmet defaultTitle="Admin · YouthSpeak Forum Europe" titleTemplate="%s · Admin">
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <AuthProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route path="set-password" element={<SetPasswordPage />} />
          <Route
            element={
              <RequireStaff>
                <AdminLayout />
              </RequireStaff>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="content" element={<PagesEditor />} />
            <Route path="copy" element={<CopyEditor />} />
            <Route path="agenda" element={<AgendaPage />} />
            <Route path="registrations" element={<RegistrationsPage />} />
            <Route path="inquiries" element={<InquiriesPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="activity" element={<ActivityPage />} />
            {COLLECTION_ROUTES.map(([path, name]) => (
              <Route key={path} path={path} element={<CollectionPage name={name} />} />
            ))}
            <Route path="*" element={<AdminNotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
      <Toaster />
      <ConfirmHost />
    </div>
  );
}

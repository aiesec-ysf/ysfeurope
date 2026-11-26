import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { PublicLayout } from './layout/PublicLayout';

// Every page is its own chunk; the admin panel is a separate bundle the public never downloads.
const Home = lazy(() => import('@/pages/Home'));
const Speakers = lazy(() => import('@/pages/Speakers'));
const Agenda = lazy(() => import('@/pages/Agenda'));
const Partners = lazy(() => import('@/pages/Partners'));
const Hackathon = lazy(() => import('@/pages/Hackathon'));
const PartnerWithUs = lazy(() => import('@/pages/PartnerWithUs'));
const Register = lazy(() => import('@/pages/Register'));
const HackathonApply = lazy(() => import('@/pages/HackathonApply'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const AdminApp = lazy(() => import('@/admin/AdminApp'));

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="speakers" element={<Speakers />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="partners" element={<Partners />} />
        <Route path="hackathon" element={<Hackathon />} />
        <Route path="hackathon/apply" element={<HackathonApply />} />
        <Route path="partner-with-us" element={<PartnerWithUs />} />
        <Route path="register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={null}>
            <AdminApp />
          </Suspense>
        }
      />
    </Routes>
  );
}

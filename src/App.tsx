import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AdminLayout } from './components/AdminLayout';
import { HomePage } from './pages/HomePage';
import { CarsCatalogPage } from './pages/CarsCatalogPage';
import { CarDetailsPage } from './pages/CarDetailsPage';
import { Car3DViewerPage } from './pages/Car3DViewerPage';
import { CarExteriorGalleryPage } from './pages/CarExteriorGalleryPage';
import { CarInteriorGalleryPage } from './pages/CarInteriorGalleryPage';
import { BookingPage } from './pages/BookingPage';
import { BookingConfirmationPage } from './pages/BookingConfirmationPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { MyReservationsPage } from './pages/MyReservationsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCarsPage } from './pages/admin/AdminCarsPage';
import { AdminCarFormPage } from './pages/admin/AdminCarFormPage';
import { AdminReservationsPage } from './pages/admin/AdminReservationsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function RequireAuth() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-700 border-t-red-600 rounded-full animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <Outlet />;
}

function RequireAdmin() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-700 border-t-red-600 rounded-full animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Public & Client Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/cars" element={<CarsCatalogPage />} />
            <Route path="/cars/:id" element={<CarDetailsPage />} />
            <Route path="/cars/:id/3d" element={<Car3DViewerPage />} />
            <Route path="/cars/:id/exterior" element={<CarExteriorGalleryPage />} />
            <Route path="/cars/:id/interior" element={<CarInteriorGalleryPage />} />
            <Route path="/book/:id" element={<BookingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected Client Routes */}
            <Route element={<RequireAuth />}>
              <Route path="/booking-confirmation/:id" element={<BookingConfirmationPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/reservations" element={<MyReservationsPage />} />
            </Route>
          </Route>

          {/* Protected Admin Routes */}
          <Route element={<RequireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/cars" element={<AdminCarsPage />} />
              <Route path="/admin/cars/new" element={<AdminCarFormPage />} />
              <Route path="/admin/cars/:id/edit" element={<AdminCarFormPage />} />
              <Route path="/admin/reservations" element={<AdminReservationsPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />
              <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
            </Route>
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

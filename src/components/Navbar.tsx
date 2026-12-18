import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout, settings } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const navLinkClass = (path: string) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b ${
      isActive(path)
        ? 'text-white border-red-600'
        : 'text-zinc-400 border-transparent hover:text-white hover:border-zinc-600'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-800/80">
      {settings.maintenanceBanner ? (
        <div className="bg-red-950/70 border-b border-red-800/60 px-4 py-1.5 text-center text-xs text-red-200">
          {settings.maintenanceBanner}
        </div>
      ) : null}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-[0.18em] text-white whitespace-nowrap shrink-0"
        >
          {settings.siteName || 'RENTACAR'}
        </Link>

        {/* Zone 2: 4-5 Concise Single-line Nav Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          <Link to="/cars" className={navLinkClass('/cars')}>
            Fleet
          </Link>
          <Link to="/about" className={navLinkClass('/about')}>
            About
          </Link>
          <Link to="/contact" className={navLinkClass('/contact')}>
            Contact
          </Link>
          {isAuthenticated && (
            <Link to="/reservations" className={navLinkClass('/reservations')}>
              Reservations
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" className={navLinkClass('/admin')}>
              Admin
            </Link>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          {isAuthenticated && user ? (
            <Link
              to="/profile"
              className="px-4 py-2 text-sm font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {user.name.split(' ')[0]}
            </Link>
          ) : (
            <Link
              to="/login"
              className="px-5 py-2 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-300 hover:text-white rounded-md border border-zinc-800"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0E0E11] border-b border-zinc-800 px-4 py-4 space-y-2">
          <Link
            to="/cars"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900 rounded-md"
          >
            Fleet Catalog
          </Link>
          <Link
            to="/about"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900 rounded-md"
          >
            About Us
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900 rounded-md"
          >
            Contact
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to="/reservations"
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900 rounded-md"
              >
                My Reservations
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 text-sm font-medium text-zinc-200 hover:bg-zinc-900 rounded-md"
              >
                Profile
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2.5 px-3 text-sm font-medium text-red-400 hover:bg-zinc-900 rounded-md"
                >
                  Admin Console
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-2.5 px-3 text-sm font-medium text-zinc-400 hover:bg-zinc-900 rounded-md"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex gap-3">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 px-4 text-sm font-semibold bg-red-600 text-white rounded-md"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 px-4 text-sm font-medium bg-zinc-900 border border-zinc-700 text-zinc-200 rounded-md"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

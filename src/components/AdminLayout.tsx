import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  Car as CarIcon,
  Download,
  FileCode2,
  LayoutDashboard,
  PlusCircle,
  Settings,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/cars', label: 'Manage Cars', icon: CarIcon, exact: true },
  { to: '/admin/cars/new', label: 'Add New Car', icon: PlusCircle, exact: true },
  { to: '/admin/reservations', label: 'Reservations', icon: CalendarCheck, exact: true },
  { to: '/admin/users', label: 'Manage Users', icon: Users, exact: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, exact: true },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings, exact: true },
];

export function AdminLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const [downloading, setDownloading] = useState(false);

  const handleDownloadSource = async () => {
    setDownloading(true);
    try {
      const res = await api.get('/admin/export-project', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rentacar-fullstack-project.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-[#0D0D10] border-b lg:border-b-0 lg:border-r border-zinc-800 shrink-0 flex flex-col justify-between">
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-800">
            <Link to="/" className="font-display text-lg font-bold tracking-[0.18em] text-white">
              RENTACAR
            </Link>
            <span className="text-xs font-mono text-zinc-400">Admin</span>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-zinc-800 space-y-2">
          <div className="px-2 py-1">
            <p className="text-xs font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-zinc-500">{user?.role}</p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSource}
            disabled={downloading}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-zinc-200 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-md"
          >
            <Download className="w-3.5 h-3.5 text-red-500" />
            {downloading ? 'Creating ZIP...' : 'Download Project ZIP'}
          </button>
          <a
            href="/api/docs"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-white rounded-md hover:bg-zinc-900"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Swagger API Docs
          </a>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 hover:text-white rounded-md hover:bg-zinc-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Public Site
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="h-16 px-6 border-b border-zinc-800 flex items-center justify-between gap-4 bg-[#09090B]">
          <p className="text-xs text-zinc-400 truncate">
            RENTACAR Operations / <span className="text-zinc-200">{location.pathname}</span>
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={handleDownloadSource}
              disabled={downloading}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-900 border border-zinc-700 text-white rounded"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Zipping...' : 'Download ZIP'}
            </button>
            <Link
              to="/cars"
              className="text-xs font-medium text-zinc-300 hover:text-white whitespace-nowrap"
            >
              View Live Catalog
            </Link>
          </div>
        </div>
        <div className="p-6 lg:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

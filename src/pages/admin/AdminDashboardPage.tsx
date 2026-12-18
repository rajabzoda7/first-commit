import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarCheck, Car, DollarSign, Users } from 'lucide-react';
import { api } from '../../lib/api';
import type { AnalyticsOverview, Booking } from '../../types';

export function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get<AnalyticsOverview>('/analytics/overview'), api.get<Booking[]>('/admin/bookings')])
      .then(([anRes, bkgRes]) => {
        setAnalytics(anRes.data);
        setRecentBookings(bkgRes.data.slice(0, 6));
      })
      .catch(() => setError('Unable to load admin analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return (
      <div className="bg-[#111114] border border-zinc-800 rounded-xl p-8 text-sm text-red-400">
        {error}
      </div>
    );
  }

  if (loading || !analytics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#111114] border border-zinc-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const maxRev = Math.max(...analytics.monthlyRevenue.map((m) => m.revenue), 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Operations Overview
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Live fleet inventory, reservation throughput, and realized revenue.
          </p>
        </div>
        <Link
          to="/admin/cars/new"
          className="px-4 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md self-start whitespace-nowrap"
        >
          Add Vehicle
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Fleet Inventory</span>
            <Car className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            {analytics.kpis.totalCars} Vehicles
          </p>
          <p className="text-xs text-zinc-400 mt-1 tabular-nums">
            {analytics.kpis.availableCars} available · {analytics.kpis.reservedCars} reserved
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Realized Revenue</span>
            <DollarSign className="w-4 h-4 text-red-500" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            ${analytics.kpis.realizedRevenue.toLocaleString()}
          </p>
          <p className="text-xs text-zinc-400 mt-1 tabular-nums">
            +${analytics.kpis.pendingRevenue.toLocaleString()} pending approval
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Bookings</span>
            <CalendarCheck className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            {analytics.kpis.totalBookings}
          </p>
          <p className="text-xs text-zinc-400 mt-1 tabular-nums">
            {analytics.kpis.models3dCount} vehicles with 3D GLB models
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Registered Clients</span>
            <Users className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="font-display text-2xl font-bold text-white mt-2 tabular-nums">
            {analytics.kpis.totalUsers}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            Active member &amp; admin accounts
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#111114] border border-zinc-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-base font-semibold text-white">Monthly Revenue Trend</h2>
            <Link to="/admin/analytics" className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1">
              Full Analytics
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-56 flex items-end gap-4 pt-4">
            {analytics.monthlyRevenue.map((m) => (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                  ${Math.round(m.revenue / 1000)}k
                </span>
                <div className="w-full bg-zinc-900 rounded-t-md h-40 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-red-600 rounded-t-md transition-all duration-300"
                    style={{ height: `${Math.max(8, (m.revenue / maxRev) * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-zinc-400">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Category Breakdown</h2>
          <div className="space-y-3">
            {analytics.categoryBreakdown.map((cat) => (
              <div key={cat.category} className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-lg flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-white">{cat.category}</p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    {cat.carsCount} cars · {cat.bookingsCount} bookings
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-zinc-200 tabular-nums">
                  ${cat.revenue.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">Recent Reservations</h2>
          <Link to="/admin/reservations" className="text-xs text-red-400 hover:text-red-300">
            Manage All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4 font-medium">Reference</th>
                <th className="py-3 px-4 font-medium">Client</th>
                <th className="py-3 px-4 font-medium">Vehicle</th>
                <th className="py-3 px-4 font-medium">Dates</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {recentBookings.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-900/40">
                  <td className="py-3 px-4 font-mono text-xs text-zinc-300">{b.referenceCode}</td>
                  <td className="py-3 px-4 text-white">{b.customerName}</td>
                  <td className="py-3 px-4 text-zinc-300">{b.car?.name || b.carId}</td>
                  <td className="py-3 px-4 text-xs text-zinc-400 tabular-nums">
                    {b.pickupDate} → {b.returnDate}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-zinc-200">{b.status}</td>
                  <td className="py-3 px-4 text-right font-mono text-white tabular-nums">
                    ${b.totalPrice.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

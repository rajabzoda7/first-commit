import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '../../lib/api';
import type { AnalyticsOverview } from '../../types';

export function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<AnalyticsOverview>('/analytics/overview')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Vehicle', 'Brand', 'Daily Rate', 'Bookings', 'Revenue', '3D Model'],
      ...data.topVehicles.map((v) => [
        v.name,
        v.brand,
        String(v.pricePerDay),
        String(v.bookingsCount),
        String(v.revenue),
        v.has3dModel ? 'Yes' : 'No',
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rentacar-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !data) {
    return <div className="h-96 bg-[#111114] rounded-xl animate-pulse" />;
  }

  const maxMonthly = Math.max(...data.monthlyRevenue.map((m) => m.revenue), 1);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Fleet &amp; Revenue Analytics</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Performance breakdown by vehicle, category, and booking status.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white rounded-md self-start"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#111114] border border-zinc-800 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-white mb-6">6-Month Revenue Performance</h2>
          <div className="h-60 flex items-end gap-4">
            {data.monthlyRevenue.map((m) => (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-xs font-mono text-zinc-300 tabular-nums">${m.revenue.toLocaleString()}</span>
                <div className="w-full bg-zinc-950 border border-zinc-800/70 rounded-t-md h-44 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-red-600 rounded-t-md"
                    style={{ height: `${Math.max(8, (m.revenue / maxMonthly) * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-zinc-400">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Booking Status Distribution</h2>
          <div className="space-y-3">
            {data.statusBreakdown.map((st) => {
              const pct = data.kpis.totalBookings > 0 ? Math.round((st.count / data.kpis.totalBookings) * 100) : 0;
              return (
                <div key={st.status} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-300 font-medium">{st.status}</span>
                    <span className="font-mono text-zinc-400 tabular-nums">
                      {st.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-zinc-950 rounded-full overflow-hidden">
                    <div className="h-full bg-red-600 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800">
          <h2 className="font-display text-base font-semibold text-white">Vehicle Revenue Leaderboard</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4 font-medium">Vehicle</th>
                <th className="py-3 px-4 font-medium">Brand</th>
                <th className="py-3 px-4 font-medium">Daily Rate</th>
                <th className="py-3 px-4 font-medium">Bookings</th>
                <th className="py-3 px-4 font-medium">3D Asset</th>
                <th className="py-3 px-4 font-medium text-right">Realized Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {data.topVehicles.map((v) => (
                <tr key={v.id} className="hover:bg-zinc-900/40">
                  <td className="py-3 px-4 font-medium text-white">{v.name}</td>
                  <td className="py-3 px-4 text-zinc-400">{v.brand}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-zinc-300">${v.pricePerDay.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-zinc-300">{v.bookingsCount}</td>
                  <td className="py-3 px-4 text-xs text-zinc-400">{v.has3dModel ? 'GLB Uploaded' : 'Photos Only'}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-white tabular-nums">
                    ${v.revenue.toLocaleString()}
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

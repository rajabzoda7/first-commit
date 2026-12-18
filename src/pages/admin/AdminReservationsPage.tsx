import { useEffect, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { Booking, BookingStatus } from '../../types';

export function AdminReservationsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [selected, setSelected] = useState<Booking | null>(null);

  const loadBookings = () => {
    setLoading(true);
    api
      .get<Booking[]>('/admin/bookings')
      .then((res) => setBookings(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const updateStatus = async (id: string, status: BookingStatus) => {
    await api.patch(`/admin/bookings/${id}/status`, { status });
    loadBookings();
    if (selected?.id === id) setSelected((prev) => (prev ? { ...prev, status } : null));
  };

  const filtered = statusFilter === 'ALL' ? bookings : bookings.filter((b) => b.status === statusFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Manage Reservations</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Approve, reject, complete, or inspect customer reservations and payment status.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#111114] border border-zinc-800 rounded-lg overflow-x-auto">
        {(['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'REJECTED', 'CANCELLED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === st ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4 font-medium">Reference</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Vehicle</th>
                <th className="py-3 px-4 font-medium">Dates</th>
                <th className="py-3 px-4 font-medium">Total</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    Loading reservations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    No reservations match this status.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-zinc-900/40">
                    <td className="py-3 px-4 font-mono text-xs text-zinc-300">{b.referenceCode}</td>
                    <td className="py-3 px-4">
                      <p className="text-white font-medium">{b.customerName}</p>
                      <p className="text-xs text-zinc-400">{b.customerEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-zinc-300">{b.car?.name || b.carId}</td>
                    <td className="py-3 px-4 text-xs text-zinc-400 tabular-nums">
                      {b.pickupDate} → {b.returnDate}
                    </td>
                    <td className="py-3 px-4 font-mono text-white tabular-nums">
                      ${b.totalPrice.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={b.status}
                        onChange={(e) => updateStatus(b.id, e.target.value as BookingStatus)}
                        className="h-8 px-2 bg-zinc-950 border border-zinc-700 rounded text-xs text-white"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="REJECTED">REJECTED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {b.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateStatus(b.id, 'CONFIRMED')}
                              title="Approve"
                              className="p-1.5 bg-zinc-900 hover:bg-emerald-950 border border-zinc-700 rounded text-emerald-400"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(b.id, 'REJECTED')}
                              title="Reject"
                              className="p-1.5 bg-zinc-900 hover:bg-red-950 border border-zinc-700 rounded text-red-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelected(b)}
                          title="Inspect Details"
                          className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer & Booking Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-[#111114] border border-zinc-800 rounded-xl max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">{selected.referenceCode}</h2>
              <button type="button" onClick={() => setSelected(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <p className="text-zinc-300"><span className="text-zinc-500">Vehicle:</span> {selected.car?.name}</p>
              <p className="text-zinc-300"><span className="text-zinc-500">Client:</span> {selected.customerName} ({selected.customerEmail})</p>
              <p className="text-zinc-300"><span className="text-zinc-500">Phone:</span> {selected.customerPhone}</p>
              <p className="text-zinc-300"><span className="text-zinc-500">Pickup Hub:</span> {selected.pickupLocation}</p>
              <p className="text-zinc-300 tabular-nums"><span className="text-zinc-500">Window:</span> {selected.pickupDate} → {selected.returnDate} ({selected.totalDays} days)</p>
              <p className="text-zinc-300 font-mono tabular-nums"><span className="text-zinc-500 font-sans">Total:</span> ${selected.totalPrice.toLocaleString()}</p>
              {selected.notes && <p className="text-zinc-400 text-xs pt-2">Notes: {selected.notes}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

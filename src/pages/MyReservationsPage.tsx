import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FileText, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { SafeImage } from '../components/SafeImage';
import type { Booking, BookingStatus } from '../types';

export function MyReservationsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | BookingStatus>('ALL');

  const loadBookings = () => {
    setLoading(true);
    api
      .get<Booking[]>('/bookings')
      .then((res) => setBookings(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (id: string) => {
    await api.patch(`/bookings/${id}/cancel`);
    loadBookings();
  };

  const filtered = filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase mb-2">
            Client History
          </p>
          <h1 className="font-display text-3xl font-bold text-white">My Reservations</h1>
        </div>
        <Link
          to="/cars"
          className="px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md self-start"
        >
          New Reservation
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#111114] border border-zinc-800 rounded-lg overflow-x-auto">
        {(['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REJECTED'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === status ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {status === 'ALL' ? 'All Bookings' : status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 bg-[#111114] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-12 text-center space-y-3">
          <Calendar className="w-8 h-8 text-zinc-500 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-white">No reservations found</h2>
          <p className="text-sm text-zinc-400">
            Browse our fleet and select your dates to create a reservation.
          </p>
          <Link
            to="/cars"
            className="inline-block mt-2 px-5 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-md"
          >
            Explore Fleet
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="bg-[#111114] border border-zinc-800 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                {b.car && (
                  <SafeImage
                    src={b.car.mainImageUrl}
                    alt={b.car.name}
                    className="w-full sm:w-40 aspect-[4/3] object-cover rounded-lg border border-zinc-800"
                  />
                )}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span className="font-mono text-zinc-300">{b.referenceCode}</span>
                    <span>·</span>
                    <span
                      className={
                        b.status === 'CONFIRMED' || b.status === 'COMPLETED'
                          ? 'text-emerald-400 font-medium'
                          : b.status === 'PENDING'
                            ? 'text-amber-400 font-medium'
                            : 'text-red-400 font-medium'
                      }
                    >
                      {b.status}
                    </span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-white">
                    {b.car?.name || 'Vehicle Reservation'}
                  </h2>
                  <p className="text-xs text-zinc-300 tabular-nums">
                    {b.pickupDate} → {b.returnDate} ({b.totalDays} days) · {b.pickupLocation}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-zinc-800">
                <div className="text-left md:text-right">
                  <p className="text-xs text-zinc-400">Total</p>
                  <p className="font-display text-xl font-bold text-white tabular-nums">
                    ${b.totalPrice.toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/booking-confirmation/${b.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 rounded-md"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Receipt
                  </Link>
                  {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                    <button
                      type="button"
                      onClick={() => handleCancel(b.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-zinc-900 hover:bg-red-950 text-red-400 border border-zinc-700 hover:border-red-800 rounded-md"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Printer } from 'lucide-react';
import { api } from '../lib/api';
import { SafeImage } from '../components/SafeImage';
import type { Booking } from '../types';

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .get<Booking>(`/bookings/${id}`)
      .then((res) => setBooking(res.data))
      .catch(() => setError('Unable to load booking confirmation.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <div className="h-80 bg-[#111114] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-zinc-300">{error || 'Booking not found.'}</p>
        <Link to="/reservations" className="text-sm text-red-400 mt-3 inline-block">
          Go to My Reservations
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-[#111114] border border-zinc-800 rounded-xl p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-mono text-zinc-400 uppercase">
                Reference: {booking.referenceCode}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Reservation Submitted
              </h1>
              <p className="text-sm text-zinc-400 mt-1">
                Status: <span className="text-white font-medium">{booking.status}</span> · Receipt issued to {booking.customerEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 rounded-md self-start"
          >
            <Printer className="w-4 h-4" />
            Print Confirmation
          </button>
        </div>

        {booking.car && (
          <div className="flex flex-col sm:flex-row gap-6 pb-6 border-b border-zinc-800">
            <SafeImage
              src={booking.car.mainImageUrl}
              alt={booking.car.name}
              className="w-full sm:w-56 aspect-[4/3] object-cover rounded-lg border border-zinc-800"
            />
            <div className="space-y-2">
              <p className="text-xs text-zinc-400">{booking.car.brand} · {booking.car.year}</p>
              <h2 className="font-display text-xl font-bold text-white">{booking.car.name}</h2>
              <p className="text-sm text-zinc-300">
                Pickup: <span className="font-mono tabular-nums text-white">{booking.pickupDate}</span> · Return:{' '}
                <span className="font-mono tabular-nums text-white">{booking.returnDate}</span> ({booking.totalDays} days)
              </p>
              <p className="text-sm text-zinc-400">Location: {booking.pickupLocation}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="space-y-2">
            <h3 className="font-semibold text-white">Driver &amp; Contact</h3>
            <p className="text-zinc-300">{booking.customerName}</p>
            <p className="text-zinc-400">{booking.customerEmail}</p>
            <p className="text-zinc-400 tabular-nums">{booking.customerPhone}</p>
            {booking.notes && <p className="text-xs text-zinc-500 pt-1">Note: {booking.notes}</p>}
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-white">Invoice Summary</h3>
            <div className="flex justify-between text-zinc-400">
              <span>Base Vehicle Rate</span>
              <span className="tabular-nums">${booking.baseAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Concierge Add-ons</span>
              <span className="tabular-nums">${booking.addonsAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Tax &amp; Levy</span>
              <span className="tabular-nums">${booking.taxAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-zinc-800 text-white font-bold">
              <span>Total</span>
              <span className="font-mono tabular-nums">${booking.totalPrice.toLocaleString()}</span>
            </div>
            {booking.payment && (
              <p className="text-xs text-zinc-500 pt-1 font-mono">
                Payment: {booking.payment.method} · {booking.payment.status} · Ref {booking.payment.transactionRef}
              </p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-800 flex flex-wrap gap-3">
          <Link
            to="/reservations"
            className="px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md"
          >
            View My Reservations
          </Link>
          <Link
            to="/cars"
            className="px-5 py-2.5 text-sm font-semibold bg-zinc-900 border border-zinc-700 text-white rounded-md"
          >
            Explore More Vehicles
          </Link>
        </div>
      </div>
    </div>
  );
}

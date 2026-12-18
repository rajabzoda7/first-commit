import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { SafeImage } from '../components/SafeImage';
import type { Car } from '../types';

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function BookingPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);

  const [pickupDate, setPickupDate] = useState(() => addDays(new Date(), 3));
  const [returnDate, setReturnDate] = useState(() => addDays(new Date(), 6));
  const [pickupLocation, setPickupLocation] = useState('Beverly Hills Flagship Hub');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [chauffeur, setChauffeur] = useState(false);
  const [trackInsurance, setTrackInsurance] = useState(true);
  const [conciergeDelivery, setConciergeDelivery] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'WIRE' | 'CONCIERGE_INVOICE'>('CARD');
  const [cardLast4, setCardLast4] = useState('4829');
  const [notes, setNotes] = useState('');

  const [availability, setAvailability] = useState<{
    available: boolean;
    pricing: { totalDays: number; baseAmount: number; addonsAmount: number; taxAmount: number; totalPrice: number };
  } | null>(null);
  const [availError, setAvailError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone || '+1 (310) 555-0100');
    }
  }, [user]);

  useEffect(() => {
    if (!id) return;
    api
      .get<Car>(`/cars/${id}`)
      .then((res) => setCar(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!car || !pickupDate || !returnDate) return;
    setAvailError('');
    api
      .get('/bookings/check-availability', {
        params: { carId: car.id, pickupDate, returnDate, chauffeur, trackInsurance, conciergeDelivery },
      })
      .then((res) => {
        setAvailability(res.data);
      })
      .catch((err) => {
        setAvailability(null);
        setAvailError(err?.response?.data?.error || 'Invalid date range selected.');
      });
  }, [car, pickupDate, returnDate, chauffeur, trackInsurance, conciergeDelivery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!car || !isAuthenticated) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        carId: car.id,
        pickupDate,
        returnDate,
        pickupLocation,
        customerName,
        customerEmail,
        customerPhone,
        addons: { chauffeur, trackInsurance, conciergeDelivery },
        paymentMethod,
        cardLast4,
        notes,
      });
      navigate(`/booking-confirmation/${res.data.id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Unable to complete booking.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-14">
        <div className="h-96 bg-[#111114] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-zinc-400">
        Vehicle not found.
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <Link to={`/cars/${car.id}`} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white mb-2">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {car.name}
        </Link>
        <h1 className="font-display text-3xl font-bold text-white">Reserve Your Vehicle</h1>
      </div>

      {!isAuthenticated ? (
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <Lock className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Sign In Required to Confirm Reservation</h2>
              <p className="text-sm text-zinc-400 mt-1">
                Sign in or create a RENTACAR account to lock your dates and manage your reservation history.
              </p>
            </div>
          </div>
          <div className="flex gap-3 shrink-0">
            <Link
              to={`/login?redirect=/book/${car.id}`}
              className="px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md"
            >
              Sign In
            </Link>
            <Link
              to={`/register?redirect=/book/${car.id}`}
              className="px-5 py-2.5 text-sm font-semibold bg-zinc-900 border border-zinc-700 text-white rounded-md"
            >
              Create Account
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pickup-date" className="block text-xs text-zinc-400 mb-1.5">
                Pickup Date
              </label>
              <input
                id="pickup-date"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                required
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="return-date" className="block text-xs text-zinc-400 mb-1.5">
                Return Date
              </label>
              <input
                id="return-date"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                required
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums"
              />
            </div>
          </div>

          {availError && (
            <div className="p-3 bg-red-950/60 border border-red-800/70 rounded-md text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{availError}</span>
            </div>
          )}

          {availability && !availability.available && (
            <div className="p-3 bg-red-950/60 border border-red-800/70 rounded-md text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Selected dates conflict with an existing reservation or the vehicle is unavailable.</span>
            </div>
          )}

          {availability && availability.available && (
            <div className="p-3 bg-zinc-900 border border-zinc-700 rounded-md text-xs text-zinc-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Vehicle is available for {availability.pricing.totalDays} days.</span>
            </div>
          )}

          <div>
            <label htmlFor="pickup-loc" className="block text-xs text-zinc-400 mb-1.5">
              Pickup &amp; Handover Hub
            </label>
            <select
              id="pickup-loc"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            >
              <option value="Beverly Hills Flagship Hub">Beverly Hills Flagship Hub</option>
              <option value="Van Nuys Private Aviation Terminal">Van Nuys Private Aviation Terminal</option>
              <option value="Geneva Private Aviation Terminal">Geneva Private Aviation Terminal</option>
              <option value="Monaco Port Hercule Lounge">Monaco Port Hercule Lounge</option>
              <option value="Client Residence (Concierge Delivery)">Client Residence (Concierge Delivery)</option>
            </select>
          </div>

          <div className="pt-4 border-t border-zinc-800 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">Client Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cust-name" className="block text-xs text-zinc-400 mb-1.5">
                  Full Name
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="cust-email" className="block text-xs text-zinc-400 mb-1.5">
                  Email Address
                </label>
                <input
                  id="cust-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  required
                  className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cust-phone" className="block text-xs text-zinc-400 mb-1.5">
                Mobile / WhatsApp Number
              </label>
              <input
                id="cust-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800 space-y-3">
            <h2 className="font-display text-base font-semibold text-white">Concierge Add-Ons</h2>
            <label className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={trackInsurance} onChange={(e) => setTrackInsurance(e.target.checked)} className="accent-red-600" />
                <div>
                  <p className="text-sm font-medium text-white">Zero-Deductible Premier Coverage</p>
                  <p className="text-xs text-zinc-400">Comprehensive road &amp; glass protection</p>
                </div>
              </div>
              <span className="text-xs font-mono text-zinc-300 tabular-nums">+$120/day</span>
            </label>

            <label className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={chauffeur} onChange={(e) => setChauffeur(e.target.checked)} className="accent-red-600" />
                <div>
                  <p className="text-sm font-medium text-white">Dedicated Executive Chauffeur</p>
                  <p className="text-xs text-zinc-400">On-call multilingual driver</p>
                </div>
              </div>
              <span className="text-xs font-mono text-zinc-300 tabular-nums">+$250/day</span>
            </label>

            <label className="flex items-center justify-between p-3 bg-zinc-950 border border-zinc-800 rounded-lg cursor-pointer">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={conciergeDelivery} onChange={(e) => setConciergeDelivery(e.target.checked)} className="accent-red-600" />
                <div>
                  <p className="text-sm font-medium text-white">Enclosed White-Glove Delivery</p>
                  <p className="text-xs text-zinc-400">Doorstep or tarmac drop-off &amp; retrieval</p>
                </div>
              </div>
              <span className="text-xs font-mono text-zinc-300 tabular-nums">+$170 flat</span>
            </label>
          </div>

          <div className="pt-4 border-t border-zinc-800 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">Settlement Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'CARD', label: 'Corporate / Black Card' },
                  { id: 'WIRE', label: 'Private Wire Transfer' },
                  { id: 'CONCIERGE_INVOICE', label: 'Concierge Invoice' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-2.5 px-3 text-xs font-medium rounded-md border transition-colors ${
                    paymentMethod === m.id
                      ? 'bg-red-600 border-red-600 text-white'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {paymentMethod === 'CARD' && (
              <div>
                <label htmlFor="card-last4" className="block text-xs text-zinc-400 mb-1.5">
                  Card Ending Digits (Authorization Hold)
                </label>
                <input
                  id="card-last4"
                  type="text"
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                  className="w-36 h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white font-mono tabular-nums"
                />
              </div>
            )}
            <div>
              <label htmlFor="booking-notes" className="block text-xs text-zinc-400 mb-1.5">
                Special Instructions (Optional)
              </label>
              <textarea
                id="booking-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Flight tail number, child seat, preferred cabin temperature..."
                className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
          </div>

          {submitError && (
            <div className="p-3 bg-red-950/60 border border-red-800 rounded-md text-xs text-red-200">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={!isAuthenticated || submitting || !availability?.available}
            className="w-full py-3.5 px-6 bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-sm font-semibold rounded-md transition-colors"
          >
            {submitting ? 'Confirming Reservation...' : 'Submit Booking Request'}
          </button>
        </form>

        {/* Summary Card */}
        <aside className="lg:col-span-5 bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
          <SafeImage src={car.mainImageUrl} alt={car.name} className="w-full aspect-[4/3] object-cover" />
          <div className="p-6 space-y-5">
            <div>
              <p className="text-xs text-zinc-400">
                {car.brand} · {car.year}
              </p>
              <h3 className="font-display text-xl font-bold text-white mt-0.5">{car.name}</h3>
            </div>

            {availability ? (
              <div className="space-y-3 pt-4 border-t border-zinc-800 text-sm">
                <div className="flex justify-between text-zinc-300">
                  <span>
                    ${car.pricePerDay.toLocaleString()} × {availability.pricing.totalDays} days
                  </span>
                  <span className="tabular-nums">${availability.pricing.baseAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Concierge &amp; Coverage Add-ons</span>
                  <span className="tabular-nums">${availability.pricing.addonsAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Taxes &amp; Luxury Levy</span>
                  <span className="tabular-nums">${availability.pricing.taxAmount.toLocaleString()}</span>
                </div>
                <div className="pt-3 border-t border-zinc-800 flex justify-between items-baseline">
                  <span className="font-semibold text-white">Total Estimated</span>
                  <span className="font-display text-2xl font-bold text-white tabular-nums">
                    ${availability.pricing.totalPrice.toLocaleString()}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400 pt-4 border-t border-zinc-800">
                Select valid pickup and return dates to view itemized pricing.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

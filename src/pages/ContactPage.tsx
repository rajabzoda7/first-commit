import { useState } from 'react';
import { CheckCircle2, Clock, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function ContactPage() {
  const { settings } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Private Fleet Reservation');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/contact', { name, email, phone, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not send inquiry.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase mb-2">
          Concierge Desk
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Contact RENTACAR
        </h1>
        <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
          Reach our private aviation logistics team, corporate fleet specialists, or regional showroom directors.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Direct Channels</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-red-500 shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-white">24/7 Concierge Line</p>
                  <p className="text-zinc-400 mt-0.5 tabular-nums">{settings.contactPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-red-500 shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-white">Showroom Hours</p>
                  <p className="text-zinc-400 mt-0.5">Mon–Sun: 07:00 – 22:00 (Private handovers 24/7)</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-lg font-semibold text-white">Send an Inquiry</h2>

          {sent && (
            <div className="p-4 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-200 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Your message has been logged with our concierge desk. Expect a response within 30 minutes.</span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-950/60 border border-red-800 rounded-md text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-name" className="block text-xs text-zinc-400 mb-1.5">
                Full Name
              </label>
              <input
                id="c-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="c-email" className="block text-xs text-zinc-400 mb-1.5">
                Email Address
              </label>
              <input
                id="c-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="c-phone" className="block text-xs text-zinc-400 mb-1.5">
                Phone Number
              </label>
              <input
                id="c-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="c-subject" className="block text-xs text-zinc-400 mb-1.5">
                Inquiry Type
              </label>
              <select
                id="c-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              >
                <option value="Private Fleet Reservation">Private Fleet Reservation</option>
                <option value="Airport Tarmac Delivery">Airport Tarmac Delivery</option>
                <option value="Corporate & Event Fleet">Corporate &amp; Event Fleet</option>
                <option value="General Support">General Support</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="c-msg" className="block text-xs text-zinc-400 mb-1.5">
              Message
            </label>
            <textarea
              id="c-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us your preferred vehicle, dates, and handover city..."
              className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors"
          >
            {submitting ? 'Sending...' : 'Send Inquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

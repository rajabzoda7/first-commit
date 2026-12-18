import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, Shield } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, isAdmin, refreshProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [driverLicense, setDriverLicense] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      setDriverLicense(user.driverLicense || '');
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await api.patch('/users/me', {
        name,
        phone,
        driverLicense,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      await refreshProfile();
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Profile updated successfully.');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Update failed.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="text-xs text-zinc-400">
            Account · {user.role.replace('_', ' ')} · {user.email}
          </p>
          <h1 className="font-display text-3xl font-bold text-white mt-1">My Profile</h1>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-zinc-900 border border-zinc-700 text-white rounded-md"
            >
              <Shield className="w-3.5 h-3.5 text-red-500" />
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
        {message && (
          <div className="p-3 bg-zinc-900 border border-zinc-700 rounded-md text-xs text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-950/60 border border-red-800 rounded-md text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs text-zinc-400 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs text-zinc-400 mb-1.5">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-dl" className="block text-xs text-zinc-400 mb-1.5">
            Driver License Number
          </label>
          <input
            id="prof-dl"
            type="text"
            value={driverLicense}
            onChange={(e) => setDriverLicense(e.target.value)}
            className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white font-mono"
          />
        </div>

        <div className="pt-4 border-t border-zinc-800 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Change Password (Optional)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-curr" className="block text-xs text-zinc-400 mb-1.5">
                Current Password
              </label>
              <input
                id="prof-curr"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="prof-new" className="block text-xs text-zinc-400 mb-1.5">
                New Password (min 8 chars)
              </label>
              <input
                id="prof-new"
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Link to="/reservations" className="text-sm text-zinc-400 hover:text-white">
            View My Reservations
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

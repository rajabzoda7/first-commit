import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { SiteSettings } from '../../types';

export function AdminSettingsPage() {
  const { settings, refreshSettings } = useAuth();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await api.put('/admin/settings', form);
      await refreshSettings();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Website Settings</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Configure global branding, hero messaging, regional tax rates, and concierge contact details.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-5">
        {saved && (
          <div className="p-3 bg-zinc-900 border border-zinc-700 rounded-md text-xs text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Website settings updated and applied across the public site.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Platform Brand Name</label>
            <input
              type="text"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Tax Rate (%)</label>
            <input
              type="number"
              step="0.1"
              value={form.taxRatePercent}
              onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Homepage Hero Headline</label>
          <input
            type="text"
            value={form.heroHeadline}
            onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
            className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Homepage Hero Subtitle</label>
          <input
            type="text"
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Concierge Email</label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Concierge Phone</label>
            <input
              type="text"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Headquarters Address</label>
          <input
            type="text"
            value={form.headquartersAddress}
            onChange={(e) => setForm({ ...form, headquartersAddress: e.target.value })}
            className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Global Announcement / Maintenance Banner (Optional)</label>
          <input
            type="text"
            value={form.maintenanceBanner}
            onChange={(e) => setForm({ ...form, maintenanceBanner: e.target.value })}
            placeholder="Leave empty for no banner"
            className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md"
        >
          {saving ? 'Saving...' : 'Save Website Settings'}
        </button>
      </form>
    </div>
  );
}

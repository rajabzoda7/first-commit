import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { AdminUserRecord, UserRole } from '../../types';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AdminUserRecord | null>(null);

  const loadUsers = () => {
    setLoading(true);
    api
      .get<AdminUserRecord[]>('/admin/users')
      .then((res) => setUsers(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const toggleActive = async (u: AdminUserRecord) => {
    await api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive });
    loadUsers();
  };

  const changeRole = async (u: AdminUserRecord, role: UserRole) => {
    await api.patch(`/admin/users/${u.id}`, { role });
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Manage Users</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Inspect client profiles, review booking history, and manage account status.
        </p>
      </div>

      <div className="bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">Bookings</th>
                <th className="py-3 px-4 font-medium">Total Spent</th>
                <th className="py-3 px-4 font-medium">Account Status</th>
                <th className="py-3 px-4 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    Loading users...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-900/40">
                    <td className="py-3 px-4 font-medium text-white">{u.name}</td>
                    <td className="py-3 px-4 text-zinc-300">{u.email}</td>
                    <td className="py-3 px-4">
                      {currentUser?.role === 'SUPER_ADMIN' && u.id !== currentUser.id ? (
                        <select
                          value={u.role}
                          onChange={(e) => changeRole(u, e.target.value as UserRole)}
                          className="h-8 px-2 bg-zinc-950 border border-zinc-700 rounded text-xs text-white"
                        >
                          <option value="CUSTOMER">CUSTOMER</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      ) : (
                        <span className="text-xs font-mono text-zinc-400">{u.role}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-zinc-300">{u.bookingCount}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-white">
                      ${u.totalSpent.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={u.id === currentUser?.id}
                        onClick={() => toggleActive(u)}
                        className={`px-2.5 py-1 text-xs font-medium rounded border ${
                          u.isActive
                            ? 'bg-zinc-900 border-zinc-700 text-emerald-400'
                            : 'bg-zinc-950 border-zinc-800 text-red-400'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(u)}
                        className="p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-[#111114] border border-zinc-800 rounded-xl max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">{selected.name}</h2>
              <button type="button" onClick={() => setSelected(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1.5 text-zinc-300">
              <p>Email: {selected.email}</p>
              <p>Phone: {selected.phone || 'Not provided'}</p>
              <p>Driver License: {selected.driverLicense || 'Not provided'}</p>
            </div>
            <div className="pt-3 border-t border-zinc-800 space-y-2">
              <h3 className="text-xs font-semibold text-white">Booking History ({selected.bookings.length})</h3>
              {selected.bookings.length === 0 ? (
                <p className="text-xs text-zinc-500">No bookings recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {selected.bookings.map((b) => (
                    <div key={b.id} className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg text-xs flex justify-between">
                      <div>
                        <p className="font-medium text-white">{b.carName}</p>
                        <p className="text-zinc-400 tabular-nums">{b.pickupDate} → {b.returnDate} · {b.status}</p>
                      </div>
                      <span className="font-mono text-zinc-200 tabular-nums">${b.totalPrice.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

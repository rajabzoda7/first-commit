import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Edit, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { SafeImage } from '../../components/SafeImage';
import type { Car } from '../../types';

export function AdminCarsPage() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadCars = () => {
    setLoading(true);
    api
      .get<Car[]>('/admin/cars')
      .then((res) => setCars(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCars();
  }, []);

  const toggleFlag = async (car: Car, field: 'isAvailable' | 'isActive') => {
    await api.patch(`/admin/cars/${car.id}`, { [field]: !car[field] });
    loadCars();
  };

  const handleDelete = async (car: Car) => {
    await api.delete(`/admin/cars/${car.id}`);
    loadCars();
  };

  const filtered = cars.filter((c) => {
    const q = search.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.brand.toLowerCase().includes(q) || c.model.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Manage Fleet Vehicles</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Publish, edit, upload 3D GLB models, or update daily rates across the public catalog.
          </p>
        </div>
        <Link
          to="/admin/cars/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add New Car
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search fleet by brand or model..."
          className="w-full h-10 pl-9 pr-3 bg-[#111114] border border-zinc-800 rounded-md text-sm text-white"
        />
      </div>

      <div className="bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4 font-medium">Vehicle</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Rate / Day</th>
                <th className="py-3 px-4 font-medium">3D Model</th>
                <th className="py-3 px-4 font-medium">Availability</th>
                <th className="py-3 px-4 font-medium">Catalog</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    Loading vehicles...
                  </td>
                </tr>
              ) : (
                filtered.map((car) => {
                  const has3D = Boolean(car.model3d?.exteriorModelUrl || car.model3d?.interiorModelUrl);
                  return (
                    <tr key={car.id} className="hover:bg-zinc-900/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <SafeImage src={car.mainImageUrl} alt={car.name} className="w-14 h-10 object-cover rounded border border-zinc-800 shrink-0" />
                          <div>
                            <p className="font-medium text-white">{car.name}</p>
                            <p className="text-xs text-zinc-400">
                              {car.brand} · {car.year}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-300">{car.category?.name || '—'}</td>
                      <td className="py-3 px-4 font-mono text-white tabular-nums">
                        ${car.pricePerDay.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {has3D ? (
                          <span className="inline-flex items-center gap-1 text-zinc-200">
                            <Box className="w-3.5 h-3.5 text-red-500" />
                            GLB Ready
                          </span>
                        ) : (
                          <span className="text-zinc-500">Photos Only</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleFlag(car, 'isAvailable')}
                          className={`px-2.5 py-1 text-xs font-medium rounded border ${
                            car.isAvailable
                              ? 'bg-zinc-900 border-zinc-700 text-emerald-400'
                              : 'bg-zinc-950 border-zinc-800 text-amber-400'
                          }`}
                        >
                          {car.isAvailable ? 'Available' : 'Unavailable'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggleFlag(car, 'isActive')}
                          className={`px-2.5 py-1 text-xs font-medium rounded border ${
                            car.isActive
                              ? 'bg-zinc-900 border-zinc-700 text-zinc-200'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                          }`}
                        >
                          {car.isActive ? 'Active' : 'Hidden'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/admin/cars/${car.id}/edit`}
                            className="p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded text-zinc-200"
                            title="Edit Vehicle"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(car)}
                            className="p-2 bg-zinc-900 hover:bg-red-950 border border-zinc-700 hover:border-red-800 rounded text-red-400"
                            title="Delete Vehicle"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

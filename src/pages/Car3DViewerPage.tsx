import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar } from 'lucide-react';
import { api } from '../lib/api';
import { Car3DViewer } from '../components/Car3DViewer';
import type { Car } from '../types';

export function Car3DViewerPage() {
  const { id } = useParams<{ id: string }>();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api
      .get<Car>(`/cars/${id}`)
      .then((res) => setCar(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-[640px] bg-[#111114] border border-zinc-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <p className="text-zinc-400">Vehicle not found.</p>
        <Link to="/cars" className="text-sm text-red-400 mt-3 inline-block">
          Back to Fleet
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link to={`/cars/${car.id}`} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Vehicle Details
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {car.name} — 3D Studio
          </h1>
          <p className="text-xs text-zinc-400 mt-1 tabular-nums">
            {car.brand} · {car.year} · {car.horsepower} HP · ${car.pricePerDay.toLocaleString()} / day
          </p>
        </div>

        <Link
          to={`/book/${car.id}`}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Calendar className="w-4 h-4" />
          Reserve Now
        </Link>
      </div>

      <Car3DViewer
        carName={car.name}
        exteriorModelUrl={car.model3d?.exteriorModelUrl}
        interiorModelUrl={car.model3d?.interiorModelUrl}
        fallbackImages={car.images}
        heightClass="h-[580px] sm:h-[680px]"
      />
    </div>
  );
}

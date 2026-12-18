import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Box, Calendar, X } from 'lucide-react';
import { api } from '../lib/api';
import { SafeImage } from '../components/SafeImage';
import type { Car } from '../types';

export function CarInteriorGalleryPage() {
  const { id } = useParams<{ id: string }>();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .get<Car>(`/cars/${id}`)
      .then((res) => setCar(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-14">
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <Link to={`/cars/${car.id}`} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {car.name}
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Interior &amp; Cockpit Gallery
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            {car.seats}-Seat Configuration · {car.transmission} · {car.brand} {car.model}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {car.model3d?.interiorModelUrl && (
            <Link
              to={`/cars/${car.id}/3d`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-zinc-900 border border-zinc-700 text-white rounded-md"
            >
              <Box className="w-4 h-4 text-red-500" />
              3D Interior Cabin
            </Link>
          )}
          <Link
            to={`/book/${car.id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md"
          >
            <Calendar className="w-4 h-4" />
            Reserve
          </Link>
        </div>
      </div>

      {car.interiorImages.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {car.interiorImages.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightboxUrl(photo.url)}
              className="group text-left bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-600 transition-colors"
            >
              <SafeImage
                src={photo.url}
                alt={photo.caption || car.name}
                className="w-full aspect-[4/3] object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="px-5 py-3.5 text-xs text-zinc-300 flex items-center justify-between">
                <span>{photo.caption}</span>
                <span className="text-zinc-500">Click to enlarge</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-10 text-center text-sm text-zinc-400">
          No interior photos uploaded yet for this vehicle.
        </div>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close lightbox"
            className="absolute top-6 right-6 p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <SafeImage src={lightboxUrl} alt={car.name} className="max-w-5xl max-h-[85vh] object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
}

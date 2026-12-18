import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Box, Calendar, ExternalLink, Image as ImageIcon, Star } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { CarCard } from '../components/CarCard';
import { Car3DViewer } from '../components/Car3DViewer';
import { SafeImage } from '../components/SafeImage';
import type { Car } from '../types';

type DetailTab = 'overview' | 'exterior' | 'interior' | 'specs' | '3d';

export function CarDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [activeImage, setActiveImage] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  const loadCar = () => {
    if (!id) return;
    setLoading(true);
    api
      .get<Car>(`/cars/${id}`)
      .then((res) => {
        setCar(res.data);
        setActiveImage(res.data.mainImageUrl);
      })
      .catch(() => setError('Vehicle could not be found.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCar();
  }, [id]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!car) return;
    setReviewMsg('');
    try {
      await api.post(`/cars/${car.id}/reviews`, { rating: reviewRating, comment: reviewComment });
      setReviewComment('');
      setReviewMsg('Review published.');
      loadCar();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not submit review.';
      setReviewMsg(msg);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="h-96 bg-[#111114] border border-zinc-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">{error || 'Vehicle not found'}</h1>
        <Link to="/cars" className="mt-4 inline-block text-sm text-red-400 hover:text-red-300">
          Return to Fleet Catalog
        </Link>
      </div>
    );
  }

  const allPhotos = [
    { id: 'main', url: car.mainImageUrl, caption: `${car.name} — Primary Presentation`, type: 'MAIN' as const },
    ...car.exteriorImages.filter((i) => i.url !== car.mainImageUrl),
    ...car.interiorImages,
  ];
  const has3D = Boolean(car.model3d?.exteriorModelUrl || car.model3d?.interiorModelUrl);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/cars" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
          <ArrowLeft className="w-4 h-4" />
          Back to Fleet Catalog
        </Link>
        <div className="flex items-center gap-4 text-xs text-zinc-400">
          <Link to={`/cars/${car.id}/exterior`} className="hover:text-white inline-flex items-center gap-1">
            <ImageIcon className="w-3.5 h-3.5" />
            Exterior Gallery
          </Link>
          <Link to={`/cars/${car.id}/interior`} className="hover:text-white inline-flex items-center gap-1">
            <ImageIcon className="w-3.5 h-3.5" />
            Interior Gallery
          </Link>
          {has3D && (
            <Link to={`/cars/${car.id}/3d`} className="text-red-400 hover:text-red-300 inline-flex items-center gap-1 font-medium">
              <Box className="w-3.5 h-3.5" />
              Full 3D Viewer
            </Link>
          )}
        </div>
      </div>

      {/* Top Split: Gallery + Contiguous Booking Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[16/10] bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden">
            <SafeImage src={activeImage || car.mainImageUrl} alt={car.name} className="w-full h-full object-cover" />
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
            {allPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActiveImage(photo.url)}
                className={`aspect-[4/3] rounded-lg overflow-hidden border transition-colors ${
                  activeImage === photo.url ? 'border-red-600' : 'border-zinc-800 hover:border-zinc-600'
                }`}
              >
                <SafeImage src={photo.url} alt={photo.caption} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Sticky Purchase / Booking Summary */}
        <aside className="lg:col-span-5 bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs text-zinc-400 mb-2">
              {car.brand} · {car.category?.name || 'Luxury'} · {car.year}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {car.name}
            </h1>
            <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1 text-zinc-200 tabular-nums">
                <Star className="w-3.5 h-3.5 text-red-500 fill-current" />
                {car.avgRating.toFixed(1)} ({car.reviewCount} reviews)
              </span>
              <span>·</span>
              <span className={car.isAvailable ? 'text-zinc-200 font-medium' : 'text-red-400 font-medium'}>
                {car.isAvailable ? 'Available for Immediate Dispatch' : 'Currently Reserved'}
              </span>
            </div>
          </div>

          <div className="py-5 border-y border-zinc-800/80 flex items-baseline justify-between">
            <div>
              <span className="font-display text-3xl font-bold text-white tabular-nums">
                ${car.pricePerDay.toLocaleString()}
              </span>
              <span className="text-sm text-zinc-400"> / day</span>
            </div>
            <span className="text-xs text-zinc-400">250 km daily allowance included</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-3">
              <p className="text-zinc-500">Power Output</p>
              <p className="text-sm font-semibold text-white mt-0.5 tabular-nums">{car.horsepower} HP</p>
            </div>
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-3">
              <p className="text-zinc-500">0–100 km/h</p>
              <p className="text-sm font-semibold text-white mt-0.5 tabular-nums">{car.acceleration0to100}</p>
            </div>
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-3">
              <p className="text-zinc-500">Transmission</p>
              <p className="text-sm font-semibold text-white mt-0.5">{car.transmission}</p>
            </div>
            <div className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-3">
              <p className="text-zinc-500">Drivetrain Fuel</p>
              <p className="text-sm font-semibold text-white mt-0.5">{car.fuelType}</p>
            </div>
          </div>

          <div className="space-y-3">
            <Link
              to={`/book/${car.id}`}
              className="w-full py-3.5 px-5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              Reserve This Vehicle
            </Link>

            {has3D ? (
              <Link
                to={`/cars/${car.id}/3d`}
                className="w-full py-3 px-5 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                <Box className="w-4 h-4 text-red-500" />
                Launch Interactive 3D Experience
              </Link>
            ) : (
              <Link
                to={`/cars/${car.id}/exterior`}
                className="w-full py-3 px-5 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 text-sm font-semibold rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                <ImageIcon className="w-4 h-4 text-zinc-400" />
                Explore Studio Photo Galleries
              </Link>
            )}
          </div>
        </aside>
      </div>

      {/* 5 Required Tabs: Overview, Exterior, Interior, Specifications, 3D Experience */}
      <section className="space-y-6">
        <div className="flex items-center gap-1 p-1 bg-[#111114] border border-zinc-800 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'exterior', label: 'Exterior' },
              { id: 'interior', label: 'Interior' },
              { id: 'specs', label: 'Specifications' },
              { id: '3d', label: '3D Experience' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="font-display text-xl font-semibold text-white">Vehicle Briefing</h2>
              <p className="text-sm text-zinc-300 leading-relaxed">{car.description}</p>
              <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-zinc-800 text-sm">
                <div>
                  <p className="text-xs text-zinc-500">Exterior Finish</p>
                  <p className="text-zinc-200 font-medium mt-0.5">{car.color}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Engine Architecture</p>
                  <p className="text-zinc-200 font-medium mt-0.5">{car.engine}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Seating Capacity</p>
                  <p className="text-zinc-200 font-medium mt-0.5 tabular-nums">{car.seats} Passengers</p>
                </div>
              </div>
            </div>

            <div className="bg-zinc-950 border border-zinc-800/80 rounded-lg p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-white">Client Reviews</h3>
              {car.reviews.length === 0 ? (
                <p className="text-xs text-zinc-500">No reviews yet for this chassis.</p>
              ) : (
                <div className="space-y-3">
                  {car.reviews.slice(0, 2).map((r) => (
                    <div key={r.id} className="pb-3 border-b border-zinc-800/80 last:border-none last:pb-0">
                      <p className="text-xs text-zinc-300">“{r.comment}”</p>
                      <p className="text-xs text-zinc-500 mt-1">
                        {r.authorName} · {r.rating}/5
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {isAuthenticated && (
                <form onSubmit={handleReviewSubmit} className="pt-3 border-t border-zinc-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">Leave a review</span>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} Stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your driving experience..."
                    className="w-full p-2.5 bg-zinc-900 border border-zinc-800 rounded text-xs text-white"
                    required
                  />
                  {reviewMsg && <p className="text-xs text-zinc-300">{reviewMsg}</p>}
                  <button
                    type="submit"
                    className="w-full py-2 text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-white rounded"
                  >
                    Submit Review
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {activeTab === 'exterior' && (
          <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-white">Exterior Photography</h2>
              <Link
                to={`/cars/${car.id}/exterior`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-300"
              >
                Open Dedicated Exterior Gallery
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(car.exteriorImages.length > 0 ? car.exteriorImages : [{ id: 'm', url: car.mainImageUrl, caption: car.name }]).map((img) => (
                <div key={img.id} className="bg-zinc-950 border border-zinc-800/80 rounded-lg overflow-hidden">
                  <SafeImage src={img.url} alt={img.caption || car.name} className="w-full aspect-[4/3] object-cover" />
                  <p className="px-4 py-2.5 text-xs text-zinc-400">{img.caption}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'interior' && (
          <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-white">Interior Cabin Photography</h2>
              <Link
                to={`/cars/${car.id}/interior`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-300"
              >
                Open Dedicated Interior Gallery
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
            {car.interiorImages.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {car.interiorImages.map((img) => (
                  <div key={img.id} className="bg-zinc-950 border border-zinc-800/80 rounded-lg overflow-hidden">
                    <SafeImage src={img.url} alt={img.caption || car.name} className="w-full aspect-[4/3] object-cover" />
                    <p className="px-4 py-2.5 text-xs text-zinc-400">{img.caption}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-400">No interior photographs uploaded for this vehicle yet.</p>
            )}
          </div>
        )}

        {activeTab === 'specs' && (
          <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-white mb-6">Technical Specifications</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {[
                ['Manufacturer', car.brand],
                ['Model', car.model],
                ['Model Year', String(car.year)],
                ['Category', car.category?.name || 'Luxury'],
                ['Engine', car.engine],
                ['Horsepower', `${car.horsepower} HP`],
                ['Top Speed', `${car.topSpeedKmh} km/h`],
                ['0–100 km/h', car.acceleration0to100],
                ['Transmission', car.transmission],
                ['Fuel Type', car.fuelType],
                ['Seating Capacity', `${car.seats} Seats`],
                ['Exterior Color', car.color],
              ].map(([label, value]) => (
                <div key={label} className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-lg flex justify-between gap-4">
                  <span className="text-zinc-400">{label}</span>
                  <span className="text-white font-medium tabular-nums text-right">{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === '3d' && (
          <Car3DViewer
            carName={car.name}
            exteriorModelUrl={car.model3d?.exteriorModelUrl}
            interiorModelUrl={car.model3d?.interiorModelUrl}
            fallbackImages={allPhotos.map((p, idx) => ({
              id: p.id,
              carId: car.id,
              url: p.url,
              type: p.type,
              caption: p.caption,
              sortOrder: idx,
            }))}
          />
        )}
      </section>

      {/* Similar Cars */}
      {car.similarCars && car.similarCars.length > 0 && (
        <section className="pt-8 border-t border-zinc-800/80">
          <h2 className="font-display text-2xl font-bold text-white mb-6">Similar Vehicles in Fleet</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {car.similarCars.map((sim) => (
              <CarCard key={sim.id} car={sim} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Compass, Search, Shield, Sparkles, Star } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { CarCard } from '../components/CarCard';
import { SafeImage } from '../components/SafeImage';
import type { Car, Category, Review } from '../types';

export function HomePage() {
  const { settings } = useAuth();
  const navigate = useNavigate();
  const [cars, setCars] = useState<Car[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    Promise.all([api.get<Car[]>('/cars'), api.get<Category[]>('/categories'), api.get<Review[]>('/reviews')])
      .then(([carsRes, catsRes, revRes]) => {
        setCars(carsRes.data);
        setCategories(catsRes.data);
        setReviews(revRes.data);
      })
      .catch(() => setLoadError('Unable to load fleet data right now. Please refresh in a moment.'))
      .finally(() => setLoading(false));
  }, []);

  const featuredCars = cars.filter((c) => c.isFeatured).slice(0, 3);
  const popularCars = [...cars].sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 3);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('search', searchQuery.trim());
    if (selectedCategory !== 'ALL') params.set('categoryId', selectedCategory);
    navigate(`/cars?${params.toString()}`);
  };

  return (
    <div className="bg-[#09090B] text-zinc-100">
      {/* Cinematic Hero Section */}
      <section className="relative min-h-[84vh] flex items-end pb-14 pt-24 overflow-hidden border-b border-zinc-800/80">
        <SafeImage
          src="/src/assets/images/hero_luxury_supercar_1797527623850.jpg"
          alt="RENTACAR Flagship Supercar in Architectural Showroom"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-[#09090B]/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/90 via-[#09090B]/40 to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-xs font-medium tracking-[0.22em] text-red-500 uppercase mb-4">
              {settings.siteName || 'RENTACAR'} · Private Mobility Atelier
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.06] text-balance">
              {settings.heroHeadline || 'FIND YOUR PERFECT DRIVE'}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-zinc-300 max-w-xl leading-relaxed">
              {settings.heroSubtitle || 'Premium Cars. Exceptional Experiences.'} Inspect every curve in interactive 3D and reserve direct tarmac or concierge delivery in minutes.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/cars"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4" />
                Search Cars
              </Link>
              <a
                href="#featured-collection"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-zinc-900/90 hover:bg-zinc-800 text-white border border-zinc-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Explore Collection
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>

          {/* Integrated Quick Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="mt-10 bg-[#111114]/95 border border-zinc-800 rounded-xl p-3 sm:p-4 grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <div className="md:col-span-2">
              <label htmlFor="hero-search" className="block text-xs text-zinc-400 mb-1">
                Vehicle, Brand, or Model
              </label>
              <input
                id="hero-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Aston Martin, Ferrari, Electric..."
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
            <div>
              <label htmlFor="hero-cat" className="block text-xs text-zinc-400 mb-1">
                Category
              </label>
              <select
                id="hero-cat"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="ALL">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full h-10 px-5 text-sm font-semibold bg-white hover:bg-zinc-200 text-zinc-950 rounded-md transition-colors whitespace-nowrap"
              >
                Find Available Cars
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Featured Vehicles */}
      <section id="featured-collection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase mb-2">
              Curated Fleet
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Featured Flagship Vehicles
            </h2>
          </div>
          <Link
            to="/cars"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white whitespace-nowrap shrink-0"
          >
            View Complete Fleet
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadError && (
          <div className="mb-6 p-4 bg-red-950/50 border border-red-800/70 rounded-lg text-sm text-red-200">
            {loadError}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[400px] bg-[#111114] border border-zinc-800 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>

      {/* Popular & Luxury Collection */}
      <section className="bg-[#0D0D10] border-y border-zinc-800/80 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-zinc-400 uppercase mb-2">
                Most Requested
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Popular Cars &amp; Luxury Collection
              </h2>
            </div>
            <Link
              to="/cars?sort=popular"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white whitespace-nowrap shrink-0"
            >
              Sort by Popularity
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularCars.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us & How Renting Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 items-start">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase mb-2">
              The Standard
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-6">
              Why Discerning Drivers Choose RENTACAR
            </h2>
            <div className="space-y-6">
              <div className="flex gap-4 pb-6 border-b border-zinc-800/80">
                <Shield className="w-5 h-5 text-red-500 shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-white">Factory-Spec Provenance</h3>
                  <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                    Every vehicle undergoes a 74-point telemetry and ceramic paint inspection prior to handover, with zero sub-leased fleet cars.
                  </p>
                </div>
              </div>
              <div className="flex gap-4 pb-6 border-b border-zinc-800/80">
                <Compass className="w-5 h-5 text-red-500 shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-white">Interactive 3D Pre-Inspection</h3>
                  <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                    Examine exterior aerodynamics and cabin layout in real-time 3D when available, backed by verified studio photography.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <Sparkles className="w-5 h-5 text-red-500 shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-white">Doorstep &amp; Tarmac Delivery</h3>
                  <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                    Coordinate direct arrival at private aviation terminals, five-star residences, or our flagship showroom hubs.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#111114] border border-zinc-800 rounded-xl p-8">
            <p className="text-xs font-medium tracking-[0.18em] text-zinc-400 uppercase mb-2">
              Three Steps
            </p>
            <h2 className="font-display text-2xl font-bold text-white mb-6">
              How Renting Works
            </h2>
            <ol className="space-y-6">
              <li className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-red-500 pt-0.5 tabular-nums">01.</span>
                <div>
                  <h3 className="font-semibold text-white">Select &amp; Inspect Your Vehicle</h3>
                  <p className="text-sm text-zinc-400 mt-1">
                    Filter by drivetrain, horsepower, or category and review high-resolution galleries or the 3D showroom.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-red-500 pt-0.5 tabular-nums">02.</span>
                <div>
                  <h3 className="font-semibold text-white">Verify Dates &amp; Tailor Concierge Options</h3>
                  <p className="text-sm text-zinc-400 mt-1">
                    Real-time calendar overlap checks lock your exact dates with transparent daily pricing and optional chauffeur or track coverage.
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span className="font-mono text-sm font-semibold text-red-500 pt-0.5 tabular-nums">03.</span>
                <div>
                  <h3 className="font-semibold text-white">Seamless Key Handover</h3>
                  <p className="text-sm text-zinc-400 mt-1">
                    Receive instant booking confirmation and collect keys at our lounge or your preferred delivery address.
                  </p>
                </div>
              </li>
            </ol>
            <div className="mt-8 pt-6 border-t border-zinc-800">
              <Link
                to="/cars"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                Browse Available Fleet
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="bg-[#0D0D10] border-t border-zinc-800/80 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase mb-2">
              Client Experiences
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Verified Client Reviews
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((rev) => (
              <div key={rev.id} className="bg-[#111114] border border-zinc-800/90 rounded-xl p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center gap-1 text-red-500 mb-3">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed">“{rev.comment}”</p>
                </div>
                <div className="pt-4 border-t border-zinc-800/80">
                  <p className="text-sm font-semibold text-white">{rev.authorName}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {rev.authorRole} · {rev.carName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-[#111114] border border-zinc-800 rounded-xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Bespoke Multi-Vehicle &amp; Private Aviation Requests
            </h2>
            <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
              Need an armored flagship, track-day pairing, or diplomatic fleet coordination? Reach our concierge desk directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/contact"
              className="px-6 py-3 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors whitespace-nowrap"
            >
              Contact Concierge
            </Link>
            <Link
              to="/about"
              className="px-6 py-3 text-sm font-semibold bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 rounded-md transition-colors whitespace-nowrap"
            >
              About RENTACAR
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

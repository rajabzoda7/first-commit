import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../lib/api';
import { CarCard } from '../components/CarCard';
import type { Car, Category } from '../types';

export function CarsCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [cars, setCars] = useState<Car[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [allBrands, setAllBrands] = useState<string[]>([]);
  const [allYears, setAllYears] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [brand, setBrand] = useState(searchParams.get('brand') || 'ALL');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || 'ALL');
  const [transmission, setTransmission] = useState(searchParams.get('transmission') || 'ALL');
  const [fuelType, setFuelType] = useState(searchParams.get('fuelType') || 'ALL');
  const [year, setYear] = useState(searchParams.get('year') || 'ALL');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [availableOnly, setAvailableOnly] = useState(searchParams.get('available') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popular');

  useEffect(() => {
    Promise.all([api.get<Category[]>('/categories'), api.get<Car[]>('/cars')])
      .then(([catRes, carRes]) => {
        setCategories(catRes.data);
        const brands = Array.from(new Set(carRes.data.map((c) => c.brand))).sort();
        const years = Array.from(new Set(carRes.data.map((c) => c.year))).sort((a, b) => b - a);
        setAllBrands(brands);
        setAllYears(years);
      })
      .catch(() => {
        // ignore transient metadata load error
      });
  }, []);

  const queryParams = useMemo(() => {
    const p: Record<string, string> = { sort };
    if (search.trim()) p.search = search.trim();
    if (brand !== 'ALL') p.brand = brand;
    if (categoryId !== 'ALL') p.categoryId = categoryId;
    if (transmission !== 'ALL') p.transmission = transmission;
    if (fuelType !== 'ALL') p.fuelType = fuelType;
    if (year !== 'ALL') p.year = year;
    if (minPrice) p.minPrice = minPrice;
    if (maxPrice) p.maxPrice = maxPrice;
    if (availableOnly) p.available = 'true';
    return p;
  }, [search, brand, categoryId, transmission, fuelType, year, minPrice, maxPrice, availableOnly, sort]);

  useEffect(() => {
    setLoading(true);
    setSearchParams(queryParams, { replace: true });
    api
      .get<Car[]>('/cars', { params: queryParams })
      .then((res) => setCars(res.data))
      .catch(() => setCars([]))
      .finally(() => setLoading(false));
  }, [queryParams, setSearchParams]);

  const resetFilters = () => {
    setSearch('');
    setBrand('ALL');
    setCategoryId('ALL');
    setTransmission('ALL');
    setFuelType('ALL');
    setYear('ALL');
    setMinPrice('');
    setMaxPrice('');
    setAvailableOnly(false);
    setSort('popular');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-zinc-800/80">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase mb-2">
            Vehicle Catalog
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Explore Our Fleet
          </h1>
          <p className="text-sm text-zinc-400 mt-2">
            {cars.length} {cars.length === 1 ? 'vehicle' : 'vehicles'} matching your criteria
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-zinc-900 border border-zinc-700 text-white rounded-md"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-zinc-400 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 px-3 bg-[#111114] border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
            >
              <option value="popular">Most Popular</option>
              <option value="price_asc">Lowest Price</option>
              <option value="price_desc">Highest Price</option>
              <option value="newest">Newest Cars</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside
          className={`${mobileFiltersOpen ? 'block' : 'hidden'} lg:block bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-5`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <h2 className="font-display text-sm font-semibold text-white">Filter Vehicles</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div>
            <label htmlFor="cat-search" className="block text-xs text-zinc-400 mb-1.5">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="cat-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Model or keyword..."
                className="w-full h-10 pl-9 pr-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cat-brand" className="block text-xs text-zinc-400 mb-1.5">
              Brand
            </label>
            <select
              id="cat-brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
            >
              <option value="ALL">All Brands</option>
              {allBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat-category" className="block text-xs text-zinc-400 mb-1.5">
              Category
            </label>
            <select
              id="cat-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cat-trans" className="block text-xs text-zinc-400 mb-1.5">
              Transmission
            </label>
            <select
              id="cat-trans"
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
            >
              <option value="ALL">All Transmissions</option>
              <option value="Automatic">Automatic</option>
              <option value="Dual-Clutch">Dual-Clutch</option>
              <option value="Single-Speed EV">Single-Speed EV</option>
              <option value="Manual">Manual</option>
            </select>
          </div>

          <div>
            <label htmlFor="cat-fuel" className="block text-xs text-zinc-400 mb-1.5">
              Fuel Type
            </label>
            <select
              id="cat-fuel"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
            >
              <option value="ALL">All Fuel Types</option>
              <option value="Petrol">Petrol</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Electric">Electric</option>
            </select>
          </div>

          <div>
            <label htmlFor="cat-year" className="block text-xs text-zinc-400 mb-1.5">
              Model Year
            </label>
            <select
              id="cat-year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white focus:outline-none focus:border-zinc-500"
            >
              <option value="ALL">All Years</option>
              {allYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs text-zinc-400 mb-1.5">Daily Price Range (USD)</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min $"
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums focus:outline-none focus:border-zinc-500"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max $"
                className="w-full h-10 px-3 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-white tabular-nums focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="w-4 h-4 accent-red-600 rounded"
            />
            <span className="text-sm text-zinc-300">Available for booking only</span>
          </label>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[380px] bg-[#111114] border border-zinc-800 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : cars.length === 0 ? (
            <div className="bg-[#111114] border border-zinc-800 rounded-xl p-12 text-center">
              <h3 className="font-display text-lg font-semibold text-white">No vehicles match those filters</h3>
              <p className="text-sm text-zinc-400 mt-2">
                Adjust your brand, price range, or drivetrain filters to see available cars.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

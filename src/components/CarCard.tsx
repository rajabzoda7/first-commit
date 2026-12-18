import { Link } from 'react-router-dom';
import { Box, ArrowUpRight } from 'lucide-react';
import { SafeImage } from './SafeImage';
import type { Car } from '../types';

export function CarCard({ car }: { car: Car }) {
  const has3D = Boolean(car.model3d?.exteriorModelUrl || car.model3d?.interiorModelUrl);

  return (
    <article className="group bg-[#111114] border border-zinc-800/90 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-zinc-700 flex flex-col">
      <Link to={`/cars/${car.id}`} className="relative block aspect-[4/3] bg-zinc-950 overflow-hidden">
        <SafeImage
          src={car.mainImageUrl}
          alt={car.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#111114] via-[#111114]/30 to-transparent pointer-events-none" />
      </Link>

      <div className="p-6 flex-1 flex flex-col justify-between gap-5">
        <div>
          {/* Unboxed clean metadata line (no pill badges) */}
          <div className="flex items-center justify-between gap-3 text-xs text-zinc-400 mb-2">
            <span className="truncate">
              {car.brand} · {car.category?.name || 'Luxury'} · {car.year}
            </span>
            <span className={car.isAvailable ? 'text-zinc-300 shrink-0' : 'text-red-400 shrink-0'}>
              {car.isAvailable ? 'Available' : 'Reserved'}
            </span>
          </div>

          <Link to={`/cars/${car.id}`} className="block">
            <h3 className="font-display text-lg font-semibold text-white group-hover:text-red-400 transition-colors line-clamp-1">
              {car.name}
            </h3>
          </Link>

          <p className="mt-2 text-xs text-zinc-400 tabular-nums">
            {car.horsepower} HP · {car.transmission} · {car.fuelType} · {car.seats} Seats
          </p>
        </div>

        <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-4">
          <div>
            <span className="font-display text-xl font-bold text-white tabular-nums">
              ${car.pricePerDay.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500"> / day</span>
          </div>

          <div className="flex items-center gap-2">
            {has3D && (
              <Link
                to={`/cars/${car.id}/3d`}
                title="Inspect in 3D Showroom"
                className="p-2 rounded-md border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
              >
                <Box className="w-4 h-4" />
              </Link>
            )}
            <Link
              to={`/cars/${car.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-zinc-900 hover:bg-red-600 text-white border border-zinc-700 hover:border-red-600 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Details
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

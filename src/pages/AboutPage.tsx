import { Link } from 'react-router-dom';
import { Award, Globe, ShieldCheck, Wrench } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium tracking-[0.18em] text-red-500 uppercase">
            Our Heritage
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight text-balance">
            Engineering Precision Meets Private Concierge Mobility
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            RENTACAR was founded to replace opaque broker marketplaces with a direct, manufacturer-caliber fleet. Every automobile in our collection is owned outright, housed in climate-controlled architectural garages, and prepared by factory-trained technicians before every dispatch.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/cars"
              className="px-6 py-3 text-sm font-semibold bg-red-600 hover:bg-red-500 text-white rounded-md"
            >
              Inspect Fleet
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 text-sm font-semibold bg-zinc-900 border border-zinc-700 text-white rounded-md"
            >
              Speak With Concierge
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <SafeImage
            src="/src/assets/images/car_obsidian_suv_1797527627206.jpg"
            alt="RENTACAR Architectural Showroom"
            className="w-full aspect-[4/3] object-cover rounded-xl border border-zinc-800"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-y border-zinc-800/80 py-12">
        {[
          { label: '74-Point Pre-Dispatch Audit', value: '100%', note: 'Every trip verified before key handover', icon: ShieldCheck },
          { label: 'International Hubs', value: '4 Cities', note: 'Beverly Hills, Geneva, Monaco, Dubai', icon: Globe },
          { label: 'Average Fleet Age', value: '< 14 Mo', note: 'Current model-year flagship trims', icon: Award },
          { label: '24/7 Telemetry & Roadside', value: '< 25 Min', note: 'Dedicated rapid technical response', icon: Wrench },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-[#111114] border border-zinc-800 rounded-xl p-6 space-y-2">
              <Icon className="w-5 h-5 text-red-500 mb-3" />
              <p className="font-display text-2xl font-bold text-white tabular-nums">{stat.value}</p>
              <p className="text-sm font-semibold text-zinc-200">{stat.label}</p>
              <p className="text-xs text-zinc-400">{stat.note}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}

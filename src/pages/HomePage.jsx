import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  MapPin,
  Package,
  IndianRupee,
  Bike,
  FileText,
  ShoppingBag,
  Gift,
  Smartphone,
  BookOpen,
  Shirt,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  AURANGABAD_BLOCKS,
  DEFAULT_SERVICE_AREAS,
  calculateDistanceKm,
  calculateFareBreakdown,
  estimateEtaMinutes,
} from '../lib/aurangabad';

const ITEM_CATEGORIES = [
  { name: 'Documents', icon: FileText, desc: 'Certificates, legal papers & office files' },
  { name: 'Groceries', icon: ShoppingBag, desc: 'Daily essentials & fresh produce' },
  { name: 'Medicines', icon: ShieldCheck, desc: 'Pharmacy & healthcare essentials' },
  { name: 'Clothes', icon: Shirt, desc: 'Apparel, tailoring & laundry' },
  { name: 'Gifts', icon: Gift, desc: 'Sweets, cakes & celebration parcels' },
  { name: 'Electronics', icon: Smartphone, desc: 'Permitted gadgets & accessories' },
  { name: 'Books', icon: BookOpen, desc: 'Textbooks, stationery & parcels' },
  { name: 'Everyday Items', icon: Package, desc: 'Other permitted household items' },
];

export default function HomePage({
  serviceAreas = DEFAULT_SERVICE_AREAS,
  pricingConfig,
  onStartBooking,
  onNavigate,
  onOpenAuth,
}) {
  const activeAreas = serviceAreas.filter((a) => a.is_active !== false);
  const [pickupId, setPickupId] = useState(activeAreas[0]?.id || '');
  const [dropId, setDropId] = useState(activeAreas[2]?.id || activeAreas[1]?.id || '');
  const [estimate, setEstimate] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeAreas.length) return;
    if (!activeAreas.some((a) => a.id === pickupId)) {
      const hq = activeAreas.find((a) => a.name.includes('Aurangabad Town')) || activeAreas[0];
      setPickupId(hq.id);
    }
    if (!activeAreas.some((a) => a.id === dropId)) {
      const daud = activeAreas.find((a) => a.name.includes('Daudnagar')) || activeAreas[1] || activeAreas[0];
      setDropId(daud.id);
    }
  }, [serviceAreas]);

  const handleEstimate = (e) => {
    e.preventDefault();
    setError('');
    const p = activeAreas.find((a) => a.id === pickupId);
    const d = activeAreas.find((a) => a.id === dropId);
    if (!p || !d) {
      setError('Please select both Pickup and Drop locations within Aurangabad District.');
      return;
    }
    if (p.id === d.id) {
      setError('Pickup and Drop locations must be different.');
      return;
    }
    const distanceKm = calculateDistanceKm(p.lat, p.lng, d.lat, d.lng);
    const eta = estimateEtaMinutes(distanceKm);
    const fare = calculateFareBreakdown(distanceKm, 1, pricingConfig);
    setEstimate({ pickup: p, drop: d, distanceKm, eta, fare });
  };

  const handleBookNow = () => {
    const p = activeAreas.find((a) => a.id === pickupId);
    const d = activeAreas.find((a) => a.id === dropId);
    onStartBooking(
      p
        ? {
            areaName: p.name,
            address: `${p.name}, ${p.block_name} Block, Aurangabad, Bihar`,
            block_name: p.block_name,
            pin_code: p.pin_code,
            lat: p.lat,
            lng: p.lng,
          }
        : null,
      d
        ? {
            areaName: d.name,
            address: `${d.name}, ${d.block_name} Block, Aurangabad, Bihar`,
            block_name: d.block_name,
            pin_code: d.pin_code,
            lat: d.lat,
            lng: d.lng,
          }
        : null
    );
  };

  return (
    <div className="space-y-16 pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#0A2540] text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1616401784845-180882ba9ba8?auto=format&fit=crop&w=1920&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A2540] via-[#0A2540]/90 to-[#0A2540]/70" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs font-semibold text-orange-300">
                <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                Exclusively Serving Aurangabad District, Bihar
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                Send Anything, Anywhere in{' '}
                <span className="text-[#FF6B00]">Aurangabad!</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
                Fast, Safe and Reliable Local Delivery at Your Fingertips. From Ramesh Chowk to
                Daudnagar, Nabinagar, Rafiganj &amp; all 11 blocks — instant hyperlocal parcel
                delivery made simple.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={handleBookNow}
                  className="px-6 py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-sm sm:text-base shadow-lg shadow-orange-500/30 flex items-center gap-2 transition transform hover:-translate-y-0.5"
                >
                  Book a Delivery <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('track')}
                  className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm sm:text-base transition"
                >
                  Track Live Parcel
                </button>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-white/10">
                <div>
                  <p className="text-xl font-extrabold text-[#FF6B00]">11 Blocks</p>
                  <p className="text-xs text-slate-300">100% District Coverage</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-white">₹{pricingConfig?.base_fare ?? 25}+</p>
                  <p className="text-xs text-slate-300">Transparent Base Fare</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-emerald-400">OTP Verified</p>
                  <p className="text-xs text-slate-300">Verified Riders &amp; Users</p>
                </div>
              </div>
            </div>

            {/* Right Quick Fare Estimator Card (Rapido-style) */}
            <div className="lg:col-span-5">
              <div className="bg-white text-[#0A2540] rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold">Instant Fare Estimator</h2>
                    <p className="text-xs text-slate-500">
                      Check delivery price across Aurangabad
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center">
                    <Bike className="w-5 h-5 text-[#FF6B00]" />
                  </div>
                </div>

                <form onSubmit={handleEstimate} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Pickup Location (Aurangabad)
                    </label>
                    <select
                      value={pickupId}
                      onChange={(e) => setPickupId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                    >
                      {activeAreas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.pin_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Drop Location (Aurangabad)
                    </label>
                    <select
                      value={dropId}
                      onChange={(e) => setDropId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                    >
                      {activeAreas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.pin_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0A2540] hover:bg-[#133B66] text-white font-bold text-sm transition flex items-center justify-center gap-2"
                  >
                    <IndianRupee className="w-4 h-4 text-[#FF6B00]" />
                    Get Estimated Price
                  </button>
                </form>

                {estimate && (
                  <div className="bg-[#F4F6F9] rounded-2xl p-4 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">
                        Est. Distance &amp; Time
                      </span>
                      <span className="text-xs font-bold text-[#0A2540]">
                        {estimate.distanceKm} km • ~{estimate.eta} mins
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 pt-2">
                      <span className="text-sm font-bold text-[#0A2540]">Estimated Total</span>
                      <span className="text-2xl font-extrabold text-[#FF6B00]">
                        ₹{estimate.fare.totalFare}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Includes ₹{estimate.fare.baseFare} base + ₹{estimate.fare.distanceFare}{' '}
                      distance + ₹{estimate.fare.platformFee} platform fee (up to 2 kg).
                    </p>
                    <button
                      onClick={handleBookNow}
                      className="w-full py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-xs transition"
                    >
                      Proceed to Book This Route →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#FF6B00]">
            Simple Like Rapido
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2540] mt-1">
            Deliver Across Aurangabad in 3 Easy Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Select Pickup & Drop',
              desc: 'Pick any verified town, block, or pin on the Aurangabad OpenStreetMap.',
              icon: MapPin,
            },
            {
              step: '02',
              title: 'View Transparent Fare',
              desc: 'See exact distance, ETA, and price breakdown before confirming.',
              icon: IndianRupee,
            },
            {
              step: '03',
              title: 'Track Rider Live',
              desc: 'Follow every milestone from partner assignment to doorstep delivery.',
              icon: Clock,
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center">
                  <item.icon className="w-6 h-6 text-[#FF6B00]" />
                </div>
                <span className="text-2xl font-black text-slate-200">{item.step}</span>
              </div>
              <h3 className="text-lg font-bold text-[#0A2540] mb-1.5">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PERMITTED ITEM CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF6B00]">
              What We Deliver
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0A2540] mt-1">
              Everyday Parcels, Handled With Care
            </h2>
          </div>
          <button
            onClick={handleBookNow}
            className="text-sm font-bold text-[#FF6B00] hover:underline flex items-center gap-1"
          >
            Book a parcel now <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {ITEM_CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              onClick={handleBookNow}
              className="cursor-pointer bg-white rounded-2xl p-4 border border-slate-200 hover:border-[#FF6B00] hover:shadow-md transition group"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-orange-50 flex items-center justify-center mb-3 transition">
                <cat.icon className="w-5 h-5 text-[#0A2540] group-hover:text-[#FF6B00]" />
              </div>
              <h3 className="font-bold text-sm text-[#0A2540]">{cat.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{cat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 11 BLOCKS COVERAGE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0A2540] rounded-3xl p-8 sm:p-10 text-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                100% Verified Coverage Across All 11 Blocks
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                FastDelivery strictly validates every pickup and drop inside Aurangabad
                District boundaries so local businesses, students, and families get reliable
                doorstep service.
              </p>
              <div className="pt-2 flex gap-3">
                <button
                  onClick={() => onNavigate('partner')}
                  className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-xs transition"
                >
                  Become a Delivery Partner
                </button>
                <button
                  onClick={() => onOpenAuth('signup')}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition"
                >
                  Create Free Account
                </button>
              </div>
            </div>
            <div className="lg:col-span-7 flex flex-wrap gap-2.5">
              {AURANGABAD_BLOCKS.map((block) => (
                <span
                  key={block}
                  className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-4 py-2 rounded-full text-xs font-semibold text-white"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                  {block} Block
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

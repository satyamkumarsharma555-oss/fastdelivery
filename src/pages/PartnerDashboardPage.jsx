import React, { useState, useEffect, useCallback } from 'react';
import {
  Bike,
  ShieldCheck,
  Navigation,
  IndianRupee,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Power,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { AURANGABAD_BLOCKS } from '../lib/aurangabad';

const NEXT_STATUS = {
  partner_assigned: { next: 'parcel_picked_up', label: 'Mark Parcel Picked Up' },
  parcel_picked_up: { next: 'on_the_way', label: 'Mark On The Way' },
  on_the_way: { next: 'delivered', label: 'Mark Delivered' },
};

export default function PartnerDashboardPage({ onOpenAuth }) {
  const { user, partnerProfile, refreshProfile } = useAuth();
  const [vehicleType, setVehicleType] = useState('bike');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [homeBlock, setHomeBlock] = useState('Aurangabad');

  const [availableRequests, setAvailableRequests] = useState([]);
  const [myJobs, setMyJobs] = useState([]);
  const [rejectedIds, setRejectedIds] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const loadJobs = useCallback(async () => {
    if (!partnerProfile || partnerProfile.verification_status !== 'approved' || !supabase) return;

    const [openRes, mineRes] = await Promise.all([
      supabase
        .from('fd_bookings')
        .select('*')
        .in('status', ['booking_confirmed', 'finding_partner'])
        .order('created_at', { ascending: false }),
      supabase
        .from('fd_bookings')
        .select('*')
        .eq('partner_id', partnerProfile.id)
        .order('created_at', { ascending: false }),
    ]);

    setAvailableRequests(openRes.data || []);
    setMyJobs(mineRes.data || []);
  }, [partnerProfile]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleRegisterPartner = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!vehicleNumber.trim() || !licenseNumber.trim()) {
      return setErr('Vehicle number and Driving License number are required.');
    }
    setLoading(true);
    const { error } = await supabase.from('fd_partners').insert({
      user_id: user.id,
      vehicle_type: vehicleType,
      vehicle_number: vehicleNumber.trim().toUpperCase(),
      license_number: licenseNumber.trim().toUpperCase(),
      aadhaar_last4: aadhaarLast4.trim() || null,
      home_block: homeBlock,
      verification_status: 'pending',
    });
    setLoading(false);
    if (error) return setErr(error.message);
    await refreshProfile();
    setMsg('Partner application submitted! An Admin will verify and approve your profile.');
  };

  const toggleAvailability = async () => {
    if (!partnerProfile) return;
    const nextState = !partnerProfile.is_available;
    let coords = {};
    if (nextState && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          await supabase
            .from('fd_partners')
            .update({
              is_available: nextState,
              current_lat: pos.coords.latitude,
              current_lng: pos.coords.longitude,
            })
            .eq('id', partnerProfile.id);
          refreshProfile();
        },
        async () => {
          await supabase
            .from('fd_partners')
            .update({ is_available: nextState })
            .eq('id', partnerProfile.id);
          refreshProfile();
        }
      );
      return;
    }
    await supabase
      .from('fd_partners')
      .update({ is_available: nextState, ...coords })
      .eq('id', partnerProfile.id);
    refreshProfile();
  };

  const acceptBooking = async (booking) => {
    setErr('');
    const { error } = await supabase
      .from('fd_bookings')
      .update({ partner_id: partnerProfile.id, status: 'partner_assigned' })
      .eq('id', booking.id)
      .in('status', ['booking_confirmed', 'finding_partner']);
    if (error) return setErr(error.message);

    await supabase.from('fd_booking_events').insert({
      booking_id: booking.id,
      status: 'partner_assigned',
      note: `Accepted by partner (${partnerProfile.vehicle_number})`,
      actor_id: user.id,
    });
    setMsg(`Accepted ${booking.booking_code}! Head to pickup location.`);
    loadJobs();
  };

  const advanceStatus = async (booking) => {
    const step = NEXT_STATUS[booking.status];
    if (!step) return;
    const updates = { status: step.next };
    if (step.next === 'delivered' && booking.payment_method === 'cod') {
      updates.payment_status = 'paid';
    }
    const { error } = await supabase.from('fd_bookings').update(updates).eq('id', booking.id);
    if (error) return setErr(error.message);

    await supabase.from('fd_booking_events').insert({
      booking_id: booking.id,
      status: step.next,
      note: `Status updated to ${step.next.replace(/_/g, ' ')}`,
      actor_id: user.id,
    });

    if (step.next === 'delivered') {
      const earned = Number((Number(booking.total_fare) * 0.8).toFixed(2));
      await supabase
        .from('fd_partners')
        .update({
          total_earnings: Number(partnerProfile.total_earnings || 0) + earned,
          total_deliveries: Number(partnerProfile.total_deliveries || 0) + 1,
        })
        .eq('id', partnerProfile.id);
      refreshProfile();
    }

    loadJobs();
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Bike className="w-12 h-12 text-[#FF6B00] mx-auto" />
        <h1 className="text-2xl font-extrabold text-[#0A2540]">Delivery Partner Hub</h1>
        <p className="text-sm text-slate-500">
          Login or create an account to register as a verified FastDelivery partner in Aurangabad.
        </p>
        <button
          onClick={() => onOpenAuth('login')}
          className="px-6 py-3 rounded-xl bg-[#FF6B00] text-white font-bold text-sm"
        >
          Partner Login / Sign Up
        </button>
      </div>
    );
  }

  // Partner Registration Form
  if (!partnerProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10">
        <form
          onSubmit={handleRegisterPartner}
          className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 flex items-center justify-center">
              <Bike className="w-6 h-6 text-[#FF6B00]" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0A2540]">
                Become a Delivery Partner
              </h1>
              <p className="text-xs text-slate-500">Earn on every parcel across Aurangabad</p>
            </div>
          </div>

          {err && (
            <div className="bg-red-50 text-red-700 text-xs p-3 rounded-xl border border-red-200">
              {err}
            </div>
          )}
          {msg && (
            <div className="bg-emerald-50 text-emerald-700 text-xs p-3 rounded-xl border border-emerald-200">
              {msg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Type</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50"
            >
              <option value="bike">Motorbike</option>
              <option value="scooter">Scooter / EV</option>
              <option value="cycle">Bicycle</option>
              <option value="van">Mini Van / Tempo</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Vehicle Registration Number *
            </label>
            <input
              type="text"
              required
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              placeholder="e.g. BR-26-AB-1234"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Driving License Number *
            </label>
            <input
              type="text"
              required
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="e.g. BR2620200012345"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Aadhaar Last 4 Digits
              </label>
              <input
                type="text"
                maxLength={4}
                value={aadhaarLast4}
                onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, ''))}
                placeholder="1234"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Home Block *
              </label>
              <select
                value={homeBlock}
                onChange={(e) => setHomeBlock(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50"
              >
                {AURANGABAD_BLOCKS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-sm"
          >
            {loading ? 'Submitting...' : 'Submit for Admin Verification'}
          </button>
        </form>
      </div>
    );
  }

  // Unverified Gate
  if (partnerProfile.verification_status !== 'approved') {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3 shadow-sm">
          <ShieldCheck className="w-12 h-12 text-[#FF6B00] mx-auto" />
          <h2 className="text-xl font-extrabold text-[#0A2540]">
            Verification Status:{' '}
            <span className="uppercase text-[#FF6B00]">
              {partnerProfile.verification_status}
            </span>
          </h2>
          <p className="text-sm text-slate-600">
            Only admin-verified delivery partners can receive and accept delivery requests in
            Aurangabad. Your vehicle ({partnerProfile.vehicle_number}) is currently under review.
          </p>
        </div>
      </div>
    );
  }

  const activeJobs = myJobs.filter((j) => !['delivered', 'cancelled'].includes(j.status));
  const completedJobs = myJobs.filter((j) => j.status === 'delivered');
  const visibleRequests = availableRequests.filter((r) => !rejectedIds.includes(r.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Partner Header + Earnings */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 bg-[#0A2540] text-white rounded-3xl p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-orange-300">
              Verified Partner • {partnerProfile.home_block}
            </span>
            <h1 className="text-xl font-extrabold mt-1">{partnerProfile.vehicle_number}</h1>
            <p className="text-xs text-slate-300 mt-1">
              Status: {partnerProfile.is_available ? 'Online & Accepting' : 'Offline'}
            </p>
          </div>
          <button
            onClick={toggleAvailability}
            className={`px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-1.5 transition ${
              partnerProfile.is_available
                ? 'bg-emerald-500 text-white'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
          >
            <Power className="w-4 h-4" />
            {partnerProfile.is_available ? 'Go Offline' : 'Go Online'}
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6">
          <p className="text-xs font-semibold text-slate-500">Total Earnings</p>
          <p className="text-2xl font-extrabold text-[#FF6B00] mt-1 flex items-center">
            <IndianRupee className="w-5 h-5" />
            {Number(partnerProfile.total_earnings || 0).toFixed(2)}
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6">
          <p className="text-xs font-semibold text-slate-500">Completed Deliveries</p>
          <p className="text-2xl font-extrabold text-[#0A2540] mt-1">
            {partnerProfile.total_deliveries || completedJobs.length}
          </p>
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-2xl text-xs">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}
      {err && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs">
          <AlertCircle className="w-4 h-4" /> {err}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Incoming Requests */}
        <div className="lg:col-span-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#0A2540]">
            Incoming Requests ({visibleRequests.length})
          </h2>
          {visibleRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              No pending delivery requests right now.
            </div>
          ) : (
            visibleRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm font-extrabold text-[#0A2540]">
                    {req.booking_code}
                  </span>
                  <span className="text-sm font-extrabold text-[#FF6B00]">
                    ₹{req.total_fare} ({req.distance_km} km)
                  </span>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    <strong>Pickup:</strong> {req.pickup_address} ({req.pickup_pincode})
                  </p>
                  <p>
                    <strong>Drop:</strong> {req.drop_address} ({req.drop_pincode})
                  </p>
                  <p>
                    <strong>Parcel:</strong> {req.item_category} • {req.package_weight_kg} kg
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => acceptBooking(req)}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Accept Delivery
                  </button>
                  <button
                    onClick={() => setRejectedIds((prev) => [...prev, req.id])}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" /> Skip
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Active Assigned Jobs */}
        <div className="lg:col-span-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#0A2540]">
            Active Deliveries ({activeJobs.length})
          </h2>
          {activeJobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Accept a request to start delivering.
            </div>
          ) : (
            activeJobs.map((job) => {
              const step = NEXT_STATUS[job.status];
              const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${job.pickup_lat},${job.pickup_lng}&destination=${job.drop_lat},${job.drop_lng}`;
              return (
                <div
                  key={job.id}
                  className="bg-white rounded-2xl border-2 border-[#FF6B00]/40 p-5 space-y-3 shadow-sm"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-extrabold text-[#0A2540]">
                      {job.booking_code}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-orange-100 text-[#FF6B00] text-[10px] font-bold uppercase">
                      {job.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>
                      <MapPin className="w-3.5 h-3.5 inline text-[#0A2540]" />{' '}
                      <strong>Pickup:</strong> {job.pickup_address} ({job.sender_name}:{' '}
                      {job.sender_phone})
                    </p>
                    <p>
                      <MapPin className="w-3.5 h-3.5 inline text-[#FF6B00]" />{' '}
                      <strong>Drop:</strong> {job.drop_address} ({job.receiver_name}:{' '}
                      {job.receiver_phone})
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0A2540] text-xs font-bold flex items-center gap-1"
                    >
                      <Navigation className="w-4 h-4 text-[#FF6B00]" /> Navigate
                    </a>
                    {step && (
                      <button
                        onClick={() => advanceStatus(job)}
                        className="flex-1 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#133B66] text-white text-xs font-bold"
                      >
                        {step.label}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

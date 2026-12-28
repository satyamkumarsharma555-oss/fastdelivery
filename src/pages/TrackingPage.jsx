import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Bike,
  Package,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AurangabadMap from '../components/AurangabadMap';

const STATUS_STEPS = [
  { key: 'booking_confirmed', label: 'Booking Confirmed' },
  { key: 'finding_partner', label: 'Finding Delivery Partner' },
  { key: 'partner_assigned', label: 'Partner Assigned' },
  { key: 'parcel_picked_up', label: 'Parcel Picked Up' },
  { key: 'on_the_way', label: 'On The Way' },
  { key: 'delivered', label: 'Delivered' },
];

export default function TrackingPage({ initialBookingId = null, onOpenAuth }) {
  const { user } = useAuth();
  const [searchCode, setSearchCode] = useState('');
  const [bookings, setBookings] = useState([]);
  const [selected, setSelected] = useState(null);
  const [events, setEvents] = useState([]);
  const [partnerInfo, setPartnerInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadBookingDetails = useCallback(async (booking) => {
    if (!booking || !supabase) return;
    setSelected(booking);

    const { data: evts } = await supabase
      .from('fd_booking_events')
      .select('*')
      .eq('booking_id', booking.id)
      .order('created_at', { ascending: true });
    setEvents(evts || []);

    if (booking.partner_id) {
      const { data: partner } = await supabase
        .from('fd_partners')
        .select('*, fd_profiles(full_name, phone)')
        .eq('id', booking.partner_id)
        .maybeSingle();
      setPartnerInfo(partner || null);
    } else {
      setPartnerInfo(null);
    }
  }, []);

  const fetchUserBookings = useCallback(async () => {
    if (!user || !supabase) return;
    setLoading(true);
    const { data, error: fetchErr } = await supabase
      .from('fd_bookings')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setLoading(false);
    if (fetchErr) {
      setError(fetchErr.message);
      return;
    }
    setBookings(data || []);
    if (initialBookingId) {
      const match = (data || []).find((b) => b.id === initialBookingId);
      if (match) loadBookingDetails(match);
    } else if (data?.length > 0 && !selected) {
      loadBookingDetails(data[0]);
    }
  }, [user, initialBookingId, loadBookingDetails, selected]);

  useEffect(() => {
    fetchUserBookings();
  }, [fetchUserBookings]);

  // Real-time subscription for selected booking
  useEffect(() => {
    if (!selected?.id || !supabase) return;
    const channel = supabase
      .channel(`fd-track-${selected.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'fd_bookings',
          filter: `id=eq.${selected.id}`,
        },
        (payload) => {
          loadBookingDetails(payload.new);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'fd_booking_events',
          filter: `booking_id=eq.${selected.id}`,
        },
        () => {
          loadBookingDetails(selected);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selected?.id, loadBookingDetails]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      onOpenAuth('login');
      return;
    }
    if (!searchCode.trim() || !supabase) return;
    setLoading(true);
    const { data, error: qErr } = await supabase
      .from('fd_bookings')
      .select('*')
      .ilike('booking_code', searchCode.trim())
      .maybeSingle();
    setLoading(false);
    if (qErr || !data) {
      setError(`No booking found with ID "${searchCode.trim()}" for your account.`);
      return;
    }
    loadBookingDetails(data);
  };

  const activeStepIndex = STATUS_STEPS.findIndex((s) => s.key === selected?.status);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A2540]">
            Live Delivery Tracking
          </h1>
          <p className="text-sm text-slate-500">
            Real-time milestone updates powered by Supabase Realtime
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Booking ID (e.g. FD-AUR-12345)"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#0A2540] text-white text-xs font-bold hover:bg-[#133B66]"
          >
            Track
          </button>
          {user && (
            <button
              type="button"
              onClick={fetchUserBookings}
              className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>

      {!user && (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
          <Package className="w-10 h-10 text-[#FF6B00] mx-auto" />
          <h2 className="text-lg font-extrabold text-[#0A2540]">Sign in to Track Your Parcels</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            For customer privacy and security, live delivery tracking and partner contact details
            are available after signing in.
          </p>
          <button
            onClick={() => onOpenAuth('login')}
            className="px-6 py-2.5 rounded-xl bg-[#FF6B00] text-white text-sm font-bold"
          >
            Login Now
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {user && selected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Status Timeline & Details */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase">Booking ID</span>
                  <h2 className="text-xl font-extrabold text-[#0A2540]">
                    {selected.booking_code}
                  </h2>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                    selected.status === 'delivered'
                      ? 'bg-emerald-100 text-emerald-700'
                      : selected.status === 'cancelled'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-orange-100 text-[#FF6B00]'
                  }`}
                >
                  {selected.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-[#F4F6F9] p-3.5 rounded-2xl text-xs">
                <div>
                  <p className="text-slate-400 font-semibold">Est. Arrival</p>
                  <p className="font-bold text-[#0A2540] flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                    ~{selected.estimated_minutes} mins ({selected.distance_km} km)
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold">Fare &amp; Payment</p>
                  <p className="font-bold text-[#0A2540] mt-0.5">
                    ₹{selected.total_fare} ({selected.payment_method.toUpperCase()} •{' '}
                    {selected.payment_status})
                  </p>
                </div>
              </div>

              {/* Route */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#0A2540] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#0A2540]">Pickup ({selected.pickup_pincode})</p>
                    <p className="text-slate-600">{selected.pickup_address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#0A2540]">Destination ({selected.drop_pincode})</p>
                    <p className="text-slate-600">{selected.drop_address}</p>
                  </div>
                </div>
              </div>

              {/* Partner Info */}
              {partnerInfo ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <Bike className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-emerald-900">
                        {partnerInfo.fd_profiles?.full_name || 'Verified Partner'}
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        {partnerInfo.vehicle_type.toUpperCase()} • {partnerInfo.vehicle_number} • ★{' '}
                        {partnerInfo.rating}
                      </p>
                    </div>
                  </div>
                  {partnerInfo.fd_profiles?.phone && (
                    <a
                      href={`tel:${partnerInfo.fd_profiles.phone}`}
                      className="p-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-600">
                  {selected.status === 'cancelled'
                    ? 'This booking was cancelled.'
                    : 'Waiting for an approved Aurangabad delivery partner to accept this request.'}
                </div>
              )}

              {/* 6-Step Milestone Timeline */}
              {selected.status !== 'cancelled' && (
                <div className="space-y-3 pt-2">
                  {STATUS_STEPS.map((step, idx) => {
                    const completed = idx <= activeStepIndex;
                    const evt = events.find((e) => e.status === step.key);
                    return (
                      <div key={step.key} className="flex items-start gap-3">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            completed
                              ? 'bg-[#FF6B00] text-white'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1">
                          <p
                            className={`text-xs font-bold ${
                              completed ? 'text-[#0A2540]' : 'text-slate-400'
                            }`}
                          >
                            {idx + 1}. {step.label}
                          </p>
                          {evt && (
                            <p className="text-[11px] text-slate-500">
                              {new Date(evt.created_at).toLocaleTimeString()} — {evt.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Map + Recent Bookings */}
          <div className="lg:col-span-7 space-y-4">
            <AurangabadMap
              pickup={{ lat: selected.pickup_lat, lng: selected.pickup_lng }}
              drop={{ lat: selected.drop_lat, lng: selected.drop_lng }}
              partnerLocation={
                partnerInfo?.current_lat && partnerInfo?.current_lng
                  ? { lat: partnerInfo.current_lat, lng: partnerInfo.current_lng }
                  : null
              }
              height="380px"
            />

            {bookings.length > 1 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <h3 className="text-sm font-extrabold text-[#0A2540]">Your Recent Deliveries</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {bookings.slice(0, 6).map((b) => (
                    <button
                      key={b.id}
                      onClick={() => loadBookingDetails(b)}
                      className={`text-left p-3 rounded-xl border transition ${
                        b.id === selected.id
                          ? 'border-[#FF6B00] bg-orange-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[#0A2540]">{b.booking_code}</span>
                        <span className="text-[10px] font-bold uppercase text-[#FF6B00]">
                          {b.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-1">
                        {b.pickup_block} → {b.drop_block} • ₹{b.total_fare}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {user && !loading && !selected && (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-[#0A2540]">No Deliveries Found Yet</h3>
          <p className="text-xs text-slate-500">
            Book your first parcel delivery in Aurangabad to track it live here.
          </p>
        </div>
      )}
    </div>
  );
}

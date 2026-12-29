import React, { useState, useEffect } from 'react';
import {
  Package,
  Upload,
  CreditCard,
  Banknote,
  Smartphone,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Bookmark,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  DEFAULT_SERVICE_AREAS,
  calculateDistanceKm,
  calculateFareBreakdown,
  estimateEtaMinutes,
  isInsideAurangabad,
  isValidAurangabadPincode,
} from '../lib/aurangabad';
import { initiateRazorpayPayment, isRazorpayConfigured } from '../lib/razorpay';
import AurangabadMap from '../components/AurangabadMap';
import LocationSelector from '../components/LocationSelector';

const CATEGORIES = [
  'Documents',
  'Clothes',
  'Groceries',
  'Gifts',
  'Electronics (permitted items only)',
  'Books',
  'Other permitted everyday items',
];

export default function BookDeliveryPage({
  initialPickup,
  initialDrop,
  serviceAreas = DEFAULT_SERVICE_AREAS,
  pricingConfig,
  onOpenAuth,
  onBookingCreated,
}) {
  const { user, profile } = useAuth();

  const [pickup, setPickup] = useState(initialPickup || {});
  const [drop, setDrop] = useState(initialDrop || {});
  const [mapPickMode, setMapPickMode] = useState(null);
  const [mapError, setMapError] = useState('');

  const [senderName, setSenderName] = useState(profile?.full_name || '');
  const [senderPhone, setSenderPhone] = useState(profile?.phone || '');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [category, setCategory] = useState('Documents');
  const [description, setDescription] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [instructions, setInstructions] = useState('');
  const [parcelPhoto, setParcelPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [upiRef, setUpiRef] = useState('');
  const [savedAddresses, setSavedAddresses] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile) {
      if (!senderName) setSenderName(profile.full_name || '');
      if (!senderPhone) setSenderPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user || !supabase) return;
    supabase
      .from('fd_saved_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setSavedAddresses(data || []));
  }, [user]);

  const hasValidRoute =
    pickup?.lat &&
    pickup?.lng &&
    drop?.lat &&
    drop?.lng &&
    isInsideAurangabad(pickup.lat, pickup.lng) &&
    isInsideAurangabad(drop.lat, drop.lng);

  const distanceKm = hasValidRoute
    ? calculateDistanceKm(pickup.lat, pickup.lng, drop.lat, drop.lng)
    : 0;
  const etaMinutes = hasValidRoute ? estimateEtaMinutes(distanceKm) : 0;
  const fare = hasValidRoute
    ? calculateFareBreakdown(distanceKm, Number(weightKg) || 1, pricingConfig)
    : null;

  const handleMapSelect = (mode, loc) => {
    setMapError('');
    if (mode === 'pickup') {
      setPickup((prev) => ({ ...prev, ...loc }));
    } else {
      setDrop((prev) => ({ ...prev, ...loc }));
    }
    setMapPickMode(null);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Parcel photo must be under 4 MB.');
      return;
    }
    setParcelPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const applySavedAddress = (target, addr) => {
    const loc = {
      address: addr.address_line,
      landmark: addr.landmark || '',
      pin_code: addr.pin_code,
      block_name: addr.block_name || 'Aurangabad',
      lat: addr.lat,
      lng: addr.lng,
    };
    if (target === 'pickup') {
      setPickup(loc);
      if (addr.contact_name) setSenderName(addr.contact_name);
      if (addr.contact_phone) setSenderPhone(addr.contact_phone);
    } else {
      setDrop(loc);
      if (addr.contact_name) setReceiverName(addr.contact_name);
      if (addr.contact_phone) setReceiverPhone(addr.contact_phone);
    }
  };

  const withTimeout = (promise, ms = 12000, label = 'Request') =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out`)), ms)
    ),
  ]);

const persistBooking = async (paymentStatus, paymentReference) => {
  let parcelPhotoUrl = null;

  if (parcelPhoto && supabase && user) {
    try {
      const ext = parcelPhoto.name.split('.').pop() || 'jpg';
      const path = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await withTimeout(
        supabase.storage.from('fd-parcel-photos').upload(path, parcelPhoto, { upsert: true }),
        10000,
        'Photo upload'
      );
      if (!uploadErr) {
        const { data: pub } = supabase.storage
          .from('fd-parcel-photos')
          .getPublicUrl(path);
        parcelPhotoUrl = pub?.publicUrl || null;
      }
    } catch (uploadErr) {
      console.warn('Photo upload skipped:', uploadErr);
    }
  }

  const bookingCode = `FD-AUR-${Math.floor(10000 + Math.random() * 90000)}`;
  const { data: booking, error: insertErr } = await withTimeout(
    supabase
      .from('fd_bookings')
      .insert({
        booking_code: bookingCode,
        user_id: user.id,
        payment_status: paymentStatus,
        payment_reference: paymentReference,
        parcel_photo_url: parcelPhotoUrl,
      })
      .select()
      .single(),
    12000,
    'Booking insert'
  );

  if (insertErr) throw insertErr;
  return booking;
};
  
    const bookingCode = `FD-AUR-${Math.floor(10000 + Math.random() * 90000)}`;

    const { data: booking, error: insertErr } = await supabase
      .from('fd_bookings')
      .insert({
        booking_code: bookingCode,
        user_id: user.id,
        pickup_address: pickup.address,
        pickup_landmark: pickup.landmark || null,
        pickup_pincode: pickup.pin_code,
        pickup_block: pickup.block_name || 'Aurangabad',
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        drop_address: drop.address,
        drop_landmark: drop.landmark || null,
        drop_pincode: drop.pin_code,
        drop_block: drop.block_name || 'Aurangabad',
        drop_lat: drop.lat,
        drop_lng: drop.lng,
        sender_name: senderName.trim(),
        sender_phone: senderPhone.trim(),
        receiver_name: receiverName.trim(),
        receiver_phone: receiverPhone.trim(),
        item_category: category,
        item_description: description.trim() || null,
        package_weight_kg: Number(weightKg) || 1,
        special_instructions: instructions.trim() || null,
        parcel_photo_url: parcelPhotoUrl,
        distance_km: distanceKm,
        estimated_minutes: etaMinutes,
        base_fare: fare.baseFare,
        distance_fare: fare.distanceFare,
        weight_fare: fare.weightFare,
        platform_fee: fare.platformFee,
        total_fare: fare.totalFare,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        payment_reference: paymentReference || null,
        status: 'finding_partner',
      })
      .select('*')
      .single();

    if (insertErr) throw insertErr;

    await supabase.from('fd_booking_events').insert([
      {
        booking_id: booking.id,
        status: 'booking_confirmed',
        note: 'Booking confirmed by customer',
        actor_id: user.id,
      },
      {
        booking_id: booking.id,
        status: 'finding_partner',
        note: 'Searching for nearby verified delivery partner in Aurangabad',
        actor_id: user.id,
      },
    ]);

    onBookingCreated(booking);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      onOpenAuth('login');
      return;
    }
    if (profile?.is_suspended) {
      setError('Your account has been suspended by an administrator. Contact support.');
      return;
    }
    if (!hasValidRoute) {
      setError('Please select valid Pickup and Drop locations inside Aurangabad District.');
      return;
    }
    if (!pickup.address?.trim() || !drop.address?.trim()) {
      setError('Please enter full pickup and drop addresses.');
      return;
    }
    if (!isValidAurangabadPincode(pickup.pin_code) || !isValidAurangabadPincode(drop.pin_code)) {
      setError('Both Pickup and Drop PIN codes must belong to Aurangabad District, Bihar.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(senderPhone.trim()) || !/^[6-9]\d{9}$/.test(receiverPhone.trim())) {
      setError('Enter valid 10-digit Indian mobile numbers for both Sender and Receiver.');
      return;
    }
    if (!senderName.trim() || !receiverName.trim()) {
      setError('Sender and Receiver names are required.');
      return;
    }
    if (paymentMethod === 'upi' && !upiRef.trim()) {
      setError('Please enter your UPI Transaction / UTR reference ID.');
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === 'razorpay') {
        const tempCode = `FD-AUR-${Math.floor(10000 + Math.random() * 90000)}`;
        await initiateRazorpayPayment({
          amountInr: fare.totalFare,
          bookingCode: tempCode,
          customerName: senderName,
          customerEmail: user.email,
          customerPhone: senderPhone,
          onSuccess: async ({ payment_reference, payment_status }) => {
            try {
              await persistBooking(payment_status, payment_reference);
            } catch (err) {
              setError(err.message || 'Booking failed after payment.');
            } finally {
              setSubmitting(false);
            }
          },
          onError: (msg) => {
            setError(msg);
            setSubmitting(false);
          },
        });
        return;
      }

      if (paymentMethod === 'upi') {
        await persistBooking('paid', upiRef.trim());
      } else {
        await persistBooking('pending', 'CASH_ON_DELIVERY');
      }
    } catch (err) {
      setError(err.message || 'Failed to create booking.');
    } finally {
      if (paymentMethod !== 'razorpay') setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A2540]">
            Book a Hyperlocal Delivery
          </h1>
          <p className="text-sm text-slate-500">
            Strictly within Aurangabad District, Bihar • Instant Fare &amp; Live Tracking
          </p>
        </div>
        {!user && (
          <button
            onClick={() => onOpenAuth('login')}
            className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold self-start"
          >
            Login Required to Confirm Booking
          </button>
        )}
      </div>

      {/* Saved Addresses Quick Bar */}
      {savedAddresses.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#0A2540] flex items-center gap-1 mr-2">
            <Bookmark className="w-3.5 h-3.5 text-[#FF6B00]" /> Saved Addresses:
          </span>
          {savedAddresses.map((addr) => (
            <div key={addr.id} className="flex items-center gap-1 bg-slate-100 rounded-full px-3 py-1">
              <span className="text-xs font-semibold text-[#0A2540]">{addr.label}</span>
              <button
                type="button"
                onClick={() => applySavedAddress('pickup', addr)}
                className="text-[10px] font-bold text-blue-700 hover:underline ml-1"
              >
                Use Pickup
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => applySavedAddress('drop', addr)}
                className="text-[10px] font-bold text-[#FF6B00] hover:underline"
              >
                Use Drop
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Map + Location Pickers */}
        <div className="lg:col-span-7 space-y-4">
          <AurangabadMap
            pickup={pickup}
            drop={drop}
            selectionMode={mapPickMode}
            onSelectLocation={handleMapSelect}
            onBoundaryError={(msg) => setMapError(msg)}
            height="340px"
          />

          {mapError && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{mapError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <LocationSelector
              label="Pickup Location"
              accent="blue"
              value={pickup}
              onChange={setPickup}
              serviceAreas={serviceAreas}
              isPickingOnMap={mapPickMode === 'pickup'}
              onRequestMapPick={() =>
                setMapPickMode(mapPickMode === 'pickup' ? null : 'pickup')
              }
            />
            <LocationSelector
              label="Drop Location"
              accent="orange"
              value={drop}
              onChange={setDrop}
              serviceAreas={serviceAreas}
              isPickingOnMap={mapPickMode === 'drop'}
              onRequestMapPick={() => setMapPickMode(mapPickMode === 'drop' ? null : 'drop')}
            />
          </div>
        </div>

        {/* Right: Parcel Details, Fare Breakdown & Payment */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <h3 className="text-base font-extrabold text-[#0A2540] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#FF6B00]" />
              Sender, Receiver &amp; Parcel Details
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Sender Name *
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Sender Mobile *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Receiver Name *
                </label>
                <input
                  type="text"
                  required
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Receiver Mobile *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Item Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Weight (kg) *
                </label>
                <input
                  type="number"
                  min="0.2"
                  max="25"
                  step="0.5"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Item Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Sealed envelope, birthday cake, medicine strip..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Special Delivery Instructions
              </label>
              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Call on arrival, handle fragile item carefully"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            {/* Parcel Photo Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Upload Parcel Photo (Optional)
              </label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-200 hover:border-[#FF6B00] rounded-xl p-3 cursor-pointer transition bg-slate-50">
                <Upload className="w-4 h-4 text-[#FF6B00]" />
                <span className="text-xs font-semibold text-slate-600">
                  {parcelPhoto ? parcelPhoto.name : 'Choose parcel image (max 4 MB)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Parcel preview"
                  className="mt-2 h-24 w-24 object-cover rounded-xl border border-slate-200"
                />
              )}
            </div>
          </div>

          {/* Fare Breakdown Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
            <h3 className="text-base font-extrabold text-[#0A2540]">Transparent Fare Breakdown</h3>
            {fare ? (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Distance ({distanceKm} km) • Est. {etaMinutes} mins</span>
                  <span className="font-semibold text-[#0A2540]">₹{fare.distanceFare}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Base Fare</span>
                  <span className="font-semibold text-[#0A2540]">₹{fare.baseFare}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Weight Surcharge ({weightKg} kg)</span>
                  <span className="font-semibold text-[#0A2540]">₹{fare.weightFare}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform &amp; Safety Fee</span>
                  <span className="font-semibold text-[#0A2540]">₹{fare.platformFee}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-[#0A2540]">
                  <span>Total Payable</span>
                  <span className="text-[#FF6B00] text-xl">₹{fare.totalFare}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Select both Pickup and Drop locations inside Aurangabad District to view exact fare
                and ETA.
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
            <h3 className="text-base font-extrabold text-[#0A2540]">Payment Method</h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
                { id: 'upi', label: 'UPI Transfer', icon: Smartphone },
                { id: 'razorpay', label: 'Razorpay', icon: CreditCard },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`p-3 rounded-xl border text-center flex flex-col items-center gap-1.5 transition ${
                    paymentMethod === m.id
                      ? 'border-[#FF6B00] bg-orange-50 text-[#0A2540]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <m.icon className="w-5 h-5 text-[#FF6B00]" />
                  <span className="text-[11px] font-bold">{m.label}</span>
                </button>
              ))}
            </div>

            {paymentMethod === 'upi' && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                <p className="text-xs text-slate-600">
                  Pay to UPI ID: <strong className="text-[#0A2540]">fastdelivery.aur@upi</strong>{' '}
                  and enter your UTR / Transaction Reference below:
                </p>
                <input
                  type="text"
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="Enter 12-digit UPI UTR / Ref No."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
              </div>
            )}

            {paymentMethod === 'razorpay' && !isRazorpayConfigured && (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2.5 rounded-xl text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Razorpay requires <code>VITE_RAZORPAY_KEY_ID</code> to be configured in{' '}
                  <code>.env</code>. Please use Cash on Delivery or UPI until configured.
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !hasValidRoute}
              className="w-full py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#E55A00] text-white font-bold text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {submitting ? 'Confirming Delivery...' : 'Confirm & Book Delivery'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  Package,
  Clock,
  Bookmark,
  CreditCard,
  HelpCircle,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import LocationSelector from '../components/LocationSelector';
import { DEFAULT_SERVICE_AREAS } from '../lib/aurangabad';

export default function UserDashboardPage({
  serviceAreas = DEFAULT_SERVICE_AREAS,
  onTrackBooking,
  onNavigate,
}) {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [tab, setTab] = useState('active');
  const [bookings, setBookings] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [addrLabel, setAddrLabel] = useState('Home');
  const [newLoc, setNewLoc] = useState({});
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadData = useCallback(async () => {
    if (!user || !supabase) return;
    const [bRes, aRes, tRes] = await Promise.all([
      supabase
        .from('fd_bookings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('fd_saved_addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('fd_support_tickets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ]);
    setBookings(bRes.data || []);
    setAddresses(aRes.data || []);
    setTickets(tRes.data || []);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    const { error } = await supabase
      .from('fd_profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() })
      .eq('id', user.id);
    if (error) return setErr(error.message);
    await refreshProfile();
    setMsg('Profile updated successfully.');
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!newLoc.lat || !newLoc.lng || !newLoc.address) {
      return setErr('Select a verified Aurangabad location and enter street address.');
    }
    const { error } = await supabase.from('fd_saved_addresses').insert({
      user_id: user.id,
      label: addrLabel,
      address_line: newLoc.address,
      landmark: newLoc.landmark || null,
      pin_code: newLoc.pin_code || '824101',
      block_name: newLoc.block_name || 'Aurangabad',
      lat: newLoc.lat,
      lng: newLoc.lng,
    });
    if (error) return setErr(error.message);
    setNewLoc({});
    setMsg('Saved address added.');
    loadData();
  };

  const handleDeleteAddress = async (id) => {
    await supabase.from('fd_saved_addresses').delete().eq('id', id);
    loadData();
  };

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    const { error } = await supabase.from('fd_support_tickets').insert({
      user_id: user.id,
      subject: ticketSubject.trim(),
      message: ticketMessage.trim(),
    });
    if (error) return setErr(error.message);
    setTicketSubject('');
    setTicketMessage('');
    setMsg('Support ticket submitted. Our Aurangabad support team will respond shortly.');
    loadData();
  };

  const handleCancelBooking = async (bookingId) => {
    await supabase
      .from('fd_bookings')
      .update({ status: 'cancelled', cancelled_reason: 'Cancelled by customer' })
      .eq('id', bookingId);
    loadData();
  };

  const activeDeliveries = bookings.filter(
    (b) => !['delivered', 'cancelled'].includes(b.status)
  );
  const pastDeliveries = bookings.filter((b) => ['delivered', 'cancelled'].includes(b.status));

  const tabs = [
    { id: 'active', label: `Active (${activeDeliveries.length})`, icon: Clock },
    { id: 'history', label: `History (${pastDeliveries.length})`, icon: Package },
    { id: 'addresses', label: 'Saved Addresses', icon: Bookmark },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'support', label: 'Help & Support', icon: HelpCircle },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0A2540]">
            Hello, {profile?.full_name || user?.email}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {user?.email} • {profile?.phone || 'No mobile set'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('book')}
            className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E55A00] text-white text-xs font-bold transition"
          >
            + New Delivery
          </button>
          <button
            onClick={signOut}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setMsg('');
              setErr('');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              tab === t.id
                ? 'bg-[#0A2540] text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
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

      {/* ACTIVE & HISTORY */}
      {(tab === 'active' || tab === 'history') && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(tab === 'active' ? activeDeliveries : pastDeliveries).length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No {tab === 'active' ? 'active' : 'past'} deliveries found.
            </div>
          ) : (
            (tab === 'active' ? activeDeliveries : pastDeliveries).map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#0A2540]">{b.booking_code}</span>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-orange-50 text-[#FF6B00]">
                    {b.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p>
                    <strong>From:</strong> {b.pickup_address}
                  </p>
                  <p>
                    <strong>To:</strong> {b.drop_address}
                  </p>
                  <p>
                    <strong>Item:</strong> {b.item_category} ({b.package_weight_kg} kg) •{' '}
                    <strong>₹{b.total_fare}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => onTrackBooking(b.id)}
                    className="px-4 py-2 rounded-xl bg-[#0A2540] text-white text-xs font-bold hover:bg-[#133B66]"
                  >
                    Track Live
                  </button>
                  {['booking_confirmed', 'finding_partner'].includes(b.status) && (
                    <button
                      onClick={() => handleCancelBooking(b.id)}
                      className="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SAVED ADDRESSES */}
      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="text-base font-extrabold text-[#0A2540] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#FF6B00]" /> Add Saved Aurangabad Address
            </h3>
            <div className="flex gap-2">
              {['Home', 'Office', 'Shop', 'Other'].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setAddrLabel(l)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                    addrLabel === l
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
            <LocationSelector
              label="Address Details"
              value={newLoc}
              onChange={setNewLoc}
              serviceAreas={serviceAreas}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0A2540] text-white text-xs font-bold"
            >
              Save Address
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            {addresses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                No saved addresses yet.
              </div>
            ) : (
              addresses.map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="text-xs font-bold uppercase text-[#FF6B00]">{a.label}</span>
                    <p className="text-sm font-bold text-[#0A2540] mt-0.5">{a.address_line}</p>
                    <p className="text-xs text-slate-500">
                      {a.block_name} Block • PIN {a.pin_code}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteAddress(a.id)}
                    className="p-2 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* PAYMENT HISTORY */}
      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-bold text-[#0A2540]">{b.booking_code}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(b.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 uppercase font-semibold">{b.payment_method}</td>
                  <td className="px-4 py-3 text-slate-500">{b.payment_reference || '—'}</td>
                  <td className="px-4 py-3 font-bold text-[#0A2540]">₹{b.total_fare}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold uppercase text-[10px]">
                      {b.payment_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PROFILE */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg space-y-4"
        >
          <h3 className="text-base font-extrabold text-[#0A2540]">My Profile</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Mobile Number</label>
            <input
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#0A2540] text-white text-xs font-bold"
          >
            Save Changes
          </button>
        </form>
      )}

      {/* HELP & SUPPORT */}
      {tab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSubmitTicket}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="text-base font-extrabold text-[#0A2540]">Raise a Support Ticket</h3>
            <input
              type="text"
              required
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Subject (e.g. Issue with parcel pickup)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <textarea
              required
              rows={4}
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              placeholder="Describe your issue..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
            >
              Submit Ticket
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-200 p-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-bold text-[#0A2540]">{t.subject}</h4>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6B00]">
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{t.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

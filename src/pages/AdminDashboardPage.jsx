import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Users,
  Bike,
  Package,
  IndianRupee,
  MapPin,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { AURANGABAD_BLOCKS } from '../lib/aurangabad';

export default function AdminDashboardPage({ onPricingUpdated, onAreasUpdated }) {
  const { profile } = useAuth();
  const [tab, setTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [partners, setPartners] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [areas, setAreas] = useState([]);
  const [pricing, setPricing] = useState({
    base_fare: 25,
    per_km_rate: 8,
    min_fare: 30,
    weight_surcharge_per_kg: 5,
    free_weight_kg: 2,
    platform_fee: 5,
    partner_commission_pct: 80,
  });

  const [newArea, setNewArea] = useState({
    name: '',
    block_name: 'Aurangabad',
    area_type: 'village',
    pin_code: '824101',
    lat: '24.7520',
    lng: '84.3742',
  });
  const [msg, setMsg] = useState('');

  const loadAll = useCallback(async () => {
    if (!supabase || profile?.role !== 'admin') return;
    const [uRes, pRes, bRes, aRes, prRes] = await Promise.all([
      supabase.from('fd_profiles').select('*').order('created_at', { ascending: false }),
      supabase
        .from('fd_partners')
        .select('*, fd_profiles(full_name, email, phone)')
        .order('created_at', { ascending: false }),
      supabase.from('fd_bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('fd_service_areas').select('*').order('name'),
      supabase.from('fd_pricing_config').select('*').eq('id', 1).maybeSingle(),
    ]);
    setUsers(uRes.data || []);
    setPartners(pRes.data || []);
    setBookings(bRes.data || []);
    setAreas(aRes.data || []);
    if (prRes.data) setPricing(prRes.data);
  }, [profile]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-3">
        <ShieldCheck className="w-12 h-12 text-red-500 mx-auto" />
        <h1 className="text-xl font-extrabold text-[#0A2540]">Admin Access Required</h1>
        <p className="text-sm text-slate-500">
          This dashboard is restricted to FastDelivery administrators.
        </p>
      </div>
    );
  }

  const updatePartnerStatus = async (partner, status) => {
    await supabase
      .from('fd_partners')
      .update({ verification_status: status })
      .eq('id', partner.id);
    if (status === 'approved') {
      await supabase.from('fd_profiles').update({ role: 'partner' }).eq('id', partner.user_id);
    }
    setMsg(`Partner ${partner.vehicle_number} marked as ${status}.`);
    loadAll();
  };

  const toggleUserSuspend = async (u) => {
    await supabase
      .from('fd_profiles')
      .update({ is_suspended: !u.is_suspended })
      .eq('id', u.id);
    loadAll();
  };

  const savePricing = async (e) => {
    e.preventDefault();
    await supabase
      .from('fd_pricing_config')
      .update({
        base_fare: Number(pricing.base_fare),
        per_km_rate: Number(pricing.per_km_rate),
        min_fare: Number(pricing.min_fare),
        weight_surcharge_per_kg: Number(pricing.weight_surcharge_per_kg),
        free_weight_kg: Number(pricing.free_weight_kg),
        platform_fee: Number(pricing.platform_fee),
        partner_commission_pct: Number(pricing.partner_commission_pct),
      })
      .eq('id', 1);
    setMsg('Fare pricing updated.');
    onPricingUpdated?.();
  };

  const addServiceArea = async (e) => {
    e.preventDefault();
    await supabase.from('fd_service_areas').insert({
      name: newArea.name.trim(),
      block_name: newArea.block_name,
      area_type: newArea.area_type,
      pin_code: newArea.pin_code.trim(),
      lat: parseFloat(newArea.lat),
      lng: parseFloat(newArea.lng),
    });
    setNewArea({ ...newArea, name: '' });
    setMsg('Service area added to Aurangabad District.');
    loadAll();
    onAreasUpdated?.();
  };

  const toggleAreaActive = async (a) => {
    await supabase.from('fd_service_areas').update({ is_active: !a.is_active }).eq('id', a.id);
    loadAll();
    onAreasUpdated?.();
  };

  const activeCount = bookings.filter(
    (b) => !['delivered', 'cancelled'].includes(b.status)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'delivered').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;
  const totalRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((acc, b) => acc + Number(b.total_fare || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0A2540]">FastDelivery Admin Panel</h1>
          <p className="text-xs text-slate-500">Aurangabad District Operations &amp; Control</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['overview', 'partners', 'bookings', 'users', 'fare', 'areas'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setMsg('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize ${
                tab === t
                  ? 'bg-[#0A2540] text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-2xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', val: users.length, icon: Users },
            { label: 'Delivery Partners', val: partners.length, icon: Bike },
            { label: 'Total Bookings', val: bookings.length, icon: Package },
            { label: 'Revenue (INR)', val: `₹${totalRevenue.toFixed(0)}`, icon: IndianRupee },
            { label: 'Active Deliveries', val: activeCount, icon: Package },
            { label: 'Completed', val: completedCount, icon: CheckCircle2 },
            { label: 'Cancelled', val: cancelledCount, icon: Ban },
            { label: 'Service Areas', val: areas.length, icon: MapPin },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-2xl border border-slate-200 p-5">
              <kpi.icon className="w-5 h-5 text-[#FF6B00] mb-2" />
              <p className="text-xs text-slate-500 font-semibold">{kpi.label}</p>
              <p className="text-2xl font-extrabold text-[#0A2540] mt-0.5">{kpi.val}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'partners' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Block</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partners.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-bold text-[#0A2540]">
                    {p.fd_profiles?.full_name} ({p.fd_profiles?.phone})
                  </td>
                  <td className="px-4 py-3">
                    {p.vehicle_type} • {p.vehicle_number}
                  </td>
                  <td className="px-4 py-3">{p.home_block}</td>
                  <td className="px-4 py-3 uppercase font-bold text-[#FF6B00]">
                    {p.verification_status}
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    <button
                      onClick={() => updatePartnerStatus(p, 'approved')}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => updatePartnerStatus(p, 'rejected')}
                      className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Fare</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-bold">{b.booking_code}</td>
                  <td className="px-4 py-3">
                    {b.pickup_block} → {b.drop_block}
                  </td>
                  <td className="px-4 py-3 font-bold">₹{b.total_fare}</td>
                  <td className="px-4 py-3 uppercase font-bold text-[#FF6B00]">
                    {b.status.replace(/_/g, ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold">{u.full_name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 uppercase">{u.role}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleUserSuspend(u)}
                      className={`px-3 py-1 rounded-lg font-bold text-white ${
                        u.is_suspended ? 'bg-emerald-600' : 'bg-red-600'
                      }`}
                    >
                      {u.is_suspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'fare' && (
        <form
          onSubmit={savePricing}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg space-y-3"
        >
          <h2 className="text-base font-extrabold text-[#0A2540]">Fare Configuration (INR)</h2>
          {[
            ['base_fare', 'Base Fare (₹)'],
            ['per_km_rate', 'Per KM Charge (₹)'],
            ['min_fare', 'Minimum Fare (₹)'],
            ['weight_surcharge_per_kg', 'Extra Weight per kg (₹)'],
            ['platform_fee', 'Platform Fee (₹)'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
              <input
                type="number"
                step="0.5"
                value={pricing[key]}
                onChange={(e) => setPricing({ ...pricing, [key]: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          ))}
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold"
          >
            Update Pricing
          </button>
        </form>
      )}

      {tab === 'areas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={addServiceArea}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-[#0A2540]">Add Aurangabad Area</h3>
            <input
              type="text"
              required
              value={newArea.name}
              onChange={(e) => setNewArea({ ...newArea, name: e.target.value })}
              placeholder="Village / Town Name"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <select
              value={newArea.block_name}
              onChange={(e) => setNewArea({ ...newArea, block_name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              {AURANGABAD_BLOCKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newArea.pin_code}
              onChange={(e) => setNewArea({ ...newArea, pin_code: e.target.value })}
              placeholder="PIN Code"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0A2540] text-white text-xs font-bold"
            >
              Add Area
            </button>
          </form>
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {areas.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0A2540]">{a.name}</p>
                  <p className="text-slate-500">
                    {a.block_name} • {a.pin_code}
                  </p>
                </div>
                <button
                  onClick={() => toggleAreaActive(a)}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    a.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {a.is_active ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

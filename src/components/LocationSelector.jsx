import React, { useState } from 'react';
import { MapPin, Search, AlertCircle, CheckCircle2, Navigation } from 'lucide-react';
import {
  DEFAULT_SERVICE_AREAS,
  isInsideAurangabad,
  isValidAurangabadPincode,
  searchAurangabadPlaces,
} from '../lib/aurangabad';

export default function LocationSelector({
  label,
  accent = 'blue', // 'blue' | 'orange'
  value,
  onChange,
  serviceAreas = DEFAULT_SERVICE_AREAS,
  onRequestMapPick,
  isPickingOnMap = false,
  compact = false,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  const activeAreas = serviceAreas.filter((a) => a.is_active !== false);

  const handleSelectArea = (areaId) => {
    setError('');
    const area = activeAreas.find((a) => a.id === areaId || a.name === areaId);
    if (!area) return;
    if (!isInsideAurangabad(area.lat, area.lng)) {
      setError('Selected area is outside Aurangabad District, Bihar.');
      return;
    }
    onChange({
      ...value,
      areaName: area.name,
      address: value?.address || `${area.name}, ${area.block_name} Block, Aurangabad, Bihar`,
      block_name: area.block_name,
      pin_code: area.pin_code,
      lat: area.lat,
      lng: area.lng,
    });
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError('');
    try {
      const found = await searchAurangabadPlaces(query);
      if (found.length === 0) {
        setError(
          'No matching location found inside Aurangabad District, Bihar. Try selecting a town/block below or picking on the map.'
        );
      }
      setResults(found);
    } catch {
      setError('Unable to reach OpenStreetMap search. Please select a verified town/block below.');
    } finally {
      setSearching(false);
    }
  };

  const handlePickResult = (item) => {
    if (!isInsideAurangabad(item.lat, item.lng)) {
      setError('Location is outside Aurangabad District, Bihar and cannot be selected.');
      return;
    }
    setError('');
    setResults([]);
    setQuery('');
    onChange({
      ...value,
      areaName: item.block_name,
      address: item.name,
      block_name: item.block_name,
      pin_code: isValidAurangabadPincode(item.pin_code) ? item.pin_code : '824101',
      lat: item.lat,
      lng: item.lng,
    });
  };

  const handlePincodeChange = (pin) => {
    const cleaned = pin.replace(/\D/g, '').slice(0, 6);
    onChange({ ...value, pin_code: cleaned });
    if (cleaned.length === 6 && !isValidAurangabadPincode(cleaned)) {
      setError(
        `PIN code ${cleaned} is outside Aurangabad District, Bihar. Valid PINs start with 8241xx / 8242xx / 8243xx.`
      );
    } else {
      setError('');
    }
  };

  const dotColor = accent === 'orange' ? 'bg-[#FF6B00]' : 'bg-[#0A2540]';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${dotColor}`} />
          <h4 className="text-sm font-bold text-[#0A2540]">{label}</h4>
        </div>
        {onRequestMapPick && (
          <button
            type="button"
            onClick={onRequestMapPick}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1 transition ${
              isPickingOnMap
                ? 'bg-[#FF6B00] text-white'
                : 'bg-slate-100 text-[#0A2540] hover:bg-slate-200'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            {isPickingOnMap ? 'Click on Map...' : 'Pick on Map'}
          </button>
        )}
      </div>

      {/* Verified City / Town / Block / Village Selector */}
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">
          Verified Aurangabad Town / Block / Village *
        </label>
        <select
          value={
            activeAreas.find((a) => a.lat === value?.lat && a.lng === value?.lng)?.id || ''
          }
          onChange={(e) => handleSelectArea(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40 focus:border-[#FF6B00]"
        >
          <option value="">-- Select verified location in Aurangabad --</option>
          {activeAreas.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name} ({area.block_name} Block — {area.pin_code})
            </option>
          ))}
        </select>
      </div>

      {/* OpenStreetMap Search within Aurangabad */}
      {!compact && (
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Or Search Street / Landmark (OpenStreetMap — Aurangabad Only)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
              placeholder="e.g. Ramesh Chowk, GT Road, Station..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
            />
            <button
              type="button"
              onClick={handleSearch}
              disabled={searching}
              className="px-3.5 py-2 rounded-xl bg-[#0A2540] text-white text-xs font-bold hover:bg-[#133B66] transition flex items-center gap-1.5 disabled:opacity-60"
            >
              <Search className="w-3.5 h-3.5" />
              {searching ? '...' : 'Find'}
            </button>
          </div>
          {results.length > 0 && (
            <ul className="mt-2 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-40 overflow-y-auto bg-white shadow-md">
              {results.map((r, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => handlePickResult(r)}
                    className="w-full text-left px-3 py-2 text-xs hover:bg-orange-50 flex items-start gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                    <span className="text-slate-700 line-clamp-2">{r.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Manual Address, Landmark & PIN */}
      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Full Street / House / Shop Address *
            </label>
            <input
              type="text"
              value={value?.address || ''}
              onChange={(e) => onChange({ ...value, address: e.target.value })}
              placeholder="House/Shop No., Mohalla, Road..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Landmark
            </label>
            <input
              type="text"
              value={value?.landmark || ''}
              onChange={(e) => onChange({ ...value, landmark: e.target.value })}
              placeholder="Near Mandir, School, Petrol Pump..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              PIN Code (Aurangabad) *
            </label>
            <input
              type="text"
              value={value?.pin_code || ''}
              onChange={(e) => handlePincodeChange(e.target.value)}
              placeholder="e.g. 824101"
              maxLength={6}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/40"
            />
          </div>
        </div>
      )}

      {/* Selected Coordinates Status */}
      {value?.lat && value?.lng && !error && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            Verified inside Aurangabad District ({value.block_name || 'Aurangabad'} •{' '}
            {value.pin_code || '824101'})
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

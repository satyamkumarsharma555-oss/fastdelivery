// Aurangabad District (Bihar, India) Geographic Boundary & Service Area Utilities

export const AURANGABAD_CENTER = [24.752, 84.3742];

// Approximate polygon boundary of Aurangabad District, Bihar (lat, lng)
// Covers all 11 blocks: Daudnagar, Haspura, Goh, Obra, Barun, Aurangabad, Rafiganj, Madanpur, Deo, Kutumba, Nabinagar
export const AURANGABAD_BOUNDARY_POLYGON = [
  [25.105, 84.365], // North of Daudnagar (Sone river border)
  [25.085, 84.515], // North of Haspura
  [25.015, 84.665], // NE Goh border
  [24.905, 84.715], // East of Goh / Rafiganj
  [24.775, 84.710], // East of Rafiganj
  [24.645, 84.685], // SE of Madanpur
  [24.535, 84.585], // South of Madanpur (Jharkhand border)
  [24.525, 84.435], // South of Deo
  [24.515, 84.285], // South of Kutumba
  [24.495, 84.125], // South of Nabinagar
  [24.615, 84.035], // West of Nabinagar (Sone river)
  [24.765, 84.115], // West of Barun
  [24.915, 84.215], // NW of Barun / Obra
  [25.045, 84.315], // NW of Daudnagar
];

export const AURANGABAD_BLOCKS = [
  'Aurangabad',
  'Barun',
  'Daudnagar',
  'Deo',
  'Goh',
  'Haspura',
  'Kutumba',
  'Madanpur',
  'Nabinagar',
  'Obra',
  'Rafiganj',
];

// Valid Aurangabad District, Bihar PIN codes
export const AURANGABAD_PINCODES = new Set([
  '824101', '824102', '824103', '824111', '824112', '824113',
  '824114', '824115', '824119', '824120', '824121', '824122',
  '824123', '824124', '824125', '824126', '824202', '824203',
  '824206', '824208', '824301', '824302', '824303',
]);

export const DEFAULT_SERVICE_AREAS = [
  { id: '1', name: 'Aurangabad Town (Headquarters)', block_name: 'Aurangabad', area_type: 'city', pin_code: '824101', lat: 24.7520, lng: 84.3742, is_active: true },
  { id: '2', name: 'Ramesh Chowk', block_name: 'Aurangabad', area_type: 'town', pin_code: '824101', lat: 24.7535, lng: 84.3725, is_active: true },
  { id: '3', name: 'Daudnagar', block_name: 'Daudnagar', area_type: 'city', pin_code: '824113', lat: 25.0357, lng: 84.4018, is_active: true },
  { id: '4', name: 'Nabinagar', block_name: 'Nabinagar', area_type: 'town', pin_code: '824301', lat: 24.6064, lng: 84.1243, is_active: true },
  { id: '5', name: 'Rafiganj', block_name: 'Rafiganj', area_type: 'town', pin_code: '824125', lat: 24.8190, lng: 84.6378, is_active: true },
  { id: '6', name: 'Obra', block_name: 'Obra', area_type: 'block', pin_code: '824124', lat: 24.8920, lng: 84.3785, is_active: true },
  { id: '7', name: 'Barun', block_name: 'Barun', area_type: 'block', pin_code: '824112', lat: 24.8634, lng: 84.2286, is_active: true },
  { id: '8', name: 'Deo (Surya Mandir)', block_name: 'Deo', area_type: 'town', pin_code: '824202', lat: 24.6572, lng: 84.4326, is_active: true },
  { id: '9', name: 'Kutumba', block_name: 'Kutumba', area_type: 'block', pin_code: '824123', lat: 24.6245, lng: 84.2610, is_active: true },
  { id: '10', name: 'Madanpur', block_name: 'Madanpur', area_type: 'block', pin_code: '824208', lat: 24.6458, lng: 84.5975, is_active: true },
  { id: '11', name: 'Goh', block_name: 'Goh', area_type: 'block', pin_code: '824203', lat: 24.9482, lng: 84.6312, is_active: true },
  { id: '12', name: 'Haspura', block_name: 'Haspura', area_type: 'block', pin_code: '824120', lat: 25.0261, lng: 84.5441, is_active: true },
  { id: '13', name: 'Jamhor', block_name: 'Aurangabad', area_type: 'village', pin_code: '824121', lat: 24.8255, lng: 84.3422, is_active: true },
  { id: '14', name: 'Siris', block_name: 'Barun', area_type: 'village', pin_code: '824112', lat: 24.8321, lng: 84.2740, is_active: true },
  { id: '15', name: 'Amba', block_name: 'Kutumba', area_type: 'town', pin_code: '824111', lat: 24.6291, lng: 84.2414, is_active: true },
];

/**
 * Ray-casting algorithm to check whether (lat, lng) lies inside Aurangabad District, Bihar.
 */
export function isInsideAurangabad(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return false;
  }
  let inside = false;
  const poly = AURANGABAD_BOUNDARY_POLYGON;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lng !== yj > lng && lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isValidAurangabadPincode(pin) {
  const cleaned = String(pin || '').trim();
  return AURANGABAD_PINCODES.has(cleaned);
}

/**
 * Haversine distance in km with a 1.28x road-routing multiplier.
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const straightKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.8, Number((straightKm * 1.28).toFixed(2)));
}

export function estimateEtaMinutes(distanceKm) {
  // Base 12 min pickup + ~2.4 min per km in district traffic
  return Math.max(15, Math.round(12 + distanceKm * 2.4));
}

export function calculateFareBreakdown(distanceKm, weightKg = 1, pricing = {}) {
  const baseFare = Number(pricing.base_fare ?? 25);
  const perKmRate = Number(pricing.per_km_rate ?? 8);
  const minFare = Number(pricing.min_fare ?? 30);
  const weightSurchargePerKg = Number(pricing.weight_surcharge_per_kg ?? 5);
  const freeWeightKg = Number(pricing.free_weight_kg ?? 2);
  const platformFee = Number(pricing.platform_fee ?? 5);

  const distanceFare = Number((distanceKm * perKmRate).toFixed(2));
  const extraWeight = Math.max(0, Number(weightKg) - freeWeightKg);
  const weightFare = Number((Math.ceil(extraWeight) * weightSurchargePerKg).toFixed(2));
  const subtotal = baseFare + distanceFare + weightFare;
  const adjustedSubtotal = Math.max(minFare, subtotal);
  const totalFare = Number((adjustedSubtotal + platformFee).toFixed(2));

  return {
    baseFare,
    distanceFare,
    weightFare,
    platformFee,
    totalFare,
    perKmRate,
  };
}

/**
 * Search OpenStreetMap Nominatim restricted to Aurangabad, Bihar.
 */
export async function searchAurangabadPlaces(query) {
  if (!query || query.trim().length < 2) return [];
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', `${query.trim()}, Aurangabad, Bihar, India`);
  url.searchParams.set('format', 'json');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '6');
  url.searchParams.set('viewbox', '84.00,25.13,84.74,24.48');
  url.searchParams.set('bounded', '1');

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data
    .map((item) => ({
      name: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      pin_code: item.address?.postcode || '824101',
      block_name: item.address?.county || item.address?.town || 'Aurangabad',
    }))
    .filter((item) => isInsideAurangabad(item.lat, item.lng));
}

export async function reverseGeocodeAurangabad(lat, lng) {
  if (!isInsideAurangabad(lat, lng)) {
    return {
      inside: false,
      error: 'Selected location is outside Aurangabad District, Bihar. FastDelivery operates exclusively within Aurangabad district.',
    };
  }
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('Reverse geocode failed');
    const data = await res.json();
    const addr = data.address || {};
    const pincode = addr.postcode && isValidAurangabadPincode(addr.postcode) ? addr.postcode : '824101';
    const block = addr.county || addr.town || addr.village || 'Aurangabad';
    return {
      inside: true,
      address: data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      pin_code: pincode,
      block_name: block,
      lat,
      lng,
    };
  } catch {
    return {
      inside: true,
      address: `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)}), Aurangabad, Bihar`,
      pin_code: '824101',
      block_name: 'Aurangabad',
      lat,
      lng,
    };
  }
}

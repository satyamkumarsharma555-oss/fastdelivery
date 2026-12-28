import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  AURANGABAD_BOUNDARY_POLYGON,
  AURANGABAD_CENTER,
  reverseGeocodeAurangabad,
} from '../lib/aurangabad';

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'custom-fd-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="background:${color};color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:9999px;box-shadow:0 4px 10px rgba(0,0,0,0.25);white-space:nowrap;border:2px solid #fff;">
        ${label}
      </div>
      <div style="width:12px;height:12px;background:${color};border:2px solid #fff;border-radius:9999px;margin-top:2px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function AurangabadMap({
  pickup,
  drop,
  partnerLocation,
  selectionMode = null, // 'pickup' | 'drop' | null
  onSelectLocation,
  onBoundaryError,
  height = '360px',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({
    pickupMarker: null,
    dropMarker: null,
    partnerMarker: null,
    routeLine: null,
  });

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: AURANGABAD_CENTER,
      zoom: 10,
      minZoom: 9,
      maxZoom: 18,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    // Draw Aurangabad District Boundary
    const boundary = L.polygon(AURANGABAD_BOUNDARY_POLYGON, {
      color: '#FF6B00',
      weight: 2.5,
      dashArray: '6, 6',
      fillColor: '#0A2540',
      fillOpacity: 0.05,
    }).addTo(map);

    map.fitBounds(boundary.getBounds(), { padding: [16, 16] });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle map clicks when selectionMode is active
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = async (e) => {
      if (!selectionMode || !onSelectLocation) return;
      const { lat, lng } = e.latlng;
      const res = await reverseGeocodeAurangabad(lat, lng);
      if (!res.inside) {
        onBoundaryError?.(res.error);
        return;
      }
      onSelectLocation(selectionMode, res);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [selectionMode, onSelectLocation, onBoundaryError]);

  // Update markers and route line
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const { pickupMarker, dropMarker, partnerMarker, routeLine } = layersRef.current;
    if (pickupMarker) map.removeLayer(pickupMarker);
    if (dropMarker) map.removeLayer(dropMarker);
    if (partnerMarker) map.removeLayer(partnerMarker);
    if (routeLine) map.removeLayer(routeLine);

    const points = [];

    if (pickup?.lat && pickup?.lng) {
      layersRef.current.pickupMarker = L.marker([pickup.lat, pickup.lng], {
        icon: createPinIcon('#0A2540', 'Pickup'),
      }).addTo(map);
      points.push([pickup.lat, pickup.lng]);
    }

    if (drop?.lat && drop?.lng) {
      layersRef.current.dropMarker = L.marker([drop.lat, drop.lng], {
        icon: createPinIcon('#FF6B00', 'Drop'),
      }).addTo(map);
      points.push([drop.lat, drop.lng]);
    }

    if (partnerLocation?.lat && partnerLocation?.lng) {
      layersRef.current.partnerMarker = L.marker([partnerLocation.lat, partnerLocation.lng], {
        icon: createPinIcon('#16A34A', 'Rider'),
      }).addTo(map);
      points.push([partnerLocation.lat, partnerLocation.lng]);
    }

    if (pickup?.lat && pickup?.lng && drop?.lat && drop?.lng) {
      layersRef.current.routeLine = L.polyline(
        [
          [pickup.lat, pickup.lng],
          [drop.lat, drop.lng],
        ],
        {
          color: '#FF6B00',
          weight: 4,
          opacity: 0.85,
          dashArray: '8, 6',
        }
      ).addTo(map);
    }

    if (points.length === 1) {
      map.flyTo(points[0], 13, { duration: 0.6 });
    } else if (points.length >= 2) {
      map.fitBounds(L.latLngBounds(points), { padding: [45, 45], maxZoom: 14 });
    }
  }, [pickup, drop, partnerLocation]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <div ref={containerRef} style={{ height }} className="w-full" />
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-full shadow text-xs font-semibold text-[#0A2540] border border-slate-200 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B00] inline-block" />
        Aurangabad District Boundary (Bihar)
      </div>
      {selectionMode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400] bg-[#0A2540] text-white px-4 py-1.5 rounded-full shadow-lg text-xs font-semibold">
          Click inside the orange boundary to set{' '}
          <span className="text-[#FF6B00] uppercase">{selectionMode}</span> pin
        </div>
      )}
    </div>
  );
}

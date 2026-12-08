import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { getDistrictCoordinates } from '../data/locations';

export interface MapMarkerItem {
  id: string;
  label: string;
  sublabel: string;
  bloodGroup: string;
  state: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
}

interface DonorMapProps {
  items: MapMarkerItem[];
  focusState?: string;
  focusDistrict?: string;
  emptyCaption?: string;
}

export function DonorMap({ items, focusState, focusDistrict, emptyCaption }: DonorMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.5, 76.2],
      zoom: 6,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const coordsList: [number, number][] = [];

    items.forEach((item, index) => {
      let lat = item.latitude;
      let lng = item.longitude;

      if (lat == null || lng == null) {
        const fallback = getDistrictCoordinates(item.state, item.district);
        if (fallback) {
          const angle = (index * 137.5 * Math.PI) / 180;
          const radius = 0.015 * ((index % 5) + 1);
          lat = fallback.lat + Math.cos(angle) * radius;
          lng = fallback.lng + Math.sin(angle) * radius;
        }
      }

      if (lat == null || lng == null) return;

      coordsList.push([lat, lng]);

      const markerIcon = L.divIcon({
        className: 'lifelink-map-pin',
        html: `<div style="background:#D62839;color:#fff;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;padding:3px 8px;border-radius:6px;border:2px solid #fff;box-shadow:0 2px 8px rgba(20,33,61,0.35);white-space:nowrap;">${item.bloodGroup}</div>`,
        iconSize: [40, 26],
        iconAnchor: [20, 13],
      });

      const marker = L.marker([lat, lng], { icon: markerIcon });
      marker.bindPopup(
        `<div style="font-family:'DM Sans',sans-serif;min-width:165px;">
          <div style="font-weight:700;color:#14213D;font-size:13px;">${item.label}</div>
          <div style="color:#475569;font-size:12px;margin-top:2px;">${item.sublabel}</div>
          <div style="color:#D62839;font-weight:700;font-size:12px;margin-top:4px;">Blood Group: ${item.bloodGroup}</div>
        </div>`
      );
      marker.addTo(layer);
    });

    if (coordsList.length > 0) {
      const bounds = L.latLngBounds(coordsList);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    } else if (focusDistrict) {
      const focusCoords = getDistrictCoordinates(focusState || 'Karnataka', focusDistrict);
      if (focusCoords) {
        map.setView([focusCoords.lat, focusCoords.lng], 10);
      }
    } else {
      map.setView([13.5, 76.2], 6);
    }
  }, [items, focusState, focusDistrict]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div ref={containerRef} className="h-72 w-full sm:h-80" aria-label="OpenStreetMap community donor distribution map" />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <span>OpenStreetMap · Approximate district/village coordinates for privacy</span>
        {items.length === 0 && emptyCaption ? (
          <span className="font-medium text-[#14213D]">{emptyCaption}</span>
        ) : (
          <span className="font-mono tabular-nums font-semibold text-[#14213D]">
            {items.length} mapped {items.length === 1 ? 'location' : 'locations'}
          </span>
        )}
      </div>
    </div>
  );
}

import L from 'leaflet';
import { Crosshair, MapPin, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BENGALURU_LOCALITIES } from '../data/seed';
import { calculateDistanceKm, formatRupees, matchAndRankShifts } from '../lib/matching';
import type { Shift, WorkerProfile } from '../types/kaamnow';

interface LocationPickerProps {
  profile: WorkerProfile;
  shifts: Shift[];
  onChange: (next: WorkerProfile) => void;
  onNotify: (msg: string) => void;
}

function createWorkerIcon() {
  return L.divIcon({
    className: 'kaamnow-worker-pin',
    html: `<div style="width:26px;height:26px;border-radius:6px;background:#0F172A;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(15,23,42,0.4);display:flex;align-items:center;justify-content:center;">
      <div style="width:7px;height:7px;border-radius:2px;background:#2DD4BF;"></div>
    </div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

function createShiftIcon(inRadius: boolean) {
  const bg = inRadius ? '#0F766E' : '#94A3B8';
  return L.divIcon({
    className: 'kaamnow-shift-pin',
    html: `<div style="width:14px;height:14px;border-radius:9999px;background:${bg};border:2.5px solid #FFFFFF;box-shadow:0 2px 5px rgba(15,23,42,0.28);"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function findNearestLocalityName(lat: number, lng: number): string {
  let closest = BENGALURU_LOCALITIES[0];
  let best = Number.POSITIVE_INFINITY;
  for (const loc of BENGALURU_LOCALITIES) {
    const dist = calculateDistanceKm({ lat, lng }, loc);
    if (dist < best) {
      best = dist;
      closest = loc;
    }
  }
  return best <= 6 ? closest.name : 'Custom area';
}

export function LocationPicker({ profile, shifts, onChange, onNotify }: LocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const shiftLayerRef = useRef<L.LayerGroup | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusTone, setStatusTone] = useState<'neutral' | 'success' | 'error'>('neutral');

  const matchedShifts = useMemo(() => matchAndRankShifts(shifts, profile), [shifts, profile]);
  const shiftsInRadius = useMemo(
    () => matchedShifts.filter((s) => s.inRadius),
    [matchedShifts]
  );

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const { lat, lng, radiusKm } = profileRef.current.location;
    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: 13,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const circle = L.circle([lat, lng], {
      radius: radiusKm * 1000,
      color: '#0F766E',
      weight: 2,
      fillColor: '#0F766E',
      fillOpacity: 0.1,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: createWorkerIcon(),
      title: 'Your work base pin (drag to move)',
      alt: 'Your work base pin',
    }).addTo(map);

    const updateFromCoords = (nextLat: number, nextLng: number) => {
      const roundedLat = Math.round(nextLat * 10000) / 10000;
      const roundedLng = Math.round(nextLng * 10000) / 10000;
      const nearest = findNearestLocalityName(roundedLat, roundedLng);
      const current = profileRef.current;
      onChangeRef.current({
        ...current,
        location: {
          ...current.location,
          lat: roundedLat,
          lng: roundedLng,
          locality: nearest,
          source: 'map_pin',
        },
      });
      setStatusMessage(`Pin moved to ${nearest} (${roundedLat.toFixed(4)}, ${roundedLng.toFixed(4)}).`);
      setStatusTone('success');
    };

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      updateFromCoords(pos.lat, pos.lng);
    });

    map.on('click', (event: L.LeafletMouseEvent) => {
      updateFromCoords(event.latlng.lat, event.latlng.lng);
    });

    const shiftLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;
    shiftLayerRef.current = shiftLayer;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 80);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
      shiftLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    const circle = circleRef.current;
    const shiftLayer = shiftLayerRef.current;
    if (!map || !marker || !circle || !shiftLayer) return;

    const { lat, lng, radiusKm } = profile.location;
    marker.setLatLng([lat, lng]);
    circle.setLatLng([lat, lng]);
    circle.setRadius(radiusKm * 1000);
    map.panTo([lat, lng], { animate: true, duration: 0.35 });

    shiftLayer.clearLayers();
    for (const shift of matchedShifts) {
      const pin = L.marker([shift.lat, shift.lng], {
        icon: createShiftIcon(shift.inRadius),
        title: `${shift.title} — ${shift.biz} (${shift.distanceKm} km)`,
        alt: `${shift.title} at ${shift.biz}`,
      });
      pin.bindPopup(
        `<div style="font-family:DM Sans,sans-serif;min-width:170px;">
          <div style="font-weight:700;color:#0F172A;font-size:13px;">${shift.title}</div>
          <div style="color:#64748B;font-size:12px;margin-top:2px;">${shift.biz} · ${shift.loc}</div>
          <div style="color:#0F766E;font-weight:700;font-size:12px;margin-top:4px;font-family:IBM Plex Mono,monospace;">${formatRupees(shift.pay)} · ${shift.distanceKm} km</div>
          <div style="color:#475569;font-size:11px;margin-top:2px;">${shift.inRadius ? 'Inside your radius' : 'Outside your radius'}</div>
        </div>`
      );
      shiftLayer.addLayer(pin);
    }
  }, [profile.location.lat, profile.location.lng, profile.location.radiusKm, matchedShifts]);

  const applyPreset = (preset: (typeof BENGALURU_LOCALITIES)[number]) => {
    onChange({
      ...profile,
      location: {
        ...profile.location,
        lat: preset.lat,
        lng: preset.lng,
        locality: preset.name,
        city: preset.city,
        source: 'preset',
      },
    });
    setStatusMessage(`Work base set to ${preset.name}, ${preset.city}.`);
    setStatusTone('success');
    onNotify(`Location updated to ${preset.name}.`);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setStatusMessage('Geolocation is unavailable. Choose a locality below or click the map.');
      setStatusTone('error');
      return;
    }
    setGpsLoading(true);
    setStatusMessage('Detecting your current location…');
    setStatusTone('neutral');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Math.round(position.coords.latitude * 10000) / 10000;
        const lng = Math.round(position.coords.longitude * 10000) / 10000;
        const nearest = findNearestLocalityName(lat, lng);
        onChange({
          ...profile,
          location: {
            ...profile.location,
            lat,
            lng,
            locality: nearest,
            source: 'gps',
          },
        });
        setGpsLoading(false);
        setStatusMessage(`Detected location near ${nearest}.`);
        setStatusTone('success');
        onNotify('Location detected via GPS.');
      },
      (err) => {
        setGpsLoading(false);
        setStatusMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Pick a locality below or click the map.'
            : 'Unable to detect GPS location right now.'
        );
        setStatusTone('error');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      setStatusMessage('Enter a locality or landmark to search.');
      setStatusTone('error');
      return;
    }

    const localHit = BENGALURU_LOCALITIES.find((loc) =>
      loc.name.toLowerCase().includes(query.toLowerCase())
    );
    if (localHit) {
      applyPreset(localHit);
      return;
    }

    setSearching(true);
    setStatusMessage(`Searching OpenStreetMap for “${query}”…`);
    setStatusTone('neutral');

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          `${query}, ${profile.location.city}, India`
        )}`
      );
      if (!response.ok) throw new Error('Search unavailable');
      const data = (await response.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
      }>;
      if (!data.length) {
        setStatusMessage(`No match for “${query}”. Pick a nearby area below.`);
        setStatusTone('error');
      } else {
        const hit = data[0];
        const lat = Math.round(Number(hit.lat) * 10000) / 10000;
        const lng = Math.round(Number(hit.lon) * 10000) / 10000;
        const shortName = hit.display_name.split(',')[0].trim() || query;
        onChange({
          ...profile,
          location: {
            ...profile.location,
            lat,
            lng,
            locality: shortName,
            source: 'search',
          },
        });
        setStatusMessage(`Moved pin to ${shortName}.`);
        setStatusTone('success');
        onNotify(`Location set to ${shortName}.`);
      }
    } catch {
      setStatusMessage('Address lookup unavailable offline. Use the presets or click the map.');
      setStatusTone('error');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">Work location & dispatch radius</h2>
          <p className="text-sm text-[#64748B]">
            Click the map or drag the dark square pin. Teal pins fall inside your active travel radius.
          </p>
        </div>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={gpsLoading}
          className="btn-secondary shrink-0"
        >
          <Crosshair className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          {gpsLoading ? 'Detecting…' : 'Use GPS'}
        </button>
      </div>

      <div className="space-y-3">
        <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search locality — e.g. Koramangala, HSR Layout, Whitefield"
              aria-label="Search locality"
              className="field-input pl-9"
            />
          </div>
          <button type="submit" disabled={searching} className="btn-dark shrink-0">
            {searching ? 'Searching…' : 'Locate area'}
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Popular Bengaluru localities">
          {BENGALURU_LOCALITIES.map((loc) => {
            const active = profile.location.locality.toLowerCase() === loc.name.toLowerCase();
            return (
              <button
                key={loc.name}
                type="button"
                aria-pressed={active}
                onClick={() => applyPreset(loc)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                {loc.name}
              </button>
            );
          })}
        </div>
      </div>

      {statusMessage && (
        <p
          role="status"
          className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
            statusTone === 'error'
              ? 'border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
              : statusTone === 'success'
              ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
              : 'border border-[#E2E8F0] bg-white text-[#475569]'
          }`}
        >
          {statusMessage}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#ECEFF1]">
        <div
          ref={mapContainerRef}
          data-testid="location-map"
          aria-label="Interactive work location map"
          className="h-[340px] w-full sm:h-[380px]"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-white px-4 py-2.5 text-xs text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#0F172A]" />
            <strong className="font-semibold text-[#0F172A]">{profile.location.locality}</strong>
            <span>·</span>
            <span className="font-mono tabular-nums">
              {profile.location.lat.toFixed(4)}, {profile.location.lng.toFixed(4)}
            </span>
          </span>
          <span className="font-mono tabular-nums">
            Radius: {profile.location.radiusKm} km
          </span>
        </div>
      </div>

      <div className="grid gap-5 rounded-xl border border-[#E2E8F0] bg-white p-5 sm:grid-cols-2">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label htmlFor="radius-slider" className="text-xs font-semibold text-[#0F172A]">
              Travel radius
            </label>
            <span className="font-mono text-sm font-semibold tabular-nums text-[#0F766E]">
              {profile.location.radiusKm} km
            </span>
          </div>
          <input
            id="radius-slider"
            type="range"
            min={1}
            max={15}
            step={1}
            value={profile.location.radiusKm}
            onChange={(e) =>
              onChange({
                ...profile,
                location: { ...profile.location, radiusKm: Number(e.target.value) },
              })
            }
            className="kaamnow-slider w-full"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-[#64748B]">
            <span>1 km</span>
            <span>8 km</span>
            <span>15 km</span>
          </div>
        </div>

        <div>
          <label htmlFor="worker-landmark" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
            Private landmark
          </label>
          <input
            id="worker-landmark"
            type="text"
            value={profile.location.landmark}
            onChange={(e) =>
              onChange({
                ...profile,
                location: { ...profile.location, landmark: e.target.value },
              })
            }
            placeholder="e.g. Near Indiranagar Metro Gate 2"
            className="field-input"
          />
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0F172A]">
            Active shifts inside {profile.location.radiusKm} km of {profile.location.locality}
          </h3>
          <span
            data-testid="shifts-in-radius-count"
            className="font-mono text-xs font-semibold tabular-nums text-[#0F766E]"
          >
            {shiftsInRadius.length} / {shifts.length} shifts
          </span>
        </div>

        {shiftsInRadius.length === 0 ? (
          <p className="mt-2 text-xs text-[#64748B]">
            No shifts inside {profile.location.radiusKm} km yet. Widen your radius or reposition the pin.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E2E8F0]">
            {shiftsInRadius.slice(0, 4).map((shift) => (
              <li
                key={shift.id}
                className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#0F172A]">{shift.title}</span>
                  <span className="ml-2 text-xs text-[#64748B]">
                    {shift.biz} · {shift.loc}
                  </span>
                </div>
                <span className="font-mono shrink-0 text-xs font-semibold tabular-nums text-[#0F766E]">
                  {shift.distanceKm} km · {formatRupees(shift.pay)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

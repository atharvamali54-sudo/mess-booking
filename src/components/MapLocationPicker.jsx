import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Crosshair, ExternalLink, Building2 } from 'lucide-react';

const DEFAULT_COORDS = { lat: 18.5204, lng: 73.8567 };

const createPinIcon = (color = '#ea580c', label = '📍') =>
  L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="background:${color};color:white;width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,0.35);"><span style="transform:rotate(45deg);font-size:14px;">${label}</span></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32]
  });

export default function MapLocationPicker({
  coords,
  onChangeCoords,
  buildingName,
  onChangeBuildingName,
  onChangeAddress
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  const [showMap, setShowMap] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');

  const activeCoords = coords || DEFAULT_COORDS;

  // Reverse geocode lat/lng using OpenStreetMap Nominatim to auto-fill Building Name & Address
  const reverseGeocodeAndFill = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      if (!res.ok) return;
      const data = await res.json();
      const addr = data?.address || {};
      const detectedBuilding =
        addr.building ||
        addr.house_name ||
        addr.amenity ||
        addr.apartments ||
        addr.hostel ||
        addr.neighbourhood ||
        addr.suburb ||
        addr.road ||
        '';
      const formattedAddress =
        [
          addr.house_number,
          addr.road,
          addr.neighbourhood || addr.suburb,
          addr.city || addr.town || addr.village,
          addr.postcode
        ]
          .filter(Boolean)
          .join(', ') ||
        data?.display_name ||
        '';

      if (detectedBuilding && onChangeBuildingName) {
        onChangeBuildingName(detectedBuilding);
      }
      if (formattedAddress && onChangeAddress) {
        onChangeAddress(formattedAddress);
      }
    } catch {
      // ignore network errors during reverse geocoding
    }
  };

  useEffect(() => {
    if (!showMap || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [activeCoords.lat, activeCoords.lng],
        zoom: 16
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(map);

      const marker = L.marker([activeCoords.lat, activeCoords.lng], {
        draggable: true,
        icon: createPinIcon('#ea580c', '📍')
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const next = { lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) };
        onChangeCoords(next);
        setGpsStatus('मॅपवर अचूक पिन सेट केला आहे ✅');
        reverseGeocodeAndFill(next.lat, next.lng);
      });

      map.on('click', (e) => {
        marker.setLatLng(e.latlng);
        const next = { lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) };
        onChangeCoords(next);
        setGpsStatus('मॅपवर अचूक पिन सेट केला आहे ✅');
        reverseGeocodeAndFill(next.lat, next.lng);
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;
    } else {
      mapInstanceRef.current.setView([activeCoords.lat, activeCoords.lng], 16);
      markerRef.current?.setLatLng([activeCoords.lat, activeCoords.lng]);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [showMap]);

  // Update marker position when coords change via GPS
  useEffect(() => {
    if (mapInstanceRef.current && markerRef.current && coords) {
      mapInstanceRef.current.setView([coords.lat, coords.lng], 16);
      markerRef.current.setLatLng([coords.lat, coords.lng]);
    }
  }, [coords]);

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus('तुमच्या डिव्हाइसवर GPS सपोर्ट उपलब्ध नाही.');
      return;
    }
    setDetecting(true);
    setShowMap(true);
    setGpsStatus('GPS लोकेशन शोधत आहे...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        };
        onChangeCoords(next);
        setGpsStatus('अचूक GPS लोकेशन व पत्ता जोडला आहे ✅');
        setDetecting(false);
        reverseGeocodeAndFill(next.lat, next.lng);
      },
      () => {
        setGpsStatus('GPS परवानगी नाही — मॅपवर क्लिक करून पिन सेट करा.');
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-2">
      {/* Building / Hostel Name (Used for Same-Building Delivery Grouping!) */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
          <Building2 className="w-3.5 h-3.5 text-orange-600" />
          बिल्डिंग / हॉस्टेलचे नाव (Building / Hostel Name):
        </label>
        <input
          type="text"
          required
          value={buildingName}
          onChange={(e) => onChangeBuildingName(e.target.value)}
          placeholder="उदा. ओंकार हॉस्टेल / साई अपार्टमेंट"
          className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
      </div>

      {/* Exact Location on Map Buttons (SpeedyHome Style) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDetectGPS}
          disabled={detecting}
          className="flex-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
        >
          <Crosshair className={`w-3.5 h-3.5 ${detecting ? 'animate-spin' : ''}`} />
          <span>{detecting ? 'GPS शोधत आहे...' : '📍 Exact Location on Map (GPS)'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!showMap && !coords) {
              handleDetectGPS();
            } else {
              setShowMap(!showMap);
            }
          }}
          className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition"
        >
          <MapPin className="w-3.5 h-3.5 text-orange-600" />
          <span>{showMap ? 'मॅप लपवा' : 'मॅप उघडा'}</span>
        </button>
      </div>

      {gpsStatus && (
        <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200">
          <span>{gpsStatus}</span>
          {coords && (
            <a
              href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline flex items-center gap-0.5"
            >
              Google Maps <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* Interactive Mini Pin-Picker Map */}
      {showMap && (
        <div className="rounded-xl border border-slate-300 overflow-hidden bg-slate-100">
          <div className="bg-slate-800 text-white text-[10px] px-3 py-1.5 flex items-center justify-between">
            <span>📌 मॅपवर पिन हलवून अचूक बिल्डिंग निवडा</span>
            <span className="font-mono text-amber-300">
              {activeCoords.lat.toFixed(4)}, {activeCoords.lng.toFixed(4)}
            </span>
          </div>
          <div ref={mapContainerRef} className="w-full h-44 z-0" />
        </div>
      )}
    </div>
  );
}

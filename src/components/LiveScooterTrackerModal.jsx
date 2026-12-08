import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { X, Navigation, MapPin, Bike } from 'lucide-react';

const getDistanceMeters = (a, b) => {
  if (!a || !b) return 0;
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const c =
    2 *
    Math.atan2(
      Math.sqrt(s1 * s1 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * s2 * s2),
      Math.sqrt(1 - (s1 * s1 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * s2 * s2))
    );
  return Math.round(R * c);
};

const makeIcon = (bg, label) =>
  L.divIcon({
    className: 'live-track-pin',
    html: `<div style="background:${bg};color:white;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.35);white-space:nowrap;">${label}</div>`,
    iconSize: [90, 28],
    iconAnchor: [45, 14]
  });

export default function LiveScooterTrackerModal({ isOpen, onClose, order }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const scooterMarkerRef = useRef(null);
  const lineRef = useRef(null);

  const dest = order?.coords || { lat: 18.5204, lng: 73.8567 };
  const initialStart = order?.driverCoords || {
    lat: Number((dest.lat - 0.0045).toFixed(6)),
    lng: Number((dest.lng - 0.0042).toFixed(6))
  };

  const [scooterPos, setScooterPos] = useState(initialStart);

  useEffect(() => {
    if (!isOpen || !order) return;
    const start = order?.driverCoords || {
      lat: Number((dest.lat - 0.0045).toFixed(6)),
      lng: Number((dest.lng - 0.0042).toFixed(6))
    };
    setScooterPos(start);
  }, [isOpen, order?.id]);

  // Smoothly animate scooter moving toward customer location if live driverCoords isn't already there
  useEffect(() => {
    if (!isOpen || !order) return;
    if (order.driverCoords) {
      setScooterPos(order.driverCoords);
      return;
    }
    const timer = setInterval(() => {
      setScooterPos((prev) => {
        const dLat = dest.lat - prev.lat;
        const dLng = dest.lng - prev.lng;
        if (Math.abs(dLat) < 0.00015 && Math.abs(dLng) < 0.00015) return prev;
        return {
          lat: Number((prev.lat + dLat * 0.14).toFixed(6)),
          lng: Number((prev.lng + dLng * 0.14).toFixed(6))
        };
      });
    }, 1800);
    return () => clearInterval(timer);
  }, [isOpen, order?.id, order?.driverCoords]);

  useEffect(() => {
    if (!isOpen || !mapRef.current) return;
    if (!mapInstanceRef.current) {
      const map = L.map(mapRef.current, {
        center: [(dest.lat + scooterPos.lat) / 2, (dest.lng + scooterPos.lng) / 2],
        zoom: 15
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(map);

      L.marker([dest.lat, dest.lng], {
        icon: makeIcon('#059669', '🏠 तुमचे ठिकाण')
      }).addTo(map);

      scooterMarkerRef.current = L.marker([scooterPos.lat, scooterPos.lng], {
        icon: makeIcon('#ea580c', '🛵 डिलिव्हरी बॉय')
      }).addTo(map);

      lineRef.current = L.polyline(
        [
          [scooterPos.lat, scooterPos.lng],
          [dest.lat, dest.lng]
        ],
        { color: '#ea580c', weight: 4, dashArray: '6 8' }
      ).addTo(map);

      map.fitBounds(
        [
          [scooterPos.lat, scooterPos.lng],
          [dest.lat, dest.lng]
        ],
        { padding: [45, 45], maxZoom: 16 }
      );

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        scooterMarkerRef.current = null;
        lineRef.current = null;
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !scooterMarkerRef.current || !lineRef.current) return;
    scooterMarkerRef.current.setLatLng([scooterPos.lat, scooterPos.lng]);
    lineRef.current.setLatLngs([
      [scooterPos.lat, scooterPos.lng],
      [dest.lat, dest.lng]
    ]);
  }, [scooterPos, isOpen]);

  if (!isOpen || !order) return null;

  const distMeters = getDistanceMeters(scooterPos, dest);
  const etaMins = Math.max(1, Math.round(distMeters / 160));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                🛵 लाईव्ह डिलिव्हरी ट्रॅकिंग ({order.tokenNumber})
              </h3>
              <p className="text-[11px] text-slate-500">{order.messName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border border-slate-300 bg-slate-100">
          <div ref={mapRef} className="w-full h-64 z-0" />
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Navigation className="w-4 h-4 text-orange-600 animate-pulse" />
            <span>डिलिव्हरी बॉय {distMeters} मीटर दूर आहे</span>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-orange-600 text-white font-black">
            ~{etaMins} मिनिटे
          </span>
        </div>

        <div className="text-xs text-slate-600 flex items-start gap-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{order.address}</span>
        </div>
      </div>
    </div>
  );
}

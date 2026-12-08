import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  X,
  Navigation,
  MapPin,
  Building2,
  CheckCircle2,
  Play,
  ExternalLink,
  Truck,
  PhoneCall
} from 'lucide-react';

const DEFAULT_ORIGIN = { lat: 18.5190, lng: 73.8550 };

// Haversine distance in meters
const getDistanceMeters = (a, b) => {
  if (!a || !b) return 999999;
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const c =
    2 *
    Math.atan2(
      Math.sqrt(
        sinLat * sinLat +
          Math.cos((a.lat * Math.PI) / 180) *
            Math.cos((b.lat * Math.PI) / 180) *
            sinLng * sinLng
      ),
      Math.sqrt(
        1 -
          (sinLat * sinLat +
            Math.cos((a.lat * Math.PI) / 180) *
              Math.cos((b.lat * Math.PI) / 180) *
              sinLng * sinLng)
      )
    );
  return Math.round(R * c);
};

const normalizeBuilding = (name) =>
  (name || '').trim().toLowerCase().replace(/\s+/g, ' ');

const createPinIcon = (bg, label) =>
  L.divIcon({
    className: 'delivery-pin',
    html: `<div style="background:${bg};color:white;padding:3px 7px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid white;box-shadow:0 3px 8px rgba(0,0,0,0.35);white-space:nowrap;">${label}</div>`,
    iconSize: [70, 26],
    iconAnchor: [35, 13]
  });

export default function DeliveryRouteMapModal({
  isOpen,
  onClose,
  orders,
  onMarkDelivered,
  onStartMaskedCall
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [driverPos, setDriverPos] = useState(DEFAULT_ORIGIN);
  const [routeStarted, setRouteStarted] = useState(false);

  // Only active delivery orders (not Pickup, not already Delivered)
  const activeDeliveries = orders.filter(
    (o) => o.mode === 'delivery' && o.status !== 'Delivered'
  );

  // Sort by nearest distance from driverPos
  const sortedDeliveries = [...activeDeliveries]
    .map((o) => {
      const coords = o.coords || { lat: 18.5204, lng: 73.8567 };
      return {
        ...o,
        coords,
        distanceMeters: getDistanceMeters(driverPos, coords)
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const currentTarget = sortedDeliveries[0] || null;

  // Find all OTHER orders in the SAME building or within 40 meters of currentTarget!
  const sameBuildingOrders = currentTarget
    ? sortedDeliveries.filter((o) => {
        if (o.id === currentTarget.id) return false;
        const b1 = normalizeBuilding(currentTarget.buildingName);
        const b2 = normalizeBuilding(o.buildingName);
        const sameName = b1 && b2 && (b1 === b2 || b1.includes(b2) || b2.includes(b1));
        const within40m = getDistanceMeters(currentTarget.coords, o.coords) <= 40;
        return sameName || within40m;
      })
    : [];

  // Initialize Leaflet Map
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [driverPos.lat, driverPos.lng],
        zoom: 15
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, [isOpen]);

  // Plot pins for Driver + All Active Delivery Orders
  useEffect(() => {
    if (!isOpen || !mapInstanceRef.current || !layerGroupRef.current) return;
    const group = layerGroupRef.current;
    group.clearLayers();

    // Driver pin
    L.marker([driverPos.lat, driverPos.lng], {
      icon: createPinIcon('#0f172a', '🛵 तुम्ही')
    })
      .bindPopup('<b>डिलिव्हरी पार्टनर (तुमचे लोकेशन)</b>')
      .addTo(group);

    const bounds = [[driverPos.lat, driverPos.lng]];

    sortedDeliveries.forEach((ord, idx) => {
      const isNext = routeStarted && currentTarget?.id === ord.id;
      const isSameBldg =
        routeStarted && sameBuildingOrders.some((s) => s.id === ord.id);

      const bg = isNext ? '#059669' : isSameBldg ? '#7c3aed' : '#ea580c';
      const label = isNext
        ? `⭐ #1 ${ord.tokenNumber}`
        : isSameBldg
        ? `🏢 ${ord.tokenNumber}`
        : `${idx + 1}. ${ord.tokenNumber}`;

      L.marker([ord.coords.lat, ord.coords.lng], {
        icon: createPinIcon(bg, label)
      })
        .bindPopup(
          `<b>${ord.tokenNumber} - ${ord.studentName}</b><br/>🏢 ${
            ord.buildingName || 'हॉस्टेल/बिल्डिंग'
          }<br/>📍 ${ord.address}<br/>💰 ₹${ord.totalAmount}`
        )
        .addTo(group);

      bounds.push([ord.coords.lat, ord.coords.lng]);
    });

    if (bounds.length > 1) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [35, 35], maxZoom: 16 });
    }
  }, [isOpen, orders, driverPos, routeStarted]);

  if (!isOpen) return null;

  const handleStartDelivery = () => {
    setRouteStarted(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setDriverPos({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6))
          });
        },
        () => {
          // keep default mess origin if GPS denied
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  };

  const handleCompleteAndNext = (order) => {
    // Move driver position to this completed building so next nearest is computed from here!
    if (order.coords) {
      setDriverPos(order.coords);
    }
    onMarkDelivered(order.id, 'Delivered');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-5 shadow-2xl border border-slate-200 relative max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                स्मार्ट डिलिव्हरी मॅप (Delivery Route Map)
              </h2>
              <p className="text-xs text-slate-500">
                सर्व डिलिव्हरी ऑर्डर्स मॅपवर पहा — जवळची व एकाच बिल्डिंगमधील ऑर्डर आधी दिसेल
              </p>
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

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-3 space-y-4 pr-1">
          {/* Interactive Map */}
          <div className="rounded-2xl border border-slate-300 overflow-hidden bg-slate-100 shadow-inner">
            <div ref={mapContainerRef} className="w-full h-64 sm:h-72 z-0" />
          </div>

          {sortedDeliveries.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center text-emerald-800 font-bold text-sm">
              🎉 सर्व डिलिव्हरी ऑर्डर्स पूर्ण झाल्या आहेत! सध्या एकही पेंडिंग डिलिव्हरी नाही.
            </div>
          ) : !routeStarted ? (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <div className="font-black text-sm text-slate-900">
                  एकूण {sortedDeliveries.length} डिलिव्हरी ऑर्डर्स मॅपवर तयार आहेत!
                </div>
                <p>
                  <strong>Start</strong> दाबल्यावर सर्वात जवळची ऑर्डर आणि त्याच बिल्डिंगमधील इतर ऑर्डर्स एकत्र दिसतील.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartDelivery}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 transition"
              >
                <Play className="w-4 h-4 fill-white" />
                Start Delivery
              </button>
            </div>
          ) : (
            currentTarget && (
              <div className="space-y-3">
                {/* 1. Nearest Target Order */}
                <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-4 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-black">
                      ⭐ सर्वात जवळची ऑर्डर ({currentTarget.distanceMeters} m दूर)
                    </span>
                    <span className="font-mono font-bold text-xs bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                      {currentTarget.tokenNumber} • ₹{currentTarget.totalAmount}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <div className="font-black text-slate-900 text-sm">{currentTarget.studentName}</div>
                      <div className="text-slate-600 mt-0.5">{currentTarget.mealType} × {currentTarget.quantity}</div>
                      <div className="text-emerald-800 font-bold mt-1 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        बिल्डिंग: {currentTarget.buildingName || 'हॉस्टेल / रूम'}
                      </div>
                      <div className="text-slate-600 flex items-start gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                        <span>{currentTarget.address}</span>
                      </div>
                    </div>

                    <div className="flex flex-col justify-end gap-2">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${currentTarget.coords.lat},${currentTarget.coords.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Google Maps मध्ये रस्ता उघडा
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      <div className="flex gap-2">
                        {onStartMaskedCall && (
                          <button
                            type="button"
                            onClick={() => onStartMaskedCall(currentTarget)}
                            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1"
                          >
                            <PhoneCall className="w-3.5 h-3.5" /> Call
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCompleteAndNext(currentTarget)}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Delivered (पुढची पहा)
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. SAME BUILDING NEXT ORDERS ALERT! */}
                {sameBuildingOrders.length > 0 && (
                  <div className="bg-purple-50 border-2 border-purple-400 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-purple-900 font-black text-xs sm:text-sm">
                      <Building2 className="w-5 h-5 text-purple-600 shrink-0" />
                      <span>
                        🏢 याच बिल्डिंगमध्ये अजून {sameBuildingOrders.length} ऑर्डर आहे! (तीही इथेच द्या)
                      </span>
                    </div>

                    <div className="space-y-2">
                      {sameBuildingOrders.map((sameOrd) => (
                        <div
                          key={sameOrd.id}
                          className="bg-white rounded-xl p-3 border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-extrabold text-slate-900">
                              {sameOrd.tokenNumber} • {sameOrd.studentName} (₹{sameOrd.totalAmount})
                            </div>
                            <div className="text-slate-600">{sameOrd.mealType} × {sameOrd.quantity}</div>
                            <div className="text-purple-700 font-semibold">📍 {sameOrd.address}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCompleteAndNext(sameOrd)}
                            className="px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-1 shrink-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> ही पण Delivered करा
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

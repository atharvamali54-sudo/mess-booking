import React, { useState } from 'react';
import {
  Truck,
  MapPin,
  CheckCircle2,
  Navigation,
  PhoneCall,
  IndianRupee,
  Building2,
  KeyRound,
  PackageCheck,
  Clock
} from 'lucide-react';
import DeliveryRouteMapModal from './DeliveryRouteMapModal';

export default function DeliveryPartnerDashboard({
  orders,
  currentUser,
  onUpdateOrderStatus,
  onRequestDeliveryOtp,
  onStartMaskedCall
}) {
  const [routeMapOpen, setRouteMapOpen] = useState(false);
  const [otpModalOrder, setOtpModalOrder] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const deliveryOrders = orders.filter((o) => o.mode === 'delivery' && o.status !== 'Cancelled');
  // Only show orders that Mess Owner has marked 'Ready' (Out for Delivery)
  const activeDeliveries = deliveryOrders.filter((o) => o.status === 'Ready');
  const completedDeliveries = deliveryOrders.filter((o) => o.status === 'Delivered');

  // Delivery boy earns ₹25 per completed delivery (₹5 delivery fee + ₹20 platform incentive)
  const todayEarnings = completedDeliveries.length * 25;

  return (
    <div className="space-y-6">
      {/* Rider Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 mb-2">
            <Truck className="w-3.5 h-3.5" />
            Delivery Partner Mode • {currentUser?.name || 'डिलिव्हरी पार्टनर'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            डिलिव्हरी पार्टनर डॅशबोर्ड
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1">
            फक्त तुमचे सक्रिय डिलिव्हरी रूट, GPS मॅप, कस्टमर OTP व्हेरिफिकेशन आणि आजची कमाई पहा.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRouteMapOpen(true)}
          className="w-full md:w-auto px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 transition"
        >
          <Navigation className="w-5 h-5" />
          <span>स्मार्ट मॅप उघडा (Start Delivery • {activeDeliveries.length})</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">आजची कमाई (Earnings)</div>
            <div className="text-2xl font-black text-emerald-700 flex items-center mt-1">
              <IndianRupee className="w-5 h-5" />
              {todayEarnings}
            </div>
            <div className="text-[11px] text-slate-400">₹25 प्रति यशस्वी डिलिव्हरी</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <IndianRupee className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">बाकी डिलिव्हरी (Active)</div>
            <div className="text-2xl font-black text-orange-600 mt-1">{activeDeliveries.length}</div>
            <div className="text-[11px] text-slate-400">मॅपवर जवळची ऑर्डर आधी दिसेल</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-500">पूर्ण डिलिव्हरी (Completed)</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{completedDeliveries.length}</div>
            <div className="text-[11px] text-slate-400">OTP व्हेरिफिकेशन पूर्ण</div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <PackageCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Active Delivery Orders List */}
      <div className="space-y-3">
        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
          <Truck className="w-5 h-5 text-orange-600" />
          सक्रिय डिलिव्हरी ऑर्डर्स ({activeDeliveries.length})
        </h2>

        {activeDeliveries.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm font-bold">
            🚚 सध्या एकही डिलिव्हरी ऑर्डर तयार नाही! मेस मालकाने ऑर्डर "डिलिव्हरीला द्या (Ready / Out)" केल्यावरच ती तुम्हाला इथे दिसेल.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeDeliveries.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded-md">
                        {order.tokenNumber}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {order.status}
                      </span>
                      {order.deliverySlot && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                          🕒 {order.deliverySlot}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-slate-900 mt-1.5">{order.studentName}</h3>
                    <p className="text-xs text-slate-600">{order.messName} • {order.mealType} × {order.quantity}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-black text-slate-900">₹{order.totalAmount}</div>
                    <div className="text-[10px] font-bold text-emerald-700">{order.paymentStatus}</div>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-2.5 text-xs space-y-1 border border-slate-100">
                  {order.buildingName && (
                    <div className="font-bold text-emerald-800 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> बिल्डिंग: {order.buildingName}
                    </div>
                  )}
                  <div className="text-slate-600 flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                    <span>{order.address}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {order.coords && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${order.coords.lat},${order.coords.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Maps
                    </a>
                  )}
                  {onStartMaskedCall && (
                    <button
                      type="button"
                      onClick={() => onStartMaskedCall(order)}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5" /> Call
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const generatedOtp = onRequestDeliveryOtp ? onRequestDeliveryOtp(order.id) : null;
                      setOtpModalOrder({
                        ...order,
                        deliveryOtp: order.deliveryOtp || generatedOtp || String(order.id).slice(-4)
                      });
                      setOtpInput('');
                      setOtpError('');
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Delivered (OTP घ्या)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Deliveries History */}
      {completedDeliveries.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-black text-slate-800">
            ✅ पूर्ण झालेल्या डिलिव्हरी ({completedDeliveries.length})
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {completedDeliveries.map((ord) => (
              <div key={ord.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-slate-900 mr-2">{ord.tokenNumber}</span>
                  <span className="font-semibold text-slate-700">{ord.studentName}</span>
                  <span className="text-slate-400 ml-2">({ord.buildingName || ord.address})</span>
                </div>
                <span className="font-black text-emerald-700">+₹25 कमावले</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OTP Verification Modal */}
      {otpModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const expected = String(otpModalOrder.deliveryOtp || String(otpModalOrder.id).slice(-4)).trim();
              if (otpInput.trim() !== expected) {
                setOtpError('❌ चुकीचा OTP! कृपया कस्टमरकडचा बरोबर ४-अंकी OTP टाका.');
                return;
              }
              onUpdateOrderStatus(otpModalOrder.id, 'Delivered');
              setOtpModalOrder(null);
              setOtpInput('');
              setOtpError('');
            }}
            className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3"
          >
            <div className="flex items-center gap-2 font-black text-slate-900 text-base">
              <KeyRound className="w-5 h-5 text-indigo-600" />
              <span>डिलिव्हरी OTP व्हेरिफाय करा ({otpModalOrder.tokenNumber})</span>
            </div>
            <p className="text-xs text-slate-600">
              कस्टमर <strong>{otpModalOrder.studentName}</strong> यांच्या स्क्रीनवर ४-अंकी OTP गेला आहे. तोच OTP खाली टाका:
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              autoFocus
              placeholder="४-अंकी OTP"
              value={otpInput}
              onChange={(e) => {
                setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                setOtpError('');
              }}
              className="w-full px-4 py-2.5 rounded-xl border-2 border-indigo-300 text-center font-mono font-black text-lg tracking-widest focus:outline-none focus:border-indigo-600"
            />
            {otpError && <div className="text-xs font-bold text-rose-600">{otpError}</div>}
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md"
              >
                Verify & Complete ✅
              </button>
              <button
                type="button"
                onClick={() => setOtpModalOrder(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                रद्द करा
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Smart Delivery Route Map */}
      <DeliveryRouteMapModal
        isOpen={routeMapOpen}
        onClose={() => setRouteMapOpen(false)}
        orders={orders}
        onMarkDelivered={onUpdateOrderStatus}
        onRequestDeliveryOtp={onRequestDeliveryOtp}
        onStartMaskedCall={onStartMaskedCall}
      />
    </div>
  );
}

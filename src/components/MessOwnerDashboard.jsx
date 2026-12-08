import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Check, 
  Clock, 
  Truck, 
  Store, 
  Users, 
  DollarSign, 
  Edit3, 
  Bell, 
  Utensils, 
  Save, 
  PhoneCall, 
  CheckCircle2, 
  AlertTriangle,
  ShieldCheck,
  X,
  PhoneForwarded,
  Volume2,
  VolumeX,
  Map as MapIcon
} from 'lucide-react';
import OrderStatus3D from './OrderStatus3D';
import DeliveryRouteMapModal from './DeliveryRouteMapModal';

// Web Audio API pleasant two-tone order bell chime (no external MP3 needed)
const playOrderBellSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };
    playTone(880, 0, 0.25);
    playTone(1174.66, 0.18, 0.45);
  } catch {
    // ignore audio context errors
  }
};

// Helper to mask customer phone number for privacy (e.g., 9876543210 -> 98XXXXXX10)
const maskPhoneNumber = (phone) => {
  if (!phone) return 'XXXXXXXXXX';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return 'XXXXXX';
  return `${digits.slice(0, 2)}${'X'.repeat(digits.length - 4)}${digits.slice(-2)}`;
};

// Format Indian phone number to E.164 for Twilio (+91...)
const toE164 = (phone) => {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  return phone.startsWith('+') ? phone : `+${digits}`;
};

export default function MessOwnerDashboard({ 
  messes, 
  orders, 
  payouts = [],
  onUpdateOrderStatus, 
  onRequestDeliveryOtp,
  onUpdateMenu, 
  subscriptions,
  defaultMessId,
  onStartMaskedCall
}) {
  const [selectedMessId, setSelectedMessId] = useState(defaultMessId || messes[0]?.id || 'mess-1');
  const activeMess = messes.find(m => m.id === selectedMessId) || messes[0];

  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'menu', 'subscribers'
  const [editMenuForm, setEditMenuForm] = useState({
    sabji1: activeMess.todayLunch?.sabji1 || '',
    sabji2: activeMess.todayLunch?.sabji2 || '',
    roti: activeMess.todayLunch?.roti || '',
    rice: activeMess.todayLunch?.rice || '',
    sweet: activeMess.todayLunch?.sweet || '',
    dailyMealPrice: activeMess.dailyMealPrice || 0,
    deliveryExtraCharge: activeMess.deliveryExtraCharge || 5
  });
  const [menuSavedAlert, setMenuSavedAlert] = useState(false);

  // Twilio Call Masking state
  const [callModalOrder, setCallModalOrder] = useState(null);
  const [maskServerUrl, setMaskServerUrl] = useState('http://localhost:3000');
  const [callStatus, setCallStatus] = useState('idle'); // 'idle', 'connecting', 'connected', 'demo'
  const [proxyResult, setProxyResult] = useState(null);

  // OTP Verification state for direct order-card Delivered button
  const [otpModalOrder, setOtpModalOrder] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

  const handleOpenMaskedCall = (order) => {
    setCallModalOrder(order);
    setCallStatus('idle');
    setProxyResult(null);
  };

  const handleCreateMaskedSession = async () => {
    if (!callModalOrder) return;
    setCallStatus('connecting');

    try {
      const response = await fetch(`${maskServerUrl.replace(/\/$/, '')}/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          addresses: [
            toE164(activeMess.ownerPhone),
            toE164(callModalOrder.studentPhone)
          ],
          friendlyName: `Order-${callModalOrder.id}`
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      setProxyResult({
        mode: 'live',
        sessionSid: data.sid || 'CH_TWILIO_LIVE',
        proxyNumber: data.proxyNumber || '+1 (Twilio Proxy Pool)',
        message: 'Twilio Masked Session तयार झाले आहे! आता वरील Proxy नंबरवर कॉल करा.'
      });
      setCallStatus('connected');
    } catch {
      // Fallback to interactive Demo mode if local Twilio backend isn't running
      setProxyResult({
        mode: 'demo',
        sessionSid: `DEMO-${callModalOrder.id}`,
        proxyNumber: '+1 (555) 019-4821',
        message: 'Demo Mode: स्थानिक Twilio Backend (localhost:3000) चालू नसल्याने हा डेमो Masked Proxy नंबर दाखवला आहे.'
      });
      setCallStatus('demo');
    }
  };

  // Filter orders for this mess
  const messOrders = orders.filter(o => o.messId === activeMess.id);
  const messSubs = subscriptions.filter(s => s.messId === activeMess.id);

  // Delivery Slot Filter & Route Map Modal for Mess Owner
  const [slotFilter, setSlotFilter] = useState('all');
  const [routeMapOpen, setRouteMapOpen] = useState(false);
  const filteredMessOrders = messOrders.filter((o) => {
    if (slotFilter === 'all') return true;
    return o.deliverySlot === slotFilter;
  });

  // New Order Sound Alert & Banner
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderBanner, setNewOrderBanner] = useState(false);
  const prevOrderCountRef = useRef(messOrders.length);

  useEffect(() => {
    if (messOrders.length > prevOrderCountRef.current) {
      if (soundEnabled) {
        playOrderBellSound();
      }
      setNewOrderBanner(true);
      const t = setTimeout(() => setNewOrderBanner(false), 6000);
      prevOrderCountRef.current = messOrders.length;
      return () => clearTimeout(t);
    }
    prevOrderCountRef.current = messOrders.length;
  }, [messOrders.length, soundEnabled]);

  // Calculate revenue
  const totalRevenue = messOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = messOrders.filter(o => o.status === 'Pending').length;
  const readyOrders = messOrders.filter(o => o.status === 'Ready').length;

  const handleSaveMenu = (e) => {
    e.preventDefault();
    onUpdateMenu(activeMess.id, {
      ...activeMess,
      dailyMealPrice: Number(editMenuForm.dailyMealPrice),
      deliveryExtraCharge: Number(editMenuForm.deliveryExtraCharge),
      todayLunch: {
        ...activeMess.todayLunch,
        sabji1: editMenuForm.sabji1,
        sabji2: editMenuForm.sabji2,
        roti: editMenuForm.roti,
        rice: editMenuForm.rice,
        sweet: editMenuForm.sweet
      }
    });

    setMenuSavedAlert(true);
    setTimeout(() => setMenuSavedAlert(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Live New Order Sound Alert Banner */}
      {newOrderBanner && (
        <div className="bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between gap-3 animate-bounce">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
            <Bell className="w-5 h-5 text-amber-300" />
            <span>🔔 नवीन ऑर्डर आली आहे! कृपया खालील ऑर्डर तपासा आणि तयार करा.</span>
          </div>
          <button
            type="button"
            onClick={() => setNewOrderBanner(false)}
            className="text-white/80 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mess Selector & Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-extrabold text-orange-600 tracking-wider">मेस मालक पोर्टल (Mess Owner Dashboard)</span>
          <h1 className="text-2xl font-black text-slate-800">{activeMess.name}</h1>
          <p className="text-xs text-slate-500">मालक: {activeMess.ownerName} | {activeMess.ownerPhone}</p>
        </div>

        {/* Sound Alert Toggle + Mess Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playOrderBellSound();
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition ${
              soundEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
            }`}
            title="नवीन ऑर्डर आल्यावर आवाज (Bell) चालू/बंद करा"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundEnabled ? '🔔 Bell ON' : 'Muted'}</span>
          </button>

          <label className="text-xs font-semibold text-slate-500">मेस निवडा:</label>
          <select 
            value={selectedMessId} 
            onChange={(e) => {
              setSelectedMessId(e.target.value);
              const m = messes.find(item => item.id === e.target.value);
              if (m) {
                setEditMenuForm({
                  sabji1: m.todayLunch?.sabji1 || '',
                  sabji2: m.todayLunch?.sabji2 || '',
                  roti: m.todayLunch?.roti || '',
                  rice: m.todayLunch?.rice || '',
                  sweet: m.todayLunch?.sweet || '',
                  dailyMealPrice: m.dailyMealPrice || 0,
                  deliveryExtraCharge: m.deliveryExtraCharge || 5
                });
              }
            }}
            className="text-xs font-medium p-2 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          >
            {messes.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>आजच्या ऑर्डर्स</span>
            <Utensils className="w-4 h-4 text-orange-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">{messOrders.length}</div>
          <div className="text-[11px] text-orange-600 font-semibold">{pendingOrders} नवीन ऑर्डर्स बाकी</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>आजची कमाई (Revenue)</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">₹{totalRevenue}</div>
          <div className="text-[11px] text-emerald-600 font-semibold">Self-Pickup + Delivery</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>मासिक सबस्क्रायबर्स</span>
            <Users className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">{activeMess.subscribersCount}</div>
          <div className="text-[11px] text-blue-600 font-semibold">रेग्युलर डबे व थाळ्या</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>डिलिव्हरी चार्ज</span>
            <Truck className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">+₹{activeMess.deliveryExtraCharge}</div>
          <div className="text-[11px] text-purple-600 font-semibold">प्रति डबा पॅकिंग/डिलिव्हरी</div>
        </div>
      </div>

      {/* 2-Day Payout & Settlement Tracker Card (includes ₹5 Delivery Fee for Owner) */}
      {(() => {
        const isMess = activeMess?.categoryType === 'mess';
        const netEarn = messOrders
          .filter((o) => o.status !== 'Cancelled')
          .reduce((s, o) => {
            const comm = !isMess ? Math.round((o.basePrice || 0) * 0.10) : 0;
            const pFee = Number(o.platformFee || 0);
            return s + Math.max(0, (o.totalAmount || 0) - comm - pFee);
          }, 0);
        const settledList = payouts.filter((p) => p.messId === activeMess.id);
        const settledSum = settledList.reduce((s, p) => s + (Number(p.amount) || 0), 0);
        const pendingPayout = Math.max(0, netEarn - settledSum);
        return (
          <div className="bg-gradient-to-r from-emerald-50 via-white to-amber-50 rounded-2xl border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-black text-slate-900 text-sm">
                🏦 २-दिवसांचे Payout & Settlement (₹5 डिलिव्हरीसह)
              </div>
              <div className="text-slate-600 mt-0.5">
                निव्वळ कमाई: <strong>₹{netEarn}</strong> • जमा झालेले (Settled): <strong className="text-emerald-700">₹{settledSum}</strong> • येणे बाकी (Pending): <strong className="text-orange-600">₹{pendingPayout}</strong>
              </div>
            </div>
            <span className={`px-3 py-1.5 rounded-full font-black text-[11px] shrink-0 ${
              pendingPayout === 0 ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-800 border border-amber-300'
            }`}>
              {pendingPayout === 0 ? '✅ All Settled' : `⏳ ₹${pendingPayout} Pending Payout`}
            </span>
          </div>
        );
      })()}

      {/* Tabs Switcher */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition border-b-2 ${
            activeTab === 'orders' 
              ? 'border-orange-600 text-orange-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Bell className="w-4 h-4" />
          लाईव्ह ऑर्डर्स व टोकन ({messOrders.length})
        </button>

        <button
          onClick={() => setActiveTab('menu')}
          className={`pb-3 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition border-b-2 ${
            activeTab === 'menu' 
              ? 'border-orange-600 text-orange-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Edit3 className="w-4 h-4" />
          आजचा मेनू अपडेट करा (Update Menu)
        </button>

        <button
          onClick={() => setActiveTab('subscribers')}
          className={`pb-3 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition border-b-2 ${
            activeTab === 'subscribers' 
              ? 'border-orange-600 text-orange-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          पास धारक विद्यार्थी (Subscribers List)
        </button>
      </div>

      {/* TAB 1: LIVE ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Delivery Slot Filter Bar + Delivery Route Map Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-xl border border-slate-200 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-500">🕒 डिलिव्हरी स्लॉट:</span>
              {[
                { id: 'all', label: `सर्व (${messOrders.length})` },
                { id: 'सकाळी ११:०० वाजता', label: '🌅 ११:०० AM' },
                { id: 'दुपारी २:०० वाजता', label: '☀️ २:०० PM' },
                { id: 'संध्याकाळी ८:०० वाजता', label: '🌙 ८:०० PM' }
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlotFilter(s.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition ${
                    slotFilter === s.id
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRouteMapOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <MapIcon className="w-4 h-4" />
              <span>🗺️ Delivery Route Map (Start Delivery)</span>
            </button>
          </div>

          {filteredMessOrders.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
              या स्लॉटमध्ये सध्या एकही ऑर्डर नाही.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMessOrders.map(order => (
                <div 
                  key={order.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 relative overflow-hidden"
                >
                  <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                    order.mode === 'pickup' ? 'bg-blue-500' : 'bg-orange-500'
                  }`} />

                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-extrabold text-slate-900">{order.tokenNumber}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          order.mode === 'pickup' 
                            ? 'bg-blue-100 text-blue-700' 
                            : 'bg-orange-100 text-orange-700'
                        }`}>
                          {order.mode === 'pickup' ? '🏪 Self-Pickup' : '🚚 Delivery (+₹5)'}
                        </span>
                        {order.mode === 'delivery' && order.deliverySlot && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                            🕒 {order.deliverySlot}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{order.orderTime} • {order.id}</div>
                    </div>

                    <div className="text-right">
                      <div className="text-lg font-black text-slate-800">₹{order.totalAmount}</div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        order.status === 'Ready' ? 'bg-emerald-100 text-emerald-700' :
                        order.status === 'Preparing' ? 'bg-amber-100 text-amber-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <span>{order.studentName}</span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-mono">
                          <ShieldCheck className="w-3 h-3" />
                          {maskPhoneNumber(order.studentPhone)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartMaskedCall ? onStartMaskedCall(order) : handleOpenMaskedCall(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition shrink-0"
                        title="मोफत In-App Masked Call (नंबर लपवून कॉल करा)"
                      >
                        <PhoneCall className="w-3 h-3" />
                        Masked Call
                      </button>
                    </div>
                    <div className="text-slate-600">{order.mealType} × {order.quantity} थाळी</div>
                    <div className="text-slate-500 italic">पत्ता: {order.address}</div>
                    <div className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                      order.paymentStatus?.includes('Paid')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      💳 {order.paymentStatus || 'Cash on Receipt'}
                    </div>
                  </div>

                  {/* 3D Animated Order Status */}
                  <OrderStatus3D status={order.status} mode={order.mode} />

                  {/* Actions for Mess Owner */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      onClick={() => onUpdateOrderStatus(order.id, 'Preparing')}
                      className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg border transition ${
                        order.status === 'Preparing' 
                          ? 'bg-amber-500 text-white border-amber-500' 
                          : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Preparing
                    </button>

                    <button
                      onClick={() => onUpdateOrderStatus(order.id, 'Ready')}
                      className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg border transition ${
                        order.status === 'Ready' 
                          ? 'bg-orange-600 text-white border-orange-600' 
                          : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {order.mode === 'delivery' ? '🚚 डिलिव्हरीला द्या' : 'Ready / Pickup'}
                    </button>

                    <button
                      onClick={() => {
                        if (order.status === 'Delivered') return;
                        const generatedOtp = onRequestDeliveryOtp ? onRequestDeliveryOtp(order.id) : null;
                        setOtpModalOrder({
                          ...order,
                          deliveryOtp: order.deliveryOtp || generatedOtp || String(order.id).slice(-4)
                        });
                        setOtpInput('');
                        setOtpError('');
                      }}
                      className={`flex-1 py-1.5 text-[11px] font-semibold rounded-lg border transition ${
                        order.status === 'Delivered' 
                          ? 'bg-emerald-600 text-white border-emerald-600' 
                          : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Delivered ✅
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UPDATE MENU */}
      {activeTab === 'menu' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">आजचा दुपारचा व रात्रीचा मेनू सेट करा</h2>
              <p className="text-xs text-slate-500">हा मेनू सर्व विद्यार्थ्यांना ॲपवर लगेच दिसेल.</p>
            </div>
            {menuSavedAlert && (
              <div className="bg-emerald-100 text-emerald-700 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 animate-pulse">
                <CheckCircle2 className="w-4 h-4" /> मेनू सेव्ह झाला!
              </div>
            )}
          </div>

          <form onSubmit={handleSaveMenu} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">पहिली भाजी (भाजी १):</label>
                <input
                  type="text"
                  required
                  value={editMenuForm.sabji1}
                  onChange={(e) => setEditMenuForm({ ...editMenuForm, sabji1: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  placeholder="उदा. मटकी उसळ / पनीर बटर मसाला"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">दुसरी भाजी (भाजी २):</label>
                <input
                  type="text"
                  required
                  value={editMenuForm.sabji2}
                  onChange={(e) => setEditMenuForm({ ...editMenuForm, sabji2: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  placeholder="उदा. दाल तडका / बटाटा सुकी भाजी"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">चपाती / भाकरी प्रकार:</label>
                <input
                  type="text"
                  required
                  value={editMenuForm.roti}
                  onChange={(e) => setEditMenuForm({ ...editMenuForm, roti: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  placeholder="उदा. ३ गरम चपात्या / २ ज्वारी भाकरी"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">भात / राईस:</label>
                <input
                  type="text"
                  required
                  value={editMenuForm.rice}
                  onChange={(e) => setEditMenuForm({ ...editMenuForm, rice: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  placeholder="उदा. जिरा राईस + वरण"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">गोड पदार्थ / स्वीट (ऑप्शनल):</label>
                <input
                  type="text"
                  value={editMenuForm.sweet}
                  onChange={(e) => setEditMenuForm({ ...editMenuForm, sweet: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  placeholder="उदा. गुलाबजामुन / खीर / शिरा"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">थाळी मूळ किंमत (₹):</label>
                  <input
                    type="number"
                    required
                    value={editMenuForm.dailyMealPrice}
                    onChange={(e) => setEditMenuForm({ ...editMenuForm, dailyMealPrice: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">डिलिव्हरी एक्स्ट्रा (₹):</label>
                  <input
                    type="number"
                    required
                    value={editMenuForm.deliveryExtraCharge}
                    onChange={(e) => setEditMenuForm({ ...editMenuForm, deliveryExtraCharge: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> मेनू अपडेट करा (Publish Menu)
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: SUBSCRIBERS */}
      {activeTab === 'subscribers' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-800">मासिक पास धारक (Active Subscribers)</h2>
              <p className="text-xs text-slate-500">विद्यार्थ्यांचे उरलेले जेवण आणि QR हजेरी.</p>
            </div>
            <span className="text-xs font-bold bg-blue-50 text-blue-700 px-3 py-1 rounded-full border border-blue-200">
              एकूण {messSubs.length} विद्यार्थी
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-3">विद्यार्थी नाव</th>
                  <th className="p-3">प्लॅन</th>
                  <th className="p-3">शिल्लक जेवण</th>
                  <th className="p-3">Skip केलेले</th>
                  <th className="p-3">QR टोकन</th>
                  <th className="p-3">स्टेटस</th>
                </tr>
              </thead>
              <tbody>
                {messSubs.map(sub => (
                  <tr key={sub.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-800">{sub.studentName}</td>
                    <td className="p-3 text-slate-600">{sub.plan}</td>
                    <td className="p-3 font-bold text-orange-600">{sub.remainingMeals} जेवण</td>
                    <td className="p-3 text-slate-500">{sub.skippedMeals} दिवस</td>
                    <td className="p-3 font-mono text-slate-500">{sub.qrToken}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        {sub.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Twilio Masked Call Modal */}
      {callModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative space-y-4">
            <button
              onClick={() => setCallModalOrder(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Twilio Call Masking (नंबर सुरक्षित)</h2>
                <p className="text-xs text-slate-500">ग्राहकाचा व तुमचा खरा नंबर लपवून कॉल जोडा</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">ऑर्डर / टोकन:</span>
                <span className="font-bold text-slate-800">{callModalOrder.tokenNumber} ({callModalOrder.id})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">ग्राहक:</span>
                <span className="font-bold text-slate-800">{callModalOrder.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">लपवलेला नंबर:</span>
                <span className="font-mono font-bold text-emerald-700">{maskPhoneNumber(callModalOrder.studentPhone)}</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Twilio Backend URL (`masked-communications-app`):
              </label>
              <input
                type="text"
                value={maskServerUrl}
                onChange={(e) => setMaskServerUrl(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="http://localhost:3000"
              />
            </div>

            {proxyResult && (
              <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                proxyResult.mode === 'live'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}>
                <div className="font-bold flex items-center gap-1.5">
                  <PhoneForwarded className="w-4 h-4" />
                  <span>{proxyResult.mode === 'live' ? 'Live Twilio Proxy तयार!' : 'Demo Masked Session तयार!'}</span>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-500">व्हर्च्युअल Proxy नंबर:</div>
                    <div className="text-sm font-black font-mono text-slate-900">{proxyResult.proxyNumber}</div>
                  </div>
                  <a
                    href={`tel:${proxyResult.proxyNumber.replace(/[^+\d]/g, '')}`}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> Dial
                  </a>
                </div>
                <p className="text-[11px] leading-relaxed">{proxyResult.message}</p>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleCreateMaskedSession}
                disabled={callStatus === 'connecting'}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4" />
                {callStatus === 'connecting' ? 'Session तयार होत आहे...' : 'Masked Call सुरू करा'}
              </button>
              <button
                type="button"
                onClick={() => setCallModalOrder(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
              >
                बंद करा
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OTP Verification Modal for Direct Order Card Delivery */}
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
            <h3 className="text-base font-black text-slate-900">
              🔐 डिलिव्हरी OTP व्हेरिफाय करा ({otpModalOrder.tokenNumber})
            </h3>
            <p className="text-xs text-slate-600">
              कस्टमर <strong>{otpModalOrder.studentName}</strong> यांच्याकडे ४-अंकी OTP गेला आहे. तोच OTP खाली टाका:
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
                Verify & Delivered ✅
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

      {/* Delivery Route Map Modal (Start Delivery + Nearest + Same Building Grouping) */}
      <DeliveryRouteMapModal
        isOpen={routeMapOpen}
        onClose={() => setRouteMapOpen(false)}
        orders={filteredMessOrders}
        onMarkDelivered={onUpdateOrderStatus}
        onRequestDeliveryOtp={onRequestDeliveryOtp}
        onStartMaskedCall={onStartMaskedCall}
      />
    </div>
  );
}

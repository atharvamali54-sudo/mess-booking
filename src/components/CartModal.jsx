import React, { useState } from 'react';
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Store,
  Truck,
  CheckCircle,
  MapPin,
  CreditCard,
  Banknote
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { initiateRazorpayPayment } from '../services/paymentService';
import MapLocationPicker from './MapLocationPicker';

export default function CartModal({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onClearCart,
  onPlaceOrder,
  onAddToCart,
  currentUser
}) {
  const [orderMode, setOrderMode] = useState('delivery'); // 'delivery' or 'pickup'
  const [deliverySlot, setDeliverySlot] = useState('दुपारी २:०० वाजता');
  const [paymentMethod, setPaymentMethod] = useState('razorpay'); // 'razorpay' or 'cash'
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [studentDetails, setStudentDetails] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    buildingName: '',
    address: ''
  });
  const [coords, setCoords] = useState(null);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const shop = cart[0]?.shop || null;
  const deliveryFee = orderMode === 'delivery' && cart.length > 0 ? (shop?.deliveryExtraCharge || 5) : 0;
  const platformFee = paymentMethod === 'razorpay' && cart.length > 0 ? 3.5 : 0;
  const grandTotal = subtotal + deliveryFee + platformFee;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0 || !shop) return;

    setPaymentError('');
    const orderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const itemsSummary = cart.map((c) => `${c.qty}× ${c.name}`).join(', ');
    let paymentStatusText = 'Cash on Pickup / Delivery';
    let razorpayPaymentId = null;

    if (paymentMethod === 'razorpay') {
      setIsPaying(true);
      try {
        const res = await initiateRazorpayPayment({
          amountInRupees: grandTotal,
          receiptId: orderId,
          customerName: studentDetails.name,
          customerPhone: studentDetails.phone,
          description: `${shop.name}: ${itemsSummary}`
        });
        paymentStatusText = `Paid Online (Razorpay: ${res.paymentId})`;
        razorpayPaymentId = res.paymentId;
      } catch (err) {
        setPaymentError(err.message || 'पेमेंट पूर्ण होऊ शकले नाही.');
        setIsPaying(false);
        return;
      }
      setIsPaying(false);
    }

    const newOrder = {
      id: orderId,
      studentName: studentDetails.name,
      studentPhone: studentDetails.phone,
      messId: shop.id,
      messName: shop.name,
      mealType: itemsSummary,
      quantity: totalQty,
      mode: orderMode,
      basePrice: subtotal,
      deliveryFee: deliveryFee,
      platformFee: platformFee,
      totalAmount: grandTotal,
      status: 'Pending',
      tokenNumber: `TK-${Math.floor(10 + Math.random() * 89)}`,
      deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
      deliverySlot: orderMode === 'delivery' ? deliverySlot : 'Self-Pickup',
      buildingName: orderMode === 'delivery' ? studentDetails.buildingName : '',
      coords: orderMode === 'delivery' ? coords : null,
      address: orderMode === 'delivery' ? studentDetails.address : 'मेस/शॉपवर स्वतः येऊन घेणार (Self-Pickup)',
      orderTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
      paymentStatus: paymentStatusText,
      razorpayPaymentId
    };

    onPlaceOrder(newOrder);
    onClearCart();
    onClose();

    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 }
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">तुमची कार्ट (Your Cart)</h2>
              {shop && (
                <p className="text-xs text-slate-500 line-clamp-1">{shop.name}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {cart.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-sm">तुमची कार्ट रिकामी आहे.</p>
              <p className="text-xs text-slate-400 mt-1">कोणत्याही स्नॅक्स, बिर्याणी किंवा केक आयटमवर "+ Add" दाबून कार्टमध्ये टाका!</p>
            </div>
          ) : (
            <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-4">
              {/* Items List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                  <span>निवडलेले पदार्थ ({totalQty})</span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-rose-600 hover:underline flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> कार्ट रिकामी करा
                  </button>
                </div>

                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-800">{item.image} {item.name}</div>
                      <div className="text-orange-600 font-bold mt-0.5">₹{item.price} × {item.qty} = ₹{item.price * item.qty}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.qty - 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-black text-sm w-5 text-center">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, item.qty + 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick Cart Add-ons (ताक ₹15, एक्स्ट्रा चपाती ₹10, गुलाबजाम ₹20) */}
              {onAddToCart && shop && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                  <div className="text-[11px] font-black text-amber-900">
                    ➕ सोबत हेही घ्या (Quick Add-ons):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'addon-chaas', name: 'थंड ताक (Chaas)', price: 15, image: '🥛' },
                      { id: 'addon-chapati', name: 'एक्स्ट्रा चपाती', price: 10, image: '🫓' },
                      { id: 'addon-jamun', name: 'गुलाबजाम (१ नग)', price: 20, image: '🍮' },
                      { id: 'addon-raita', name: 'दही / रायता', price: 25, image: '🥣' }
                    ].map((addon) => (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => onAddToCart(shop, addon)}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-orange-50 border border-amber-300 text-[11px] font-bold text-slate-800 flex items-center gap-1 shadow-2xs transition"
                      >
                        <span>{addon.image}</span>
                        <span>{addon.name}</span>
                        <span className="text-orange-600 font-black">+₹{addon.price}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Mode */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">घेण्याची पद्धत (Mode):</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderMode('pickup')}
                    className={`p-3 rounded-xl border-2 text-left transition ${
                      orderMode === 'pickup' ? 'border-orange-600 bg-orange-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Store className="w-4 h-4 text-orange-600" /> Self-Pickup
                    </div>
                    <div className="text-[11px] text-emerald-600 font-semibold mt-1">₹0 एक्स्ट्रा चार्ज</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrderMode('delivery')}
                    className={`p-3 rounded-xl border-2 text-left transition ${
                      orderMode === 'delivery' ? 'border-orange-600 bg-orange-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Truck className="w-4 h-4 text-orange-600" /> Room Delivery
                    </div>
                    <div className="text-[11px] text-orange-600 font-semibold mt-1">फक्त +₹{shop?.deliveryExtraCharge || 5} (संपूर्ण ऑर्डरवर!)</div>
                  </button>
                </div>
              </div>

              {/* Fixed Delivery Time Slots (11 AM, 2 PM, 8 PM) */}
              {orderMode === 'delivery' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    🕒 फिक्स डिलिव्हरी वेळ निवडा (Delivery Slot):
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'सकाळी ११:०० वाजता', label: '🌅 सकाळी ११:००', sub: '11:00 AM' },
                      { id: 'दुपारी २:०० वाजता', label: '☀️ दुपारी २:००', sub: '02:00 PM' },
                      { id: 'संध्याकाळी ८:०० वाजता', label: '🌙 संध्याकाळी ८:००', sub: '08:00 PM' }
                    ].map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setDeliverySlot(slot.id)}
                        className={`p-2 rounded-xl border-2 text-center transition ${
                          deliverySlot === slot.id
                            ? 'border-orange-600 bg-orange-50 text-orange-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{slot.label}</div>
                        <div className="text-[10px] text-slate-500">{slot.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Address + Exact Location on Map if delivery */}
              {orderMode === 'delivery' && (
                <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">डिलिव्हरी पत्ता (Room / Floor):</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-orange-500 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        required
                        value={studentDetails.address}
                        onChange={(e) => setStudentDetails({ ...studentDetails, address: e.target.value })}
                        className="w-full text-xs p-2.5 pl-8 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <MapLocationPicker
                    coords={coords}
                    onChangeCoords={setCoords}
                    buildingName={studentDetails.buildingName}
                    onChangeBuildingName={(val) =>
                      setStudentDetails((prev) => ({ ...prev, buildingName: val }))
                    }
                    onChangeAddress={(val) =>
                      setStudentDetails((prev) => ({ ...prev, address: val }))
                    }
                  />
                </div>
              )}

              {/* Name & Phone */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">तुमचे नाव:</label>
                  <input
                    type="text"
                    required
                    value={studentDetails.name}
                    onChange={(e) => setStudentDetails({ ...studentDetails, name: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">मोबाईल नंबर:</label>
                  <input
                    type="tel"
                    required
                    value={studentDetails.phone}
                    onChange={(e) => setStudentDetails({ ...studentDetails, phone: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">पेमेंट पद्धत (Payment Method):</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('razorpay')}
                    className={`p-3 rounded-xl border-2 text-left transition ${
                      paymentMethod === 'razorpay' ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <CreditCard className="w-4 h-4 text-emerald-600" /> Razorpay Online
                    </div>
                    <div className="text-[11px] text-emerald-700 font-semibold mt-1">UPI / GPay / PhonePe / Card</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-3 rounded-xl border-2 text-left transition ${
                      paymentMethod === 'cash' ? 'border-orange-600 bg-orange-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Banknote className="w-4 h-4 text-orange-600" /> Cash on Receipt
                    </div>
                    <div className="text-[11px] text-slate-500 font-semibold mt-1">जेवण मिळाल्यावर रोख</div>
                  </button>
                </div>
              </div>

              {paymentError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl p-3 font-medium">
                  ⚠️ {paymentError}
                </div>
              )}

              {/* Bill Summary */}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>सर्व पदार्थांची किंमत:</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>डिलिव्हरी फी:</span>
                  <span className={deliveryFee > 0 ? 'text-orange-600 font-bold' : 'text-emerald-600 font-bold'}>
                    {deliveryFee > 0 ? `+ ₹${deliveryFee}` : '₹0 (फ्री)'}
                  </span>
                </div>
                {platformFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>प्लॅटफॉर्म फी (Online Payment):</span>
                    <span className="text-emerald-700 font-bold">+ ₹3.50</span>
                  </div>
                )}
                <div className="border-t border-orange-200 pt-1.5 flex justify-between font-black text-sm text-slate-900">
                  <span>एकूण बिल (Grand Total):</span>
                  <span className="text-orange-700">₹{grandTotal}</span>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="pt-3 border-t border-slate-100">
            <button
              type="submit"
              form="cart-checkout-form"
              disabled={isPaying}
              className="w-full py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              {isPaying
                ? 'Razorpay उघडत आहे...'
                : paymentMethod === 'razorpay'
                ? `Razorpay ने पेमेंट करा (₹${grandTotal})`
                : `कार्ट ऑर्डर कन्फर्म करा (₹${grandTotal})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

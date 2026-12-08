import React, { useEffect, useState } from 'react';
import { 
  X, 
  ShoppingBag, 
  Clock, 
  CheckCircle2, 
  Store, 
  Truck, 
  Phone, 
  MapPin, 
  AlertCircle,
  Star,
  Download,
  LifeBuoy,
  XCircle,
  Timer,
  RotateCcw,
  Bike
} from 'lucide-react';
import OrderStatus3D from './OrderStatus3D';
import LiveScooterTrackerModal from './LiveScooterTrackerModal';

const downloadOrderReceipt = (order) => {
  const html = `<!DOCTYPE html>
<html lang="mr">
<head><meta charset="utf-8"><title>Receipt - ${order.tokenNumber}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; max-width: 520px; margin: auto; color: #0f172a; }
  .box { border: 2px solid #e2e8f0; border-radius: 14px; padding: 20px; }
  .head { display: flex; justify-content: space-between; border-bottom: 1px dashed #cbd5e1; padding-bottom: 12px; margin-bottom: 12px; }
  .row { display: flex; justify-content: space-between; margin: 6px 0; font-size: 14px; }
  .total { font-weight: 800; font-size: 18px; border-top: 2px solid #0f172a; padding-top: 10px; margin-top: 10px; }
</style>
</head>
<body>
  <div class="box">
    <div class="head">
      <div><strong>मेस बुकिंग (Mess Booking)</strong><br/><small>${order.messName}</small></div>
      <div style="text-align:right"><strong>Token: ${order.tokenNumber}</strong><br/><small>${order.id}</small></div>
    </div>
    <div class="row"><span>ग्राहक:</span><span>${order.studentName} (${order.studentPhone})</span></div>
    <div class="row"><span>पत्ता:</span><span>${order.address}</span></div>
    <div class="row"><span>वेळ:</span><span>${order.orderTime}</span></div>
    <div class="row"><span>पदार्थ:</span><span>${order.mealType} × ${order.quantity}</span></div>
    <div class="row"><span>मूळ रक्कम:</span><span>₹${order.basePrice}</span></div>
    <div class="row"><span>डिलिव्हरी चार्ज:</span><span>₹${order.deliveryFee || 0}</span></div>
    <div class="row total"><span>एकूण रक्कम (${order.paymentStatus || 'Paid'}):</span><span>₹${order.totalAmount}</span></div>
    <p style="text-align:center;font-size:12px;color:#64748b;margin-top:16px;">धन्यवाद! पुन्हा भेट द्या.</p>
  </div>
</body></html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Receipt-${order.tokenNumber || order.id}.html`;
  a.click();
  URL.revokeObjectURL(url);
};

export default function YourOrdersModal({
  isOpen,
  onClose,
  orders,
  onCallMess,
  onAddReview,
  onCancelOrder,
  onSubmitTicket,
  onReorder
}) {
  const [reviewingOrderId, setReviewingOrderId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [helpOrderId, setHelpOrderId] = useState(null);
  const [issueType, setIssueType] = useState('जेवणाला उशीर होत आहे');
  const [issueMsg, setIssueMsg] = useState('');
  const [ticketSentMsg, setTicketSentMsg] = useState('');
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 relative my-8 animate-in fade-in zoom-in duration-200 max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">तुमच्या ऑर्डर्स (Your Orders)</h2>
              <p className="text-xs text-slate-500">लाईव्ह स्टेटस आणि टोकन ट्रॅक करा</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order List */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {orders.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-sm">तुम्ही अजून एकही ऑर्डर केलेली नाही.</p>
              <p className="text-xs text-slate-400 mt-1">मेस निवडून Self-Pickup किंवा Delivery ऑर्डर करा!</p>
            </div>
          ) : (
            orders.map(order => {
              const isPickup = order.mode === 'pickup';
              const isReady = order.status === 'Ready';
              const isPreparing = order.status === 'Preparing';
              const isDelivered = order.status === 'Delivered';
              const isCancelled = order.status === 'Cancelled';
              const isPending = order.status === 'Pending';

              // Live 20-minute ETA countdown once accepted (Preparing / Ready)
              const startTs = order.acceptedAt || order.createdAt || nowMs;
              const elapsedMins = Math.floor((nowMs - startTs) / 60000);
              const etaMinsLeft = Math.max(2, 20 - elapsedMins);

              return (
                <div 
                  key={order.id}
                  className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3 relative overflow-hidden transition hover:shadow-sm"
                >
                  <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                    isReady ? 'bg-emerald-500' : isPreparing ? 'bg-amber-500' : 'bg-orange-500'
                  }`} />

                  {/* Top Bar of Card */}
                  <div className="flex items-start justify-between pt-1">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-bold bg-slate-900 text-white px-2 py-0.5 rounded-md">
                          {order.tokenNumber}
                        </span>
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isPickup ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {isPickup ? '🏪 Self-Pickup' : '🚚 Room Delivery'}
                        </span>
                        {!isPickup && order.deliverySlot && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                            🕒 {order.deliverySlot}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-800 mt-1">{order.messName}</h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" /> {order.orderTime} • {order.id}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-base font-black text-slate-900">₹{order.totalAmount}</div>
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                        isDelivered || isReady 
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-300' 
                          : isPreparing 
                          ? 'bg-amber-100 text-amber-700 border border-amber-300' 
                          : 'bg-orange-100 text-orange-700 border border-orange-200'
                      }`}>
                        {(isDelivered || isReady) && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                        {isPreparing && <Clock className="w-3 h-3 text-amber-600 animate-spin" />}
                        {isDelivered ? 'पूर्ण झाली (Delivered)' : isCancelled ? 'रद्द केली (Cancelled)' : isReady ? 'तयार आहे (Ready)' : isPreparing ? 'बनत आहे (Cooking)' : 'नोंदवली (Pending)'}
                      </span>
                    </div>
                  </div>

                  {/* Order Items Info */}
                  <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span>{order.mealType} × {order.quantity}</span>
                      <span>₹{order.basePrice}</span>
                    </div>
                    {order.deliveryFee > 0 && (
                      <div className="flex justify-between text-slate-500">
                        <span>डिलिव्हरी/पॅकिंग फी:</span>
                        <span>+₹{order.deliveryFee}</span>
                      </div>
                    )}
                    {order.platformFee > 0 && (
                      <div className="flex justify-between text-slate-500">
                        <span>प्लॅटफॉर्म फी (Online):</span>
                        <span>+₹{order.platformFee}</span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
                      <span className="truncate">{order.address}</span>
                    </div>
                  </div>

                  {/* 3D Animated Order Status */}
                  {!isCancelled && <OrderStatus3D status={order.status} mode={order.mode} />}

                  {/* Live 20-Min ETA Countdown + Live Scooter Map Tracking when Preparing or Ready */}
                  {(isPreparing || isReady) && (
                    <div className="bg-sky-50 border border-sky-200 rounded-xl p-2.5 text-xs text-sky-900 font-bold flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Timer className="w-4 h-4 text-sky-600 animate-pulse" />
                        जेवण ~{etaMinsLeft} मिनिटांत पोहोचेल (Live ETA)
                      </span>
                      <div className="flex items-center gap-1.5">
                        {!isPickup && (
                          <button
                            type="button"
                            onClick={() => setTrackingOrder(order)}
                            className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs"
                          >
                            <Bike className="w-3.5 h-3.5" /> Live Track करा
                          </button>
                        )}
                        <span className="text-[11px] bg-white px-2 py-0.5 rounded-lg border border-sky-200 font-mono">
                          ~{etaMinsLeft}m
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Cancel Order Button while Pending */}
                  {isPending && onCancelOrder && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`ऑर्डर ${order.tokenNumber} रद्द करायची का?`)) {
                          onCancelOrder(order.id);
                        }
                      }}
                      className="w-full py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>ऑर्डर रद्द करा (Cancel Order)</span>
                    </button>
                  )}

                  {/* Customer 4-Digit Delivery OTP Card */}
                  {!isDelivered && !isCancelled && (
                    <div className={`rounded-xl p-3 border flex items-center justify-between gap-2 ${
                      order.otpRequested
                        ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200 animate-pulse'
                        : 'bg-indigo-50 border-indigo-200'
                    }`}>
                      <div className="text-xs">
                        <div className={`font-black ${order.otpRequested ? 'text-emerald-900' : 'text-indigo-900'}`}>
                          🔐 {order.otpRequested ? 'डिलिव्हरी बॉय दारात आहे! हा OTP सांगा:' : 'तुमचा डिलिव्हरी OTP (Delivery PIN):'}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          ऑर्डर घेताना हा ४-अंकी कोड डिलिव्हरी बॉयला सांगा.
                        </div>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-mono font-black text-base tracking-widest text-slate-900 shadow-xs shrink-0">
                        {order.deliveryOtp || String(order.id).slice(-4)}
                      </div>
                    </div>
                  )}

                  {isDelivered && (
                    <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 text-xs text-emerald-800 font-bold text-center">
                      🎉 Congratulations! Enjoy Your Meal! 🍽️
                    </div>
                  )}

                  {isPickup && isReady && (
                    <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg text-xs text-emerald-800 font-medium flex items-center gap-2">
                      <Store className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>तुमचा डबा तयार आहे! मेसवर जाऊन <strong>{order.tokenNumber}</strong> हा टोकन नंबर सांगा.</span>
                    </div>
                  )}

                  {onCallMess && (
                    <button
                      type="button"
                      onClick={() => onCallMess(order)}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>मेस मालकाला कॉल करा (Free Masked Call)</span>
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => downloadOrderReceipt(order)}
                      className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>बिल (Receipt)</span>
                    </button>

                    {onReorder && (
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="py-2 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>पुन्हा ऑर्डर करा</span>
                      </button>
                    )}

                    {onSubmitTicket && (
                      <button
                        type="button"
                        onClick={() => {
                          setHelpOrderId(helpOrderId === order.id ? null : order.id);
                          setTicketSentMsg('');
                        }}
                        className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <LifeBuoy className="w-3.5 h-3.5 text-orange-600" />
                        <span>मदत / तक्रार</span>
                      </button>
                    )}
                  </div>

                  {helpOrderId === order.id && onSubmitTicket && (
                    <div className="bg-white border border-orange-200 rounded-xl p-3 space-y-2 text-xs">
                      <div className="font-bold text-slate-800">🆘 तक्रार / मदत नोंदवा ({order.tokenNumber}):</div>
                      <select
                        value={issueType}
                        onChange={(e) => setIssueType(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 bg-slate-50 font-semibold"
                      >
                        <option>जेवणाला उशीर होत आहे</option>
                        <option>चुकीचा पदार्थ आला आहे</option>
                        <option>पेमेंट / रिफंड समस्या</option>
                        <option>इतर तक्रार</option>
                      </select>
                      <input
                        type="text"
                        value={issueMsg}
                        onChange={(e) => setIssueMsg(e.target.value)}
                        placeholder="तपशील लिहा..."
                        className="w-full p-2 rounded-lg border border-slate-300"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSubmitTicket({
                              id: `TKT-${Date.now()}`,
                              orderId: order.id,
                              tokenNumber: order.tokenNumber,
                              studentName: order.studentName,
                              studentPhone: order.studentPhone,
                              messName: order.messName,
                              issueType,
                              message: issueMsg.trim() || issueType,
                              status: 'Open',
                              createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            });
                            setIssueMsg('');
                            setHelpOrderId(null);
                            setTicketSentMsg('✅ तुमची तक्रार Admin कडे नोंदवली आहे!');
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold"
                        >
                          तक्रार पाठवा
                        </button>
                        <button
                          type="button"
                          onClick={() => setHelpOrderId(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-bold"
                        >
                          बंद
                        </button>
                      </div>
                    </div>
                  )}

                  {ticketSentMsg && (
                    <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-2 text-center">
                      {ticketSentMsg}
                    </div>
                  )}

                  {/* Customer Rating & Review */}
                  {onAddReview && (
                    order.reviewed ? (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 text-xs text-amber-800 font-semibold flex items-center justify-between">
                        <span>तुमचा रिव्ह्यू नोंदवला गेला!</span>
                        <span className="flex items-center gap-1 font-black">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {order.userRating}/5
                        </span>
                      </div>
                    ) : reviewingOrderId === order.id ? (
                      <div className="bg-white border border-amber-200 rounded-xl p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-700">जेवण कसे होते? रेटिंग द्या:</span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                className="p-0.5"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="text"
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="छोटा रिव्ह्यू लिहा (उदा. पोळ्या गरम होत्या, चव छान होती)"
                          className="w-full p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onAddReview(order.messId, order.id, rating, comment);
                              setReviewingOrderId(null);
                              setComment('');
                              setRating(5);
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold"
                          >
                            सबमिट करा
                          </button>
                          <button
                            type="button"
                            onClick={() => setReviewingOrderId(null)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 font-bold"
                          >
                            रद्द
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingOrderId(order.id);
                          setRating(5);
                          setComment('');
                        }}
                        className="w-full py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        <span>जेवणाला रेटिंग आणि रिव्ह्यू द्या (Rate Order)</span>
                      </button>
                    )
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 text-center">
          <button 
            onClick={onClose}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
          >
            बंद करा (Close)
          </button>
        </div>
      </div>

      {/* Live Scooter Map Tracking Modal */}
      <LiveScooterTrackerModal
        isOpen={Boolean(trackingOrder)}
        onClose={() => setTrackingOrder(null)}
        order={trackingOrder}
      />
    </div>
  );
}

import React, { useState } from 'react';
import {
  IndianRupee,
  Truck,
  Percent,
  Store,
  Ticket,
  TrendingUp,
  CheckCircle2,
  Clock,
  Plus,
  Edit3,
  Phone,
  MapPin,
  Search,
  Utensils,
  CreditCard,
  KeyRound
} from 'lucide-react';
import AdminShopEditorModal from './AdminShopEditorModal';

export default function AdminDashboard({
  messes,
  orders,
  subscriptions,
  payouts = [],
  tickets = [],
  authAccounts = {},
  onSaveShop,
  onToggleListingPaid,
  onSettlePayout,
  onResolveTicket,
  onUpdateCredentials
}) {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'shops', 'fees', 'payouts', 'tickets', 'credentials'
  const [orderSearch, setOrderSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingShop, setEditingShop] = useState(null);

  // Credential editor state (Mess Owner & Delivery Boy)
  const [credModal, setCredModal] = useState(null); // { oldKey, role, messId, title, name, phone, pin }
  const [credError, setCredError] = useState('');
  const [credSavedMsg, setCredSavedMsg] = useState('');

  const getShopForOrder = (messId) => messes.find((m) => m.id === messId);

  // Calculate per-order commission breakdown (₹5 delivery fee goes to Mess Owner in 2-day payout)
  const orderRows = orders.map((order) => {
    const shop = getShopForOrder(order.messId);
    const categoryType = shop?.categoryType || 'mess';
    const isMess = categoryType === 'mess';
    const deliveryEarnings = order.deliveryFee || 0;
    const platformFeeEarnings = Number(order.platformFee || 0);
    const itemCommission = !isMess ? Math.round((order.basePrice || 0) * 0.10) : 0;
    const totalAdminFromOrder = itemCommission + platformFeeEarnings;
    const ownerNetPayout = (order.totalAmount || 0) - totalAdminFromOrder;

    return {
      ...order,
      categoryType,
      deliveryEarnings,
      platformFeeEarnings,
      itemCommission,
      totalAdminFromOrder,
      ownerNetPayout
    };
  });

  // Search filter for customer bookings
  const filteredOrderRows = orderRows.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.studentName?.toLowerCase().includes(q) ||
      o.studentPhone?.includes(q) ||
      o.messName?.toLowerCase().includes(q) ||
      o.address?.toLowerCase().includes(q) ||
      o.id?.toLowerCase().includes(q) ||
      o.tokenNumber?.toLowerCase().includes(q)
    );
  });

  // ₹299 Listing Fee stats (Paid vs Pending)
  const paidShopsCount = messes.filter((m) => m.listingPaid !== false).length;
  const unpaidShopsCount = messes.length - paidShopsCount;
  const listingCollected = paidShopsCount * 299;
  const listingPending = unpaidShopsCount * 299;

  // Totals for the revenue streams
  const totalDeliveryEarnings = orderRows.reduce((s, o) => s + o.deliveryEarnings, 0);
  const totalPlatformFeeEarnings = orderRows.reduce((s, o) => s + (o.platformFeeEarnings || 0), 0);
  const totalItemCommission = orderRows.reduce((s, o) => s + o.itemCommission, 0);
  const referralBonusRevenue = subscriptions.reduce(
    (sum, sub) => sum + (sub.referralBonus !== undefined ? Number(sub.referralBonus) || 0 : 100),
    0
  );

  const grandTotalRevenue =
    totalItemCommission +
    totalPlatformFeeEarnings +
    listingCollected +
    referralBonusRevenue;

  return (
    <div className="space-y-6">
      {/* Admin Hero Summary */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-orange-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            Master Admin Portal • संपूर्ण नियंत्रण
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Admin Portal & कमाई डॅशबोर्ड
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            ₹२९९ शुल्क ट्रॅकर, नवीन रेस्टॉरंट/कॅफे/मेस, फोटो व मेनू एडिटर, आणि ग्राहकांचा संपूर्ण तपशील
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-6 py-4 text-right min-w-[210px]">
          <div className="text-xs text-amber-300 font-bold uppercase tracking-wider">जमा झालेली कमाई (Collected)</div>
          <div className="text-3xl sm:text-4xl font-black text-white flex items-center justify-end gap-1 mt-1">
            <IndianRupee className="w-7 h-7 text-emerald-400" />
            {grandTotalRevenue}
          </div>
          <div className="text-[11px] text-amber-200 font-semibold mt-0.5">
            येणे बाकी (₹299 Unpaid): ₹{listingPending}
          </div>
        </div>
      </div>

      {/* 4 Commission Streams Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>१. डिलिव्हरी फी (+₹5 मालकाला)</span>
            <Truck className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{totalDeliveryEarnings}</div>
          <div className="text-[11px] text-orange-600 font-semibold">
            {orderRows.filter((o) => o.deliveryEarnings > 0).length} ऑर्डर्स • २ दिवसांच्या Payout मध्ये मालकाला देय
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>२. 10% कमिशन + ₹3.5 Platform Fee</span>
            <Percent className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{totalItemCommission + totalPlatformFeeEarnings}</div>
          <div className="text-[11px] text-purple-600 font-semibold">
            10% कमिशन: ₹{totalItemCommission} • Platform Fee: ₹{totalPlatformFeeEarnings}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>३. ₹299 Monthly Listing</span>
            <Store className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{listingCollected}</div>
          <div className="text-[11px] font-semibold flex items-center gap-2">
            <span className="text-emerald-600">✅ {paidShopsCount} Paid</span>
            <span className="text-rose-600">⏳ {unpaidShopsCount} Unpaid</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>४. मासिक पास Referral Bonus</span>
            <Ticket className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{referralBonusRevenue}</div>
          <div className="text-[11px] text-emerald-600 font-semibold">
            {subscriptions.length} पास × ₹100 बोनस
          </div>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-1">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`pb-2.5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'orders'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <IndianRupee className="w-4 h-4" />
            ग्राहक ऑर्डर्स व संपूर्ण तपशील ({orders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('shops')}
            className={`pb-2.5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'shops'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Store className="w-4 h-4" />
            रेस्टॉरंट / मेस / फोटो व मेनू ({messes.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('fees')}
            className={`pb-2.5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'fees'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            ₹२९९ शुल्क हिशोब ({unpaidShopsCount} बाकी)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('payouts')}
            className={`pb-2.5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'payouts'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <IndianRupee className="w-4 h-4" />
            मालक Payouts & सेटलमेंट
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={`pb-2.5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'tickets'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Ticket className="w-4 h-4" />
            ग्राहक तक्रारी ({tickets.filter((t) => t.status !== 'Resolved').length})
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('credentials');
              setCredSavedMsg('');
            }}
            className={`pb-2.5 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'credentials'
                ? 'border-orange-600 text-orange-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            लॉगिन व पासवर्ड (Owners & Delivery)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingShop(null);
            setEditorOpen(true);
          }}
          className="mb-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" /> नवीन रेस्टॉरंट / कॅफे / मेस जोडा
        </button>
      </div>

      {/* TAB 1: FULL CUSTOMER BOOKING DETAILS & COMMISSION LEDGER */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                सर्व ग्राहकांचे बुकिंग तपशील (Full Customer Order Details)
              </h2>
              <p className="text-xs text-slate-500">
                कोणी, केव्हा, कोणाकडून, किती किमतीची ऑर्डर केली — मोबाईल नंबर व पूर्ण पत्त्यासह
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="ग्राहक नाव, नंबर, मेस किंवा पत्ता शोधा..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredOrderRows.map((row) => (
              <div
                key={row.id}
                className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono font-bold">
                      {row.tokenNumber} • {row.id}
                    </span>
                    <span className="font-bold text-slate-600 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-orange-500" />
                      {row.orderTime}
                      {row.deliverySlot ? ` • (${row.deliverySlot})` : ''}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      row.paymentStatus?.includes('Paid')
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      💳 {row.paymentStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                      {row.status}
                    </span>
                  </div>

                  {/* Full Customer Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                      <div className="text-[10px] uppercase font-bold text-slate-400">ग्राहक (Customer Details)</div>
                      <div className="font-extrabold text-slate-900 text-sm">{row.studentName}</div>
                      <div className="text-emerald-700 font-bold flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" /> {row.studentPhone}
                      </div>
                      <div className="text-slate-600 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                        <span>{row.address}</span>
                      </div>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-200 space-y-0.5">
                      <div className="text-[10px] uppercase font-bold text-slate-400">कोणाकडून आणि काय ऑर्डर केले?</div>
                      <div className="font-extrabold text-orange-700">{row.messName}</div>
                      <div className="font-semibold text-slate-800">
                        🍽️ {row.mealType} × {row.quantity}
                      </div>
                      <div className="text-slate-500">
                        मोड: {row.mode === 'pickup' ? '🏪 Self-Pickup' : '🚚 Room Delivery (+₹5)'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price & Commission Breakdown Box */}
                <div className="bg-white p-3 rounded-xl border border-slate-200 min-w-[210px] space-y-1 shrink-0">
                  <div className="flex justify-between">
                    <span className="text-slate-500">एकूण बिल:</span>
                    <span className="font-black text-slate-900 text-sm">₹{row.totalAmount}</span>
                  </div>
                  <div className="flex justify-between text-orange-600">
                    <span>Delivery (+₹5):</span>
                    <span className="font-bold">₹{row.deliveryEarnings}</span>
                  </div>
                  <div className="flex justify-between text-purple-600">
                    <span>10% कमिशन:</span>
                    <span className="font-bold">₹{row.itemCommission}</span>
                  </div>
                  <div className="border-t border-slate-100 pt-1 flex justify-between text-emerald-700 font-black">
                    <span>तुमची कमाई:</span>
                    <span>₹{row.totalAdminFromOrder}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 font-semibold">
                    <span>मालकाला देय:</span>
                    <span>₹{row.ownerNetPayout}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SHOPS, PHOTOS & FULL MENU MANAGEMENT */}
      {activeTab === 'shops' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {messes.map((shop) => (
            <div
              key={shop.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="relative h-36 bg-slate-100">
                  <img src={shop.image} alt={shop.name} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900/80 text-white uppercase">
                    {shop.categoryType}
                  </span>
                  <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    shop.listingPaid !== false
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}>
                    {shop.listingPaid !== false ? '✅ ₹299 Paid' : '⏳ ₹299 Unpaid'}
                  </span>
                </div>

                <div className="p-4 space-y-1.5 text-xs">
                  <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{shop.name}</h3>
                  <p className="text-slate-500">मालक: {shop.ownerName} • {shop.ownerPhone}</p>
                  <p className="text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" /> {shop.location}
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-[11px] font-bold text-orange-700">
                    <Utensils className="w-3.5 h-3.5" />
                    <span>
                      {shop.menuItems && shop.menuItems.length > 0
                        ? `${shop.menuItems.length} मेनू आयटम्स उपलब्ध`
                        : 'मेस थाळी मेनू सेट'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingShop(shop);
                    setEditorOpen(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                  फोटो आणि संपूर्ण मेनू एडिट करा
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: ₹299 MONTHLY LISTING FEE TRACKER (PAID / UNPAID) */}
      {activeTab === 'fees' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-800">₹२९९ मासिक लिस्टिंग शुल्क हिशोब (Paid vs Unpaid)</h2>
              <p className="text-xs text-slate-500">
                कोणत्या मेस मालकाने ₹२९९ दिले आणि कोणी दिले नाहीत — बटनावर क्लिक करून स्टेटस बदला
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                जमा: ₹{listingCollected} ({paidShopsCount})
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
                बाकी: ₹{listingPending} ({unpaidShopsCount})
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="p-3">मेस / रेस्टॉरंट नाव</th>
                  <th className="p-3">मालक व मोबाईल</th>
                  <th className="p-3">मासिक शुल्क</th>
                  <th className="p-3">स्थिती (Status)</th>
                  <th className="p-3">ॲक्शन (बदला)</th>
                </tr>
              </thead>
              <tbody>
                {messes.map((shop) => {
                  const isPaid = shop.listingPaid !== false;
                  return (
                    <tr key={shop.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-800">{shop.name}</td>
                      <td className="p-3 text-slate-600">
                        <div>{shop.ownerName}</div>
                        <div className="text-[11px] font-mono text-slate-500">{shop.ownerPhone}</div>
                      </td>
                      <td className="p-3 font-black text-slate-900">₹299 / महिना</td>
                      <td className="p-3">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> पैसे जमा (Paid)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold text-[11px]">
                            <Clock className="w-3.5 h-3.5" /> येणे बाकी (Unpaid)
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => onToggleListingPaid && onToggleListingPaid(shop.id)}
                          className={`px-3 py-1.5 rounded-lg font-bold text-xs transition ${
                            isPaid
                              ? 'bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                          }`}
                        >
                          {isPaid ? 'Unpaid मार्क करा' : '✅ Paid मार्क करा'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: OWNER PAYOUTS & SETTLEMENT TRACKER */}
      {activeTab === 'payouts' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">मेस मालक Payout & Settlement Tracker</h2>
            <p className="text-xs text-slate-500">प्रत्येक मेसची निव्वळ कमाई (कमिशन वजा करून) — पैसे ट्रान्सफर केल्यावर Settled मार्क करा.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                  <th className="p-3">मेस / दुकान</th>
                  <th className="p-3">एकूण देय (Net)</th>
                  <th className="p-3">जमा केलेले (Settled)</th>
                  <th className="p-3">बाकी (Pending)</th>
                  <th className="p-3">ॲक्शन</th>
                </tr>
              </thead>
              <tbody>
                {messes.map((shop) => {
                  const shopNetTotal = orderRows
                    .filter((o) => o.messId === shop.id && o.status !== 'Cancelled')
                    .reduce((s, o) => s + (o.ownerNetPayout || 0), 0);
                  const settledAmt = payouts
                    .filter((p) => p.messId === shop.id)
                    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
                  const pendingAmt = Math.max(0, shopNetTotal - settledAmt);

                  return (
                    <tr key={shop.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{shop.name}</td>
                      <td className="p-3 font-bold">₹{shopNetTotal}</td>
                      <td className="p-3 font-bold text-emerald-700">₹{settledAmt}</td>
                      <td className="p-3 font-black text-orange-600">₹{pendingAmt}</td>
                      <td className="p-3">
                        {pendingAmt > 0 ? (
                          <button
                            type="button"
                            onClick={() => onSettlePayout && onSettlePayout(shop, pendingAmt)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                          >
                            💸 ₹{pendingAmt} Settled करा
                          </button>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                            ✅ सर्व Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: CUSTOMER HELP / SUPPORT TICKETS */}
      {activeTab === 'tickets' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-800">ग्राहक तक्रारी व मदत (Support Tickets)</h2>
          {tickets.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 font-semibold">
              🎉 सध्या एकही तक्रार नोंदवलेली नाही.
            </div>
          ) : (
            <div className="space-y-2.5">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                        {t.tokenNumber}
                      </span>
                      <span className="font-bold text-slate-900">{t.issueType}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                    <div className="text-slate-600 mt-1">{t.message}</div>
                    <div className="text-slate-400 mt-0.5">
                      {t.studentName} ({t.studentPhone}) • {t.messName} • {t.createdAt}
                    </div>
                  </div>
                  {t.status !== 'Resolved' && onResolveTicket && (
                    <button
                      type="button"
                      onClick={() => onResolveTicket(t.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0"
                    >
                      ✅ Resolved करा
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: MESS OWNER & DELIVERY BOY MOBILE + PASSWORD MANAGER */}
      {activeTab === 'credentials' && (
        <div className="space-y-6">
          {credSavedMsg && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold p-3 rounded-xl">
              {credSavedMsg}
            </div>
          )}

          {/* 1. Mess Owners */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                👨‍🍳 मेस मालक मोबाईल नंबर व पासवर्ड (Mess Owners)
              </h2>
              <p className="text-xs text-slate-500">
                कोणत्याही मेस मालकाचा लॉगिन मोबाईल नंबर आणि पासवर्ड इथून बदला.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="p-3">मेस / दुकान</th>
                    <th className="p-3">मालक</th>
                    <th className="p-3">लॉगिन मोबाईल नंबर</th>
                    <th className="p-3">पासवर्ड / पिन</th>
                    <th className="p-3">बदला</th>
                  </tr>
                </thead>
                <tbody>
                  {messes.map((shop) => {
                    const acc = authAccounts[`owner_${shop.id}`];
                    const currentPhone = (acc?.phone || shop.ownerPhone || '').replace(/\D/g, '').slice(-10);
                    const currentPin = acc?.pin || shop.ownerPin || '1234';
                    return (
                      <tr key={shop.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{shop.name}</td>
                        <td className="p-3 text-slate-700">{acc?.name || shop.ownerName}</td>
                        <td className="p-3 font-mono font-bold text-slate-800">{currentPhone || '—'}</td>
                        <td className="p-3 font-mono font-bold text-indigo-700">{currentPin}</td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => {
                              setCredError('');
                              setCredModal({
                                oldKey: `owner_${shop.id}`,
                                role: 'owner',
                                messId: shop.id,
                                title: `मेस मालक बदला: ${shop.name}`,
                                name: acc?.name || shop.ownerName || 'मेस मालक',
                                phone: currentPhone,
                                pin: currentPin
                              });
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> नंबर / पासवर्ड बदला
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Delivery Boys */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-800">
                  🛵 डिलिव्हरी बॉय मोबाईल नंबर व पासवर्ड (Delivery Partners)
                </h2>
                <p className="text-xs text-slate-500">
                  नवीन डिलिव्हरी बॉय जोडा किंवा जुन्या डिलिव्हरी बॉयचा मोबाईल व पासवर्ड बदला.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCredError('');
                  setCredModal({
                    oldKey: null,
                    role: 'delivery',
                    messId: null,
                    title: 'नवीन Delivery Boy जोडा',
                    name: '',
                    phone: '',
                    pin: '1234'
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" /> नवीन Delivery Boy जोडा
              </button>
            </div>

            {(() => {
              const riders = Object.entries(authAccounts).filter(([, acc]) => acc?.role === 'delivery');
              if (riders.length === 0) {
                return (
                  <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                    अजून एकही Delivery Boy नोंदवलेला नाही. वरील बटणावर क्लिक करून नवीन Delivery Boy जोडा (किंवा डिफॉल्ट लॉगिन पिन `1234`).
                  </div>
                );
              }
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                        <th className="p-3">डिलिव्हरी बॉय नाव</th>
                        <th className="p-3">लॉगिन मोबाईल नंबर</th>
                        <th className="p-3">पासवर्ड / पिन</th>
                        <th className="p-3">बदला</th>
                      </tr>
                    </thead>
                    <tbody>
                      {riders.map(([key, rider]) => (
                        <tr key={key} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-900">{rider.name || 'डिलिव्हरी पार्टनर'}</td>
                          <td className="p-3 font-mono font-bold text-slate-800">{rider.phone}</td>
                          <td className="p-3 font-mono font-bold text-indigo-700">{rider.pin}</td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => {
                                setCredError('');
                                setCredModal({
                                  oldKey: key,
                                  role: 'delivery',
                                  messId: null,
                                  title: `Delivery Boy बदला: ${rider.name || rider.phone}`,
                                  name: rider.name || '',
                                  phone: rider.phone || '',
                                  pin: rider.pin || '1234'
                                });
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> नंबर / पासवर्ड बदला
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Credential Edit Modal */}
      {credModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCredError('');
              const cleanPhone = (credModal.phone || '').replace(/\D/g, '').slice(-10);
              if (cleanPhone.length !== 10) {
                setCredError('कृपया वैध १०-अंकी मोबाईल नंबर टाका.');
                return;
              }
              if (!credModal.pin || credModal.pin.trim().length < 4) {
                setCredError('पासवर्ड / पिन किमान ४ अंकांचा असावा.');
                return;
              }
              if (onUpdateCredentials) {
                await onUpdateCredentials({
                  oldKey: credModal.oldKey,
                  role: credModal.role,
                  messId: credModal.messId,
                  name: credModal.name,
                  phone: cleanPhone,
                  pin: credModal.pin.trim()
                });
              }
              setCredSavedMsg(`✅ ${credModal.title} — मोबाईल नंबर (${cleanPhone}) व पासवर्ड अपडेट झाला!`);
              setCredModal(null);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-3 text-xs"
          >
            <h3 className="text-base font-black text-slate-900">🔐 {credModal.title}</h3>
            <div>
              <label className="block font-bold text-slate-700 mb-1">नाव:</label>
              <input
                type="text"
                required
                value={credModal.name}
                onChange={(e) => setCredModal({ ...credModal, name: e.target.value })}
                placeholder="नाव टाका"
                className="w-full p-2.5 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">नवीन मोबाईल नंबर (10 अंक):</label>
              <input
                type="tel"
                maxLength={10}
                required
                value={credModal.phone}
                onChange={(e) => setCredModal({ ...credModal, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="9876543210"
                className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">नवीन पासवर्ड / पिन (किमान ४ अंक):</label>
              <input
                type="text"
                required
                minLength={4}
                value={credModal.pin}
                onChange={(e) => setCredModal({ ...credModal, pin: e.target.value })}
                placeholder="उदा. 4321"
                className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold"
              />
            </div>
            {credError && <div className="text-rose-600 font-bold">{credError}</div>}
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-md"
              >
                सेव्ह करा ✅
              </button>
              <button
                type="button"
                onClick={() => setCredModal(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
              >
                रद्द करा
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Add / Edit Shop + Photo + Full Menu Modal */}
      <AdminShopEditorModal
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        initialShop={editingShop}
        onSave={(savedShop, isEditing) => {
          onSaveShop && onSaveShop(savedShop, isEditing);
        }}
      />
    </div>
  );
}

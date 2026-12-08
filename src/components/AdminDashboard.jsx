import React from 'react';
import {
  IndianRupee,
  Truck,
  Percent,
  Store,
  Ticket,
  TrendingUp,
  CheckCircle2
} from 'lucide-react';

export default function AdminDashboard({ messes, orders, subscriptions }) {
  // Helper to get categoryType for an order's mess/shop
  const getShopForOrder = (messId) => messes.find((m) => m.id === messId);

  // Calculate per-order commission breakdown
  const orderRows = orders.map((order) => {
    const shop = getShopForOrder(order.messId);
    const categoryType = shop?.categoryType || 'mess';
    const isMess = categoryType === 'mess';

    // Rule 1: +₹5 Delivery Fee
    const deliveryEarnings = order.deliveryFee || 0;

    // Rule 2: 10% Commission on Cake, Biryani, and Snacks (0% on regular Mess Thali)
    const itemCommission = !isMess ? Math.round((order.basePrice || 0) * 0.10) : 0;

    const totalAdminFromOrder = deliveryEarnings + itemCommission;
    const ownerNetPayout = (order.totalAmount || 0) - totalAdminFromOrder;

    return {
      ...order,
      categoryType,
      deliveryEarnings,
      itemCommission,
      totalAdminFromOrder,
      ownerNetPayout
    };
  });

  // Totals for the 4 revenue streams
  const totalDeliveryEarnings = orderRows.reduce((s, o) => s + o.deliveryEarnings, 0);
  const totalItemCommission = orderRows.reduce((s, o) => s + o.itemCommission, 0);
  const listingPlanRevenue = messes.length * 299; // Rule 3: ₹299/month per Mess/Shop
  const referralBonusRevenue = subscriptions.length * 100; // Rule 4: ₹100 per Monthly Pass

  const grandTotalRevenue =
    totalDeliveryEarnings +
    totalItemCommission +
    listingPlanRevenue +
    referralBonusRevenue;

  return (
    <div className="space-y-6">
      {/* Admin Hero Summary */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-orange-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            Platform Admin • तुमची कमाई डॅशबोर्ड
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            एकूण प्लॅटफॉर्म कमाई (Total Commission)
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Delivery Fee (+₹5) + 10% Cake/Biryani/Snacks + ₹299 Listing + ₹100 Pass Referral
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-6 py-4 text-right min-w-[200px]">
          <div className="text-xs text-amber-300 font-bold uppercase tracking-wider">एकूण उत्पन्न (Grand Total)</div>
          <div className="text-3xl sm:text-4xl font-black text-white flex items-center justify-end gap-1 mt-1">
            <IndianRupee className="w-7 h-7 text-emerald-400" />
            {grandTotalRevenue}
          </div>
          <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
            {orders.length} ऑर्डर्स • {messes.length} दुकाने • {subscriptions.length} पास
          </div>
        </div>
      </div>

      {/* 4 Commission Streams Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>१. Room Delivery Fee (+₹5)</span>
            <Truck className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{totalDeliveryEarnings}</div>
          <div className="text-[11px] text-orange-600 font-semibold">
            {orderRows.filter((o) => o.deliveryEarnings > 0).length} डिलिव्हरी ऑर्डर्स × ₹5
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>२. 10% कमिशन (केक/बिर्याणी/स्नॅक्स)</span>
            <Percent className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{totalItemCommission}</div>
          <div className="text-[11px] text-purple-600 font-semibold">
            {orderRows.filter((o) => o.itemCommission > 0).length} नॉन-मेस ऑर्डर्सवरून १०%
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>३. Monthly Listing Plan (₹299)</span>
            <Store className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{listingPlanRevenue}</div>
          <div className="text-[11px] text-blue-600 font-semibold">
            {messes.length} मेस/दुकाने × ₹299 / महिना
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>४. मासिक पास Referral Bonus</span>
            <Ticket className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">₹{referralBonusRevenue}</div>
          <div className="text-[11px] text-emerald-600 font-semibold">
            {subscriptions.length} सक्रिय पास × ₹100 बोनस
          </div>
        </div>
      </div>

      {/* Per-Order Commission Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">प्रत्येक ऑर्डरचा कमिशन हिशोब (Order Commission Ledger)</h2>
            <p className="text-xs text-slate-500">तुमची कमाई आणि मेस मालकाचा निव्वळ हिस्सा (Net Payout)</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="p-3">ऑर्डर / टोकन</th>
                <th className="p-3">मेस / दुकान</th>
                <th className="p-3">प्रकार</th>
                <th className="p-3">एकूण बिल</th>
                <th className="p-3">Delivery (+₹5)</th>
                <th className="p-3">10% कमिशन</th>
                <th className="p-3 text-emerald-700">तुमची कमाई</th>
                <th className="p-3">मालकाला देय</th>
              </tr>
            </thead>
            <tbody>
              {orderRows.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">
                    {row.tokenNumber}
                    <div className="text-[10px] text-slate-400 font-normal">{row.id}</div>
                  </td>
                  <td className="p-3 font-semibold text-slate-700 max-w-[180px] truncate">{row.messName}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      row.categoryType === 'mess'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-purple-100 text-purple-700'
                    }`}>
                      {row.categoryType}
                    </span>
                  </td>
                  <td className="p-3 font-bold text-slate-900">₹{row.totalAmount}</td>
                  <td className="p-3 text-orange-600 font-semibold">₹{row.deliveryEarnings}</td>
                  <td className="p-3 text-purple-600 font-semibold">
                    {row.itemCommission > 0 ? `₹${row.itemCommission} (10%)` : '₹0 (Mess)'}
                  </td>
                  <td className="p-3 font-black text-emerald-700">₹{row.totalAdminFromOrder}</td>
                  <td className="p-3 font-bold text-slate-700">₹{row.ownerNetPayout}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mess Monthly Listing Status */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-800">₹299 Monthly Listing Plan स्थिती ({messes.length} दुकाने)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {messes.map((m) => (
            <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div className="min-w-0 pr-2">
                <div className="font-bold text-slate-800 truncate">{m.name}</div>
                <div className="text-[11px] text-slate-500">{m.ownerName}</div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                <CheckCircle2 className="w-3 h-3" /> ₹299/mo
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

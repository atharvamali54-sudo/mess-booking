import React, { useState } from 'react';
import { X, Store, CheckCircle2, MapPin, Phone, User, Utensils } from 'lucide-react';

const DEFAULT_IMAGES = {
  mess: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
  snacks: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80',
  cake: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80'
};

export default function RegisterMessModal({ isOpen, onClose, onRegisterMess }) {
  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    ownerPhone: '',
    ownerPin: '',
    categoryType: 'mess', // 'mess', 'snacks', 'biryani', 'cake'
    pureVeg: true,
    isHomeStyle: false,
    location: '',
    dailyMealPrice: 80,
    monthlyPrice: 2600,
    sabji1: 'पनीर मसाला / मटकी उसळ',
    sabji2: 'दाल तडका',
    roti: '३ चपाती / भाकरी',
    rice: 'जिरा राईस',
    menuItemName: 'स्पेशल डिश',
    menuItemPrice: 50
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const newId = `${form.categoryType}-${Date.now()}`;
    const isMess = form.categoryType === 'mess';

    const categories = [];
    if (form.pureVeg) categories.push('veg');
    else categories.push('nonveg');
    if (form.isHomeStyle) categories.push('homestyle');
    if (!isMess) categories.push(form.categoryType);

    const newMess = {
      id: newId,
      name: form.name.trim(),
      ownerName: form.ownerName.trim(),
      ownerPhone: `+91 ${form.ownerPhone.replace(/\D/g, '').slice(-10)}`,
      ownerPin: form.ownerPin.trim() || '1234',
      type:
        form.categoryType === 'mess'
          ? form.pureVeg ? 'Pure Veg Mess' : 'Veg & Non-Veg Mess'
          : form.categoryType === 'snacks'
          ? 'Snacks Corner'
          : form.categoryType === 'biryani'
          ? 'Biryani Special'
          : 'Cakes & Bakery',
      categoryType: form.categoryType,
      pureVeg: form.pureVeg,
      isHomeStyle: form.isHomeStyle,
      categories,
      hasBiryani: form.categoryType === 'biryani',
      hasSnacks: form.categoryType === 'snacks',
      hasCake: form.categoryType === 'cake',
      rating: 5.0,
      reviewsCount: 1,
      reviewsList: [],
      location: form.location.trim(),
      distance: '0.5 km',
      image: DEFAULT_IMAGES[form.categoryType] || DEFAULT_IMAGES.mess,
      deliveryExtraCharge: 5,
      features: [
        form.pureVeg ? '१००% शुद्ध शाकाहारी' : 'Veg & Non-Veg',
        'नवीन रजिस्टर्ड',
        'Fast Pickup & Delivery'
      ],
      subscribersCount: 0,
      ...(isMess
        ? {
            monthlyPrice: Number(form.monthlyPrice) || 2600,
            dailyMealPrice: Number(form.dailyMealPrice) || 80,
            todayLunch: {
              sabji1: form.sabji1,
              sabji2: form.sabji2,
              roti: form.roti,
              rice: form.rice,
              available: true,
              time: '12:00 PM - 03:00 PM'
            },
            todayDinner: {
              sabji1: form.sabji1,
              sabji2: 'दाल खिचडी / भाजी',
              roti: form.roti,
              rice: form.rice,
              available: true,
              time: '07:30 PM - 10:30 PM'
            }
          }
        : {
            menuItems: [
              {
                id: `item-${Date.now()}`,
                name: form.menuItemName.trim() || 'स्पेशल आयटम',
                price: Number(form.menuItemPrice) || 50,
                image:
                  form.categoryType === 'snacks'
                    ? '🍔'
                    : form.categoryType === 'biryani'
                    ? '🍲'
                    : '🎂'
              }
            ]
          })
    };

    onRegisterMess(newMess);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">नवीन मेस / दुकान नोंदवा</h2>
              <p className="text-xs text-slate-500">तुमची मेस, स्नॅक्स, बिर्याणी किंवा केक शॉप जोडा</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">प्रकार निवडा (Category):</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'mess', label: '🍱 मेस (Mess)' },
                { id: 'snacks', label: '☕ स्नॅक्स' },
                { id: 'biryani', label: '🍲 बिर्याणी' },
                { id: 'cake', label: '🎂 केक शॉप' }
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setForm({ ...form, categoryType: cat.id })}
                  className={`py-2 px-2 rounded-xl border font-bold transition ${
                    form.categoryType === cat.id
                      ? 'border-orange-600 bg-orange-50 text-orange-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">मेस / दुकानाचे नाव:</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="उदा. श्री स्वामी समर्थ मेस"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-slate-700 mb-1">मालकाचे नाव:</label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                <input
                  type="text"
                  required
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder="उदा. राजेश पाटील"
                  className="w-full p-2.5 pl-8 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">मोबाईल नंबर:</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={form.ownerPhone}
                  onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                  placeholder="9876543210"
                  className="w-full p-2.5 pl-8 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">मालक लॉगिन पिन / पासवर्ड (किमान ४ अंक):</label>
            <input
              type="password"
              required
              minLength={4}
              value={form.ownerPin}
              onChange={(e) => setForm({ ...form, ownerPin: e.target.value })}
              placeholder="उदा. 1234 (हा पिन लॉगिनसाठी लागेल)"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">पत्ता / लोकेशन:</label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-orange-500 absolute left-2.5 top-3" />
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="उदा. कॉलेज रोड, बस स्टँड जवळ"
                className="w-full p-2.5 pl-8 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>

          {/* Pure Veg / Gharghuti toggles */}
          <div className="flex flex-wrap gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pureVeg}
                onChange={(e) => setForm({ ...form, pureVeg: e.target.checked })}
                className="accent-emerald-600 w-4 h-4"
              />
              🌱 शुद्ध शाकाहारी (Pure Veg)
            </label>
            {form.categoryType === 'mess' && (
              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isHomeStyle}
                  onChange={(e) => setForm({ ...form, isHomeStyle: e.target.checked })}
                  className="accent-amber-600 w-4 h-4"
                />
                🏡 शुद्ध घरगुती (Home Style)
              </label>
            )}
          </div>

          {form.categoryType === 'mess' ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">रोजची थाळी दर (₹):</label>
                  <input
                    type="number"
                    required
                    value={form.dailyMealPrice}
                    onChange={(e) => setForm({ ...form, dailyMealPrice: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">मासिक पास दर (₹):</label>
                  <input
                    type="number"
                    required
                    value={form.monthlyPrice}
                    onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">आजची भाजी १:</label>
                  <input
                    type="text"
                    value={form.sabji1}
                    onChange={(e) => setForm({ ...form, sabji1: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">आजची भाजी २:</label>
                  <input
                    type="text"
                    value={form.sabji2}
                    onChange={(e) => setForm({ ...form, sabji2: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 bg-orange-50/60 p-3 rounded-xl border border-orange-200">
              <div>
                <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Utensils className="w-3.5 h-3.5 text-orange-600" /> पहिला मेनू पदार्थ:
                </label>
                <input
                  type="text"
                  required
                  value={form.menuItemName}
                  onChange={(e) => setForm({ ...form, menuItemName: e.target.value })}
                  placeholder="उदा. स्पेशल वडापाव / बिर्याणी"
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">किंमत (₹):</label>
                <input
                  type="number"
                  required
                  value={form.menuItemPrice}
                  onChange={(e) => setForm({ ...form, menuItemPrice: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-300 bg-white"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            मेस / दुकान रजिस्टर करा आणि डॅशबोर्ड उघडा
          </button>
        </form>
      </div>
    </div>
  );
}

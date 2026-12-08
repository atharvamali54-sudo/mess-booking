import React, { useState, useEffect } from 'react';
import {
  X,
  Store,
  Image as ImageIcon,
  Plus,
  Trash2,
  Save,
  Utensils,
  MapPin,
  Phone,
  User,
  Upload
} from 'lucide-react';
import { compressImageFile } from '../services/imageUpload';

const PRESET_IMAGES = {
  mess: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
  snacks: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80',
  cake: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80',
  hotel: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&auto=format&fit=crop&q=80'
};

export default function AdminShopEditorModal({ isOpen, onClose, initialShop, onSave }) {
  const isEditing = Boolean(initialShop);

  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    ownerPhone: '',
    categoryType: 'snacks',
    pureVeg: true,
    isHomeStyle: false,
    location: '',
    distance: '0.5 km',
    image: PRESET_IMAGES.snacks,
    dailyMealPrice: 80,
    monthlyPrice: 2600,
    sabji1: 'पनीर मसाला',
    sabji2: 'दाल तडका',
    roti: '३ चपाती / भाकरी',
    rice: 'जिरा राईस',
    ownerPin: '1234',
    listingPaid: true
  });

  const [menuItems, setMenuItems] = useState([]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemEmoji, setNewItemEmoji] = useState('🍽️');

  useEffect(() => {
    if (!isOpen) return;
    if (initialShop) {
      setForm({
        name: initialShop.name || '',
        ownerName: initialShop.ownerName || '',
        ownerPhone: initialShop.ownerPhone || '',
        ownerPin: initialShop.ownerPin || '1234',
        categoryType: initialShop.categoryType || 'mess',
        pureVeg: Boolean(initialShop.pureVeg),
        isHomeStyle: Boolean(initialShop.isHomeStyle),
        location: initialShop.location || '',
        distance: initialShop.distance || '0.5 km',
        image: initialShop.image || PRESET_IMAGES.mess,
        dailyMealPrice: initialShop.dailyMealPrice || 80,
        monthlyPrice: initialShop.monthlyPrice || 2600,
        sabji1: initialShop.todayLunch?.sabji1 || '',
        sabji2: initialShop.todayLunch?.sabji2 || '',
        roti: initialShop.todayLunch?.roti || '',
        rice: initialShop.todayLunch?.rice || '',
        listingPaid: initialShop.listingPaid ?? true
      });
      setMenuItems(initialShop.menuItems ? [...initialShop.menuItems] : []);
    } else {
      setForm({
        name: '',
        ownerName: '',
        ownerPhone: '',
        categoryType: 'snacks',
        pureVeg: true,
        isHomeStyle: false,
        location: '',
        distance: '0.4 km',
        image: PRESET_IMAGES.hotel,
        dailyMealPrice: 80,
        monthlyPrice: 2600,
        sabji1: 'पनीर बटर मसाला',
        sabji2: 'दाल फ्राय',
        roti: '३ चपाती / रोटी',
        rice: 'जिरा राईस',
        listingPaid: false
      });
      setMenuItems([
        { id: `item-${Date.now()}-1`, name: 'स्पेशल कोल्ड कॉफी', price: 45, image: '☕' },
        { id: `item-${Date.now()}-2`, name: 'पनीर टिक्का सँडविच', price: 70, image: '🥪' }
      ]);
    }
    setNewItemName('');
    setNewItemPrice('');
  }, [isOpen, initialShop]);

  if (!isOpen) return null;

  const handleAddMenuItem = () => {
    if (!newItemName.trim() || !newItemPrice) return;
    setMenuItems([
      ...menuItems,
      {
        id: `dish-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: newItemName.trim(),
        price: Number(newItemPrice),
        image: newItemEmoji || '🍽️'
      }
    ]);
    setNewItemName('');
    setNewItemPrice('');
  };

  const handleUpdateDish = (id, field, value) => {
    setMenuItems(
      menuItems.map((d) =>
        d.id === id ? { ...d, [field]: field === 'price' ? Number(value) : value } : d
      )
    );
  };

  const handleRemoveDish = (id) => {
    setMenuItems(menuItems.filter((d) => d.id !== id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const isMess = form.categoryType === 'mess';
    const categories = [];
    if (form.pureVeg) categories.push('veg');
    else categories.push('nonveg');
    if (form.isHomeStyle) categories.push('homestyle');
    if (!isMess) categories.push(form.categoryType);

    const savedShop = {
      ...(initialShop || {}),
      id: initialShop?.id || `${form.categoryType}-${Date.now()}`,
      name: form.name.trim(),
      ownerName: form.ownerName.trim(),
      ownerPhone: form.ownerPhone.trim(),
      categoryType: form.categoryType,
      type:
        form.categoryType === 'mess'
          ? form.pureVeg ? 'Pure Veg Mess' : 'Veg & Non-Veg Mess'
          : form.categoryType === 'snacks'
          ? 'Cafe & Snacks'
          : form.categoryType === 'biryani'
          ? 'Hotel & Biryani'
          : 'Cakes & Bakery',
      pureVeg: form.pureVeg,
      isHomeStyle: form.isHomeStyle,
      categories,
      hasBiryani: form.categoryType === 'biryani',
      hasSnacks: form.categoryType === 'snacks',
      hasCake: form.categoryType === 'cake',
      location: form.location.trim(),
      distance: form.distance.trim() || '0.5 km',
      image: form.image.trim() || PRESET_IMAGES[form.categoryType] || PRESET_IMAGES.mess,
      rating: initialShop?.rating || 4.8,
      reviewsCount: initialShop?.reviewsCount || 1,
      reviewsList: initialShop?.reviewsList || [],
      deliveryExtraCharge: initialShop?.deliveryExtraCharge || 5,
      features: initialShop?.features || [
        form.pureVeg ? '१००% Pure Veg' : 'Veg & Non-Veg',
        'Verified Partner',
        'Fast Pickup & Delivery'
      ],
      subscribersCount: initialShop?.subscribersCount || 0,
      ownerPin: form.ownerPin.trim() || '1234',
      listingPaid: form.listingPaid,
      menuItems,
      ...(isMess
        ? {
            dailyMealPrice: Number(form.dailyMealPrice) || 80,
            monthlyPrice: Number(form.monthlyPrice) || 2600,
            todayLunch: {
              ...(initialShop?.todayLunch || {}),
              sabji1: form.sabji1,
              sabji2: form.sabji2,
              roti: form.roti,
              rice: form.rice,
              available: true,
              time: initialShop?.todayLunch?.time || '12:00 PM - 03:00 PM'
            },
            todayDinner: initialShop?.todayDinner || {
              sabji1: form.sabji1,
              sabji2: form.sabji2,
              roti: form.roti,
              rice: form.rice,
              available: true,
              time: '07:30 PM - 10:30 PM'
            }
          }
        : {})
    };

    onSave(savedShop, isEditing);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                {isEditing ? 'मेस / रेस्टॉरंट फोटो व मेनू एडिट करा' : 'नवीन रेस्टॉरंट / कॅफे / मेस जोडा'}
              </h2>
              <p className="text-xs text-slate-500">फोटो बदला, पत्ता अपडेट करा आणि पूर्ण मेनू लिस्ट तयार करा</p>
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

        {/* Scrollable Form */}
        <form id="admin-shop-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1 text-xs">
          {/* Category */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">प्रकार (Category):</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'mess', label: '🍱 मेस (Mess)' },
                { id: 'snacks', label: '☕ कॅफे / स्नॅक्स' },
                { id: 'biryani', label: '🍲 हॉटेल / बिर्याणी' },
                { id: 'cake', label: '🎂 केक / बेकरी' }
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

          {/* Photo Gallery Upload + URL + Live Preview */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-bold text-slate-700 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-orange-600" /> दुकानाचा फोटो (गॅलरीतून अपलोड किंवा URL):
              </label>
              <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-[11px] flex items-center gap-1 shadow-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>गॅलरीतून फोटो निवडा</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const compressed = await compressImageFile(file, 640, 0.72);
                      setForm((prev) => ({ ...prev, image: compressed }));
                    } catch (err) {
                      alert(err?.message || 'फोटो अपलोड अयशस्वी.');
                    }
                  }}
                />
              </label>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <img
                src={form.image || PRESET_IMAGES.mess}
                alt="Preview"
                className="w-24 h-16 rounded-lg object-cover border border-slate-300 shrink-0 bg-white"
              />
              <div className="flex-1 w-full space-y-1.5">
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="किंवा फोटोची लिंक (https://...) टाका"
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white font-mono text-[11px]"
                />
                <div className="flex flex-wrap gap-1">
                  {Object.entries(PRESET_IMAGES).map(([key, url]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setForm({ ...form, image: url })}
                      className="px-2 py-0.5 rounded bg-white border border-slate-300 hover:bg-orange-50 text-[10px] font-bold capitalize"
                    >
                      Preset: {key}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">मेस / हॉटेल / कॅफे नाव:</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="उदा. हॉटेल राजवाडा / कॅफे कट्टा"
                className="w-full p-2.5 rounded-xl border border-slate-300"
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
                  placeholder="उदा. कॉलेज रोड, मेन चौक"
                  className="w-full p-2.5 pl-8 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">मालकाचे नाव:</label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                <input
                  type="text"
                  required
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  className="w-full p-2.5 pl-8 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">मालक मोबाईल नंबर (Login):</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                <input
                  type="text"
                  required
                  value={form.ownerPhone}
                  onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                  className="w-full p-2.5 pl-8 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                🔐 मालक लॉगिन पासवर्ड / पिन (Admin बदलू शकतो):
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={form.ownerPin}
                onChange={(e) => setForm({ ...form, ownerPin: e.target.value })}
                placeholder="किमान ४ अंकी पिन / पासवर्ड (उदा. 1234)"
                className="w-full p-2.5 rounded-xl border border-indigo-300 bg-indigo-50/40 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pureVeg}
                onChange={(e) => setForm({ ...form, pureVeg: e.target.checked })}
                className="accent-emerald-600 w-4 h-4"
              />
              🌱 Pure Veg
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isHomeStyle}
                onChange={(e) => setForm({ ...form, isHomeStyle: e.target.checked })}
                className="accent-amber-600 w-4 h-4"
              />
              🏡 शुद्ध घरगुती
            </label>
            <label className="flex items-center gap-2 font-bold text-emerald-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.listingPaid}
                onChange={(e) => setForm({ ...form, listingPaid: e.target.checked })}
                className="accent-emerald-600 w-4 h-4"
              />
              💰 ₹२९९ मासिक शुल्क जमा (Paid)
            </label>
          </div>

          {/* If Mess -> Thali & Pass Prices */}
          {form.categoryType === 'mess' && (
            <div className="grid grid-cols-2 gap-3 bg-orange-50/60 p-3 rounded-xl border border-orange-200">
              <div>
                <label className="block font-bold text-slate-700 mb-1">थाळी दर (₹):</label>
                <input
                  type="number"
                  value={form.dailyMealPrice}
                  onChange={(e) => setForm({ ...form, dailyMealPrice: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">मासिक पास (₹):</label>
                <input
                  type="number"
                  value={form.monthlyPrice}
                  onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                />
              </div>
            </div>
          )}

          {/* Unlimited Full Menu Builder (Shows in "See Full Menu" for Big Hotels, Cafes, Messes) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-slate-800 flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-orange-600" />
                संपूर्ण मेनू लिस्ट ({menuItems.length} पदार्थ — "See Full Menu" मध्ये दिसतील)
              </h3>
            </div>

            {/* Add New Dish Row */}
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <select
                value={newItemEmoji}
                onChange={(e) => setNewItemEmoji(e.target.value)}
                className="p-2 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {['🍽️', '🍔', '🍕', '☕', '🍛', '🍲', '🍗', '🎂', '🍰', '🥪', '🥤', '🥟'].map((em) => (
                  <option key={em} value={em}>{em}</option>
                ))}
              </select>
              <input
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="पदार्थाचे नाव (उदा. पनीर चिली / मसाला डोसा)"
                className="flex-1 p-2 rounded-lg border border-slate-300 bg-white"
              />
              <input
                type="number"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                placeholder="₹ दर"
                className="w-24 p-2 rounded-lg border border-slate-300 bg-white"
              />
              <button
                type="button"
                onClick={handleAddMenuItem}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-1 shrink-0"
              >
                <Plus className="w-4 h-4" /> जोडा
              </button>
            </div>

            {/* Existing Menu Items List */}
            {menuItems.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {menuItems.map((dish) => (
                  <div key={dish.id} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200">
                    <span className="text-base">{dish.image || '🍽️'}</span>
                    <input
                      type="text"
                      value={dish.name}
                      onChange={(e) => handleUpdateDish(dish.id, 'name', e.target.value)}
                      className="flex-1 p-1.5 rounded border border-slate-200 text-xs font-semibold"
                    />
                    <input
                      type="number"
                      value={dish.price}
                      onChange={(e) => handleUpdateDish(dish.id, 'price', e.target.value)}
                      className="w-20 p-1.5 rounded border border-slate-200 text-xs font-bold text-orange-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveDish(dish.id)}
                      className="p-1.5 rounded text-rose-500 hover:bg-rose-50"
                      title="काढून टाका"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="pt-3 border-t border-slate-100 flex gap-2 shrink-0">
          <button
            type="submit"
            form="admin-shop-form"
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {isEditing ? 'बदल सेव्ह करा (Save Changes)' : 'रेस्टॉरंट / मेस पब्लिश करा'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
          >
            रद्द
          </button>
        </div>
      </div>
    </div>
  );
}

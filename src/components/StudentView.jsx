import React, { useState } from 'react';
import { 
  Utensils, 
  MapPin, 
  Star, 
  Clock, 
  ShoppingBag, 
  Truck, 
  Store, 
  CheckCircle, 
  Calendar, 
  Phone, 
  Plus, 
  Minus, 
  AlertCircle,
  X,
  Sparkles,
  Eye,
  ChevronRight,
  BookOpen,
  Search,
  Heart,
  ShoppingCart,
  CreditCard,
  Banknote
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { initiateRazorpayPayment } from '../services/paymentService';
import MapLocationPicker from './MapLocationPicker';

const isDishNonVeg = (name = '') => {
  const n = name.toLowerCase();
  if (n.includes('वेज') || n.includes('veg ') || n.includes('पनीर') || n.includes('paneer')) {
    return n.includes('चिकन') || n.includes('chicken') || n.includes('मटण') || n.includes('mutton');
  }
  return (
    n.includes('चिकन') ||
    n.includes('chicken') ||
    n.includes('मटण') ||
    n.includes('mutton') ||
    n.includes('अंडा') ||
    n.includes('egg') ||
    n.includes('मासे') ||
    n.includes('fish') ||
    n.includes('non-veg') ||
    n.includes('nonveg')
  );
};

const getDishCategory = (name = '') => {
  const n = name.toLowerCase();
  if (
    n.includes('नान') ||
    n.includes('naan') ||
    n.includes('रोटी') ||
    n.includes('roti') ||
    n.includes('चपाती') ||
    n.includes('भाकरी') ||
    n.includes('पराठा')
  ) {
    return 'Roti';
  }
  if (n.includes('बिर्याणी') || n.includes('biryani') || n.includes('राईस') || n.includes('rice')) {
    return 'Biryani';
  }
  if (
    n.includes('चिली') ||
    n.includes('chilli') ||
    n.includes('मंचुरियन') ||
    n.includes('manchurian') ||
    n.includes('टिक्का') ||
    n.includes('tikka') ||
    n.includes('कबाब') ||
    n.includes('kabab') ||
    n.includes('क्रिस्पी') ||
    n.includes('crispy') ||
    n.includes('लॉलीपॉप') ||
    n.includes('lollipop') ||
    n.includes('६५') ||
    n.includes('65') ||
    n.includes('तंदूरी हाफ') ||
    n.includes('वडापाव') ||
    n.includes('समोसा') ||
    n.includes('पोहे')
  ) {
    return 'Starters';
  }
  return isDishNonVeg(name) ? 'Non-Veg' : 'Veg';
};

const VegNonVegBadge = ({ name }) => {
  const nonVeg = isDishNonVeg(name);
  return (
    <span
      title={nonVeg ? 'Non-Veg' : 'Pure Veg'}
      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border shrink-0 bg-white ${
        nonVeg ? 'border-rose-600' : 'border-emerald-600'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          nonVeg ? 'bg-rose-600' : 'bg-emerald-600'
        }`}
      />
    </span>
  );
};

export default function StudentView({
  messes,
  onPlaceOrder,
  subscriptions,
  onSkipMeal,
  onBuyMonthlyPass,
  onToggleAttendance,
  favourites = [],
  onToggleFavourite,
  cart = [],
  onAddToCart,
  onUpdateCartQty,
  onOpenCart,
  currentUser,
  isLoading = false,
  activeTab: controlledTab,
  onChangeTab
}) {
  const [selectedMess, setSelectedMess] = useState(null);
  const [filter, setFilter] = useState('all');
  const [priceMax, setPriceMax] = useState(null); // null, 50, 80, 120
  const [searchQuery, setSearchQuery] = useState('');
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderMess, setOrderMess] = useState(null);
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [menuMess, setMenuMess] = useState(null);
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategory, setMenuCategory] = useState('All');
  const [addedItemId, setAddedItemId] = useState(null);
  const [orderMode, setOrderMode] = useState('delivery'); // 'delivery' or 'pickup'
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [selectedItemName, setSelectedItemName] = useState('Full Lunch Thali');
  const [selectedItemPrice, setSelectedItemPrice] = useState(80);
  const [mealPreference, setMealPreference] = useState('३ चपाती + भात');
  const [deliverySlot, setDeliverySlot] = useState('दुपारी २:०० वाजता');
  const [paymentMethod, setPaymentMethod] = useState('razorpay'); // 'razorpay' or 'cash'
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Buy Monthly Mess Pass + Referral Code state
  const messOnlyList = messes.filter((m) => m.categoryType === 'mess');
  const [passMessId, setPassMessId] = useState(messOnlyList[0]?.id || 'mess-1');
  const [passPlanType, setPassPlanType] = useState('1time'); // '1time' (30 meals) or '2time' (60 meals)
  const [referralCode, setReferralCode] = useState('');
  const [passPayMethod, setPassPayMethod] = useState('razorpay');
  const [buyingPass, setBuyingPass] = useState(false);
  const [passSuccessMsg, setPassSuccessMsg] = useState('');
  const [studentDetails, setStudentDetails] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    buildingName: '',
    address: ''
  });
  const [coords, setCoords] = useState(null);
  const [internalTab, setInternalTab] = useState('browse'); // 'browse', 'pass'
  const activeTab = controlledTab || internalTab;
  const setActiveTab = (tab) => {
    setInternalTab(tab);
    onChangeTab?.(tab);
  };

  // Filtered messes / shops (with Search & Favourites)
  const filteredMesses = messes.filter(m => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const matchName = m.name?.toLowerCase().includes(q);
      const matchLoc = m.location?.toLowerCase().includes(q);
      const matchLunch =
        m.todayLunch?.sabji1?.toLowerCase().includes(q) ||
        m.todayLunch?.sabji2?.toLowerCase().includes(q);
      const matchMenu = m.menuItems?.some(d => d.name?.toLowerCase().includes(q));
      if (!matchName && !matchLoc && !matchLunch && !matchMenu) return false;
    }

    if (filter === 'favourites') return favourites.includes(m.id);
    if (filter === 'veg') return m.pureVeg || m.categories?.includes('veg');
    if (filter === 'nonveg') return !m.pureVeg || m.categories?.includes('nonveg');
    if (filter === 'snacks') return m.categoryType === 'snacks' || m.categories?.includes('snacks');
    if (filter === 'biryani') return m.categoryType === 'biryani' || m.categories?.includes('biryani');
    if (filter === 'cake') return m.categoryType === 'cake' || m.categories?.includes('cake');
    if (filter === 'under80') return (m.dailyMealPrice && m.dailyMealPrice <= 80) || m.categoryType === 'snacks';
    return true;
  });

  // Open order modal for a Mess Thali
  const handleOpenMessOrder = (mess, mealType = 'lunch') => {
    setOrderMess(mess);
    setSelectedItemName(mealType === 'lunch' ? 'दुपारची थाळी (Lunch)' : 'रात्रीची थाळी (Dinner)');
    setSelectedItemPrice(mess.dailyMealPrice);
    setOrderQuantity(1);
    setOrderModalOpen(true);
  };

  // Open order modal for a specific Menu Item (e.g. Vadapav, Idli, Biryani, Cake)
  const handleOpenItemOrder = (shop, item, mode = 'delivery') => {
    setOrderMess(shop);
    setSelectedItemName(item.name);
    setSelectedItemPrice(item.price);
    setOrderMode(mode);
    setOrderQuantity(1);
    setOrderModalOpen(true);
  };

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    if (!orderMess) return;

    setPaymentError('');
    const basePrice = selectedItemPrice * orderQuantity;
    const deliveryExtra = orderMode === 'delivery' ? (orderMess.deliveryExtraCharge || 5) : 0;
    const platformFee = paymentMethod === 'razorpay' ? 3.5 : 0;
    const totalAmount = basePrice + deliveryExtra + platformFee;
    const orderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    let paymentStatusText = 'Cash on Pickup / Delivery';
    let razorpayPaymentId = null;

    if (paymentMethod === 'razorpay') {
      setIsPaying(true);
      try {
        const res = await initiateRazorpayPayment({
          amountInRupees: totalAmount,
          receiptId: orderId,
          customerName: studentDetails.name,
          customerPhone: studentDetails.phone,
          description: `${orderMess.name}: ${selectedItemName} × ${orderQuantity}`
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
      messId: orderMess.id,
      messName: orderMess.name,
      mealType:
        orderMess.categoryType === 'mess'
          ? `${selectedItemName} • [${mealPreference}]`
          : selectedItemName,
      quantity: orderQuantity,
      mode: orderMode,
      basePrice: basePrice,
      deliveryFee: deliveryExtra,
      platformFee: platformFee,
      totalAmount: totalAmount,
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
    setOrderModalOpen(false);

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // ignore
    }
  };

  const cleanUserPhone = (currentUser?.phone || '').replace(/\D/g, '').slice(-10);
  const mySubs = subscriptions.filter(
    (s) => (s.studentPhone || '').replace(/\D/g, '').slice(-10) === cleanUserPhone
  );
  const currentSub = mySubs[0] || subscriptions[0] || null;
  const myReferralCode = currentUser?.referralCode || (cleanUserPhone ? `REF-${cleanUserPhone.slice(-4)}` : 'MESS100');

  const selectedPassMess = messOnlyList.find((m) => m.id === passMessId) || messOnlyList[0] || messes[0];
  const basePassPrice =
    passPlanType === '2time'
      ? Number(selectedPassMess?.monthlyPrice || 2600) + 1600
      : Number(selectedPassMess?.monthlyPrice || 2600);
  const hasValidReferral = referralCode.trim().length >= 4;
  const finalPassPrice = hasValidReferral ? Math.max(500, basePassPrice - 100) : basePassPrice;

  const handleBuyPass = async (e) => {
    e.preventDefault();
    if (!selectedPassMess || !onBuyMonthlyPass) return;
    setPassSuccessMsg('');
    setBuyingPass(true);

    let paymentStatusText = 'Cash at Mess';
    let razorpayPaymentId = null;

    if (passPayMethod === 'razorpay') {
      try {
        const res = await initiateRazorpayPayment({
          amountInRupees: finalPassPrice,
          receiptId: `PASS_${Date.now()}`,
          customerName: currentUser?.name || 'विद्यार्थी',
          customerPhone: cleanUserPhone || '9876543210',
          description: `${selectedPassMess.name} - Monthly Mess Pass`
        });
        paymentStatusText = `Paid Online (Razorpay: ${res.paymentId})`;
        razorpayPaymentId = res.paymentId;
      } catch (err) {
        setBuyingPass(false);
        alert(err?.message || 'पेमेंट रद्द केले.');
        return;
      }
    }

    const totalMeals = passPlanType === '2time' ? 60 : 30;
    const newSub = {
      id: `SUB-${Date.now()}`,
      studentName: currentUser?.name || 'विद्यार्थी',
      studentPhone: cleanUserPhone || '9876543210',
      messId: selectedPassMess.id,
      messName: selectedPassMess.name,
      plan: passPlanType === '2time' ? '२ वेळचा मासिक पास (60 Meals)' : '१ वेळचा मासिक पास (30 Meals)',
      totalMeals,
      usedMeals: 0,
      remainingMeals: totalMeals,
      skippedMeals: 0,
      amountPaid: finalPassPrice,
      referralCodeUsed: hasValidReferral ? referralCode.trim().toUpperCase() : '',
      referralBonus: hasValidReferral ? 100 : 0,
      paymentStatus: paymentStatusText,
      razorpayPaymentId,
      qrToken: `QR-${Math.floor(1000 + Math.random() * 9000)}-PASS`,
      purchasedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    };

    onBuyMonthlyPass(newSub);
    setBuyingPass(false);
    setReferralCode('');
    setPassSuccessMsg(
      `🎉 ${selectedPassMess.name} चा मासिक पास अ‍ॅक्टिव्ह झाला आहे! ${hasValidReferral ? '(₹100 Referral Bonus लागू!)' : ''}`
    );

    try {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* 3D Hero Banner for Students */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500 via-orange-600 to-rose-600 text-white p-6 sm:p-8 hero-3d-card flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md mb-3 border border-white/30">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            विद्यार्थी आणि बॅचलर्ससाठी खास
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-2 drop-shadow-sm">
            गरम जेवण, स्नॅक्स, बिर्याणी आणि केक्स एकाच ठिकाणी!
          </h1>
          <p className="text-orange-100 text-sm sm:text-base leading-relaxed mb-4">
            मेसची थाळी असो, कॅम्पस वडापाव किंवा अण्णांची इडली — थेट मेनूमधून निवडा आणि ऑर्डर करा!
            <span className="font-bold underline ml-1">Self-pickup फ्री, तर रूम डिलिव्हरीसाठी फक्त ₹५ एक्स्ट्रा!</span>
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={() => setActiveTab('browse')}
              className={`px-5 py-2.5 rounded-2xl font-extrabold text-sm pill-3d transition-all ${
                activeTab === 'browse' ? 'bg-white text-orange-700 scale-105' : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              🍱 सर्व ऑप्शन्स पहा (Explore All)
            </button>
            <button
              onClick={() => setActiveTab('pass')}
              className={`px-5 py-2.5 rounded-2xl font-extrabold text-sm pill-3d transition-all ${
                activeTab === 'pass' ? 'bg-white text-orange-700 scale-105' : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              🎟️ माझा मासिक मेस पास & QR
            </button>
          </div>
        </div>

        {/* 3D Floating Food Showcase */}
        <div className="hidden sm:grid grid-cols-2 gap-3 shrink-0 relative z-10">
          {[
            { emoji: '🍱', label: 'थाळी', delay: '0s' },
            { emoji: '🍔', label: 'स्नॅक्स', delay: '0.4s' },
            { emoji: '🍲', label: 'बिर्याणी', delay: '0.8s' },
            { emoji: '🎂', label: 'केक', delay: '1.2s' }
          ].map((tile) => (
            <div
              key={tile.label}
              style={{ animationDelay: tile.delay }}
              className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-md border border-white/35 flex flex-col items-center justify-center tile-3d-float"
            >
              <span className="text-3xl drop-shadow">{tile.emoji}</span>
              <span className="text-[11px] font-black text-white mt-0.5">{tile.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tab: Digital Mess Pass */}
      {activeTab === 'pass' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <span className="text-xs uppercase font-bold text-orange-600 tracking-wider">डिजिटल मेस कार्ड</span>
              <h2 className="text-xl font-bold text-slate-800">{currentSub?.plan}</h2>
              <p className="text-sm text-slate-500">{currentSub?.messName}</p>
            </div>
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-200">
              <CheckCircle className="w-4 h-4" /> सबस्क्रिप्शन सक्रिय (Active)
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-6">
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-5 rounded-xl border border-orange-200 text-center">
              <div className="text-3xl font-extrabold text-orange-600 mb-1">{currentSub?.remainingMeals}</div>
              <div className="text-xs text-slate-600 font-medium">शिल्लक जेवण (Meals Left)</div>
              <div className="text-xs text-slate-400 mt-1">एकूण: {currentSub?.totalMeals} पैकी {currentSub?.usedMeals} वापरले</div>
            </div>

            <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 text-center">
              <div className="text-3xl font-extrabold text-slate-700 mb-1">{currentSub?.skippedMeals}</div>
              <div className="text-xs text-slate-600 font-medium">Skip केलेले जेवण (Leaves)</div>
              <p className="text-xs text-emerald-600 font-medium mt-1">दिवस पुढे वाढवले आहेत ✅</p>
            </div>

            <div className="bg-slate-900 text-white p-5 rounded-xl flex flex-col items-center justify-center text-center">
              <div className="bg-white p-2 rounded-lg text-slate-900 mb-2">
                <div className="w-20 h-20 bg-slate-900 flex items-center justify-center text-white text-xs font-mono rounded">
                  [ QR CODE ]
                </div>
              </div>
              <div className="text-xs font-mono text-slate-300">{currentSub?.qrToken}</div>
              <div className="text-[11px] text-amber-400 mt-1">मेसवर हा QR कोड दाखवा</div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="text-xs text-slate-700">
                <span className="font-semibold text-slate-900">आज जेवायचे नाही किंवा गावी जात आहात का?</span>
                <p>जेवणाच्या २ तास आधी कळवल्यास तुमचा मेस पास वाया जात नाही!</p>
              </div>
            </div>
            <button 
              onClick={() => onSkipMeal(currentSub?.id)}
              className="w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
            >
              आजचे जेवण Skip करा (Leave Notice)
            </button>
          </div>

          {/* Tiffin Attendance Calendar (मासिक हजेरी कॅलेंडर) */}
          {currentSub && (
            <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-orange-600" />
                    मासिक टिफिन हजेरी कॅलेंडर (Tiffin Calendar)
                  </h3>
                  <p className="text-xs text-slate-500">
                    दिवसावर क्लिक करून ✅ जेवण घेतले किंवा ⏸️ सुट्टी (Skip) नोंदवा
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-emerald-700">✅ जेवण घेतले</span>
                  <span className="flex items-center gap-1 text-amber-700">⏸️ सुट्टी</span>
                  <span className="flex items-center gap-1 text-slate-500">⬜ बाकी</span>
                </div>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-10 gap-2">
                {Array.from({ length: 30 }, (_, idx) => {
                  const dayNum = idx + 1;
                  const log = currentSub.attendanceLog || {};
                  const todayDate = new Date().getDate();
                  const defaultStatus =
                    dayNum < todayDate
                      ? dayNum % 9 === 0
                        ? 'skipped'
                        : 'taken'
                      : 'pending';
                  const status = log[dayNum] || defaultStatus;

                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => {
                        if (!onToggleAttendance) return;
                        const next =
                          status === 'taken'
                            ? 'skipped'
                            : status === 'skipped'
                            ? 'pending'
                            : 'taken';
                        onToggleAttendance(currentSub.id, dayNum, next);
                      }}
                      className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 ${
                        status === 'taken'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : status === 'skipped'
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span className="text-[11px] font-black">{dayNum}</span>
                      <span className="text-xs">
                        {status === 'taken' ? '✅' : status === 'skipped' ? '⏸️' : '⬜'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Student's Own Referral Code + Buy New Monthly Pass Form */}
          <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Share Referral Code Box */}
            <div className="bg-gradient-to-br from-purple-600 to-indigo-700 text-white rounded-2xl p-5 space-y-3 shadow-md">
              <div className="text-xs font-bold uppercase tracking-wider text-purple-200">
                🎁 मित्रासोबत शेअर करा & कमवा
              </div>
              <h3 className="text-lg font-black">तुमचा Referral Code:</h3>
              <div className="bg-white/15 border border-white/30 rounded-xl px-4 py-3 font-mono font-black text-xl tracking-widest text-center select-all">
                {myReferralCode}
              </div>
              <p className="text-xs text-purple-100 leading-relaxed">
                तुमचा मित्र हा कोड वापरून नवीन मासिक मेस पास खरेदी करेल तेव्हा पासवर <strong>₹100 सूट</strong> मिळेल आणि Admin ला ₹100 Referral Bonus नोंदवला जाईल!
              </p>
            </div>

            {/* Buy New Monthly Mess Pass Form */}
            <form
              onSubmit={handleBuyPass}
              className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900">
                  🎟️ नवीन मासिक मेस पास खरेदी करा (Buy Monthly Pass)
                </h3>
                <span className="text-xs font-black px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                  अंतिम किंमत: ₹{finalPassPrice}
                </span>
              </div>

              {passSuccessMsg && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold p-3 rounded-xl">
                  {passSuccessMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">मेस निवडा:</label>
                  <select
                    value={passMessId}
                    onChange={(e) => setPassMessId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    {messOnlyList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (₹{m.monthlyPrice}/महिना)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">प्लॅन निवडा:</label>
                  <select
                    value={passPlanType}
                    onChange={(e) => setPassPlanType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    <option value="1time">१ वेळचा पास (30 Meals • ₹{selectedPassMess?.monthlyPrice || 2600})</option>
                    <option value="2time">२ वेळचा पास (60 Meals • ₹{Number(selectedPassMess?.monthlyPrice || 2600) + 1600})</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    मित्राचा Referral Code (₹100 सूट):
                  </label>
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="उदा. MESS100 किंवा REF-4321"
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-mono uppercase"
                  />
                  {hasValidReferral && (
                    <div className="text-[11px] font-bold text-emerald-700 mt-1">
                      ✅ Referral Code लागू झाला! ₹100 सूट मिळाली.
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">पेमेंट पद्धत:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPassPayMethod('razorpay')}
                      className={`py-2 px-2 rounded-xl border font-bold text-[11px] ${
                        passPayMethod === 'razorpay'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      💳 Razorpay
                    </button>
                    <button
                      type="button"
                      onClick={() => setPassPayMethod('cash')}
                      className={`py-2 px-2 rounded-xl border font-bold text-[11px] ${
                        passPayMethod === 'cash'
                          ? 'border-orange-600 bg-orange-50 text-orange-800'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      💵 मेसवर रोख
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={buyingPass}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-60 text-white font-black text-xs sm:text-sm shadow-md transition"
              >
                {buyingPass
                  ? 'प्रोसेस होत आहे...'
                  : `मासिक पास खरेदी करा (₹${finalPassPrice})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab: Browse Cards */}
      {activeTab === 'browse' && (
        <div className="space-y-4">
          {/* Instant Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="student-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="मेस किंवा पदार्थ शोधा... (उदा. वडापाव, इडली, बिर्याणी, अन्नपूर्णा, केक)"
              className="w-full pl-10 pr-10 py-3 rounded-xl bg-white border border-slate-200 shadow-xs text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Swiggy / Zomato Style 3D Category Circles + Price Range Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm sm:text-base font-black text-slate-900">
                🍽️ आज काय खायचं? (Categories)
              </span>
              <span className="text-xs font-bold text-orange-600">स्वाईप करा →</span>
            </div>

            <div className="flex items-center gap-4 overflow-x-auto pb-2">
              {[
                { id: 'all', icon: '🍱', label: 'सर्व' },
                { id: 'favourites', icon: '❤️', label: `आवडत्या (${favourites.length})` },
                { id: 'veg', icon: '🌱', label: 'Pure Veg' },
                { id: 'nonveg', icon: '🍗', label: 'Non-Veg' },
                { id: 'snacks', icon: '🍔', label: 'स्नॅक्स' },
                { id: 'biryani', icon: '🍲', label: 'बिर्याणी' },
                { id: 'cake', icon: '🎂', label: 'केक' },
                { id: 'under80', icon: '💰', label: '₹80 बजेट' }
              ].map((cat) => {
                const active = filter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setFilter(cat.id);
                      if (cat.id === 'under80') setPriceMax(80);
                    }}
                    className="flex flex-col items-center gap-2 shrink-0 group"
                  >
                    <div
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl pill-3d transition-all ${
                        active
                          ? 'bg-gradient-to-br from-orange-500 to-amber-500 text-white ring-4 ring-orange-200 scale-105'
                          : 'bg-slate-50 border border-slate-200 group-hover:bg-orange-50'
                      }`}
                    >
                      <span className={active ? 'float-3d-icon' : ''}>{cat.icon}</span>
                    </div>
                    <span
                      className={`text-xs sm:text-sm font-extrabold whitespace-nowrap ${
                        active ? 'text-orange-600' : 'text-slate-700'
                      }`}
                    >
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Dedicated Price Range Selector */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-bold text-slate-500">किंमत (Price):</span>
              {[
                { val: null, label: 'सर्व' },
                { val: 50, label: 'Under ₹50' },
                { val: 80, label: 'Under ₹80' },
                { val: 120, label: 'Under ₹120' }
              ].map((p) => (
                <button
                  key={String(p.val)}
                  type="button"
                  onClick={() => setPriceMax(p.val)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    priceMax === p.val
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Direct Items Under Selected Price Range (e.g. Under ₹80) */}
          {priceMax !== null && (() => {
            const itemsUnderPrice = [];
            messes.forEach((shop) => {
              if (shop.categoryType === 'mess' && shop.dailyMealPrice <= priceMax) {
                itemsUnderPrice.push({
                  key: `${shop.id}-thali`,
                  shop,
                  dish: {
                    id: `${shop.id}-thali`,
                    name: `${shop.name} - दुपारची थाळी`,
                    price: shop.dailyMealPrice,
                    image: '🍱'
                  },
                  isThali: true
                });
              }
              if (shop.menuItems && shop.menuItems.length > 0) {
                shop.menuItems.forEach((d) => {
                  if (d.price <= priceMax) {
                    itemsUnderPrice.push({
                      key: `${shop.id}-${d.id}`,
                      shop,
                      dish: d,
                      isThali: false
                    });
                  }
                });
              }
            });
            itemsUnderPrice.sort((a, b) => a.dish.price - b.dish.price);

            return (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-emerald-900">
                      🎯 ₹{priceMax} च्या आत मिळणारे सर्व पदार्थ व थाळ्या ({itemsUnderPrice.length})
                    </h3>
                    <p className="text-[11px] text-emerald-700">
                      या रेंजमध्ये काय मिळू शकते ते थेट पहा आणि लगेच ऑर्डर करा!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPriceMax(null)}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200"
                  >
                    रद्द करा
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {itemsUnderPrice.map(({ key, shop, dish, isThali }) => (
                    <div
                      key={key}
                      className="bg-white p-3 rounded-xl border border-emerald-200 flex items-center justify-between gap-2 shadow-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900 line-clamp-1">
                          {dish.image || '🍽️'} {dish.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{shop.name}</div>
                        <div className="text-sm font-black text-emerald-700 mt-0.5">₹{dish.price}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!isThali && onAddToCart && (
                          <button
                            type="button"
                            onClick={() => onAddToCart(shop, dish)}
                            className="px-2 py-1.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-800"
                          >
                            + Add
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            isThali
                              ? handleOpenMessOrder(shop, 'lunch')
                              : handleOpenItemOrder(shop, dish, 'delivery')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold shadow-xs"
                        >
                          Order
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Shimmer Skeleton Loading Cards OR Real Cards Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm p-4 space-y-3"
                >
                  <div className="h-40 rounded-xl skeleton-shimmer" />
                  <div className="h-5 w-3/4 rounded-lg skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded-lg skeleton-shimmer" />
                  <div className="space-y-2 pt-2">
                    <div className="h-10 rounded-xl skeleton-shimmer" />
                    <div className="h-10 rounded-xl skeleton-shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {filteredMesses.map(item => {
              const isMess = item.categoryType === 'mess';
              const isSnacks = item.categoryType === 'snacks';
              const isBiryani = item.categoryType === 'biryani';
              const isCake = item.categoryType === 'cake';

              return (
                <div 
                  key={item.id} 
                  className="bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 card-3d-pro flex flex-col justify-between"
                >
                  <div>
                    {/* Image Header (Crisp & Well-Proportioned Food Photo) */}
                    <div className="relative h-40 sm:h-52 overflow-hidden bg-slate-100">
                      <img 
                        src={item.image} 
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&auto=format&fit=crop&q=80';
                        }}
                        className="w-full h-full object-cover object-center transition-transform duration-300 hover:scale-105" 
                      />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold text-white shadow-md ${
                          item.pureVeg ? 'bg-emerald-600' : 'bg-rose-600'
                        }`}>
                          {item.pureVeg ? '🌱 Pure Veg' : '🍗 Non-Veg'}
                        </span>
                        {isSnacks && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white shadow-md">
                            ☕ स्नॅक्स शॉप
                          </span>
                        )}
                        {isBiryani && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-600 text-white shadow-md">
                            🍲 बिर्याणी
                          </span>
                        )}
                        {isCake && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-pink-600 text-white shadow-md">
                            🎂 केक शॉप
                          </span>
                        )}
                      </div>
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <div className="bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold text-slate-800 flex items-center gap-1 shadow-md">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {item.rating} ({item.reviewsCount})
                        </div>
                        {onToggleFavourite && (
                          <button
                            type="button"
                            onClick={() => onToggleFavourite(item.id)}
                            className={`p-1.5 rounded-full shadow-md backdrop-blur-sm transition ${
                              favourites.includes(item.id)
                                ? 'bg-rose-600 text-white'
                                : 'bg-white/95 text-slate-500 hover:text-rose-600'
                            }`}
                            title={favourites.includes(item.id) ? 'आवडत्या यादीतून काढा' : 'आवडत्या यादीत सेव्ह करा'}
                          >
                            <Heart className={`w-4 h-4 ${favourites.includes(item.id) ? 'fill-white' : ''}`} />
                          </button>
                        )}
                      </div>
                      <div className="absolute bottom-2 left-3 right-3 bg-black/60 backdrop-blur-sm text-white px-3 py-1.5 rounded-lg text-xs flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-orange-400" /> {item.location}
                        </span>
                        <span className="text-orange-300 font-medium">{item.distance}</span>
                      </div>
                    </div>

                    {/* Body Details */}
                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                          {item.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          मालक: {item.ownerName}
                        </p>
                      </div>

                      {/* 1. IF IT'S A MESS -> Show Today's Special Lunch Box & Pricing (थाळी दर + मासिक पास) */}
                      {isMess && item.todayLunch && (
                        <>
                          <div className="bg-orange-50/70 border border-orange-100 rounded-xl p-3 text-xs space-y-1">
                            <div className="flex items-center justify-between text-orange-800 font-bold mb-1">
                              <span className="flex items-center gap-1">
                                <Utensils className="w-3.5 h-3.5" /> आजचा दुपारचा मेनू:
                              </span>
                              <span className="text-[11px] text-slate-500 font-normal">{item.todayLunch.time}</span>
                            </div>
                            <p className="text-slate-700 font-medium">🍛 {item.todayLunch.sabji1}, {item.todayLunch.sabji2}</p>
                            <p className="text-slate-600">🫓 {item.todayLunch.roti} | 🍚 {item.todayLunch.rice}</p>
                            {item.todayLunch.sweet && (
                              <p className="text-amber-700 font-semibold">✨ स्वीट: {item.todayLunch.sweet}</p>
                            )}
                          </div>

                          {/* See Mess Menu Button */}
                          <button
                            onClick={() => {
                              setMenuMess(item);
                              setMenuModalOpen(true);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                            <span>मेसचा संपूर्ण मेनू पहा (See Menu)</span>
                            <ChevronRight className="w-3.5 h-3.5 text-amber-600 ml-auto" />
                          </button>

                          {/* Mess Pricing (थाळी दर + मासिक पास) */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <div>
                              <div className="text-xs text-slate-500">रोजची थाळी दर:</div>
                              <div className="text-lg font-black text-slate-800">
                                ₹{item.dailyMealPrice}
                                <span className="text-xs font-normal text-slate-500 ml-1">/ थाळी</span>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-slate-500">मासिक पास:</div>
                              <div className="text-sm font-bold text-orange-600">
                                ₹{item.monthlyPrice}
                                <span className="text-[11px] font-normal text-slate-500"> / महिना</span>
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      {/* 2. IF IT'S SNACKS, BIRYANI, OR CAKE -> SHOW DIRECT MENU ITEMS WITH PRICES & ORDER BUTTONS (NO THALI OR MONTHLY PASS!) */}
                      {!isMess && item.menuItems && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs font-extrabold text-slate-800 border-b border-slate-100 pb-1">
                            <span className="flex items-center gap-1">
                              <Utensils className="w-3.5 h-3.5 text-orange-500" /> 
                              {isSnacks ? 'दुकान मेनू (Snacks Menu):' : isBiryani ? 'बिर्याणी मेनू (Biryani Menu):' : 'केक मेनू (Cakes Menu):'}
                            </span>
                            <span className="text-[11px] text-slate-400 font-normal">थेट ऑर्डर करा</span>
                          </div>

                          {/* Menu Item Rows */}
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {item.menuItems.map(dish => {
                              const cartItem = cart.find(c => c.id === dish.id);
                              return (
                                <div 
                                  key={dish.id}
                                  className="bg-slate-50 hover:bg-orange-50/50 p-2 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2 transition"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <VegNonVegBadge name={dish.name} />
                                    <span className="text-base shrink-0">{dish.image}</span>
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-slate-800 line-clamp-1">{dish.name}</div>
                                      <div className="text-xs font-extrabold text-orange-600">₹{dish.price}</div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {onAddToCart && (
                                      cartItem ? (
                                        <div className="flex items-center gap-1 bg-slate-900 text-white rounded-lg px-1.5 py-0.5 text-[11px] font-bold">
                                          <button
                                            type="button"
                                            onClick={() => onUpdateCartQty(dish.id, cartItem.qty - 1)}
                                            className="px-1 hover:text-amber-400"
                                          >
                                            -
                                          </button>
                                          <span>{cartItem.qty}</span>
                                          <button
                                            type="button"
                                            onClick={() => onUpdateCartQty(dish.id, cartItem.qty + 1)}
                                            className="px-1 hover:text-amber-400"
                                          >
                                            +
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onAddToCart(item, dish);
                                            setAddedItemId(dish.id);
                                            setTimeout(() => setAddedItemId(null), 350);
                                          }}
                                          className={`px-2 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold hover:bg-slate-800 transition whitespace-nowrap ${
                                            addedItemId === dish.id ? 'cart-pop bg-emerald-600' : ''
                                          }`}
                                          title="कार्टमध्ये टाका"
                                        >
                                          {addedItemId === dish.id ? '✓ Added' : '+ Add'}
                                        </button>
                                      )
                                    )}
                                    <button
                                      onClick={() => handleOpenItemOrder(item, dish, 'delivery')}
                                      className="px-2 py-1 rounded-lg bg-orange-600 text-white text-[10px] font-bold hover:bg-orange-700 transition whitespace-nowrap shadow-xs"
                                      title="थेट ऑर्डर करा (+₹5)"
                                    >
                                      Order
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* "See Full Menu" Button for Snacks/Biryani/Cake */}
                          <button
                            onClick={() => {
                              setMenuMess(item);
                              setMenuModalOpen(true);
                            }}
                            className="w-full py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-slate-600" />
                            <span>सर्व मेनू लिस्ट पहा (See Full Menu)</span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-500 ml-auto" />
                          </button>
                        </div>
                      )}

                      {/* Quick highlights */}
                      <div className="flex flex-wrap gap-1 text-[11px] text-slate-600 pt-1">
                        {item.features.slice(0, 2).map((feat, idx) => (
                          <span key={idx} className="bg-slate-100 px-2 py-0.5 rounded-md">✓ {feat}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mess Bottom Action Buttons (Only for Mess Thali) */}
                  {isMess && (
                    <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setOrderMode('pickup');
                          handleOpenMessOrder(item, 'lunch');
                        }}
                        className="flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl border-2 border-orange-600 text-orange-600 hover:bg-orange-50 font-bold text-xs transition"
                      >
                        <Store className="w-3.5 h-3.5" />
                        Self-Pickup (₹{item.dailyMealPrice})
                      </button>

                      <button
                        onClick={() => {
                          setOrderMode('delivery');
                          handleOpenMessOrder(item, 'lunch');
                        }}
                        className="flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Order (+₹5)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* Order Booking Modal */}
      {orderModalOpen && orderMess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setOrderModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pb-3 border-b border-slate-100 pr-8 shrink-0">
              <span className="text-xs uppercase font-bold text-orange-600 tracking-wider">
                {orderMess.categoryType === 'mess' ? 'मेस थाळी बुकिंग' : 'ऑर्डर कन्फर्म करा'}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-800 line-clamp-1">{orderMess.name}</h2>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-orange-500 shrink-0" /> {orderMess.location}
              </p>
            </div>

            <form id="single-order-form" onSubmit={handleConfirmOrder} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {/* Selected Item Box */}
              <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-orange-800 font-semibold">निवडलेला पदार्थ:</div>
                  <div className="text-sm font-bold text-slate-900">{selectedItemName}</div>
                </div>
                <div className="text-base font-black text-orange-700">₹{selectedItemPrice}</div>
              </div>

              {/* Meal Customizer (Only for Mess Thalis) */}
              {orderMess.categoryType === 'mess' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    🫓 पोळी / भाकरी कस्टमायझर (Meal Customizer):
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      '३ चपाती + भात',
                      '४ चपाती (भात नको)',
                      '२ ज्वारी भाकरी + भात',
                      'फक्त भाजी + भात'
                    ].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setMealPreference(opt)}
                        className={`p-2 rounded-xl border text-[11px] font-bold transition text-left ${
                          mealPreference === opt
                            ? 'border-orange-600 bg-orange-50 text-orange-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {mealPreference === opt ? '✓ ' : ''}{opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Mode: Self-Pickup vs Order/Delivery */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">घेण्याची पद्धत (Delivery Mode):</label>
                <div className="grid grid-cols-2 gap-2">
                  <div
                    onClick={() => setOrderMode('pickup')}
                    className={`cursor-pointer p-3 rounded-xl border-2 transition ${
                      orderMode === 'pickup' 
                        ? 'border-orange-600 bg-orange-50/50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Store className={`w-4 h-4 ${orderMode === 'pickup' ? 'text-orange-600' : 'text-slate-500'}`} />
                      <span className="text-xs font-bold text-slate-800">Self-Pickup</span>
                    </div>
                    <p className="text-[11px] text-slate-500">स्वतः दुकानावर/मेसवर जाऊन घेणे</p>
                    <div className="mt-2 text-xs font-extrabold text-slate-700">
                      ₹{selectedItemPrice} <span className="text-[10px] font-normal text-emerald-600">(कोणतेही एक्स्ट्रा चार्ज नाही)</span>
                    </div>
                  </div>

                  <div
                    onClick={() => setOrderMode('delivery')}
                    className={`cursor-pointer p-3 rounded-xl border-2 transition ${
                      orderMode === 'delivery' 
                        ? 'border-orange-600 bg-orange-50/50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Truck className={`w-4 h-4 ${orderMode === 'delivery' ? 'text-orange-600' : 'text-slate-500'}`} />
                      <span className="text-xs font-bold text-slate-800">Room Delivery</span>
                    </div>
                    <p className="text-[11px] text-slate-500">रूम/हॉस्टेलवर थेट डिलिव्हरी</p>
                    <div className="mt-2 text-xs font-extrabold text-orange-600">
                      ₹{selectedItemPrice + (orderMess.deliveryExtraCharge || 5)} <span className="text-[10px] font-normal text-slate-500">(+₹५ डिलिव्हरी)</span>
                    </div>
                  </div>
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

              {/* Quantity Selector */}
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-700">संख्या (Quantity):</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOrderQuantity(Math.max(1, orderQuantity - 1))}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 font-bold"
                  >
                    -
                  </button>
                  <span className="text-base font-bold text-slate-900 w-6 text-center">{orderQuantity}</span>
                  <button
                    type="button"
                    onClick={() => setOrderQuantity(orderQuantity + 1)}
                    className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Delivery Address + Exact Location on Map */}
              {orderMode === 'delivery' && (
                <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">डिलिव्हरीचा पत्ता (Room / Floor):</label>
                    <input
                      type="text"
                      required
                      value={studentDetails.address}
                      onChange={(e) => setStudentDetails({ ...studentDetails, address: e.target.value })}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      placeholder="उदा. रूम नं. १०४, ओंकार हॉस्टेल"
                    />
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

              {/* Student Name & Phone */}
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
                    className={`p-2.5 rounded-xl border-2 text-left transition ${
                      paymentMethod === 'razorpay' ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <CreditCard className="w-4 h-4 text-emerald-600" /> Razorpay Online
                    </div>
                    <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">UPI / GPay / Card</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-2.5 rounded-xl border-2 text-left transition ${
                      paymentMethod === 'cash' ? 'border-orange-600 bg-orange-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Banknote className="w-4 h-4 text-orange-600" /> Cash on Receipt
                    </div>
                    <div className="text-[10px] text-slate-500 font-semibold mt-0.5">जेवण मिळाल्यावर रोख</div>
                  </button>
                </div>
              </div>

              {paymentError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl p-2.5 font-medium">
                  ⚠️ {paymentError}
                </div>
              )}

              {/* Price Calculation Summary */}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>पदार्थ किंमत ({orderQuantity} x ₹{selectedItemPrice}):</span>
                  <span>₹{selectedItemPrice * orderQuantity}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    {orderMode === 'delivery' ? 'डिलिव्हरी चार्ज:' : 'Self-Pickup सूट:'}
                  </span>
                  <span className={orderMode === 'delivery' ? 'text-orange-600 font-semibold' : 'text-emerald-600 font-semibold'}>
                    {orderMode === 'delivery' ? `+ ₹${orderMess.deliveryExtraCharge || 5}` : '₹0 (फ्री)'}
                  </span>
                </div>
                {paymentMethod === 'razorpay' && (
                  <div className="flex justify-between text-slate-600">
                    <span>प्लॅटफॉर्म फी (Online Payment):</span>
                    <span className="text-emerald-700 font-semibold">+ ₹3.50</span>
                  </div>
                )}
                <div className="border-t border-orange-200 pt-1.5 flex justify-between font-bold text-sm text-slate-900">
                  <span>एकूण देय रक्कम (Total):</span>
                  <span className="text-orange-700">
                    ₹{(selectedItemPrice * orderQuantity) + (orderMode === 'delivery' ? (orderMess.deliveryExtraCharge || 5) : 0) + (paymentMethod === 'razorpay' ? 3.5 : 0)}
                  </span>
                </div>
              </div>
            </form>

            {/* Sticky Submit Button Footer */}
            <div className="pt-3 border-t border-slate-100 shrink-0">
              <button
                type="submit"
                form="single-order-form"
                disabled={isPaying}
                className="w-full py-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                {isPaying
                  ? 'Razorpay उघडत आहे...'
                  : paymentMethod === 'razorpay'
                  ? `Razorpay ने पेमेंट करा (₹${(selectedItemPrice * orderQuantity) + (orderMode === 'delivery' ? (orderMess.deliveryExtraCharge || 5) : 0) + 3.5})`
                  : `ऑर्डर कन्फर्म करा (₹${(selectedItemPrice * orderQuantity) + (orderMode === 'delivery' ? (orderMess.deliveryExtraCharge || 5) : 0)})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* "See Menu" Modal */}
      {menuModalOpen && menuMess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative my-8 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs uppercase font-extrabold text-orange-600 tracking-wider">
                  {menuMess.categoryType === 'mess' ? '🍱 मेस मेनू कार्ड' : '🍽️ शॉप मेनू कार्ड'}
                </span>
                <h2 className="text-xl font-black text-slate-800 mt-0.5">{menuMess.name}</h2>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" /> {menuMess.location} ({menuMess.distance})
                </p>
              </div>
              <button 
                onClick={() => setMenuModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              {/* If Mess -> Show Lunch/Dinner details */}
              {menuMess.categoryType === 'mess' && menuMess.todayLunch && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-orange-600" /> दुपारचे जेवण (Lunch Thali)
                    </h3>
                    <span className="text-xs font-black text-orange-600">₹{menuMess.dailyMealPrice}</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-700 pt-1 border-t border-slate-200">
                    <div className="flex justify-between">
                      <span className="text-slate-500">भाजी १:</span>
                      <span className="font-semibold text-slate-800">{menuMess.todayLunch.sabji1}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">भाजी २:</span>
                      <span className="font-semibold text-slate-800">{menuMess.todayLunch.sabji2}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">पोळी/भाकरी:</span>
                      <span className="font-semibold text-slate-800">{menuMess.todayLunch.roti}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">राईस/भात:</span>
                      <span className="font-semibold text-slate-800">{menuMess.todayLunch.rice}</span>
                    </div>
                    {menuMess.todayLunch.sweet && (
                      <div className="flex justify-between text-amber-700 font-semibold bg-amber-50/80 p-1.5 rounded-md">
                        <span>गोड पदार्थ:</span>
                        <span>{menuMess.todayLunch.sweet}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Show Menu Items list for Big Hotels, Cafes, Snacks, Biryani, Cake (or Mess with extra items) */}
              {menuMess.menuItems && menuMess.menuItems.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase text-slate-700">
                      उपलब्ध पदार्थांची यादी व दर ({menuMess.menuItems.length}):
                    </h3>
                  </div>

                  {menuMess.menuItems.length > 4 && (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={menuSearch}
                          onChange={(e) => setMenuSearch(e.target.value)}
                          placeholder="मेनूमध्ये पदार्थ शोधा..."
                          className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      {/* Category Tabs (Starters, Veg, Non-Veg, Biryani, Roti) */}
                      {(() => {
                        const availableCats = ['All', 'Starters', 'Veg', 'Non-Veg', 'Biryani', 'Roti'].filter(
                          (c) => c === 'All' || menuMess.menuItems.some((d) => getDishCategory(d.name) === c)
                        );
                        if (availableCats.length <= 2) return null;
                        return (
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                            {availableCats.map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setMenuCategory(cat)}
                                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition ${
                                  menuCategory === cat
                                    ? 'bg-orange-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                              >
                                {cat === 'All' ? 'सर्व (All)' : cat}
                              </button>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2">
                    {menuMess.menuItems
                      .filter((d) => {
                        const matchSearch =
                          !menuSearch.trim() || d.name.toLowerCase().includes(menuSearch.trim().toLowerCase());
                        const matchCat = menuCategory === 'All' || getDishCategory(d.name) === menuCategory;
                        return matchSearch && matchCat;
                      })
                      .map(dish => (
                      <div key={dish.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <VegNonVegBadge name={dish.name} />
                          <span className="text-lg shrink-0">{dish.image || '🍽️'}</span>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-800 block truncate">{dish.name}</span>
                            <div className="text-xs font-black text-orange-600">₹{dish.price}</div>
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          {onAddToCart && (
                            <button
                              type="button"
                              onClick={() => onAddToCart(menuMess, dish)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition"
                            >
                              + Add
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setMenuModalOpen(false);
                              handleOpenItemOrder(menuMess, dish, 'pickup');
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-orange-600 text-orange-600 font-bold text-xs hover:bg-orange-50 transition"
                          >
                            Pickup
                          </button>
                          <button
                            onClick={() => {
                              setMenuModalOpen(false);
                              handleOpenItemOrder(menuMess, dish, 'delivery');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-orange-600 text-white font-bold text-xs hover:bg-orange-700 transition shadow-sm"
                          >
                            Order
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Customer Reviews Section */}
              {menuMess.reviewsList && menuMess.reviewsList.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ग्राहकांचे ताजे रिव्ह्यू ({menuMess.reviewsList.length}):
                  </h3>
                  <div className="space-y-1.5">
                    {menuMess.reviewsList.map((rev) => (
                      <div key={rev.id} className="bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 text-xs">
                        <div className="flex items-center justify-between font-bold text-slate-800">
                          <span>{rev.studentName}</span>
                          <span className="text-amber-700 flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {rev.rating}/5
                          </span>
                        </div>
                        {rev.comment && <p className="text-slate-600 mt-0.5">"{rev.comment}"</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-center">
              <button 
                onClick={() => setMenuModalOpen(false)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                बंद करा (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Cart Bar (positioned cleanly above larger Mobile Bottom Nav) */}
      {cart.length > 0 && onOpenCart && (
        <div className="fixed bottom-28 lg:bottom-5 left-3 right-3 z-40 max-w-xl mx-auto cart-pop">
          <button
            type="button"
            onClick={onOpenCart}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-2xl p-3.5 shadow-2xl border border-slate-700 flex items-center justify-between transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <div className="text-xs font-black">
                  {cart.reduce((s, i) => s + i.qty, 0)} पदार्थ कार्टमध्ये • ₹{cart.reduce((s, i) => s + i.price * i.qty, 0)}
                </div>
                <div className="text-[11px] text-slate-300 line-clamp-1">{cart[0]?.shop?.name}</div>
              </div>
            </div>
            <span className="bg-orange-600 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1">
              Checkout <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

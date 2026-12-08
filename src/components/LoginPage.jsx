import React, { useState } from 'react';
import {
  UtensilsCrossed,
  GraduationCap,
  ChefHat,
  Phone,
  User,
  Lock,
  ArrowRight,
  Sparkles,
  Store,
  ShieldCheck,
  PlusCircle,
  KeyRound,
  Briefcase,
  Truck
} from 'lucide-react';
import RegisterMessModal from './RegisterMessModal';
import {
  requestLoginOtpInDb,
  verifyLoginOtpInDb,
  registerAuthAccountInDb,
  verifyAuthAccountInDb
} from '../services/dbService';

export default function LoginPage({ messes, onLogin, onRegisterMess }) {
  const [selectedRole, setSelectedRole] = useState('student'); // 'student', 'owner', 'admin'
  const [authMode, setAuthMode] = useState('otp'); // 'otp' (Register / OTP Verify) or 'password'
  const [registerModalOpen, setRegisterModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpSentCode, setOtpSentCode] = useState('');
  const [selectedMessId, setSelectedMessId] = useState(messes[0]?.id || 'mess-1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async () => {
    setError('');
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setError('कृपया वैध १०-अंकी मोबाईल नंबर टाका.');
      return;
    }
    if (selectedRole === 'student' && !name.trim()) {
      setError('कृपया तुमचे नाव टाका.');
      return;
    }
    setLoading(true);
    const res = await requestLoginOtpInDb(cleanPhone, selectedRole);
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setOtpSentCode(res.otp);
    setOtpInput('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      setError('कृपया वैध १०-अंकी मोबाईल नंबर टाका.');
      return;
    }

    setLoading(true);
    try {
      if (selectedRole === 'student') {
        if (authMode === 'otp') {
          if (!name.trim()) {
            setError('कृपया तुमचे नाव टाका.');
            setLoading(false);
            return;
          }
          if (otpInput.trim().length !== 4) {
            setError('कृपया ४-अंकी मोबाईल OTP टाका.');
            setLoading(false);
            return;
          }
          const otpCheck = await verifyLoginOtpInDb(cleanPhone, 'student', otpInput);
          if (!otpCheck.ok) {
            setError(otpCheck.message);
            setLoading(false);
            return;
          }
          const pinToSave = password.trim().length >= 4 ? password.trim() : otpInput.trim();
          const acc = await registerAuthAccountInDb({
            role: 'student',
            phone: cleanPhone,
            pin: pinToSave,
            name: name.trim()
          });
          onLogin({
            role: 'student',
            name: acc.name,
            phone: acc.phone,
            referralCode: acc.referralCode,
            messId: null
          });
        } else {
          if (password.trim().length < 4) {
            setError('कृपया किमान ४ अंकी पासवर्ड / पिन टाका.');
            setLoading(false);
            return;
          }
          const check = await verifyAuthAccountInDb({
            role: 'student',
            phone: cleanPhone,
            pin: password.trim(),
            name
          });
          if (!check.ok) {
            setError(check.message);
            setLoading(false);
            return;
          }
          onLogin({
            role: 'student',
            name: check.account.name || name.trim() || 'विद्यार्थी',
            phone: check.account.phone,
            referralCode: check.account.referralCode || `REF-${cleanPhone.slice(-4)}`,
            messId: null
          });
        }
      } else if (selectedRole === 'owner') {
        if (password.trim().length < 4) {
          setError('कृपया किमान ४ अंकी मालक पिन / पासवर्ड टाका (उदा. 1234).');
          setLoading(false);
          return;
        }
        const ownerMess = messes.find((m) => m.id === selectedMessId);
        const check = await verifyAuthAccountInDb({
          role: 'owner',
          phone: cleanPhone,
          pin: password.trim(),
          messId: selectedMessId,
          fallbackMessOwnerPhone: ownerMess?.ownerPhone || '',
          fallbackMessOwnerName: ownerMess?.ownerName || 'मेस मालक'
        });
        if (!check.ok) {
          setError(check.message);
          setLoading(false);
          return;
        }
        onLogin({
          role: 'owner',
          name: ownerMess?.ownerName || check.account.name || 'मेस मालक',
          phone: cleanPhone,
          messId: selectedMessId
        });
      } else if (selectedRole === 'admin') {
        if (password.trim().length < 4) {
          setError('कृपया Admin पासवर्ड टाका.');
          setLoading(false);
          return;
        }
        const check = await verifyAuthAccountInDb({
          role: 'admin',
          phone: cleanPhone,
          pin: password.trim()
        });
        if (!check.ok) {
          setError(check.message);
          setLoading(false);
          return;
        }
        onLogin({
          role: 'admin',
          name: check.account.name || 'Admin',
          phone: check.account.phone,
          messId: null
        });
      } else if (selectedRole === 'delivery') {
        if (password.trim().length < 4) {
          setError('कृपया डिलिव्हरी पार्टनर पिन टाका (उदा. 1234).');
          setLoading(false);
          return;
        }
        const check = await verifyAuthAccountInDb({
          role: 'delivery',
          phone: cleanPhone,
          pin: password.trim(),
          name
        });
        if (!check.ok) {
          setError(check.message);
          setLoading(false);
          return;
        }
        onLogin({
          role: 'delivery',
          name: check.account.name || name.trim() || 'डिलिव्हरी पार्टनर',
          phone: cleanPhone,
          messId: null
        });
      }
    } catch {
      setError('Firebase डेटाबेसशी संपर्क करताना अडचण आली. पुन्हा प्रयत्न करा.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-slate-100 flex flex-col justify-center items-center p-4">
      <div className="max-w-4xl w-full bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Branding & Role Highlights */}
        <div className="bg-gradient-to-br from-orange-600 via-amber-600 to-red-600 text-white p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg">
                <UtensilsCrossed className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight">मेस बुकिंग</h1>
                <p className="text-xs text-orange-100 font-medium">Mess, Snacks, Biryani & Cakes</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                Firebase Cloud Database + OTP Verified Login
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                {selectedRole === 'student'
                  ? 'जवळची सर्वोत्कृष्ट मेस आणि स्नॅक्स शोधा!'
                  : selectedRole === 'owner'
                  ? 'तुमची मेस आणि ऑर्डर्स एका क्लिकवर मॅनेज करा!'
                  : 'Admin Master Control & कमाई डॅशबोर्ड'}
              </h2>
              <p className="text-sm text-orange-100 leading-relaxed">
                {selectedRole === 'student'
                  ? 'मोबाईल OTP व्हेरिफिकेशनने सुरक्षित लॉगिन करा, मासिक मेस पास खरेदी करा आणि मित्राच्या Referral Code ने ₹100 बोनस मिळवा.'
                  : selectedRole === 'owner'
                  ? 'नोंदणीकृत मालक मोबाईल व पासवर्डने लॉगिन करा, लाईव्ह ऑर्डर्स पहा आणि OTP ने डिलिव्हरी पूर्ण करा.'
                  : 'सर्व दुकानांचे ₹299 शुल्क, कमिशन व कस्टमर बुकिंग तपशील सुरक्षित डेटाबेसद्वारे पहा.'}
              </p>
            </div>
          </div>

          <div className="pt-8 space-y-2 text-xs text-orange-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Firebase RTDB द्वारे रिअल-टाइम पासवर्ड व OTP तपासणी</span>
            </div>
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-200 shrink-0" />
              <span>Razorpay UPI / Card + Cash on Receipt सपोर्ट</span>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div>
            <h2 className="text-xl font-black text-slate-900">लॉगिन / नोंदणी (Sign In)</h2>
            <p className="text-xs text-slate-500 mt-0.5">तुमचा रोल निवडा — डेटाबेस व्हेरिफिकेशनसह पुढे जा</p>
          </div>

          {/* 4 Role Cards Selector: Customer, Owner, Delivery Boy, Admin */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('student');
                setError('');
                setOtpSentCode('');
              }}
              className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                selectedRole === 'student'
                  ? 'border-orange-600 bg-orange-50/70 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <GraduationCap className={`w-5 h-5 mb-1 ${selectedRole === 'student' ? 'text-orange-600' : 'text-slate-400'}`} />
              <div className="text-[11px] font-extrabold text-slate-900">Customer</div>
              <div className="text-[10px] text-slate-500">ऑर्डर व पास</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedRole('owner');
                setError('');
              }}
              className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                selectedRole === 'owner'
                  ? 'border-orange-600 bg-orange-50/70 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <ChefHat className={`w-5 h-5 mb-1 ${selectedRole === 'owner' ? 'text-orange-600' : 'text-slate-400'}`} />
              <div className="text-[11px] font-extrabold text-slate-900">Mess Owner</div>
              <div className="text-[10px] text-slate-500">मेस मॅनेजर</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedRole('delivery');
                setError('');
              }}
              className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                selectedRole === 'delivery'
                  ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <Truck className={`w-5 h-5 mb-1 ${selectedRole === 'delivery' ? 'text-emerald-600' : 'text-slate-400'}`} />
              <div className="text-[11px] font-extrabold text-slate-900">Delivery Boy</div>
              <div className="text-[10px] text-slate-500">रूट व कमाई</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedRole('admin');
                setError('');
              }}
              className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                selectedRole === 'admin'
                  ? 'border-slate-900 bg-slate-100 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <Briefcase className={`w-5 h-5 mb-1 ${selectedRole === 'admin' ? 'text-slate-900' : 'text-slate-400'}`} />
              <div className="text-[11px] font-extrabold text-slate-900">Admin</div>
              <div className="text-[10px] text-slate-500">मास्टर पोर्टल</div>
            </button>
          </div>

          {/* Student Auth Mode Toggle: OTP vs Password */}
          {selectedRole === 'student' && (
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('otp');
                  setError('');
                }}
                className={`py-1.5 rounded-lg transition ${
                  authMode === 'otp' ? 'bg-white text-orange-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                📱 OTP व्हेरिफिकेशन
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError('');
                }}
                className={`py-1.5 rounded-lg transition ${
                  authMode === 'password' ? 'bg-white text-orange-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                🔐 पासवर्ड लॉगिन
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {selectedRole === 'student' && authMode === 'otp' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">तुमचे पूर्ण नाव:</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="उदा. अथर्व माळी"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            )}

            {selectedRole === 'owner' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">तुमची मेस / दुकान निवडा:</label>
                <select
                  value={selectedMessId}
                  onChange={(e) => setSelectedMessId(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-300 bg-slate-50 font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {messes.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {selectedRole === 'admin' ? 'Admin मोबाईल नंबर (10 अंक):' : 'मोबाईल नंबर (10 अंक):'}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                {selectedRole === 'student' && authMode === 'otp' && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0"
                  >
                    OTP पाठवा
                  </button>
                )}
              </div>
            </div>

            {selectedRole === 'student' && authMode === 'otp' && (
              <>
                {otpSentCode && (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-2.5 text-xs text-emerald-900 flex items-center justify-between">
                    <span>📩 Firebase SMS OTP पाठवला आहे:</span>
                    <span className="font-mono font-black text-sm tracking-widest bg-white px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      {otpSentCode}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">४-अंकी OTP टाका:</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="४-अंकी OTP"
                      className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </div>
              </>
            )}

            {(selectedRole !== 'student' || authMode === 'password' || otpSentCode) && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {selectedRole === 'admin'
                    ? 'Admin पासवर्ड:'
                    : selectedRole === 'owner'
                    ? 'मालक पिन / पासवर्ड:'
                    : authMode === 'otp'
                    ? 'नवीन पासवर्ड / पिन सेट करा (ऐच्छिक, ४+ अंक):'
                    : 'तुमचा पासवर्ड / पिन:'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      selectedRole === 'admin'
                        ? 'Admin पासवर्ड (उदा. admin2026)'
                        : 'किमान ४ अंक (उदा. 1234)'
                    }
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-2.5 font-medium">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2"
            >
              <span>
                {loading
                  ? 'तपासत आहे...'
                  : selectedRole === 'student'
                  ? 'Verify & Customer Login'
                  : selectedRole === 'owner'
                  ? 'Verify & Owner Dashboard'
                  : 'Verify & Admin Portal'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {selectedRole === 'owner' && onRegisterMess && (
              <button
                type="button"
                onClick={() => setRegisterModalOpen(true)}
                className="w-full py-2.5 rounded-xl border-2 border-dashed border-orange-400 bg-orange-50/70 hover:bg-orange-100 text-orange-800 font-bold text-xs transition flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4 text-orange-600" />
                <span>नवीन मेस / दुकान नोंदवा (Register New Mess)</span>
              </button>
            )}
          </form>
        </div>
      </div>

      <RegisterMessModal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        onRegisterMess={async (newMess) => {
          onRegisterMess(newMess);
          const cleanOwnerPhone = newMess.ownerPhone.replace(/\D/g, '').slice(-10);
          await registerAuthAccountInDb({
            role: 'owner',
            phone: cleanOwnerPhone,
            pin: newMess.ownerPin || '1234',
            name: newMess.ownerName,
            messId: newMess.id
          });
          onLogin({
            role: 'owner',
            name: newMess.ownerName,
            phone: cleanOwnerPhone,
            messId: newMess.id
          });
        }}
      />
    </div>
  );
}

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
  PlusCircle
} from 'lucide-react';
import RegisterMessModal from './RegisterMessModal';

export default function LoginPage({ messes, onLogin, onRegisterMess }) {
  const [selectedRole, setSelectedRole] = useState('student'); // 'student' or 'owner'
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [selectedMessId, setSelectedMessId] = useState(messes[0]?.id || 'mess-1');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('कृपया वैध १०-अंकी मोबाईल नंबर टाका.');
      return;
    }

    if (selectedRole === 'student' && !name.trim()) {
      setError('कृपया तुमचे नाव टाका.');
      return;
    }

    if (selectedRole === 'owner' && password.trim().length < 4) {
      setError('कृपया किमान ४ अंकी पासवर्ड / पिन टाका (उदा. 1234).');
      return;
    }

    const ownerMess = messes.find((m) => m.id === selectedMessId);

    onLogin({
      role: selectedRole,
      name: selectedRole === 'student' ? name.trim() : (ownerMess?.ownerName || 'मेस मालक'),
      phone: cleanPhone,
      messId: selectedRole === 'owner' ? selectedMessId : null
    });
  };

  const handleDemoLogin = (role) => {
    if (role === 'student') {
      onLogin({
        role: 'student',
        name: 'अथर्व माळी',
        phone: '9876543210',
        messId: null
      });
    } else {
      const firstMess = messes[0];
      onLogin({
        role: 'owner',
        name: firstMess?.ownerName || 'दत्तात्रय पाटील',
        phone: '9876543210',
        messId: firstMess?.id || 'mess-1'
      });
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
                घरगुती जेवण व झटपट ऑर्डरिंग
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                {selectedRole === 'student'
                  ? 'जवळची सर्वोत्कृष्ट मेस आणि स्नॅक्स शोधा!'
                  : 'तुमची मेस आणि ऑर्डर्स एका क्लिकवर मॅनेज करा!'}
              </h2>
              <p className="text-sm text-orange-100 leading-relaxed">
                {selectedRole === 'student'
                  ? 'Self-Pickup ₹80 आणि थेट रूम डिलिव्हरी फक्त +₹5 मध्ये. आवडत्या मेस सेव्ह करा आणि मासिक पास मॅनेज करा.'
                  : 'आजचा मेनू शेअर करा, लाईव्ह ऑर्डर्स व टोकन पहा, आणि Razorpay द्वारे थेट पेमेंट मिळवा.'}
              </p>
            </div>
          </div>

          <div className="pt-8 space-y-2 text-xs text-orange-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>100% Free In-App Masked Voice Call (नंबर सुरक्षित)</span>
            </div>
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-200 shrink-0" />
              <span>Razorpay UPI / Card + Cash on Receipt सपोर्ट</span>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-6 sm:p-8 flex flex-col justify-center space-y-5">
          <div>
            <h2 className="text-xl font-black text-slate-900">लॉगिन करा (Sign In)</h2>
            <p className="text-xs text-slate-500 mt-0.5">तुमचा रोल निवडा आणि पुढे जा</p>
          </div>

          {/* Role Cards Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('student');
                setError('');
              }}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                selectedRole === 'student'
                  ? 'border-orange-600 bg-orange-50/70 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <GraduationCap
                className={`w-6 h-6 mb-1.5 ${
                  selectedRole === 'student' ? 'text-orange-600' : 'text-slate-400'
                }`}
              />
              <div className="text-xs font-extrabold text-slate-900">Customer / Student</div>
              <div className="text-[11px] text-slate-500 mt-0.5">I'm looking for meals</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedRole('owner');
                setError('');
              }}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                selectedRole === 'owner'
                  ? 'border-orange-600 bg-orange-50/70 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <ChefHat
                className={`w-6 h-6 mb-1.5 ${
                  selectedRole === 'owner' ? 'text-orange-600' : 'text-slate-400'
                }`}
              />
              <div className="text-xs font-extrabold text-slate-900">Mess / Shop Owner</div>
              <div className="text-[11px] text-slate-500 mt-0.5">I run a mess</div>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {selectedRole === 'student' ? (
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
            ) : (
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
              <label className="block text-xs font-bold text-slate-700 mb-1">मोबाईल नंबर (10 अंक):</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {selectedRole === 'owner' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">मालक पिन / पासवर्ड:</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="किमान ४ अंक (उदा. 1234)"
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
              className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2"
            >
              <span>{selectedRole === 'student' ? 'Customer म्हणून पुढे जा' : 'Owner Dashboard उघडा'}</span>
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

          {/* 1-Click Quick Demo Buttons */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-[11px] text-center text-slate-400 font-semibold">
              किंवा झटपट डेमोसाठी क्लिक करा (1-Click Demo Login):
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('student')}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                🎓 Demo Customer
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('owner')}
                className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                👨‍🍳 Demo Owner
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                onLogin({
                  role: 'admin',
                  name: 'अथर्व माळी (Admin)',
                  phone: '9876543210',
                  messId: null
                })
              }
              className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 text-xs font-bold transition"
            >
              💼 Admin Commission Dashboard (तुमची कमाई पहा)
            </button>
          </div>
        </div>
      </div>

      <RegisterMessModal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        onRegisterMess={(newMess) => {
          onRegisterMess(newMess);
          onLogin({
            role: 'owner',
            name: newMess.ownerName,
            phone: newMess.ownerPhone.replace(/\D/g, '').slice(-10),
            messId: newMess.id
          });
        }}
      />
    </div>
  );
}

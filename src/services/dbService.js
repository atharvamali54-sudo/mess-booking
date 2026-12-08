import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set, get } from 'firebase/database';

// Same Firebase Realtime Database project used in atharvamali54-sudo/gharmita-in
const firebaseConfig = {
  apiKey: 'AIzaSyD7Y-2un6pfAY8rafRsAzMre-OvNBAkosU',
  authDomain: 'gharkam-6c879.firebaseapp.com',
  databaseURL: 'https://gharkam-6c879-default-rtdb.firebaseio.com',
  projectId: 'gharkam-6c879',
  storageBucket: 'gharkam-6c879.firebasestorage.app',
  messagingSenderId: '706729205935',
  appId: '1:706729205935:web:598569d60ad414765e345a'
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const database = getDatabase(app);

// Stored under `settings/messBooking/*` (allowed by gharmita-in database.rules.json)
export const DB_PATHS = {
  MESSES: 'settings/messBooking/messes',
  ORDERS: 'settings/messBooking/orders',
  SUBS: 'settings/messBooking/subscriptions',
  USER_PREFS: 'settings/messBooking/userPrefs',
  AUTH_ACCOUNTS: 'settings/messBooking/authAccounts',
  LOGIN_OTPS: 'settings/messBooking/loginOtps',
  TICKETS: 'settings/messBooking/tickets',
  PAYOUTS: 'settings/messBooking/payouts'
};

const normalizeArray = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  return Object.values(val).filter(Boolean);
};

// Firebase Realtime subscription (seeds fallbackData once if node is empty)
export const subscribeFirebaseCollection = (path, fallbackData, onData) => {
  const nodeRef = ref(database, path);
  const unsubscribe = onValue(
    nodeRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const list = normalizeArray(snapshot.val());
        onData(list);
      } else if (Array.isArray(fallbackData) && fallbackData.length > 0) {
        set(nodeRef, fallbackData).catch((err) =>
          console.error('[Firebase seed error]:', path, err)
        );
        onData(fallbackData);
      } else {
        onData([]);
      }
    },
    (err) => {
      console.error('[Firebase onValue error]:', path, err);
    }
  );
  return unsubscribe;
};

// Save array to Firebase Realtime Database
export const saveFirebaseCollection = async (path, dataArray) => {
  try {
    await set(ref(database, path), dataArray);
    return true;
  } catch (err) {
    console.error('[Firebase set error]:', path, err);
    return false;
  }
};

// Per-user preferences (favourites & celebratedOrderIds) stored in Firebase RTDB
export const subscribeUserPrefs = (phone, onData) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (!cleanPhone) {
    onData({ favourites: [], celebratedOrderIds: [] });
    return () => {};
  }
  const prefsRef = ref(database, `${DB_PATHS.USER_PREFS}/${cleanPhone}`);
  return onValue(prefsRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.val() || {};
      onData({
        favourites: normalizeArray(data.favourites),
        celebratedOrderIds: normalizeArray(data.celebratedOrderIds)
      });
    } else {
      onData({ favourites: [], celebratedOrderIds: [] });
    }
  });
};

export const saveUserPrefs = async (phone, prefs) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (!cleanPhone) return false;
  try {
    await set(ref(database, `${DB_PATHS.USER_PREFS}/${cleanPhone}`), {
      favourites: prefs.favourites || [],
      celebratedOrderIds: prefs.celebratedOrderIds || []
    });
    return true;
  } catch (err) {
    console.error('[Firebase userPrefs error]:', err);
    return false;
  }
};

// Send & store 4-digit Mobile OTP in Firebase RTDB
export const requestLoginOtpInDb = async (phone, role) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    return { ok: false, message: 'वैध १०-अंकी मोबाईल नंबर टाका.' };
  }
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  try {
    await set(ref(database, `${DB_PATHS.LOGIN_OTPS}/${role}_${cleanPhone}`), {
      otp,
      phone: cleanPhone,
      role,
      createdAt: Date.now()
    });
    return { ok: true, otp };
  } catch (err) {
    console.error('[Firebase OTP request error]:', err);
    return { ok: false, message: 'OTP पाठवताना तांत्रिक अडचण आली.' };
  }
};

// Verify 4-digit Mobile OTP against Firebase RTDB
export const verifyLoginOtpInDb = async (phone, role, enteredOtp) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  try {
    const otpRef = ref(database, `${DB_PATHS.LOGIN_OTPS}/${role}_${cleanPhone}`);
    const snap = await get(otpRef);
    if (!snap.exists()) {
      return { ok: false, message: 'आधी "OTP पाठवा" बटणावर क्लिक करा.' };
    }
    const data = snap.val();
    const isExpired = Date.now() - (data.createdAt || 0) > 10 * 60 * 1000;
    if (isExpired) {
      return { ok: false, message: 'OTP ची मुदत संपली आहे. नवीन OTP पाठवा.' };
    }
    if (String(data.otp).trim() !== String(enteredOtp).trim()) {
      return { ok: false, message: '❌ चुकीचा OTP! कृपया बरोबर ४-अंकी OTP टाका.' };
    }
    await set(otpRef, null);
    return { ok: true };
  } catch (err) {
    console.error('[Firebase OTP verify error]:', err);
    return { ok: false, message: 'OTP तपासताना त्रुटी आली.' };
  }
};

// Register account in Firebase RTDB
export const registerAuthAccountInDb = async ({ role, phone, pin, name, messId = null }) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  const accountKey =
    role === 'admin'
      ? 'admin_master'
      : role === 'owner'
      ? `owner_${messId}`
      : role === 'delivery'
      ? `delivery_${cleanPhone}`
      : `student_${cleanPhone}`;

  const accountObj = {
    role,
    phone: cleanPhone,
    pin: String(pin).trim(),
    name: name?.trim() || '',
    messId: messId || null,
    referralCode: `REF-${cleanPhone.slice(-4)}`,
    verified: true,
    updatedAt: Date.now()
  };

  await set(ref(database, `${DB_PATHS.AUTH_ACCOUNTS}/${accountKey}`), accountObj);
  return accountObj;
};

// Verify Customer / Mess Owner / Admin login credentials against Firebase RTDB
export const verifyAuthAccountInDb = async ({
  role,
  phone,
  pin,
  name,
  messId = null,
  fallbackMessOwnerPhone = '',
  fallbackMessOwnerName = ''
}) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  const accountKey =
    role === 'admin'
      ? 'admin_master'
      : role === 'owner'
      ? `owner_${messId}`
      : role === 'delivery'
      ? `delivery_${cleanPhone}`
      : `student_${cleanPhone}`;

  const accRef = ref(database, `${DB_PATHS.AUTH_ACCOUNTS}/${accountKey}`);
  const snap = await get(accRef);

  if (!snap.exists()) {
    // Seed default Admin, Delivery Partner, or pre-existing Mess Owner once in Firebase RTDB
    if (role === 'delivery') {
      if (String(pin).trim() !== '1234') {
        return {
          ok: false,
          message: '❌ नवीन डिलिव्हरी पार्टनरसाठी डिफॉल्ट पिन `1234` टाका.'
        };
      }
      const defaultRider = {
        role: 'delivery',
        phone: cleanPhone,
        pin: '1234',
        name: name?.trim() || 'डिलिव्हरी पार्टनर',
        messId: null,
        verified: true
      };
      await set(accRef, defaultRider);
      return { ok: true, account: defaultRider };
    }

    if (role === 'admin') {
      const defaultAdmin = {
        role: 'admin',
        phone: '9876543210',
        pin: 'admin2026',
        name: 'अथर्व माळी (Admin)',
        messId: null,
        verified: true
      };
      await set(accRef, defaultAdmin);
      if (String(pin).trim() !== defaultAdmin.pin || cleanPhone !== defaultAdmin.phone) {
        return {
          ok: false,
          message: '❌ चुकीचा Admin मोबाईल नंबर किंवा पासवर्ड! (डिफॉल्ट: 9876543210 / admin2026)'
        };
      }
      return { ok: true, account: defaultAdmin };
    }

    if (role === 'owner' && messId) {
      const ownerPhoneClean = (fallbackMessOwnerPhone || cleanPhone).replace(/\D/g, '').slice(-10);
      const defaultOwner = {
        role: 'owner',
        phone: ownerPhoneClean,
        pin: '1234',
        name: fallbackMessOwnerName || 'मेस मालक',
        messId,
        verified: true
      };
      await set(accRef, defaultOwner);
      if (String(pin).trim() !== defaultOwner.pin) {
        return {
          ok: false,
          message: '❌ चुकीचा मालक पिन! (डिफॉल्ट डेमो पिन: 1234)'
        };
      }
      if (ownerPhoneClean && cleanPhone !== ownerPhoneClean) {
        return {
          ok: false,
          message: `❌ या मेससाठी नोंदवलेला मोबाईल नंबर जुळत नाही (${ownerPhoneClean.slice(0, 2)}XXXXXX${ownerPhoneClean.slice(-2)}).`
        };
      }
      return { ok: true, account: defaultOwner };
    }

    return {
      ok: false,
      notRegistered: true,
      message: 'हा मोबाईल नंबर नोंदवलेला नाही. कृपया "नवीन नोंदणी / OTP Login" वापरा.'
    };
  }

  const record = snap.val();
  if (cleanPhone && record.phone && cleanPhone !== record.phone) {
    return { ok: false, message: '❌ नोंदवलेला मोबाईल नंबर जुळत नाही.' };
  }
  if (String(pin).trim() !== String(record.pin).trim()) {
    return { ok: false, message: '❌ चुकीचा पासवर्ड / पिन! कृपया बरोबर पासवर्ड टाका.' };
  }

  return {
    ok: true,
    account: {
      ...record,
      name: name?.trim() || record.name
    }
  };
};

// Subscribe to all Auth Accounts in Firebase RTDB (for Admin credential management)
export const subscribeAuthAccounts = (onData) => {
  const nodeRef = ref(database, DB_PATHS.AUTH_ACCOUNTS);
  return onValue(nodeRef, (snapshot) => {
    onData(snapshot.exists() ? snapshot.val() : {});
  });
};

// Admin: Update or create Mess Owner / Delivery Boy mobile number & password in Firebase RTDB
export const updateAuthCredentialsInDb = async ({ oldKey, role, phone, pin, name, messId = null }) => {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  const newKey =
    role === 'admin'
      ? 'admin_master'
      : role === 'owner'
      ? `owner_${messId}`
      : `delivery_${cleanPhone}`;

  const updatedObj = {
    role,
    phone: cleanPhone,
    pin: String(pin).trim(),
    name: name?.trim() || (role === 'owner' ? 'मेस मालक' : 'डिलिव्हरी पार्टनर'),
    messId: messId || null,
    verified: true,
    updatedAt: Date.now()
  };

  if (oldKey && oldKey !== newKey) {
    await set(ref(database, `${DB_PATHS.AUTH_ACCOUNTS}/${oldKey}`), null);
  }
  await set(ref(database, `${DB_PATHS.AUTH_ACCOUNTS}/${newKey}`), updatedObj);
  return { key: newKey, account: updatedObj };
};

// Persistent login session (survives closing & reopening app/PWA until user logs out)
const SESSION_USER_KEY = 'mess_booking_session_user_v1';

export const loadSessionUser = () => {
  try {
    const raw =
      localStorage.getItem(SESSION_USER_KEY) ||
      sessionStorage.getItem(SESSION_USER_KEY);
    if (raw) return JSON.parse(raw);

    const cookieMatch = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${SESSION_USER_KEY}=`));
    if (cookieMatch) {
      return JSON.parse(decodeURIComponent(cookieMatch.split('=')[1]));
    }
    return null;
  } catch {
    return null;
  }
};

export const saveSessionUser = (userObj) => {
  try {
    if (userObj) {
      const serialized = JSON.stringify(userObj);
      localStorage.setItem(SESSION_USER_KEY, serialized);
      sessionStorage.setItem(SESSION_USER_KEY, serialized);
      document.cookie = `${SESSION_USER_KEY}=${encodeURIComponent(serialized)}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    } else {
      localStorage.removeItem(SESSION_USER_KEY);
      sessionStorage.removeItem(SESSION_USER_KEY);
      document.cookie = `${SESSION_USER_KEY}=; path=/; max-age=0; SameSite=Lax`;
    }
  } catch {
    // ignore
  }
};

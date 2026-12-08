import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';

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
  USER_PREFS: 'settings/messBooking/userPrefs'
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

// Session-only login persistence (does NOT use localStorage)
const SESSION_USER_KEY = 'mess_booking_session_user_v1';

export const loadSessionUser = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveSessionUser = (userObj) => {
  try {
    if (userObj) {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(userObj));
    } else {
      sessionStorage.removeItem(SESSION_USER_KEY);
    }
  } catch {
    // ignore
  }
};

import { createClient } from '@supabase/supabase-js';

const STORAGE_KEYS = {
  ORDERS: 'mess_booking_orders_v1',
  MESSES: 'mess_booking_messes_v1',
  SUBS: 'mess_booking_subs_v1',
  FAVOURITES: 'mess_booking_favs_v1',
  SUPABASE_CFG: 'mess_booking_supabase_cfg_v1'
};

// BroadcastChannel for instant real-time sync across tabs
const channel = typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel('mess-booking-realtime-sync')
  : null;

export const getSupabaseConfig = () => {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (envUrl && envKey) return { url: envUrl, anonKey: envKey };

  try {
    const saved = localStorage.getItem(STORAGE_KEYS.SUPABASE_CFG);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export const getSupabaseClient = () => {
  const cfg = getSupabaseConfig();
  if (!cfg?.url || !cfg?.anonKey) return null;
  try {
    return createClient(cfg.url, cfg.anonKey);
  } catch {
    return null;
  }
};

export const loadLocalState = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const saveLocalState = (key, data, eventType) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    if (channel && eventType) {
      channel.postMessage({ type: eventType, payload: data });
    }
  } catch {
    // ignore storage quota errors
  }
};

export const subscribeLocalSync = (onSync) => {
  if (!channel) return () => {};
  const handler = (event) => {
    if (event?.data?.type) {
      onSync(event.data);
    }
  };
  channel.addEventListener('message', handler);
  return () => channel.removeEventListener('message', handler);
};

// Cloud Supabase helpers (used automatically when Supabase URL & Key are configured)
export const pushOrderToCloud = async (order) => {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  try {
    await supabase.from('orders').upsert([{
      id: order.id,
      student_name: order.studentName,
      student_phone: order.studentPhone,
      mess_id: order.messId,
      mess_name: order.messName,
      meal_type: order.mealType,
      quantity: order.quantity,
      mode: order.mode,
      base_price: order.basePrice,
      delivery_fee: order.deliveryFee,
      total_amount: order.totalAmount,
      status: order.status,
      token_number: order.tokenNumber,
      address: order.address,
      order_time: order.orderTime,
      payment_status: order.paymentStatus
    }]);
    return true;
  } catch {
    return false;
  }
};

export const updateOrderStatusInCloud = async (orderId, status) => {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  try {
    await supabase.from('orders').update({ status }).eq('id', orderId);
    return true;
  } catch {
    return false;
  }
};

export { STORAGE_KEYS };

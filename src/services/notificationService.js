// Web Push / PWA Service Worker Notification helper (works in background tabs & installed PWA)

export const requestNotificationPermission = async () => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'default';
  }
};

export const showAppNotification = async (title, body, tag = 'mess-booking-alert') => {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options = {
    body,
    tag,
    icon: '/mess-booking/pwa-192x192.png',
    badge: '/mess-booking/pwa-192x192.png',
    vibrate: [200, 100, 200],
    renotify: true
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch {
    try {
      new Notification(title, { body, tag });
    } catch {
      // ignore notification errors
    }
  }
};

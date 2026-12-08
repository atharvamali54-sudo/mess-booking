import React, { useState, useEffect, useRef } from 'react';
import Peer from 'peerjs';
import confetti from 'canvas-confetti';
import { 
  UtensilsCrossed, 
  GraduationCap, 
  ChefHat, 
  ShoppingBag, 
  Heart, 
  Share2, 
  Phone, 
  Clock, 
  Sparkles, 
  Code,
  Download,
  X,
  ShoppingCart,
  LogOut,
  Bell,
  Home,
  Search,
  Ticket
} from 'lucide-react';
import StudentView from './components/StudentView';
import MessOwnerDashboard from './components/MessOwnerDashboard';
import DeliveryPartnerDashboard from './components/DeliveryPartnerDashboard';
import YourOrdersModal from './components/YourOrdersModal';
import MaskedCallModal from './components/MaskedCallModal';
import CartModal from './components/CartModal';
import LoginPage from './components/LoginPage';
import AdminDashboard from './components/AdminDashboard';
import { initialMesses, initialOrders, initialSubscriptions } from './data/mockData';
import {
  DB_PATHS,
  subscribeFirebaseCollection,
  saveFirebaseCollection,
  subscribeUserPrefs,
  saveUserPrefs,
  loadSessionUser,
  saveSessionUser,
  registerAuthAccountInDb,
  subscribeAuthAccounts,
  updateAuthCredentialsInDb
} from './services/dbService';
import { requestNotificationPermission, showAppNotification } from './services/notificationService';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => loadSessionUser());
  const role = currentUser?.role || 'student';
  const [messes, setMesses] = useState(initialMesses);
  const [orders, setOrders] = useState(initialOrders);
  const [subscriptions, setSubscriptions] = useState(initialSubscriptions);
  const [tickets, setTickets] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [authAccounts, setAuthAccounts] = useState({});
  const [favourites, setFavourites] = useState([]);
  const [cart, setCart] = useState([]);
  const [cartModalOpen, setCartModalOpen] = useState(false);
  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [studentTab, setStudentTab] = useState('browse');
  const [celebratedOrderIds, setCelebratedOrderIds] = useState([]);
  const [mealCelebrationOrder, setMealCelebrationOrder] = useState(null);
  
  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  // Free In-App Masked Voice Call (WebRTC / PeerJS) State
  const peerRef = useRef(null);
  const activeCallRef = useRef(null);
  const localStreamRef = useRef(null);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [callState, setCallState] = useState('ended'); // 'outgoing', 'incoming', 'connected', 'ended', 'error'
  const [callerTitle, setCallerTitle] = useState('');
  const [callOrderInfo, setCallOrderInfo] = useState(null);
  const [callError, setCallError] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [remoteStream, setRemoteStream] = useState(null);

  // Register PeerJS ID for current role ('messbook-student-live' or 'messbook-owner-live')
  useEffect(() => {
    const peerId = role === 'student' ? 'messbook-student-live' : 'messbook-owner-live';
    const peer = new Peer(peerId);
    peerRef.current = peer;

    peer.on('call', (incomingCall) => {
      activeCallRef.current = incomingCall;
      const meta = incomingCall.metadata || {};
      setCallerTitle(meta.callerName || (role === 'student' ? 'मेस मालक (Mess Owner)' : 'विद्यार्थी (Customer)'));
      setCallOrderInfo(meta.orderId ? { id: meta.orderId, tokenNumber: meta.tokenNumber } : null);
      setCallError('');
      setCallState('incoming');
      setCallModalOpen(true);
    });

    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        setCallError('समोरचा युझर सध्या ॲपवर ऑनलाइन नाही. (दुसऱ्या टॅब/मोबाईलवर ॲप उघडून ठेवा.)');
        setCallState('error');
      }
    });

    return () => {
      peer.destroy();
    };
  }, [role]);

  const stopMediaTracks = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
  };

  const cleanupCall = () => {
    if (activeCallRef.current) {
      activeCallRef.current.close();
      activeCallRef.current = null;
    }
    stopMediaTracks();
    setRemoteStream(null);
    setIsMuted(false);
    setCallModalOpen(false);
    setCallState('ended');
  };

  // Start outgoing Masked Call (Owner -> Student OR Student -> Owner)
  const handleStartMaskedCall = async (targetRole, order, displayTitle) => {
    const targetPeerId = targetRole === 'student' ? 'messbook-student-live' : 'messbook-owner-live';
    setCallerTitle(displayTitle);
    setCallOrderInfo({ id: order.id, tokenNumber: order.tokenNumber });
    setCallError('');
    setCallState('outgoing');
    setCallModalOpen(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;

      if (!peerRef.current) {
        throw new Error('Peer not ready');
      }

      const call = peerRef.current.call(targetPeerId, stream, {
        metadata: {
          orderId: order.id,
          tokenNumber: order.tokenNumber,
          callerName: role === 'owner' ? order.messName : order.studentName
        }
      });

      activeCallRef.current = call;

      call.on('stream', (remStream) => {
        setRemoteStream(remStream);
        setCallState('connected');
      });

      call.on('close', () => {
        cleanupCall();
      });

      call.on('error', () => {
        setCallError('कॉल कनेक्ट होऊ शकला नाही. समोरचा युझर ऑनलाइन आहे का ते तपासा.');
        setCallState('error');
      });
    } catch {
      setCallError('मायक्रोफोन (Mic) परवानगी नाकारली आहे किंवा डिव्हाइसवर माईक उपलब्ध नाही.');
      setCallState('error');
    }
  };

  const handleAcceptIncomingCall = async () => {
    if (!activeCallRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      activeCallRef.current.answer(stream);

      activeCallRef.current.on('stream', (remStream) => {
        setRemoteStream(remStream);
        setCallState('connected');
      });

      activeCallRef.current.on('close', () => {
        cleanupCall();
      });
    } catch {
      setCallError('मायक्रोफोन परवानगी आवश्यक आहे.');
      setCallState('error');
    }
  };

  const handleToggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowInstallBanner(false);
    }
    setDeferredPrompt(null);
  };

  // Real-time Firebase Realtime Database Sync (same Firebase RTDB as gharmita-in)
  useEffect(() => {
    const unsubMesses = subscribeFirebaseCollection(DB_PATHS.MESSES, initialMesses, (cloudMesses) => {
      let changed = false;
      let next = cloudMesses.map((m) => {
        if (m.image && m.image.includes('photo-1613292443284-c774439c1481')) {
          changed = true;
          const seedMatch = initialMesses.find((im) => im.id === m.id);
          return {
            ...m,
            image:
              seedMatch?.image ||
              'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&auto=format&fit=crop&q=80'
          };
        }
        return m;
      });
      const hasRelax = next.some((m) => m.id === 'hotel-relax');
      const relaxSeed = initialMesses.find((m) => m.id === 'hotel-relax');
      if (!hasRelax && relaxSeed) {
        next = [...next, relaxSeed];
        changed = true;
      }
      setMesses(next);
      if (changed) {
        saveFirebaseCollection(DB_PATHS.MESSES, next);
      }
      setIsInitialLoading(false);
    });
    const unsubOrders = subscribeFirebaseCollection(DB_PATHS.ORDERS, initialOrders, setOrders);
    const unsubSubs = subscribeFirebaseCollection(DB_PATHS.SUBS, initialSubscriptions, setSubscriptions);
    const unsubTickets = subscribeFirebaseCollection(DB_PATHS.TICKETS, [], setTickets);
    const unsubPayouts = subscribeFirebaseCollection(DB_PATHS.PAYOUTS, [], setPayouts);
    const unsubAuth = subscribeAuthAccounts(setAuthAccounts);

    return () => {
      unsubMesses();
      unsubOrders();
      unsubSubs();
      unsubTickets();
      unsubPayouts();
      unsubAuth();
    };
  }, []);

  // Track previous orders to fire Background Web Push Notifications on status/OTP/new-order changes
  const prevOrdersSnapshotRef = useRef({});
  useEffect(() => {
    if (!currentUser) return;
    const prevMap = prevOrdersSnapshotRef.current;
    const isInitialLoad = Object.keys(prevMap).length === 0;

    orders.forEach((ord) => {
      const prev = prevMap[ord.id];
      if (!isInitialLoad) {
        if (!prev && role === 'owner') {
          if (currentUser?.messId && ord.messId !== currentUser.messId) return;
          showAppNotification(
            `🔔 नवीन ऑर्डर (${ord.tokenNumber})`,
            `${ord.studentName} • ${ord.mealType} (₹${ord.totalAmount})`,
            `new-order-${ord.id}`
          );
        } else if (prev && role === 'owner' && prev.status !== 'Delivered' && ord.status === 'Delivered') {
          if (!currentUser?.messId || ord.messId === currentUser.messId) {
            showAppNotification(
              `✅ ऑर्डर Delivered झाली! (${ord.tokenNumber})`,
              `डिलिव्हरी बॉयने ${ord.studentName} कडून OTP घेऊन ऑर्डर पूर्ण केली.`,
              `owner-delivered-${ord.id}`
            );
          }
        } else if (role === 'delivery' && ord.mode === 'delivery' && ord.status === 'Ready' && (!prev || prev.status !== 'Ready')) {
          showAppNotification(
            `🚚 डिलिव्हरीसाठी नवीन ऑर्डर (${ord.tokenNumber})`,
            `${ord.messName} → ${ord.buildingName || ord.address}`,
            `delivery-ready-${ord.id}`
          );
        } else if (prev && role === 'student') {
          const orderPhone = (ord.studentPhone || '').replace(/\D/g, '').slice(-10);
          const myPhone = (currentUser?.phone || '').replace(/\D/g, '').slice(-10);
          if (orderPhone === myPhone) {
            if (!prev.otpRequested && ord.otpRequested) {
              showAppNotification(
                `🔐 डिलिव्हरी OTP: ${ord.deliveryOtp}`,
                `तुमची ऑर्डर ${ord.tokenNumber} दारात पोहोचली आहे!`,
                `otp-${ord.id}`
              );
            } else if (prev.status !== ord.status && (ord.status === 'Ready' || ord.status === 'Delivered')) {
              showAppNotification(
                ord.status === 'Ready' ? `🍱 ऑर्डर तयार आहे (${ord.tokenNumber})` : `🎉 Enjoy Your Meal! (${ord.tokenNumber})`,
                `${ord.messName} • ${ord.mealType}`,
                `status-${ord.id}-${ord.status}`
              );
            }
          }
        }
      }
      prevMap[ord.id] = { status: ord.status, otpRequested: ord.otpRequested };
    });
  }, [orders, currentUser, role]);

  // Real-time per-user preferences (favourites & celebrated orders) in Firebase RTDB
  useEffect(() => {
    if (!currentUser?.phone) {
      setFavourites([]);
      setCelebratedOrderIds([]);
      return;
    }
    return subscribeUserPrefs(currentUser.phone, (prefs) => {
      setFavourites(prefs.favourites || []);
      setCelebratedOrderIds(prefs.celebratedOrderIds || []);
    });
  }, [currentUser?.phone]);

  // Place a new order (writes to Firebase RTDB so all devices see it live)
  const handlePlaceOrder = (newOrder) => {
    const updated = [newOrder, ...orders];
    setOrders(updated);
    saveFirebaseCollection(DB_PATHS.ORDERS, updated);
    setOrdersModalOpen(true);
  };

  // Update order status (Owner / Delivery action)
  const handleUpdateOrderStatus = (orderId, newStatus) => {
    const updated = orders.map((o) => {
      if (o.id !== orderId) return o;
      const shouldSetAccepted = (newStatus === 'Preparing' || newStatus === 'Ready') && !o.acceptedAt;
      return {
        ...o,
        status: newStatus,
        acceptedAt: shouldSetAccepted ? Date.now() : o.acceptedAt,
        otpRequested: newStatus === 'Delivered' ? false : o.otpRequested
      };
    });
    setOrders(updated);
    saveFirebaseCollection(DB_PATHS.ORDERS, updated);
  };

  // Cancel order (Customer while Pending)
  const handleCancelOrder = (orderId) => {
    const updated = orders.map((o) =>
      o.id === orderId ? { ...o, status: 'Cancelled', otpRequested: false } : o
    );
    setOrders(updated);
    saveFirebaseCollection(DB_PATHS.ORDERS, updated);
  };

  // Customer Support / Help Ticket
  const handleSubmitTicket = (ticket) => {
    const updated = [ticket, ...tickets];
    setTickets(updated);
    saveFirebaseCollection(DB_PATHS.TICKETS, updated);
  };

  const handleResolveTicket = (ticketId) => {
    const updated = tickets.map((t) =>
      t.id === ticketId ? { ...t, status: 'Resolved' } : t
    );
    setTickets(updated);
    saveFirebaseCollection(DB_PATHS.TICKETS, updated);
  };

  // Admin: Mark Mess Owner Payout as Settled
  const handleSettlePayout = (shop, amount) => {
    const newPayout = {
      id: `PAYOUT-${Date.now()}`,
      messId: shop.id,
      messName: shop.name,
      amount,
      status: 'Settled',
      settledAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    };
    const updated = [newPayout, ...payouts];
    setPayouts(updated);
    saveFirebaseCollection(DB_PATHS.PAYOUTS, updated);
  };

  // Admin: Update Mess Owner or Delivery Boy mobile number & password in Firebase RTDB
  const handleUpdateCredentials = async (payload) => {
    await updateAuthCredentialsInDb(payload);
    if (payload.role === 'owner' && payload.messId) {
      const updatedMesses = messes.map((m) =>
        m.id === payload.messId
          ? {
              ...m,
              ownerName: payload.name || m.ownerName,
              ownerPhone: `+91 ${payload.phone}`,
              ownerPin: payload.pin
            }
          : m
      );
      setMesses(updatedMesses);
      saveFirebaseCollection(DB_PATHS.MESSES, updatedMesses);
    }
  };

  // Trigger / send 4-digit Delivery OTP to Customer when Delivery Man clicks "Delivered"
  const handleRequestDeliveryOtp = (orderId) => {
    let generatedOtp = '';
    const updated = orders.map((o) => {
      if (o.id !== orderId) return o;
      const otp = o.deliveryOtp || String(Math.floor(1000 + Math.random() * 9000));
      generatedOtp = otp;
      return { ...o, deliveryOtp: otp, otpRequested: true };
    });
    setOrders(updated);
    saveFirebaseCollection(DB_PATHS.ORDERS, updated);
    return generatedOtp;
  };

  // Update mess menu / prices (Owner action)
  const handleUpdateMenu = (messId, updatedMess) => {
    const updated = messes.map(m => m.id === messId ? updatedMess : m);
    setMesses(updated);
    saveFirebaseCollection(DB_PATHS.MESSES, updated);
  };

  // Skip meal (Student action)
  const handleSkipMeal = (subId) => {
    const updated = subscriptions.map(s => {
      if (s.id === subId) {
        return {
          ...s,
          skippedMeals: s.skippedMeals + 1,
          remainingMeals: s.remainingMeals
        };
      }
      return s;
    });
    setSubscriptions(updated);
    saveFirebaseCollection(DB_PATHS.SUBS, updated);
    alert('तुमची सुट्टी नोंदवली गेली आहे! हे जेवण वाया जाणार नाही आणि पुढे वाढवले जाईल.');
  };

  // Buy Monthly Mess Pass (with optional Referral Code -> ₹100 Referral Bonus)
  const handleBuyMonthlyPass = (newSub) => {
    const updated = [newSub, ...subscriptions];
    setSubscriptions(updated);
    saveFirebaseCollection(DB_PATHS.SUBS, updated);
  };

  // Toggle Tiffin Calendar Day Attendance (taken / skipped / pending)
  const handleToggleAttendance = (subId, dayNum, nextStatus) => {
    const updated = subscriptions.map((s) => {
      if (s.id !== subId) return s;
      return {
        ...s,
        attendanceLog: {
          ...(s.attendanceLog || {}),
          [dayNum]: nextStatus
        }
      };
    });
    setSubscriptions(updated);
    saveFirebaseCollection(DB_PATHS.SUBS, updated);
  };

  // 1-Click Reorder from Your Orders
  const handleReorder = (order) => {
    const shop = messes.find((m) => m.id === order.messId) || {
      id: order.messId,
      name: order.messName,
      deliveryExtraCharge: order.deliveryFee || 5
    };
    const unitPrice = Math.max(10, Math.round((order.basePrice || order.totalAmount) / (order.quantity || 1)));
    setCart([
      {
        id: `reorder-${Date.now()}`,
        name: order.mealType,
        price: unitPrice,
        image: '🍱',
        qty: order.quantity || 1,
        shop
      }
    ]);
    setOrdersModalOpen(false);
    setCartModalOpen(true);
  };

  // Toggle Favourite Mess / Shop
  const handleToggleFavourite = (messId) => {
    const updated = favourites.includes(messId)
      ? favourites.filter((id) => id !== messId)
      : [...favourites, messId];
    setFavourites(updated);
    saveUserPrefs(currentUser?.phone, { favourites: updated, celebratedOrderIds });
  };

  // Multi-Item Cart Handlers
  const handleAddToCart = (shop, item) => {
    // If cart already has items from a different shop, confirm replacing
    if (cart.length > 0 && cart[0].shop.id !== shop.id) {
      const ok = window.confirm(`तुमच्या कार्टमध्ये "${cart[0].shop.name}" चे पदार्थ आहेत. कार्ट बदलून "${shop.name}" चा हा पदार्थ टाकायचा का?`);
      if (!ok) return;
      setCart([{ ...item, qty: 1, shop }]);
      return;
    }

    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      setCart(cart.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c)));
    } else {
      setCart([...cart, { ...item, qty: 1, shop }]);
    }
  };

  const handleUpdateCartQty = (itemId, newQty) => {
    if (newQty <= 0) {
      setCart(cart.filter((c) => c.id !== itemId));
    } else {
      setCart(cart.map((c) => (c.id === itemId ? { ...c, qty: newQty } : c)));
    }
  };

  const handleClearCart = () => setCart([]);

  // Register a new Mess / Shop
  const handleRegisterMess = (newMess) => {
    const updated = [newMess, ...messes];
    setMesses(updated);
    saveFirebaseCollection(DB_PATHS.MESSES, updated);
  };

  // Admin: Add or Edit Shop (Photo, Details, Full Menu, Owner Mobile & Password)
  const handleAdminSaveShop = (savedShop, isEditing) => {
    const updated = isEditing
      ? messes.map((m) => (m.id === savedShop.id ? savedShop : m))
      : [savedShop, ...messes];
    setMesses(updated);
    saveFirebaseCollection(DB_PATHS.MESSES, updated);
    registerAuthAccountInDb({
      role: 'owner',
      phone: savedShop.ownerPhone,
      pin: savedShop.ownerPin || '1234',
      name: savedShop.ownerName,
      messId: savedShop.id
    });
  };

  // Admin: Toggle ₹299 Monthly Listing Fee Paid / Unpaid
  const handleToggleListingPaid = (messId) => {
    const updated = messes.map((m) =>
      m.id === messId ? { ...m, listingPaid: m.listingPaid === false } : m
    );
    setMesses(updated);
    saveFirebaseCollection(DB_PATHS.MESSES, updated);
  };

  // Submit a Customer Review & Rating
  const handleAddReview = (messId, orderId, rating, comment) => {
    const updatedMesses = messes.map((m) => {
      if (m.id !== messId) return m;
      const prevCount = m.reviewsCount || 1;
      const prevTotal = (m.rating || 5) * prevCount;
      const newCount = prevCount + 1;
      const newRating = Number(((prevTotal + rating) / newCount).toFixed(1));
      const newReview = {
        id: `REV-${Date.now()}`,
        studentName: currentUser?.name || 'विद्यार्थी',
        rating,
        comment: comment.trim(),
        date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
      };
      return {
        ...m,
        rating: newRating,
        reviewsCount: newCount,
        reviewsList: [newReview, ...(m.reviewsList || [])]
      };
    });
    setMesses(updatedMesses);
    saveFirebaseCollection(DB_PATHS.MESSES, updatedMesses);

    const updatedOrders = orders.map((o) =>
      o.id === orderId ? { ...o, reviewed: true, userRating: rating } : o
    );
    setOrders(updatedOrders);
    saveFirebaseCollection(DB_PATHS.ORDERS, updatedOrders);
  };

  const handleLogin = (userObj) => {
    setCurrentUser(userObj);
    setCart([]);
    saveSessionUser(userObj);
    requestNotificationPermission();
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCart([]);
    saveSessionUser(null);
    setOrdersModalOpen(false);
    setCartModalOpen(false);
  };

  // Filter orders for the currently logged-in student (each user sees only their own orders!)
  const cleanUserPhone = (currentUser?.phone || '').replace(/\D/g, '').slice(-10);
  const studentOrders = orders.filter((o) => {
    const orderPhone = (o.studentPhone || '').replace(/\D/g, '').slice(-10);
    return cleanUserPhone && orderPhone === cleanUserPhone;
  });

  // Trigger "Congratulations! Enjoy Your Meal!" popup when a student's order becomes Delivered
  useEffect(() => {
    if (role !== 'student' || !currentUser) return;
    const newlyDelivered = studentOrders.find(
      (o) => o.status === 'Delivered' && !celebratedOrderIds.includes(o.id)
    );
    if (newlyDelivered) {
      setMealCelebrationOrder(newlyDelivered);
      const nextCelebrated = [...celebratedOrderIds, newlyDelivered.id];
      setCelebratedOrderIds(nextCelebrated);
      saveUserPrefs(currentUser?.phone, { favourites, celebratedOrderIds: nextCelebrated });
      try {
        confetti({
          particleCount: 110,
          spread: 85,
          origin: { y: 0.55 }
        });
      } catch {
        // ignore
      }
    }
  }, [orders, role, currentUser, celebratedOrderIds]);

  const activeOtpOrder =
    role === 'student'
      ? studentOrders.find((o) => o.otpRequested && o.status !== 'Delivered')
      : null;

  if (!currentUser) {
    return (
      <LoginPage
        messes={messes}
        onLogin={handleLogin}
        onRegisterMess={handleRegisterMess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* PWA Install Banner */}
      {showInstallBanner && (
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white px-4 py-2.5 shadow-md flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-white/20">📱</span>
            <span className="font-semibold">
              मोबाईल ॲपप्रमाणे वापरा! होम स्क्रीनवर इंस्टॉल करा (Install App)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleInstallClick}
              className="bg-white text-orange-700 hover:bg-orange-50 font-bold px-3 py-1 rounded-lg text-xs shadow transition flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              इंस्टॉल करा
            </button>
            <button
              onClick={() => setShowInstallBanner(false)}
              className="text-white/80 hover:text-white p-1 rounded"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Bar (Swiggy / Zomato App Header) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25">
              <UtensilsCrossed className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xl sm:text-2xl text-slate-900 tracking-tight">मेस बुकिंग</span>
                <span className="bg-orange-100 text-orange-700 text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                  Mess & Food
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-semibold flex items-center gap-1">
                <span>📍 कॅम्पस & हॉस्टेल फूड डिलिव्हरी</span>
              </p>
            </div>
          </div>

          {/* Right Header Navigation */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Install Button in Header if available */}
            {deferredPrompt && (
              <button
                onClick={handleInstallClick}
                className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>App Install</span>
              </button>
            )}

            {/* Cart Button */}
            {role === 'student' && (
              <button
                onClick={() => setCartModalOpen(true)}
                className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-sm"
                title="तुमची कार्ट पहा"
              >
                <ShoppingCart className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Cart</span>
                {cart.length > 0 && (
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                    {cart.reduce((sum, i) => sum + i.qty, 0)}
                  </span>
                )}
              </button>
            )}

            {/* "Your Orders" button (only for logged-in student's own orders) */}
            {role === 'student' && (
              <button
                onClick={() => setOrdersModalOpen(true)}
                className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-bold transition shadow-sm"
                title="तुमच्या ऑर्डर्सचे स्टेटस पहा"
              >
                <ShoppingBag className="w-4 h-4 text-orange-600" />
                <span>Your Orders</span>
                {studentOrders.length > 0 && (
                  <span className="w-5 h-5 rounded-full bg-orange-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                    {studentOrders.length}
                  </span>
                )}
              </button>
            )}

            {/* Logged-in User Profile & Logout */}
            <div className="flex items-center gap-2 bg-slate-100 pl-3 pr-1.5 py-1 rounded-xl border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                {role === 'student' ? (
                  <GraduationCap className="w-4 h-4 text-orange-600" />
                ) : (
                  <ChefHat className="w-4 h-4 text-orange-600" />
                )}
                <span className="hidden sm:inline max-w-[110px] truncate">{currentUser.name}</span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 text-[11px] font-bold transition shadow-xs"
                title="लॉगआउट करा (Switch Account)"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Live Delivery OTP Banner for Customer */}
      {activeOtpOrder && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-3 shadow-lg border-b border-emerald-500">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-bold">
              <span className="text-lg">🔐</span>
              <span>
                तुमची ऑर्डर <strong>{activeOtpOrder.tokenNumber}</strong> दारात पोहोचली आहे! डिलिव्हरी बॉयला हा OTP सांगा:
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-4 py-1 rounded-xl bg-white text-emerald-800 font-mono font-black text-lg tracking-widest shadow">
                {activeOtpOrder.deliveryOtp}
              </span>
              <button
                type="button"
                onClick={() => setOrdersModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-900/40 hover:bg-emerald-900/60 text-white text-xs font-bold"
              >
                ऑर्डर पहा
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 ${role === 'student' ? 'pb-28 lg:pb-8' : ''}`}>
        {role === 'student' ? (
          <StudentView 
            messes={messes}
            onPlaceOrder={handlePlaceOrder}
            subscriptions={subscriptions}
            onSkipMeal={handleSkipMeal}
            onBuyMonthlyPass={handleBuyMonthlyPass}
            onToggleAttendance={handleToggleAttendance}
            favourites={favourites}
            onToggleFavourite={handleToggleFavourite}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            onOpenCart={() => setCartModalOpen(true)}
            currentUser={currentUser}
            isLoading={isInitialLoading}
            activeTab={studentTab}
            onChangeTab={setStudentTab}
          />
        ) : role === 'admin' ? (
          <AdminDashboard
            messes={messes}
            orders={orders}
            subscriptions={subscriptions}
            payouts={payouts}
            tickets={tickets}
            authAccounts={authAccounts}
            onSaveShop={handleAdminSaveShop}
            onToggleListingPaid={handleToggleListingPaid}
            onSettlePayout={handleSettlePayout}
            onResolveTicket={handleResolveTicket}
            onUpdateCredentials={handleUpdateCredentials}
          />
        ) : role === 'delivery' ? (
          <DeliveryPartnerDashboard
            orders={orders}
            currentUser={currentUser}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onRequestDeliveryOtp={handleRequestDeliveryOtp}
            onStartMaskedCall={(order) => handleStartMaskedCall('student', order, `${order.studentName} (Masked)`)}
          />
        ) : (
          <MessOwnerDashboard 
            messes={messes}
            orders={orders}
            payouts={payouts}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onRequestDeliveryOtp={handleRequestDeliveryOtp}
            onUpdateMenu={handleUpdateMenu}
            subscriptions={subscriptions}
            defaultMessId={currentUser?.messId}
            onStartMaskedCall={(order) => handleStartMaskedCall('student', order, `${order.studentName} (Masked)`)}
          />
        )}
      </main>

      {/* Multi-Item Cart Modal */}
      <CartModal
        isOpen={cartModalOpen}
        onClose={() => setCartModalOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={handleClearCart}
        onPlaceOrder={handlePlaceOrder}
        onAddToCart={handleAddToCart}
        currentUser={currentUser}
      />

      {/* Your Orders Status Modal */}
      <YourOrdersModal 
        isOpen={ordersModalOpen}
        onClose={() => setOrdersModalOpen(false)}
        orders={studentOrders}
        onAddReview={handleAddReview}
        onCancelOrder={handleCancelOrder}
        onSubmitTicket={handleSubmitTicket}
        onReorder={handleReorder}
        onCallMess={(order) => {
          setOrdersModalOpen(false);
          handleStartMaskedCall('owner', order, `${order.messName} (Masked)`);
        }}
      />

      {/* Free In-App WebRTC Masked Voice Call Modal */}
      <MaskedCallModal
        isOpen={callModalOpen}
        callState={callState}
        callerTitle={callerTitle}
        orderInfo={callOrderInfo}
        errorMessage={callError}
        isMuted={isMuted}
        remoteStream={remoteStream}
        onAccept={handleAcceptIncomingCall}
        onReject={cleanupCall}
        onEndCall={cleanupCall}
        onToggleMute={handleToggleMute}
      />

      {/* Customer "Congratulations! Enjoy Your Meal!" Popup */}
      {mealCelebrationOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 text-center shadow-2xl border-2 border-emerald-400 relative animate-in fade-in zoom-in duration-200 space-y-4">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-emerald-500 to-amber-400 flex items-center justify-center text-4xl shadow-lg">
              🍽️
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black mb-2">
                ✅ डिलिव्हरी पूर्ण झाली ({mealCelebrationOrder.tokenNumber})
              </span>
              <h2 className="text-2xl font-black text-slate-900">
                🎉 Congratulations!
              </h2>
              <p className="text-lg font-extrabold text-orange-600 mt-1">
                Enjoy Your Meal! 😋
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {mealCelebrationOrder.messName} कडून तुमचे <strong>{mealCelebrationOrder.mealType}</strong> सुरक्षितपणे डिलिव्हर झाले आहे. जेवणाचा आस्वाद घ्या!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMealCelebrationOrder(null)}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm shadow-lg transition"
            >
              धन्यवाद! (Awesome 🙏)
            </button>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation Bar (Large Swiggy / Zomato App-style Bar) */}
      {role === 'student' && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t-2 border-slate-200 px-3 pt-3 pb-safe flex items-center justify-around shadow-[0_-10px_28px_rgba(0,0,0,0.12)]">
          <button
            type="button"
            onClick={() => {
              setStudentTab('browse');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-2xl text-sm font-black transition ${
              studentTab === 'browse' ? 'text-orange-600 bg-orange-50 scale-105 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Home className="w-7 h-7" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setStudentTab('browse');
              setTimeout(() => {
                const el = document.getElementById('student-search-input');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  el.focus();
                }
              }, 80);
            }}
            className="flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-black text-slate-700 hover:text-orange-600 transition"
          >
            <Search className="w-8 h-8" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setCartModalOpen(true)}
            className="relative flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-black text-slate-700 hover:text-orange-600 transition"
          >
            <ShoppingCart className="w-8 h-8" />
            <span>Cart</span>
            {cart.length > 0 && (
              <span className="absolute top-0.5 right-2 min-w-6 h-6 px-1.5 rounded-full bg-orange-600 text-white text-xs font-black flex items-center justify-center shadow">
                {cart.reduce((s, i) => s + i.qty, 0)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOrdersModalOpen(true)}
            className="relative flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-black text-slate-700 hover:text-orange-600 transition"
          >
            <ShoppingBag className="w-8 h-8" />
            <span>Orders</span>
            {studentOrders.length > 0 && (
              <span className="absolute top-0.5 right-2 min-w-6 h-6 px-1.5 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shadow">
                {studentOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStudentTab('pass');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl text-sm sm:text-base font-black transition ${
              studentTab === 'pass' ? 'text-orange-600 bg-orange-50 scale-105 shadow-xs' : 'text-slate-700'
            }`}
          >
            <Ticket className="w-8 h-8" />
            <span>Pass</span>
          </button>
        </nav>
      )}
    </div>
  );
}

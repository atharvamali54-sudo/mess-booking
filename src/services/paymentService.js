const DEFAULT_PAYMENT_API = import.meta.env.VITE_PAYMENT_API_URL || 'http://localhost:5000';

export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Initiates Razorpay Checkout using the same backend architecture as SpeedyHome (gharmita-in).
 * Calls:
 *  - GET  /api/config
 *  - POST /api/create-order
 *  - POST /api/verify-payment
 */
export const initiateRazorpayPayment = async ({
  amountInRupees,
  receiptId,
  customerName,
  customerPhone,
  description,
  apiUrl = DEFAULT_PAYMENT_API
}) => {
  const baseUrl = apiUrl.replace(/\/$/, '');

  const scriptLoaded = await loadRazorpayScript();
  if (!scriptLoaded) {
    throw new Error('Razorpay SDK लोड होऊ शकले नाही. इंटरनेट कनेक्शन तपासा.');
  }

  // 1. Fetch public Razorpay Key ID from backend
  let keyId = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
  try {
    const cfgRes = await fetch(`${baseUrl}/api/config`);
    if (cfgRes.ok) {
      const cfg = await cfgRes.json();
      if (cfg.key_id) keyId = cfg.key_id;
    }
  } catch {
    // Backend might not be running locally
  }

  if (!keyId) {
    throw new Error(
      'Razorpay Key ID सेट नाही. `backend/.env` मध्ये तुमच्या SpeedyHome अकाउंटचे RAZORPAY_KEY_ID व RAZORPAY_KEY_SECRET टाकून `npm start` चालवा.'
    );
  }

  // 2. Create Razorpay Order on Backend
  const orderRes = await fetch(`${baseUrl}/api/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: amountInRupees,
      receipt: receiptId,
      notes: { description, customerName }
    })
  });

  if (!orderRes.ok) {
    const errData = await orderRes.json().catch(() => ({}));
    throw new Error(errData.error || 'Razorpay Order तयार होऊ शकली नाही.');
  }

  const orderData = await orderRes.json();

  // 3. Open Razorpay Checkout Modal
  return new Promise((resolve, reject) => {
    const options = {
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency || 'INR',
      name: 'मेस बुकिंग (Mess Booking)',
      description: description || 'Meal / Snacks Order',
      order_id: orderData.order_id,
      prefill: {
        name: customerName || '',
        contact: customerPhone || ''
      },
      theme: {
        color: '#ea580c'
      },
      modal: {
        ondismiss: () => {
          reject(new Error('पेमेंट रद्द केले (Payment Cancelled).'));
        }
      },
      handler: async (response) => {
        try {
          // 4. Verify signature on Backend
          const verifyRes = await fetch(`${baseUrl}/api/verify-payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.success) {
            reject(new Error(verifyData.message || 'पेमेंट व्हेरिफिकेशन अयशस्वी झाले.'));
            return;
          }

          resolve({
            paymentId: response.razorpay_payment_id,
            orderId: response.razorpay_order_id,
            status: 'Paid Online (Razorpay)'
          });
        } catch (err) {
          reject(err);
        }
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'पेमेंट अयशस्वी झाले.'));
    });
    rzp.open();
  });
};

// Same Razorpay Backend pattern as atharvamali54-sudo/gharmita-in (worker.js):
// Uses VITE_PAYMENT_API_URL if set, localhost:5000 when running locally, or direct Razorpay Checkout on GitHub Pages.
const DEFAULT_PAYMENT_API =
  import.meta.env.VITE_PAYMENT_API_URL ||
  (typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'http://localhost:5000'
    : '');
const PUBLIC_RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_live_TfQXrLjDz1z9nO';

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
 * Initiates Razorpay Checkout using the same SpeedyHome (gharmita-in) public key & UPI block config.
 * Uses backend order creation + signature verification when backend is running,
 * and falls back to direct Razorpay Checkout on static GitHub Pages.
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

  let keyId = PUBLIC_RAZORPAY_KEY_ID;
  let serverOrder = null;

  // Try optional backend for order_id + server verification (same as SpeedyHome / gharmita-in)
  if (baseUrl) {
    try {
      const cfgRes = await fetch(`${baseUrl}/api/config`);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        if (cfg.key_id) keyId = cfg.key_id;
      }

      const orderRes = await fetch(`${baseUrl}/api/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountInRupees,
          receipt: receiptId,
          notes: { description, customerName }
        })
      });

      if (orderRes.ok) {
        serverOrder = await orderRes.json();
      }
    } catch {
      // Backend not running locally; proceed with direct Razorpay Checkout (same as SpeedyHome)
    }
  }

  const amountInPaise = serverOrder?.amount || Math.round(Number(amountInRupees) * 100);

  return new Promise((resolve, reject) => {
    const options = {
      key: keyId,
      amount: amountInPaise,
      currency: serverOrder?.currency || 'INR',
      name: 'मेस बुकिंग (Mess Booking)',
      description: description || 'Meal / Snacks Order',
      ...(serverOrder?.order_id ? { order_id: serverOrder.order_id } : {}),
      prefill: {
        name: customerName || '',
        contact: customerPhone || ''
      },
      theme: {
        color: '#ea580c'
      },
      config: {
        display: {
          blocks: {
            upi: {
              name: 'Pay via UPI / QR (GPay, PhonePe, Paytm)',
              instruments: [{ method: 'upi' }]
            }
          },
          sequence: ['block.upi', 'block.other'],
          preferences: { show_default_blocks: true }
        }
      },
      modal: {
        ondismiss: () => {
          reject(new Error('पेमेंट रद्द केले (Payment Cancelled).'));
        }
      },
      handler: async (response) => {
        // Verify signature if serverOrder was created
        if (baseUrl && serverOrder?.order_id && response.razorpay_signature) {
          try {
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
          } catch (err) {
            reject(err);
            return;
          }
        }

        resolve({
          paymentId: response.razorpay_payment_id || `PAY_${Date.now()}`,
          orderId: response.razorpay_order_id || receiptId,
          status: 'Paid Online (Razorpay)'
        });
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      reject(new Error(resp?.error?.description || 'पेमेंट अयशस्वी झाले.'));
    });
    rzp.open();
  });
};

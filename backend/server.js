const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const Razorpay = require('razorpay');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10kb' }));

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId || !keySecret) {
  console.warn('[WARNING] RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET not set in backend/.env');
}

const razorpay = (keyId && keySecret)
  ? new Razorpay({ key_id: keyId, key_secret: keySecret })
  : null;

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Mess Booking Razorpay Payment Backend',
    key_configured: Boolean(keyId && keySecret)
  });
});

app.get('/api/config', (req, res) => {
  res.json({ key_id: keyId || '' });
});

app.post('/api/create-order', async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(503).json({ error: 'Razorpay credentials not configured in backend/.env' });
    }

    const numericAmount = Number(req.body.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }

    const amountInPaise = Math.round(numericAmount * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({ error: 'Minimum amount is ₹1 (100 paise)' });
    }

    const safeReceipt = String(req.body.receipt || `mess_${Date.now()}`)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 40);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: safeReceipt,
      notes: req.body.notes || { service: 'Mess Booking Food Order' }
    });

    res.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency
    });
  } catch (error) {
    console.error('[Razorpay Create Order Error]:', error);
    res.status(500).json({ error: error.message || 'Failed to create Razorpay order' });
  }
});

app.post('/api/verify-payment', (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, error: 'Missing payment verification fields' });
    }

    if (!keySecret) {
      return res.status(503).json({ success: false, error: 'Server payment secret not configured' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature);
    const receivedBuf = Buffer.from(razorpay_signature);
    const isValid =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid signature! Payment verification failed.' });
    }

    res.json({
      success: true,
      message: 'Payment signature verified successfully',
      payment_id: razorpay_payment_id,
      order_id: razorpay_order_id
    });
  } catch (error) {
    console.error('[Razorpay Verification Error]:', error);
    res.status(500).json({ success: false, error: 'Internal error while verifying payment' });
  }
});

app.listen(PORT, () => {
  console.log(`Mess Booking Razorpay server running on http://localhost:${PORT}`);
});

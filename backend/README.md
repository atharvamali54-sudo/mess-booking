# Mess Booking Razorpay Backend (`order_id` + Signature Verification)

## Render.com वर मोफत Host कसे करायचे:
1. [https://dashboard.render.com](https://dashboard.render.com) वर लॉगिन करा.
2. **New +** ➔ **Web Service** निवडा आणि `atharvamali54-sudo/mess-booking` ही Repository जोडा.
3. खालील सेटिंग्ज ठेवा:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. **Environment Variables** मध्ये हे टाका:
   - `RAZORPAY_KEY_ID` = `rzp_live_TfQXrLjDz1z9nO`
   - `RAZORPAY_KEY_SECRET` = *(तुमच्या Razorpay Dashboard मधून Secret Key)*
   - `ALLOWED_ORIGINS` = `https://atharvamali54-sudo.github.io,http://localhost:5173`
5. Deploy झाल्यावर मिळालेली लिंक (उदा. `https://mess-booking-payment-api.onrender.com`) Frontend ला जोडा!

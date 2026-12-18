# RN Web Studio — Replit-ready website

A responsive website-design agency site with service sections, concept portfolio previews, pricing, customer signup/login, project requests, customer dashboard, admin order management, and optional Razorpay checkout.

## Run on Replit
1. Create a new **Node.js** Repl.
2. Upload/extract these files into the Repl root (keep `public/` as a folder).
3. In the Shell, run `npm install`.
4. Copy `.env.example` to `.env` and set secure values.
5. Click **Run** (or run `npm start`).

## Demo login
Set these in Replit Secrets (or `.env`) to create your admin login:
- `ADMIN_EMAIL=admin@rnwebstudio.in`
- `ADMIN_PASSWORD=choose-a-new-strong-password`
- `SESSION_SECRET=use-a-long-random-secret`

Then log in with that email/password. The admin dashboard appears after login. Change the sample credentials before publishing.

## Enable online payments (Razorpay)
1. Create/verify your Razorpay merchant account.
2. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` to Replit Secrets.
3. Restart the app. Checkout uses Razorpay's hosted checkout and verifies the payment signature on the server.

Without Razorpay keys, the website still runs; it saves the customer's project request and displays a message that payment setup is pending. Never put the secret key in frontend code.

## Important before going live
- Prices are sample starting prices. Edit `plans` in `server.js` and the pricing text in `public/index.html` to match your actual offers.
- Replace concept previews with real client work only after you have permission; current portfolio panels are clearly concept previews.
- Add your real phone/WhatsApp, business email, address, privacy policy, terms, refund/cancellation policy, and domain.
- Add persistent database storage and a production session store before handling real customer data at scale. This starter stores records in `data.json`, which is suitable for a prototype but not a robust production database.
- Configure HTTPS and secure Replit Secrets. Do not share admin credentials.
- Online payment activation requires a Razorpay merchant account and API keys. Do not collect card details yourself.

## Features
- Mobile responsive premium dark + lime visual identity
- Business, e-commerce, portfolio and custom website service cards
- Pricing package selection
- Customer signup/login with hashed passwords
- Authenticated project requests and order history
- Admin overview and order status updates
- Optional Razorpay order creation and server-side signature verification


## Contact details configured
- WhatsApp: +91 91660 99059
- Email: rajmeena1782010@gmail.com

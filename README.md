# HM Cycle — E-commerce Website (Surat)

Bicycle e-commerce website with a customer storefront and a super admin / admin panel, built with **Next.js 16**, **React 19**, **TypeScript** and **Tailwind CSS 4**.

> **Sample data mode:** the frontend runs on sample data saved in the browser (`src/commerce`). A separate backend will connect later — every change goes through `src/commerce/actions.ts`, so each action can be switched to an API call without changing the screens.

## Features

**Storefront**
- Home page built from sections managed by the super admin, with animations and an offer popup
- Category, brand, accessories and search listings with filters; product pages with gallery, stock and store availability
- Cart, wishlist, checkout (Cash on Delivery, Razorpay, Stripe, PayPal), order tracking and customer accounts
- Legal pages, About, FAQ, store locations and blog — all editable
- SEO and AEO: per-page metadata, JSON-LD (Organization, BicycleStore, Product, Article, FAQ, Breadcrumb), `sitemap.xml`, `robots.txt`

**Admin panel** (`/admin`)
- Products, categories, brands, coupons, customers
- Stock by warehouse, godown and floor, transfers and adjustments, full movement ledger
- Online orders, deliveries with tracking, shop counter billing (POS) and invoices
- Reports, staff roles and permissions, activity log, settings
- Website: Home Page Builder, Pages, Blog, SEO & AEO
- Integrations: WhatsApp (Meta Cloud API — chats, templates, bulk send, order automations) and Payment Gateways

Sample logins: `superadmin@hmcycle.com` / `super123`, `admin@hmcycle.com` / `admin123`, customer `customer@hmcycle.com` / `customer123`.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000 (shop) and http://localhost:3000/admin (admin).

## Environment variables

Copy `.env.example` to `.env.local` and fill in what you use. Secret keys are read **only on the server** and are never stored in the browser or the admin panel — the panel shows whether each key is set and can test it.

| Purpose | Variables |
|---|---|
| Site address | `NEXT_PUBLIC_SITE_URL` |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` |
| PayPal | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE` |
| WhatsApp | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_API_VERSION` |

Without payment keys, gateways in **Test** mode show a "Sample" payment so the checkout can be tried. Without WhatsApp keys, sample mode saves messages without sending them.

## Deploy on Vercel

1. Import this repository in Vercel (framework: Next.js; build command `npm run build`).
2. Add the environment variables above in **Project → Settings → Environment Variables**, then redeploy.
3. Add the webhook URLs shown in **Admin → Payment Gateways** and **Admin → WhatsApp → Settings** to Razorpay, Stripe and Meta.
4. Submit `https://your-domain/sitemap.xml` in Google Search Console.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run db:*` | Prisma commands for the future database backend |

# Rooms Near Me (`roomsnearme-v2`)

Full-stack real estate and room rental management platform built with **Payload CMS 3.x**, **Next.js 15 (App Router)**, **React 19**, **MongoDB**, **S3-compatible Storage**, **Nodemailer SMTP**, and **Tailwind CSS v4**.

---

## Tech Stack

- **Framework:** Next.js `15.5.x` (App Router) + React `19`
- **CMS & Backend:** Payload CMS `3.58.x` (`@payloadcms/next`, `@payloadcms/db-mongodb`, `@payloadcms/richtext-lexical`)
- **Plugins:** `@payloadcms/plugin-ecommerce`, `@payloadcms/plugin-form-builder`, `@payloadcms/plugin-seo`, `@payloadcms/storage-s3`
- **Database:** MongoDB (Mongoose adapter)
- **Email:** Nodemailer (`@payloadcms/email-nodemailer`)
- **Media Storage:** S3-compatible object storage (e.g., Supabase Storage S3 endpoint)
- **State & Styling:** Zustand, React Hook Form + Zod, Tailwind CSS v4, Radix UI

---

## Prerequisites

- **Node.js:** `22.x` (see `engines` in `package.json`)
- **Package Manager:** `npm` (or `pnpm` `^9 || ^10`)
- **Database:** MongoDB instance (MongoDB Atlas or local Docker MongoDB)
- **Object Storage:** S3-compatible bucket (e.g., Supabase Storage S3)
- **SMTP Server:** SMTP credentials for transactional & form emails

---

## 1. Installation

Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd roomsnearme-v2
npm install
```

*(If using `pnpm`, run `pnpm install` instead.)*

---

## 2. Environment Variables

Create a `.env.local` file for local development (and `.env.production` or platform environment variables for production). You can start from `.env.example`:

```bash
cp .env.example .env.local
```

Configure the required variables:

```env
# App URLs
NEXT_PUBLIC_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# MongoDB
DATABASE_URI=mongodb+srv://<user>:<password>@<cluster-host>/roomsnearme_v2

# Payload CMS Secret (generate a strong random string)
PAYLOAD_SECRET=<your-payload-secret>

# S3-Compatible Storage (used by @payloadcms/storage-s3)
S3_BUCKET=roomsnearme
S3_ACCESS_KEY_ID=<your-s3-access-key-id>
S3_SECRET_ACCESS_KEY=<your-s3-secret-access-key>
S3_REGION=ap-southeast-1
S3_ENDPOINT=https://<project-ref>.storage.supabase.co/storage/v1/s3

# SMTP Email (Nodemailer - port 587, STARTTLS / secure: false)
SMTP_PROVIDER=smtp
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=587
SMTP_USER=<your-smtp-user>
SMTP_PASS=<your-smtp-password>
SMTP_FROM=<from-email-address>
SMTP_HOST_URL=https://www.roomsnearme.in

# Payments & Integrations (optional / feature-specific)
UPI_ID=<your-upi-id>
NEXT_PUBLIC_UPI_ID=<your-upi-id>
GOOGLE_CLIENT_ID=<your-google-client-id>
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
NEXT_PUBLIC_MS_CLARITY_ID=<your-clarity-id>
```

> **Note:** `src/payload.config.ts` configures Nodemailer with `port: 587` and `secure: false` (STARTTLS). If your `SMTP_PASS` contains special characters like `"` or `&`, verify it is parsed properly by Next.js or wrap it in single quotes if needed.

---

## 3. Generate Payload Types & Import Map

Whenever you set up for the first time or modify Payload collections/globals, regenerate the TypeScript types and admin import map:

```bash
npm run generate:types
npm run generate:importmap
```

---

## 4. Run Locally

Start the development server (with Turbopack):

```bash
npm run dev
```

Or run a clean dev build without `.next` cache:

```bash
npm run devsafe
```

Open [http://localhost:3000](http://localhost:3000) in your browser:
- **Frontend:** `http://localhost:3000`
- **Payload Admin Panel:** `http://localhost:3000/admin`
- **GraphQL Playground:** `http://localhost:3000/api/graphql-playground`

---

## 5. Production Build & Start

Build and start the production server:

```bash
npm run build
npm run start
```

### Available NPM Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js dev server with Turbopack |
| `npm run devsafe` | Clear `.next` and start Next.js dev server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Run `next lint` |
| `npm run generate:types` | Regenerate `src/payload-types.ts` |
| `npm run generate:importmap` | Regenerate `src/app/(payload)/admin/importMap.js` |
| `npm run payload` | Run Payload CLI commands |

---

## 6. Docker Setup (Optional)

### Local Development with Docker Compose

`docker-compose.yml` starts the app alongside a local MongoDB service. It reads environment variables from `.env`:

```bash
cp .env.local .env
# Set DATABASE_URI=mongodb://mongo/roomsnearme_v2 in .env
docker compose up
```

### Production Container (`Dockerfile`)

The `Dockerfile` uses Next.js standalone output. Before building the Docker image, enable `output: 'standalone'` in `next.config.mjs`:

```js
const nextConfig = {
  output: 'standalone',
  // ...
}
```

---

## 7. Roles, Portals & Access Architecture

| Role | Portal | Route | Purpose |
| :--- | :--- | :--- | :--- |
| `admin` | Payload Admin Panel | `/admin` | Full CRUD and platform management across all collections and globals |
| `vendor` | Vendor Dashboard | `/dashboard` | Property owners managing room listings, availability, bookings, and UPI payout info |
| `customer` | Customer Account | `/my-account` | Renters managing bookings/orders, saved rooms, addresses, and account details |

- **Login / Registration:** `/auth` redirects users to their respective portal based on role.
- **Login-Gated Rooms:** Room listings (`/rooms` and `/rooms/[id]`) require authentication both in Payload collection access rules (`src/collections/Rooms.ts`) and on the frontend.

---

## Project Structure

```text
src/
├── access/          # Reusable Payload access control helpers
├── app/
│   ├── (frontend)/  # Public pages, /auth, /rooms, /dashboard, /my-account, /cart, /checkout
│   └── (payload)/   # Payload Admin (/admin) and REST/GraphQL APIs (/api/*)
├── collections/     # Payload collections (Users, Rooms, Bookings, Media, Posts, Reviews, etc.)
├── components/      # UI and feature components
├── globals/         # Payload globals (PaymentSettings)
├── lib/             # Shared utilities (axios, pricing, helpers)
├── payments/        # Custom ecommerce payment adapters
├── store/           # Zustand stores (auth-store, cart-store, app-store)
└── payload.config.ts
```

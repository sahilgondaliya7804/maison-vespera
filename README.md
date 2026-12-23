<div align="center">

# MAISON VESPERA

### Ultra-Luxury E-Commerce Storefront & Autonomous Multi-Region Executive Command Center

**Developed by [Sahil Gondaliya](https://github.com/sahilgondaliya)** · Ahmedabad Flagship, India

[![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18_Storefront-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Security](https://img.shields.io/badge/Auth-Zero--Trust_2FA_MFA-d9bc8c?style=for-the-badge&logo=auth0&logoColor=black)](#enterprise-security-architecture)
[![UI](https://img.shields.io/badge/Design-Optical_Liquid_Glass-8b5cf6?style=for-the-badge)](#visual-design-system)

</div>

---

## Live Links & Local Preview

> Both applications run as **isolated origins** for Zero-Trust security. Replace the production placeholders once deployed (e.g., Render, Railway, VPS, or Docker).

| Application | Local Preview (Active) | Production URL (After Deploy) |
|---|---|---|
| **Customer Storefront** | `http://localhost:8000` | `https://<your-storefront-domain>` |
| **Executive Admin Command Center** | `http://localhost:8001` | `https://<your-admin-domain>` |
| **Core REST API Health** | `http://localhost:8000/api/health` | `https://<your-storefront-domain>/api/health` |

---

## Overview

**Maison Vespera** is a dual-origin, full-stack luxury commerce platform inspired by global maisons and MNC retail operations:

1. **Customer Storefront (`Full-stack-ecommerce-web-app-main/`)** — A frosted glass luxury boutique featuring **29 authentic brand products** with verified studio photography, dedicated **Men** and **Women** salons, multi-currency pricing (**INR ₹**, USD, EUR, GBP, AED), **UPI Instant Pay**, Card Vault, Wallet, COD, automated HTML order confirmation emails, a Vespera Private Concierge drawer, and a full **Settings & Theme Studio**.
2. **Vespera Command Center (`admin-site/`)** — A completely separate, standalone **MNC-level Executive Admin Portal** protected by **2-step Zero-Trust authentication (Password + 6-digit MFA PIN)**, brute-force lockout, immutable audit logs, an **optical Liquid Glass UI**, live **Operational War Room**, **Multi-Region GST/VAT Tax Engine**, **Smart OMS & Warehouse Auto-Routing**, **Enterprise PIM Bulk Studio**, **Automated Gateway Reconciliation**, **AI Co-Pilot & Demand Forecasting**, **No-Code Workflow Triggers**, **One-Click Rollback Sandbox**, and a **Granular 5-Role RBAC Matrix**.

---

## System Architecture

```mermaid
flowchart LR
  C["Customer Browser"] -->|"HTTP :8000"| SF["Storefront SPA (React 18)"]
  SF -->|"/api/*"| API["Express Core API (:8000)"]
  A["Executive Browser"] -->|"HTTP :8001"| ADM["Admin Portal (Liquid Glass SPA)"]
  ADM -->|"Same-Origin Proxy /api/*, /images/*"| API
  API --> SEC["Zero-Trust Auth & MFA Middleware"]
  API --> DE["Data Engine (MongoDB or JSON Vault)"]
  API --> EE["Enterprise Engine (Regions, OMS, AI, Rollback)"]
  API --> ML["Automated HTML Mailer"]
```

- **Database Flexibility**: Connects to **MongoDB** when `DATABASE_URL` is configured, and automatically falls back to a persistent atomic JSON engine (`data/vespera-db.json` & `data/enterprise-state.json`) for zero-config local execution.
- **Origin Isolation**: Administration is completely removed from the customer storefront; `/admin/*` on `:8000` directs operators to the isolated Command Center on `:8001`.

---

## Storefront Features (`:8000`)

- **Real Brand Catalog (`29` Products, `6` Categories, `13` Subcategories)**
  - **Men (`15` items · 7 sections)**: Watches (*Rolex Daytona, Patek Philippe Nautilus 5711R, Omega Speedmaster*), Tops (*Ralph Lauren Purple Label, Prada*), Bottoms (*Zegna, Tom Ford*), Outerwear (*Burberry, Tom Ford*), Formalwear (*Tom Ford Tuxedo, Zegna Evening Suit*), Footwear (*Berluti, Gucci*), Accessories (*Louis Vuitton Keepall, Cartier Santos Sunglasses*).
  - **Women (`13` items · 6 sections)**: Dresses (*Valentino, Dior*), Tops (*Chanel, Dior*), Bottoms (*Saint Laurent, Gucci*), Outerwear (*Burberry, Prada*), Footwear (*Christian Louboutin, Jimmy Choo*), Accessories (*Hermès Birkin 30, Cartier Panthère, Bottega Veneta Jodie*).
  - **Unisex (`1` item)**: *Tom Ford Oud Wood Private Blend*.
- **Studio Gallery Image Framing**: Every product photo is a verified real brand photograph displayed inside unified warm stone vitrines (`object-fit: contain` + `mix-blend-mode: multiply`) so silhouettes are never cropped.
- **Frosted Glass UI & 4 Live Themes**: `Noir`, `Emerald`, `Sapphire`, and `Crimson`.
- **Multi-Currency Support**: `INR ₹` (default), `USD $`, `EUR €`, `GBP £`, and `AED`.
- **Checkout & Payments**: **UPI Instant Pay**, Saved Card Vault, Privé Wallet, Cash on Delivery (COD), gift wrap messaging, and privilege coupon codes (`VESPERA20`, etc.).
- **Automated HTML Order Receipts**: Every order generates and archives a full HTML confirmation email viewable directly inside Order History.
- **Settings & Theme Studio (`/settings`)**: Themes, preferred currency & notifications, saved delivery locations (Ahmedabad flagship defaults), and saved wallet/UPI/cards vault.
- **Private Concierge Drawer & Wishlist**: Live product recommendations, instant search, quick-view modal, and recently inspected archive (auto-synced to live catalog).

---

## Executive Admin Command Center (`:8001`)

**18 unified live modules** designed with a true **optical Liquid Glass UI** (animated fluid aurora orbs, refractive meniscus rims, diagonal specular gloss, smoked-glass inputs, floating sidebar & topbar, and live blur intensity selector: `Subtle 14px` / `Frosted 28px` / `Ultra Liquid 44px`).

### Global Command
- **Executive Overview** — Live KPI strip with SVG sparklines, 6-month revenue trajectory area chart, payment method mix donut, top luxury maisons, department split, recent orders, and audit stream.
- **Live Operational War Room (`#warroom`)** — 5-second auto-refreshing command wall with regional beacons, anomaly banners, hub utilization gauges, SOC stream, and one-click execution actions.
- **AI Co-Pilot & Demand Forecasting (`#copilot` + `Ctrl+J` Drawer)** — Interactive Q&A over live store data, 30-day SKU velocity forecasts (days-to-stockout & recommended reorder qty), and real-time anomaly alerts.
- **Financial Analytics (`#analytics`)** — Brand leaderboard, section performance, category breakdown, and bestselling SKUs.

### Multi-Region, OMS & PIM
- **Regions & Localized Tax Engine (`#regions`)** — 5 global storefronts under one login: **India (`IN`, GST 18%)**, **EU (`EU`, VAT 22%)**, **UK (`UK`, VAT 20%)**, **Middle East (`AE`, VAT 5%)**, **North America (`US`, Sales Tax 8.875%)**, with live FX/tax editing and a **Landed Price & Tax Simulator**.
- **Smart OMS & Warehouse Auto-Routing (`#oms`)** — 4 bonded luxury hubs (`AMD-01`, `MIL-02`, `LON-03`, `DXB-04`), SLA tracking, armored courier partners, one-click Auto-Route Engine, and manual override.
- **Orders & Fulfillment (`#orders`)** — Search, status filter chips, and slide-over **Order Inspector & Timeline Drawer**.
- **Enterprise PIM Bulk Studio (`#pim`)** — Multi-select bulk edits (`+5% Price`, `-5% Price`, `+10 Stock`, `Set Badge`, `Feature Selected`) with localized GST/VAT shelf pricing and automatic **pre-edit rollback snapshots**.
- **Products & Inventory Master (`#products`)** & **Taxonomy (`#taxonomy`)** — Full CRUD, inline `+`/`-` stock steppers, low-stock filters, and verified brand asset presets.

### Finance, Growth & Autonomous Governance
- **Automated Reconciliation (`#reconciliation`)** — Ledger comparison across UPI Instant, Card Vault, Wallet, and COD with fee rates, net settlement, variance status, and run history.
- **Client CRM & Granular RBAC (`#customers`)** — Customer lifetime spend, account suspension, VIP tiers, and interactive **5-Role × 11-Permission Enterprise RBAC Matrix**.
- **Coupons & Waitlist (`#marketing`)** & **Mail Dispatch Center (`#emails`)** — Promo vault, waitlist CSV export, and sandboxed `<iframe sandbox="">` HTML email viewer.
- **No-Code Workflow Triggers (`#workflows`)** — Persistent `IF → THEN` automation rules evaluated live against stock, order value, SLA, and auth telemetry.
- **One-Click Rollback Sandbox (`#snapshots`)** — Point-in-time snapshots with **Dry-Run Diff Preview** and **atomic rollback**.
- **Security & Audit Logs (`#security`)**, **Admin Profile (`#profile`)**, **Console Settings (`#settings`)**, and **Universal `Ctrl/Cmd + K` Command Palette**.

---

## Enterprise Security Architecture

- **2-Step Executive Authentication**: Step 1 validates `scrypt` salted password hash + `admin` role + `!suspended` flag and issues a **5-minute `admin-mfa-challenge` JWT**. Step 2 verifies the **6-digit MFA PIN** via SHA-256 + `crypto.timingSafeEqual` and issues an **8-hour `admin-portal` scoped JWT**.
- **Strict Scope Isolation**: Storefront tokens cannot access `/api/admin/*` (`401`). Admin demo-login on `/api/auth/demo-login` is blocked (`403`).
- **Brute-Force Lockout**: 5 failed login/MFA attempts trigger a **15-minute IP+Email lockout** (`429`).
- **Hardened HTTP Headers**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, strict `Content-Security-Policy`, and `X-Request-ID` tracing.
- **Client-Side Defenses**: `sessionStorage` token storage, configurable **idle auto-lock**, XSS-escaped rendering, sandboxed email iframe preview, and **CSV formula-injection sanitization** (`=`, `+`, `-`, `@`).

---

## Project Structure

```text
Vespera-store/
├── README.md                              # GitHub README (this file)
├── PROJECT_DOCUMENTATION.md               # Full technical & API documentation
├── admin-site/                            # Standalone Executive Admin Portal (:8001)
│   ├── server.js                          # Hardened HTTP server + same-origin proxy
│   └── public/
│       ├── index.html                     # 2FA Login Gate & 18-module shell
│       ├── admin.css                      # Optical Liquid Glass UI stylesheet
│       ├── charts.js                      # Dependency-free interactive SVG charts
│       ├── enterprise.js                  # War Room, Tax, OMS, PIM, AI, Workflows, Sandbox, Profile
│       └── app.js                         # Core state, Auth, CRUD, Ctrl+K Palette
└── Full-stack-ecommerce-web-app-main/     # Storefront & Core API (:8000)
    ├── server.js                          # Express server + CORS + Helmet + Request-ID
    ├── middlewares/
    │   ├── auth.js                        # Native HS256 JWT + RS256 Firebase verifier
    │   └── adminSecurity.js               # 2FA MFA, lockout, RBAC scope, CSV sanitizer
    ├── services/
    │   ├── dataEngine.js                  # MongoDB / atomic JSON vault + audit logger
    │   ├── enterpriseEngine.js            # Multi-region, OMS, AI forecast, snapshots
    │   └── mailer.js                      # Automated HTML order confirmation mailer
    ├── routes/
    │   ├── admin.js                       # 2FA auth, profile, overview, exports, audit
    │   └── enterprise.js                  # War Room, GST/VAT, OMS, PIM, Co-Pilot, Workflows
    ├── data/
    │   └── seedData.js                    # 29 real brand products, categories, subs, coupons
    └── client/                            # React 18 customer storefront
        ├── public/images/brands/          # 29 verified real brand product photos
        └── src/                           # Pages, components, frosted glass themes
```

---

## Local Setup & Run Guide

### Prerequisites
- **Node.js** `v18+` (tested on `v26.8.1`)
- **npm**

### 1. Start Customer Storefront & Core API (`:8000`)
```bash
cd Full-stack-ecommerce-web-app-main
npm install
# Optional: build React client if you edit client/src
cd client && npm install && npm run build && cd ..
node server.js
```
Open **http://localhost:8000**.

### 2. Start Standalone Executive Admin Portal (`:8001`)
Open a second terminal from the repository root:
```bash
node admin-site/server.js
```
Open **http://localhost:8001**.

### Environment Variables (Recommended for Production)
Create `Full-stack-ecommerce-web-app-main/.env`:
```env
PORT=8000
JWT_SECRET=replace_with_strong_random_secret
ADMIN_MFA_PIN=replace_with_6_digit_pin
DATABASE_URL=mongodb+srv://...   # Optional; uses local JSON engine when omitted
```

---

## Default Credentials (Local Demo)

| Portal | Email | Password | 2FA MFA PIN |
|---|---|---|---|
| **Executive Admin (`:8001`)** | `atelier@vespera.luxury` | `SAHIL@7816` | `202601` |
| **VIP Client (`:8000`)** | `client@vespera.luxury` | `VesperaVIP2026!` | N/A |

> **Security Note**: Rotate `JWT_SECRET`, `ADMIN_MFA_PIN`, and all demo passwords before deploying to a public environment.

---

## Flagship Contact & Attribution

- **Flagship Salon**: Sindhu Bhavan Marg, Bodakdev, Ahmedabad, Gujarat 380054, India
- **Concierge Phone**: `+91 98252 65692`
- **Email**: `concierge@vespera.luxury`
- **Developed by**: **Sahil Gondaliya**

<div align="center">
  <sub>Built with precision, Zero-Trust security, and optical Liquid Glass craft.</sub>
</div>

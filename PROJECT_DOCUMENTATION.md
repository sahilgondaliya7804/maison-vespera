# Maison Vespera — Complete Project & Technical Documentation

**Version**: 1.0 (Launch Ready)  
**Author & Lead Developer**: Sahil Gondaliya  
**Flagship Location**: Sindhu Bhavan Marg, Bodakdev, Ahmedabad, Gujarat 380054, India  
**Contact**: `+91 98252 65692` · `concierge@vespera.luxury`

---

## 1. Executive Summary

Maison Vespera is a dual-origin, full-stack luxury e-commerce ecosystem combining:
- A **Customer Storefront** (`http://localhost:8000`) serving **29 authentic luxury brand products** across **Men** and **Women** salons with real studio photography, frosted glass UI, multi-currency conversion (`INR`, `USD`, `EUR`, `GBP`, `AED`), UPI Instant checkout, automated HTML order receipts, and a comprehensive Settings Studio.
- An **Isolated Autonomous Executive Command Center** (`http://localhost:8001`) designed to MNC standards with **18 integrated modules**, **optical Liquid Glass UI**, **2-step Zero-Trust MFA authentication**, **multi-region GST/VAT tax engine**, **smart OMS warehouse auto-routing**, **bulk PIM studio**, **financial gateway reconciliation**, **predictive AI Co-Pilot**, **no-code workflow triggers**, **one-click rollback sandboxes**, and **granular 5-role RBAC**.

---

## 2. Live & Deployment Endpoints

| Service | Local URL | Default Port | Proxy / Host |
|---|---|---|---|
| Customer Storefront (React 18) | `http://localhost:8000` | `8000` | Express static (`client/build`) |
| Core Backend REST API | `http://localhost:8000/api/*` | `8000` | Express 4 + Helmet + CORS |
| Executive Admin Command Center | `http://localhost:8001` | `8001` | Standalone Node HTTP server (`admin-site/server.js`) |
| Admin Same-Origin Proxy | `http://localhost:8001/api/*` | `8001` | Proxies to `127.0.0.1:8000` |

> **Deployment Checklist**:
> 1. Provision MongoDB Atlas (`DATABASE_URL`) or persist `data/` volume.
> 2. Set strong `JWT_SECRET`, `ADMIN_MFA_PIN`, `PORT`, `ADMIN_PORT`, `API_HOST`, `API_PORT`.
> 3. Place both origins behind HTTPS reverse proxy (Nginx / Cloudflare / Caddy / Render).
> 4. Add production domains to `ALLOWED_ORIGINS` in `Full-stack-ecommerce-web-app-main/server.js`.
> 5. Update `README.md` with your live public URLs.

---

## 3. Data Model & Persistence

### Storage Engine (`services/dataEngine.js`)
- Supports **MongoDB (Mongoose 6)** when `DATABASE_URL` is present.
- Automatically activates **Vespera Local Persistent Engine** (`data/vespera-db.json`) when `DATABASE_URL` is absent, using atomic temp-file-rename writes to prevent partial corruption.

### Enterprise State Engine (`services/enterpriseEngine.js`)
- Persists to `data/enterprise-state.json`:
  - `regions` — 5 global storefronts (`IN`, `EU`, `UK`, `AE`, `US`) with FX, tax regime (`GST`, `VAT`, `Sales Tax`), rates, HSN codes, and duty thresholds.
  - `warehouses` — 4 bonded hubs (`AMD-01`, `MIL-02`, `LON-03`, `DXB-04`) with capacity, courier, SLA hours, and climate specs.
  - `orderRouting` — Automated or manually overridden order-to-warehouse assignments.
  - `reconciliationRuns` — Ledger verification runs across payment gateways.
  - `workflows` — No-code `IF → THEN` automation triggers with execution counts.
  - `rolesMatrix` — 5 enterprise roles × 11 granular permissions.
  - `snapshots` — Up to 20 point-in-time snapshots of products, regions, workflows, and warehouses for dry-run diffs and atomic rollback.

---

## 4. Complete Product Catalog Summary

| Department | Section | Brands Included | Count |
|---|---|---|---|
| **Men** | Watches | Rolex, Patek Philippe, Omega | 3 |
| **Men** | Tops | Ralph Lauren Purple Label, Prada | 2 |
| **Men** | Bottoms | Zegna, Tom Ford | 2 |
| **Men** | Outerwear | Burberry, Tom Ford | 2 |
| **Men** | Formalwear | Tom Ford, Zegna | 2 |
| **Men** | Footwear | Berluti, Gucci | 2 |
| **Men** | Accessories | Louis Vuitton, Cartier | 2 |
| **Women** | Dresses | Valentino, Dior | 2 |
| **Women** | Tops | Chanel, Dior | 2 |
| **Women** | Bottoms | Saint Laurent, Gucci | 2 |
| **Women** | Outerwear | Burberry, Prada | 2 |
| **Women** | Footwear | Christian Louboutin, Jimmy Choo | 2 |
| **Women** | Accessories | Hermès, Cartier, Bottega Veneta | 3 |
| **Unisex** | Accessories | Tom Ford (Oud Wood Private Blend) | 1 |
| **Total** | **13 sections** | **20 luxury maisons** | **29 SKUs** |

All 29 images are verified real brand photographs stored in `client/public/images/brands/`.

---

## 5. REST API Reference

### A. Public & Customer APIs (`:8000`)
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & engine health probe |
| `GET` | `/api/products/:count` | Public | List products |
| `GET` | `/api/product/:slug` | Public | Single product details |
| `POST` | `/api/search/filters` | Public | Filter by query, price, category, gender, section, brand |
| `GET` | `/api/categories` | Public | List departments/categories |
| `GET` | `/api/subs` | Public | List subcategories |
| `GET` | `/api/coupons` | Public | List privilege coupons |
| `POST` | `/api/newsletter` | Public | Join private waitlist |
| `POST` | `/api/auth/register` | Public | Register customer account |
| `POST` | `/api/auth/login` | Public | Customer login (HS256 JWT) |
| `POST` | `/api/auth/demo-login` | Public | VIP client preview only (`role: "admin"` returns `403`) |
| `POST` | `/api/current-user` | `authCheck` | Active customer profile |
| `GET/POST` | `/api/user/wishlist` | `authCheck` | Manage wishlist |
| `GET` | `/api/user/orders` | `authCheck` | Order history & timeline |
| `GET` | `/api/user/emails` | `authCheck` | Customer HTML confirmation email archive |
| `PUT` | `/api/user/profile` | `authCheck` | Update customer profile |

### B. Zero-Trust Admin & Executive APIs (`:8001` Proxy → `:8000`)
All `/api/admin/*` endpoints (except `/auth/login` & `/auth/mfa`) require **`scope: "admin-portal"` JWT** issued after 2-step authentication.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/admin/auth/login` | Step 1: Verify `scrypt` password → 5m MFA challenge JWT |
| `POST` | `/api/admin/auth/mfa` | Step 2: Verify 6-digit PIN (`timingSafeEqual`) → 8h `admin-portal` JWT |
| `GET` | `/api/admin/auth/session` | Validate active session & expiry |
| `POST` | `/api/admin/auth/logout` | End session & record audit log |
| `GET/PUT` | `/api/admin/profile` | Read & update executive identity / office address |
| `PUT` | `/api/admin/profile/password` | Rotate master password (verifies current password) |
| `GET` | `/api/admin/overview` | Executive KPIs, series, payment mix, brand/gender splits |
| `GET` | `/api/admin/orders` | All customer orders |
| `PUT` | `/api/admin/order-status` | Transition fulfillment status + tracking note |
| `GET` | `/api/admin/customers` | Enriched client CRM directory (no `passwordHash`) |
| `PUT` | `/api/admin/customers/:id` | Update role, VIP tier, or suspend/restore account |
| `GET` | `/api/admin/emails` | Global dispatched HTML order receipts |
| `GET` | `/api/admin/subscribers` | Newsletter waitlist entries |
| `GET/POST` | `/api/admin/audit-logs` | Read/filter or append immutable audit log events |
| `GET` | `/api/admin/security-status` | Runtime telemetry, active lockouts, RBAC posture |
| `GET` | `/api/admin/export/:entity` | Formula-sanitized CSV export (`orders`, `products`, `customers`, `audit-logs`, `subscribers`) |

### C. Autonomous Enterprise MNC APIs
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/admin/enterprise/warroom` | Live War Room pulse payload |
| `GET/PUT` | `/api/admin/enterprise/regions(/:code)` | Multi-region storefront & GST/VAT/FX engine |
| `GET` | `/api/admin/enterprise/oms` | Bonded hubs + routed order queue |
| `POST` | `/api/admin/enterprise/oms/auto-route` | Execute smart warehouse auto-routing |
| `PUT` | `/api/admin/enterprise/oms/route/:orderId` | Manual hub override |
| `POST` | `/api/admin/enterprise/pim/bulk` | Bulk price/stock/badge/featured edit (auto-snapshots first) |
| `GET` | `/api/admin/enterprise/reconciliation` | Payment gateway reconciliation breakdown |
| `POST` | `/api/admin/enterprise/reconciliation/run` | Execute automated reconciliation run |
| `GET/POST` | `/api/admin/enterprise/copilot(/ask)` | Predictive 30d demand forecast, anomalies & Q&A |
| `GET/POST/PUT/DELETE` | `/api/admin/enterprise/workflows(/:id)` | Manage no-code workflow automation rules |
| `POST` | `/api/admin/enterprise/workflows/run` | Evaluate live rule engine |
| `GET/POST` | `/api/admin/enterprise/snapshots` | List & capture rollback snapshots |
| `GET` | `/api/admin/enterprise/snapshots/:id/preview` | Dry-run diff vs live state |
| `POST` | `/api/admin/enterprise/snapshots/:id/rollback` | One-click atomic rollback |
| `GET/PUT` | `/api/admin/enterprise/rbac(/:code)` | Read & edit granular 5-role permission matrix |

---

## 6. Keyboard Shortcuts (Admin Command Center)

- **`Ctrl + K` / `Cmd + K`** — Universal Command Palette (jump to any view, order, product, or one-click automation).
- **`Ctrl + J` / `Cmd + J`** — Open / toggle floating AI Co-Pilot Drawer from any screen.
- **`Esc`** — Close active modal, drawer, or command palette.

---

## 7. Security Posture Summary

- Password hashing: Node native `crypto.scryptSync` (16-byte random salt, 64-byte key) + `timingSafeEqual`.
- MFA PIN verification: SHA-256 + `timingSafeEqual`.
- Rate limiting: 5 failed attempts per IP+Email trigger 15-minute lockout (`HTTP 429`).
- Token isolation: `admin-mfa-challenge` (5m), `admin-portal` (8h), storefront tokens rejected on `/api/admin/*`.
- Browser protections: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, strict `CSP`, `sessionStorage` token storage, idle auto-lock, sandboxed HTML email previews, XSS escaping, CSV formula-injection shield.
- Zero `passwordHash` values exposed in any API response.

---

## 8. Suggested GitHub Repository Metadata

- **Repository Name**: `maison-vespera-luxury-commerce`
- **Short Description**: *Ultra-luxury MERN e-commerce storefront & standalone Zero-Trust 2FA MNC Executive Admin Portal with optical Liquid Glass UI, Multi-Region GST/VAT, Smart OMS, Bulk PIM, AI Co-Pilot, and Rollback Sandbox.*
- **Topics / Tags**: `ecommerce`, `mern-stack`, `react`, `nodejs`, `express`, `admin-dashboard`, `glassmorphism`, `liquid-glass`, `zero-trust`, `mfa`, `rbac`, `gst`, `oms`, `pim`, `luxury-retail`
- **`.gitignore` Reminder**: Do **not** commit `.env`, `node_modules/`, `config/fbServiceAccountKey.json`, or production database dumps.

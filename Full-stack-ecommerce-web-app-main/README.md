# Maison Vespera — Luxury Full-Stack E-Commerce Flagship

Maison Vespera is a production-ready, full-stack luxury e-commerce platform built with React, Redux, Ant Design, Node.js, Express, and a Dual-Engine Persistence Layer (MongoDB via Mongoose with automatic fallback to a zero-config persistent local database in `data/vespera-db.json`).

## Key Capabilities

- **Ultra-Luxury Editorial Storefront**: Asymmetric hero showcase, live multi-currency switcher (`USD`, `EUR`, `GBP`, `AED`), `Cmd/Ctrl + K` Spotlight Search modal with instant product lookup, Quick View modal, and Recently Inspected rail.
- **Composable Atelier Catalog (`/shop`)**: Combine keyword search, price range slider, departments, specialist capsules, maison brands, palette finishes, rating threshold, express courier eligibility, immediate stock toggle, and sorting simultaneously.
- **Rich Product Detail Pages (`/product/:slug`)**: Multi-image gallery, finish & edition/size selectors, inventory alerts, technical specification tables, craftsmanship provenance, and verified client reviews with ratings.
- **Slide-Over Bag, Privilege Codes & Payment Vault**: Live cart drawer with quantity steppers and free-courier threshold, checkout address management, privilege code validation (`VESPERA20`, `ATELIER15`, `PRIVILEGE30`), gift presentation notes, Stripe Elements / Vespera Private Vault Card Checkout, and White-Glove Cash on Delivery.
- **Client Portal**: Order history with 4-stage visual fulfillment tracking and downloadable `@react-pdf/renderer` invoices, private wishlist, and profile/password management.
- **Executive Admin Command Center (`/admin/dashboard`)**: Gross revenue, order count, average order value, low-stock alerts, department revenue breakdown, order status fulfillment queue, and full CRUD studios for editions, departments, capsules, and privilege codes.
- **Zero-Config Reliability**: Works immediately without external `.env`, MongoDB, Stripe, or Cloudinary keys, while supporting all of them seamlessly when configured.

## Quick Start

1. Start the backend server (from `Full-stack-ecommerce-web-app-main`):
   ```bash
   npm start
   ```
   The API listens on `http://localhost:8000` and serves the built client automatically if `client/build` exists.

2. For frontend development (from `Full-stack-ecommerce-web-app-main/client`):
   ```bash
   npm start
   ```
   Opens `http://localhost:3000`. To create a production build:
   ```bash
   npm run build
   ```

## Demo Access

On `/login`, use the **One-Click Preview Access** buttons for instant sign-in:
- **VIP Client**: `client@vespera.luxury` / `VesperaVIP2026!`
- **Atelier Admin**: `atelier@vespera.luxury` / `VesperaAdmin2026!`

# Ember — Artisanal Culinary Delivery Platform

**Live Application:** https://aimlikearjun.github.io/ember/

Ember is a full-featured culinary delivery platform combining a modern dark-editorial web application (`web/`) with a modular C++17 console order engine (`cpp/`).

---

## Capabilities

- **Discovery & Menus** — Browse curated kitchens, filter by cuisine or vegetarian preference, sort by rating/ETA/delivery fee, search across dishes, and build orders with live quantity controls.
- **Billing, GST & Coupons** — Automated 5% GST calculation, threshold-based free delivery, and promo code validation (`EMBER20`, `GOLD150`, `FIRST25`, `FREEDEL`).
- **Checkout & Payment Simulation** — Simulated UPI QR/handle authorization, interactive metallic Card checkout, Ember Wallet balance deduction & instant top-up, and Cash on Delivery.
- **Live Delivery Tracking & Invoices** — Animated courier route canvas, 5-stage live order progression, cancellation with automatic wallet refund, complete order history with one-click reorder, and printable/downloadable Tax Invoices.
- **Restaurant Studio** — Add new kitchens, manage dish catalogs (add, toggle availability, remove), edit live prices inline, perform bulk percentage adjustments, and undo recent price updates.
- **Sales & Revenue Insights** — Live revenue KPIs, custom SVG trajectory chart, kitchen revenue share leaderboard, top-performing dishes, and one-click CSV/JSON exports.

---

## Architecture

```text
ember/
├── web/                  # Vite + React + TypeScript + Vanilla CSS web application
│   ├── src/core/         # Billing, GST, coupon, analytics, and unit tests
│   ├── src/state/        # Persistent React state store
│   ├── src/components/   # Atmospheric canvas, delivery map, bag drawer, payment & invoice modals
│   └── src/views/        # Discover, Track, Restaurant Studio, Insights
└── cpp/                  # Modular C++17 console application (VS Code / Code::Blocks / Visual Studio)
    ├── include/          # OOP domain headers, polymorphic discount/payment strategies, mergeSort/binarySearch
    ├── src/              # Binary (.dat) & text (.csv / invoice .txt) file handling, CLI driver
    └── tests/            # Automated C++17 engine verification suite
```

---

## Quick Start

### Web Application
```bash
cd web
npm install
npm run dev          # Local development server
npm test             # Run billing & analytics unit tests
npm run build        # Production web bundle (dist/)
npm run build:standalone  # Single-file portable HTML (dist-standalone/)
```

### C++17 Console Application
```bash
cd cpp
make all             # Compiles bin/ember_cli with -std=c++17 -Wall -Wextra -Werror
make test            # Builds and runs automated C++ verification suite
make run             # Launches interactive console application
```

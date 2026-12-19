# Kanchan Inn — Hotel & Resort

Interactive UI design for **Kanchan Inn** covering both the **Guest Website** (10 public pages) and the **Staff Management Portal** (11 operational modules), configured for **10 rooms** (8 Deluxe Rooms + 2 Executive Rooms).

## Structure

- `index.html` — Semantic app shell, Google Fonts (`Cormorant Garamond`, `DM Sans`, `JetBrains Mono`), Lucide icons, modals, mobile drawer & cookie consent banner.
- `styles.css` — Deep forest green, antique gold & warm sand editorial design system (responsive desktop & mobile).
- `data.js` — Shared client-side state persisted in `localStorage` with sample demonstration data (all guest names, bookings & payments are fictitious placeholders).
- `app.js` — Complete SPA router & interactive workflows across guest pages and staff portal modules.
- `assets/` — High-resolution editorial hotel photography for hero, rooms, venues & facilities.

## Pages & Modules

**Guest Website:** Home, Rooms, Weddings, Venues, Facilities, Reserve a Stay, Contact, Payment (simulated Razorpay flow), Reservation Status, Staff Sign-in.

**Staff Portal:** Overview, Reservations (pricing approval, room assignment, check-in/out & Google review queue), Rooms & Inventory, Events & Enquiries (versioned quotations), Finance (CSV export), Housekeeping, Staff & Access (7-role RBAC switcher), Notifications, Schedule & Calendar (live IST clock), Integrations, Settings.

## Run Locally

Open `index.html` directly in a browser, or serve the folder with any static HTTP server.

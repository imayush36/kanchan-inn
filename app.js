/* =====================================================================
   KANCHAN INN — Guest Website & Staff Operations Platform UI
   Hash-based SPA Router · Live Shared State · Full Interactive Workflows
   ===================================================================== */

let CURRENT_ROLE = 'SUPER_ADMIN';
let ACTIVE_PORTAL_TAB = 'overview';
let RESERVATION_FILTER = 'ALL';
let EXPANDED_RES_ID = null;
let GUESTBOOK_INDEX = 0;
let PREFILL_BOOKING = { checkIn: isoDateOffset(3), checkOut: isoDateOffset(5), adults: 2, categoryId: 'deluxe' };
let IST_CLOCK_TIMER = null;
let LAST_STATUS_LOOKUP = null;
let LAST_PAY_LOOKUP = null;

/* =====================================================================
   UTILITIES
   ===================================================================== */
function formatINR(num) {
  return '₹' + Number(num || 0).toLocaleString('en-IN');
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[s]);
}

function getCategory(id) {
  return APP_STATE.categories.find(c => c.id === id) || APP_STATE.categories[0];
}

function calcNights(inDate, outDate) {
  if (!inDate || !outDate) return 1;
  const a = new Date(inDate);
  const b = new Date(outDate);
  const diff = Math.round((b - a) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
}

function getAvailableInventory(categoryId) {
  const cat = getCategory(categoryId);
  if (!cat) return 0;
  const heldOrActive = APP_STATE.reservations.filter(r =>
    r.categoryId === categoryId && ['AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN'].includes(r.status)
  ).reduce((sum, r) => sum + Number(r.rooms || 1), 0);
  return Math.max(0, cat.inventory - heldOrActive);
}

function nowISTString() {
  try {
    return new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true
    }) + ' IST';
  } catch (e) {
    return 'Just now · IST';
  }
}

function statusBadge(status) {
  const map = {
    PENDING_APPROVAL: ['badge--pending', 'Pending approval'],
    AWAITING_PAYMENT: ['badge--awaiting', 'Awaiting payment'],
    CONFIRMED: ['badge--confirmed', 'Confirmed'],
    CHECKED_IN: ['badge--checkedin', 'Checked in'],
    CHECKED_OUT: ['badge--checkedout', 'Checked out'],
    EXPIRED: ['badge--danger', 'Expired'],
    REJECTED: ['badge--danger', 'Rejected'],
    CANCELLED: ['badge--danger', 'Cancelled'],
    AVAILABLE: ['badge--confirmed', 'Available'],
    OCCUPIED: ['badge--awaiting', 'Occupied'],
    DIRTY: ['badge--pending', 'Dirty'],
    INSPECTED: ['badge--checkedin', 'Inspected'],
    MAINTENANCE: ['badge--danger', 'Maintenance'],
    PAID: ['badge--confirmed', 'Paid'],
    PENDING: ['badge--pending', 'Pending'],
    CAPTURED: ['badge--confirmed', 'Captured'],
    FAILED: ['badge--danger', 'Failed'],
    OPEN: ['badge--pending', 'Open'],
    IN_PROGRESS: ['badge--awaiting', 'In progress'],
    DONE: ['badge--confirmed', 'Done'],
    NEW: ['badge--pending', 'New'],
    CONTACTED: ['badge--awaiting', 'Contacted'],
    QUOTATION_SENT: ['badge--confirmed', 'Quotation sent'],
    SCHEDULED: ['badge--pending', 'Scheduled'],
    COMPLETED: ['badge--confirmed', 'Completed'],
    CONFIGURED: ['badge--confirmed', 'Configured'],
    'AWAITING SETUP': ['badge--neutral', 'Awaiting setup']
  };
  const [cls, label] = map[status] || ['badge--neutral', status];
  return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
}

function showToast(msg, type = 'ok') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    el.style.transition = 'all .25s ease';
    setTimeout(() => el.remove(), 260);
  }, 3600);
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function renderArtImg(src, alt, fallbackTone = 'emerald', label = '', badge = '') {
  const imgTag = src
    ? `<img src="${src}" alt="${escapeHtml(alt)}" loading="lazy" onerror="this.style.display='none'" />`
    : '';
  return `
    <div class="art-frame art-frame--${fallbackTone}">
      ${imgTag}
      ${badge ? `<span class="art-frame__badge">${escapeHtml(badge)}</span>` : ''}
      ${label ? `<span class="art-frame__label">${escapeHtml(label)}</span>` : ''}
    </div>
  `;
}

function addNotification(type, title, body) {
  APP_STATE.notifications.unshift({
    id: 'n' + Date.now(),
    type, title, body,
    time: nowISTString(),
    unread: true
  });
  saveState();
}

/* =====================================================================
   MODALS
   ===================================================================== */
function openModal(title, bodyHtml, footHtml = '') {
  const bd = document.getElementById('modal-backdrop');
  const dlg = document.getElementById('modal-dialog');
  dlg.innerHTML = `
    <div class="modal-head">
      <h3 id="modal-title">${title}</h3>
      <button type="button" class="modal-close" onclick="closeModal()" aria-label="Close modal">
        <i data-lucide="x"></i>
      </button>
    </div>
    <div class="modal-body">${bodyHtml}</div>
    ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}
  `;
  bd.classList.add('open');
  refreshIcons();
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    closeMobileDrawer();
  }
});

document.addEventListener('click', e => {
  if (e.target && e.target.id === 'modal-backdrop') {
    closeModal();
  }
});

/* Mobile Drawer */
function openMobileDrawer() {
  const d = document.getElementById('mobile-drawer');
  d.classList.add('open');
  d.setAttribute('aria-hidden', 'false');
}

function closeMobileDrawer() {
  const d = document.getElementById('mobile-drawer');
  d.classList.remove('open');
  d.setAttribute('aria-hidden', 'true');
}

/* Cookie Consent */
function initCookieBanner() {
  try {
    if (!localStorage.getItem('kanchan_inn_cookie_consent')) {
      setTimeout(() => {
        document.getElementById('cookie-banner').classList.add('show');
      }, 900);
    }
  } catch (e) {}
}

function handleCookieChoice(accepted) {
  try {
    localStorage.setItem('kanchan_inn_cookie_consent', accepted ? 'accepted' : 'declined');
  } catch (e) {}
  document.getElementById('cookie-banner').classList.remove('show');
  showToast(accepted ? 'Analytics consent saved (GA4 ready).' : 'Analytics declined. Essential storage only.');
}

/* Surface Switcher */
function switchSurface(surface) {
  if (surface === 'portal') {
    location.hash = `#/portal/${ACTIVE_PORTAL_TAB}`;
  } else {
    location.hash = '#/';
  }
}

/* =====================================================================
   GUESTBOOK DATA (Honest content — no fabricated reviews per NFR-09)
   ===================================================================== */
const GUESTBOOK_SPREADS = [
  {
    folio: 'Folio I · Guestbook',
    leftTitle: 'Stories written by real guests.',
    leftCopy: 'Kanchan Inn publishes zero fabricated reviews. Every word belongs on our verified Google Business Profile and Instagram journal.',
    rightEyebrow: 'Authentic voices',
    rightTitle: 'Read or share your stay on Google.',
    rightCopy: 'After every completed stay, checked-out guests receive one neutral Google review invitation — sent identically to every guest in line with Google policy.',
    caption: 'Page 1 of 3 · Verified links only'
  },
  {
    folio: 'Folio II · Celebrations',
    leftTitle: 'Weddings & moments worth keeping.',
    leftCopy: 'From twilight pheras beside the poolside garden to grand indoor receptions, each celebration is curated with dedicated in-house coordination.',
    rightEyebrow: 'Instagram Journal',
    rightTitle: 'Follow the seasons at Kanchan Inn.',
    rightCopy: 'Explore verified photographs of our architecture, courtyard pool, banquets and upcoming seasonal gatherings on our official profile.',
    caption: 'Page 2 of 3 · Celebrations & events'
  },
  {
    folio: 'Folio III · Hospitality',
    leftTitle: 'A welcoming address to pause.',
    leftCopy: '10 thoughtfully categorised rooms — 8 Deluxe and 2 Executive — paired with calm dining, swimming pool, fitness studio and parking.',
    rightEyebrow: 'Your feedback',
    rightTitle: 'Stayed with us recently?',
    rightCopy: 'Help future travellers plan their visit by leaving an honest review directly on our Google listing or writing to the front desk.',
    caption: 'Page 3 of 3 · Thank you for visiting'
  }
];

function turnGuestbook(delta) {
  const pages = document.querySelectorAll('.guestbook-page');
  pages.forEach(p => p.classList.add('turning'));
  setTimeout(() => {
    GUESTBOOK_INDEX = (GUESTBOOK_INDEX + delta + GUESTBOOK_SPREADS.length) % GUESTBOOK_SPREADS.length;
    const s = GUESTBOOK_SPREADS[GUESTBOOK_INDEX];
    const book = document.getElementById('guestbook-book');
    if (book) {
      book.innerHTML = renderGuestbookSpread(s);
      refreshIcons();
    }
  }, 190);
}

function renderGuestbookSpread(s) {
  return `
    <div class="guestbook-page guestbook-page--left">
      <div>
        <span class="eyebrow eyebrow--light">${escapeHtml(s.folio)}</span>
        <h4 style="color:#fff;margin-top:16px;">${escapeHtml(s.leftTitle)}</h4>
        <p>${escapeHtml(s.leftCopy)}</p>
      </div>
      <div style="font-size:0.68rem;letter-spacing:0.14em;text-transform:uppercase;color:var(--gold-300);margin-top:24px;">
        Kanchan Inn · Hotel &amp; Resort
      </div>
    </div>
    <div class="guestbook-page guestbook-page--right">
      <div>
        <span class="eyebrow">${escapeHtml(s.rightEyebrow)}</span>
        <h4 style="color:var(--green-900);margin-top:16px;">${escapeHtml(s.rightTitle)}</h4>
        <p style="color:var(--ink-500);">${escapeHtml(s.rightCopy)}</p>
      </div>
      <div class="guestbook-controls">
        <span style="font-size:0.72rem;color:var(--ink-400);">${escapeHtml(s.caption)}</span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn--outline btn--xs" onclick="turnGuestbook(-1)" aria-label="Previous folio">Prev</button>
          <button type="button" class="btn btn--primary btn--xs" onclick="turnGuestbook(1)" aria-label="Next folio">Next</button>
        </div>
      </div>
    </div>
  `;
}

/* =====================================================================
   GUEST WEBSITE CHROME (HEADER & FOOTER)
   ===================================================================== */
function renderGuestHeader(activeRoute) {
  const nav = [
    ['/rooms', 'The Stay'],
    ['/weddings', 'Celebrations'],
    ['/venues', 'Meetings & Events'],
    ['/facilities', 'Experiences'],
    ['/contact', 'Contact']
  ];
  return `
    <header class="site-header" id="site-header">
      <div class="container header-inner">
        <a href="#/" class="brand-mark">
          <span class="brand-monogram">K</span>
          <span class="brand-text">
            <span class="brand-name">${escapeHtml(APP_STATE.settings.hotelName)}</span>
            <span class="brand-sub">${escapeHtml(APP_STATE.settings.tagline)}</span>
          </span>
        </a>
        <nav class="site-nav" aria-label="Primary navigation">
          ${nav.map(([href, label]) => `
            <a href="#${href}" class="nav-link ${activeRoute === href ? 'active' : ''}">${label}</a>
          `).join('')}
        </nav>
        <div class="header-actions">
          <a href="#/staff-login" class="header-portal-link" title="Staff Portal Sign-in">
            <i data-lucide="shield-check" style="width:14px;height:14px;"></i> Staff
          </a>
          <a href="#/book" class="btn btn--primary btn--sm">
            Reserve Your Stay <i data-lucide="arrow-up-right"></i>
          </a>
          <button type="button" class="mobile-menu-btn" onclick="openMobileDrawer()" aria-label="Open menu">
            <i data-lucide="menu"></i>
          </button>
        </div>
      </div>
    </header>
  `;
}

function renderGuestFooter() {
  return `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="#/" class="brand-mark brand-mark--light">
              <span class="brand-monogram">K</span>
              <span class="brand-text">
                <span class="brand-name">${escapeHtml(APP_STATE.settings.hotelName)}</span>
                <span class="brand-sub">${escapeHtml(APP_STATE.settings.tagline)}</span>
              </span>
            </a>
            <p class="footer-tagline">A place to pause, gather and make memories.</p>
            <p style="font-size:0.8rem;color:rgba(252,251,247,0.55);max-width:300px;margin:0;">
              ${escapeHtml(APP_STATE.settings.address)}
            </p>
          </div>
          <div class="footer-col">
            <h5>Discover</h5>
            <ul>
              <li><a href="#/rooms">The Stay &amp; Rooms</a></li>
              <li><a href="#/weddings">Weddings &amp; Celebrations</a></li>
              <li><a href="#/venues">Banquets &amp; Meetings</a></li>
              <li><a href="#/facilities">Pool, Gym &amp; Dining</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h5>Guest Services</h5>
            <ul>
              <li><a href="#/book">Reserve a Stay</a></li>
              <li><a href="#/reservation-status">Check Reservation Status</a></li>
              <li><a href="#/pay">Complete Approved Payment</a></li>
              <li><a href="#/contact">Contact the Front Desk</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h5>Operations &amp; Links</h5>
            <ul>
              <li><a href="#/staff-login">Staff Management Portal</a></li>
              <li><a href="${escapeHtml(APP_STATE.settings.googleBusinessUrl)}" target="_blank" rel="noopener">Google Business Profile</a></li>
              <li><a href="${escapeHtml(APP_STATE.settings.instagramUrl)}" target="_blank" rel="noopener">Official Instagram</a></li>
              <li><a href="javascript:void(0)" onclick="resetDemoData()">Reset Demo Data</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 ${escapeHtml(APP_STATE.settings.hotelName)} · ${escapeHtml(APP_STATE.settings.tagline)}</span>
          <span>Sample UI preview · Details pending verification</span>
        </div>
      </div>
    </footer>
  `;
}

/* =====================================================================
   GUEST PAGES (ALL 10 PUBLIC ROUTES)
   ===================================================================== */
function renderHomePage() {
  const totalRooms = APP_STATE.categories.reduce((s, c) => s + c.inventory, 0);
  const spread = GUESTBOOK_SPREADS[GUESTBOOK_INDEX];

  return `
    <main id="main-content" class="reveal">
      <!-- Full-bleed Hero -->
      <section class="hero">
        <div class="hero-bg">
          <div class="art-frame art-frame--hero" style="width:100%;height:100%;">
            <img src="assets/hero-kanchan.jpg" alt="Kanchan Inn courtyard and reflecting pool at twilight" onerror="this.style.display='none'" />
          </div>
        </div>
        <div class="hero-motif-circle"></div>
        <div class="hero-motif-arc"></div>

        <div class="container hero-content">
          <span class="eyebrow eyebrow--light">A place to pause. A place to belong.</span>
          <h1 class="display-serif hero-title">
            Stay a little<br /><em>closer to wonder.</em>
          </h1>
          <p class="hero-lead">
            Discover Kanchan Inn — a welcoming address for considered stays, joyful weddings, meaningful gatherings and celebrations worth remembering.
          </p>
          <div class="hero-cta-row">
            <a href="#/book" class="btn btn--gold">Reserve Your Stay <i data-lucide="arrow-up-right"></i></a>
            <a href="#/rooms" class="btn btn--text" style="color:var(--sand-50);">Discover Kanchan Inn <i data-lucide="arrow-up-right"></i></a>
          </div>
        </div>

        <div class="hero-meta-bar">
          <div class="container hero-meta-inner">
            <span>Hotel &amp; Resort</span>
            <span>↓ Scroll to discover</span>
            <span>${totalRooms} Rooms · 5 Event Spaces</span>
          </div>
        </div>
      </section>

      <!-- Inline Booking Band -->
      <section class="booking-band" aria-label="Quick reservation search">
        <div class="container">
          <form class="booking-band-inner" onsubmit="handleBookingBand(event)">
            <div class="booking-band-heading">
              <span class="eyebrow">Your time at Kanchan Inn</span>
              <div class="display-serif display-serif--dark">Begin your <em>stay.</em></div>
            </div>
            <div class="band-field">
              <label for="bb-in">Arrival</label>
              <input id="bb-in" type="date" value="${PREFILL_BOOKING.checkIn}" required />
            </div>
            <div class="band-field">
              <label for="bb-out">Departure</label>
              <input id="bb-out" type="date" value="${PREFILL_BOOKING.checkOut}" required />
            </div>
            <div class="band-field">
              <label for="bb-adults">Guests</label>
              <select id="bb-adults">
                <option value="1">1 Adult</option>
                <option value="2" selected>2 Adults</option>
                <option value="3">3 Adults</option>
                <option value="4">4 Adults</option>
              </select>
            </div>
            <button type="submit" class="btn btn--primary">
              Choose Dates <i data-lucide="arrow-up-right"></i>
            </button>
          </form>
          <div class="booking-band-note">Your dates and guest count will carry directly into the stay enquiry.</div>
        </div>
      </section>

      <!-- Brand Story -->
      <section class="section section--cream">
        <div class="container">
          <div class="story-grid">
            <div class="story-copy">
              <span class="eyebrow">The Kanchan Inn Experience</span>
              <h2 class="display-serif display-serif--dark">
                Some places are<br />made to be <em>felt.</em>
              </h2>
              <p>
                There is a certain ease in finding a place that brings people together. A sanctuary for unhurried mornings, joyful family weddings and the quiet moments in between.
              </p>
              <p>
                Every stay request is personally reviewed by our front desk before opening a secure 24-hour payment window—so transparency, availability and personal care always come first.
              </p>
              <div class="story-stats">
                <div class="story-stat">
                  <strong class="tabular">${totalRooms}</strong>
                  <span>Deluxe &amp; Executive rooms</span>
                </div>
                <div class="story-stat">
                  <strong class="tabular">500</strong>
                  <span>Peak wedding capacity*</span>
                </div>
                <div class="story-stat">
                  <strong class="tabular">24h</strong>
                  <span>Approved payment hold</span>
                </div>
              </div>
              <div style="margin-top:30px;display:flex;gap:20px;flex-wrap:wrap;align-items:center;">
                <a href="#/rooms" class="btn btn--primary">Explore Accommodations <i data-lucide="arrow-up-right"></i></a>
                <a href="#/reservation-status" class="btn btn--text" style="color:var(--green-900);">Check booking status</a>
              </div>
            </div>
            <div class="story-visual">
              <div class="story-visual-offset"></div>
              ${renderArtImg('assets/room-deluxe.jpg', 'Warm sunlit Deluxe Room at Kanchan Inn', 'amber', 'Quiet architectural calm', 'The Stay')}
            </div>
          </div>
        </div>
      </section>

      <!-- Three Experience Paths -->
      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">Curated Paths</span>
            <h2 class="display-serif display-serif--dark">Everything a memorable <em>visit</em> needs.</h2>
            <p>Whether arriving for a restful weekend, hosting a milestone Indian wedding or leading an executive offsite, begin along the path tailored to your plans.</p>
          </div>
          <div class="pillars-grid">
            <article class="pillar-card">
              ${renderArtImg('assets/room-executive.jpg', 'Executive Room at Kanchan Inn', 'slate', '', '10 Rooms')}
              <div class="pillar-body">
                <span class="pillar-num">01 · The Stay</span>
                <h3>Restful Rooms</h3>
                <p>Explore 8 Deluxe Rooms and 2 Executive Rooms with transparent base rates starting at ₹2,500 per night and live availability checks.</p>
                <a href="#/rooms" class="btn btn--text" style="color:var(--green-900);align-self:flex-start;">View room categories <i data-lucide="arrow-up-right"></i></a>
              </div>
            </article>
            <article class="pillar-card">
              ${renderArtImg('assets/wedding-poolside.jpg', 'Poolside garden wedding setup', 'plum', '', 'Up to 500 guests')}
              <div class="pillar-body">
                <span class="pillar-num">02 · Celebrations</span>
                <h3>Weddings &amp; Gatherings</h3>
                <p>Open-air poolside garden lawns and grand indoor banquet halls ready for multi-day celebrations, with direct enquiry tracking.</p>
                <a href="#/weddings" class="btn btn--text" style="color:var(--green-900);align-self:flex-start;">Plan a celebration <i data-lucide="arrow-up-right"></i></a>
              </div>
            </article>
            <article class="pillar-card">
              ${renderArtImg('assets/conference-room.jpg', 'Executive conference room', 'moss', '', '5 Venues')}
              <div class="pillar-body">
                <span class="pillar-num">03 · Meetings &amp; Events</span>
                <h3>Banquets &amp; Offsites</h3>
                <p>From a 30-seat daylight conference room to a 200-guest second-floor banquet and 300-seat restaurant, find your setting.</p>
                <a href="#/venues" class="btn btn--text" style="color:var(--green-900);align-self:flex-start;">Explore all venues <i data-lucide="arrow-up-right"></i></a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- Page-turning Guestbook -->
      <section class="section section--stone">
        <div class="container">
          <div class="guestbook-wrap">
            <div>
              <span class="eyebrow">The Guestbook</span>
              <h2 class="display-serif display-serif--dark" style="font-size:clamp(2.2rem,3.8vw,3.3rem);margin-top:10px;">
                Honest words, <em>verified</em> places.
              </h2>
              <p style="color:var(--ink-500);margin:18px 0 0;font-size:0.95rem;line-height:1.75;">
                Turn through the pages of our Guestbook. In accordance with our content honesty standards, we display zero invented reviews and invite guests to connect directly on our official channels.
              </p>
              <div class="guestbook-ext-links">
                <a href="${escapeHtml(APP_STATE.settings.googleReviewUrl)}" target="_blank" rel="noopener" class="btn btn--primary btn--sm">
                  <i data-lucide="star"></i> Write a Google Review
                </a>
                <a href="${escapeHtml(APP_STATE.settings.instagramUrl)}" target="_blank" rel="noopener" class="btn btn--outline btn--sm">
                  <i data-lucide="instagram"></i> Instagram
                </a>
              </div>
            </div>
            <div>
              <div class="guestbook-book" id="guestbook-book">
                ${renderGuestbookSpread(spread)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Bottom Call to Action Band -->
      <section class="section section--dark section--compact">
        <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:24px;">
          <div>
            <span class="eyebrow eyebrow--light">Direct Reservations</span>
            <h2 class="display-serif" style="font-size:clamp(2rem,3.4vw,2.9rem);margin-top:8px;">
              Ready to plan your <em>visit?</em>
            </h2>
          </div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;">
            <a href="#/book" class="btn btn--gold">Request a Stay <i data-lucide="arrow-up-right"></i></a>
            <a href="#/pay" class="btn btn--outline-light">Pay Approved Booking</a>
          </div>
        </div>
      </section>
    </main>
  `;
}

function handleBookingBand(e) {
  e.preventDefault();
  PREFILL_BOOKING.checkIn = document.getElementById('bb-in').value;
  PREFILL_BOOKING.checkOut = document.getElementById('bb-out').value;
  PREFILL_BOOKING.adults = Number(document.getElementById('bb-adults').value);
  location.hash = '#/book';
}

function renderRoomsPage() {
  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">The Stay · Accommodation</span>
          <h1 class="display-serif">Arrive. Unwind.<br /><em>Feel at home.</em></h1>
          <p>Discover the room categories currently listed at Kanchan Inn. Live base rates shown below are synced directly with our management portal.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">Find your space</span>
            <h2 class="display-serif display-serif--dark">Stay your <em>way.</em></h2>
            <p>Each stay enquiry is reviewed personally by our team to verify availability, confirm any special requests and issue an itemised 24-hour payment link.</p>
          </div>
          <div class="cards-2">
            ${APP_STATE.categories.filter(c => c.visible).map(cat => {
              const avail = getAvailableInventory(cat.id);
              return `
                <article class="editorial-card">
                  ${renderArtImg(cat.image, cat.name, cat.tone, `Final photography pending approval`, `${cat.inventory} Rooms Listed`)}
                  <div class="editorial-card-body">
                    <div class="editorial-card-head">
                      <div>
                        <span class="eyebrow">${avail} currently open</span>
                        <h3 style="margin-top:4px;">${escapeHtml(cat.name)}</h3>
                      </div>
                      <div class="rate-tag">
                        <strong class="tabular">${formatINR(cat.baseRate)}</strong>
                        <span>Base / night</span>
                      </div>
                    </div>
                    <div class="meta-pills">
                      <span class="meta-pill"><i data-lucide="users"></i> Up to ${cat.adults} adults, ${cat.children} child</span>
                      <span class="meta-pill"><i data-lucide="bed-double"></i> ${cat.inventory} total rooms</span>
                    </div>
                    <p>${escapeHtml(cat.summary)}</p>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                      <button type="button" class="btn btn--primary" onclick="enquireRoom('${cat.id}')">
                        Enquire about this room <i data-lucide="arrow-up-right"></i>
                      </button>
                      <button type="button" class="btn btn--text" style="color:var(--green-900);" onclick="toggleAccordion('room-det-${cat.id}')">
                        Room notes
                      </button>
                    </div>
                  </div>
                  <div class="accordion-details" id="room-det-${cat.id}">
                    <strong>Listed highlights &amp; notes:</strong>
                    <ul>
                      ${cat.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
                    </ul>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
          <div class="notice-strip" style="margin-top:36px;">
            <strong>Pricing transparency:</strong> Rates shown above are base nightly rates excluding GST and optional additions. Administrators may update rates and room counts inside the Staff Portal under <em>Rooms &amp; Inventory</em>.
          </div>
        </div>
      </section>
    </main>
  `;
}

function enquireRoom(categoryId) {
  PREFILL_BOOKING.categoryId = categoryId;
  location.hash = '#/book';
}

function toggleAccordion(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('open');
}

function renderWeddingsPage() {
  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">Weddings &amp; Celebrations</span>
          <h1 class="display-serif">A day to remember.<br /><em>A place to belong.</em></h1>
          <p>Bring your family and loved ones together in a serene setting made for meaningful multi-day celebrations. Share your plans directly with our events team.</p>
        </div>
      </section>

      <section class="section section--cream">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">Celebrate at Kanchan Inn</span>
            <h2 class="display-serif display-serif--dark">Made for <em>gathering.</em></h2>
            <p>Explore our primary wedding settings. All capacities below are hotel-provided and remain subject to final layout confirmation.</p>
          </div>
          <div class="cards-2">
            <article class="editorial-card">
              ${renderArtImg('assets/banquet-hall.jpg', 'Grand indoor wedding celebrations', 'amber', 'Indoor celebration space', 'Grand Weddings')}
              <div class="editorial-card-body">
                <h3>Ground-floor banquet</h3>
                <div class="meta-pills">
                  <span class="meta-pill"><i data-lucide="users"></i> Up to 500 guests (subject to confirmation)</span>
                </div>
                <p>High-ceilinged celebration hall suited for sangeet nights, grand wedding dinners and welcoming family receptions.</p>
              </div>
            </article>
            <article class="editorial-card">
              ${renderArtImg('assets/wedding-poolside.jpg', 'Open-air poolside garden', 'plum', 'Open-air lawn setting', 'Open-air Gathering')}
              <div class="editorial-card-body">
                <h3>Poolside garden</h3>
                <div class="meta-pills">
                  <span class="meta-pill"><i data-lucide="users"></i> Up to 500 guests (subject to confirmation)</span>
                </div>
                <p>Twilight pheras, floral mandaps and starlit dinner celebrations framed by lush greenery and the calm reflecting pool.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section class="section" id="wedding-enquiry">
        <div class="container">
          <div class="form-layout">
            <div class="form-aside">
              <span class="eyebrow">Wedding Enquiry</span>
              <h2 class="display-serif display-serif--dark">Tell us about your <em>celebration.</em></h2>
              <p>Submissions go straight into our Event Manager's live queue inside the Staff Portal, where versioned quotations are prepared and shared with you.</p>
              <ul class="journey-list">
                <li><span class="num">01</span> Share preferred dates, guest estimate and venue preference.</li>
                <li><span class="num">02</span> Our events team checks hall and room-block availability.</li>
                <li><span class="num">03</span> Receive tailored, versioned quotations for every function.</li>
              </ul>
            </div>
            <form class="form-card" onsubmit="submitEventEnquiry(event, 'Wedding celebration')">
              <div class="form-grid">
                <div class="form-group">
                  <label for="wed-name">Your / Family Name *</label>
                  <input id="wed-name" required placeholder="e.g. Malhotra Family" />
                </div>
                <div class="form-group">
                  <label for="wed-email">Email Address *</label>
                  <input id="wed-email" type="email" required placeholder="you@example.com" />
                </div>
                <div class="form-group">
                  <label for="wed-phone">Phone Number *</label>
                  <input id="wed-phone" required placeholder="+91 98XXX XXXXX" />
                </div>
                <div class="form-group">
                  <label for="wed-date">Preferred Date *</label>
                  <input id="wed-date" type="date" required value="${isoDateOffset(45)}" />
                </div>
                <div class="form-group">
                  <label for="wed-guests">Estimated Guests *</label>
                  <input id="wed-guests" type="number" min="20" max="1000" value="300" required />
                </div>
                <div class="form-group">
                  <label for="wed-venue">Preferred Space</label>
                  <select id="wed-venue">
                    <option>Poolside garden</option>
                    <option>Ground-floor banquet</option>
                    <option>Second-floor banquet</option>
                    <option>Both indoor &amp; poolside lawn</option>
                  </select>
                </div>
                <div class="form-group form-group--full">
                  <label for="wed-notes">Celebration Details &amp; Room Block Needs</label>
                  <textarea id="wed-notes" placeholder="Functions planned (haldi, sangeet, pheras), catering preferences, approximate room count..."></textarea>
                </div>
              </div>
              <div style="margin-top:22px;">
                <button type="submit" class="btn btn--primary" style="width:100%;">
                  Send Wedding Enquiry <i data-lucide="arrow-up-right"></i>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  `;
}

function renderVenuesPage() {
  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">Meetings · Events · Celebrations</span>
          <h1 class="display-serif">Spaces for every<br /><em>kind of gathering.</em></h1>
          <p>From focused boardroom conversations to milestone banquets and poolside evenings, explore all five venues at Kanchan Inn.</p>
        </div>
      </section>

      <section class="section section--cream">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">The Venue Collection</span>
            <h2 class="display-serif display-serif--dark">Find your <em>setting.</em></h2>
            <p>Capacities listed below are hotel-provided figures and remain subject to final seating configuration and confirmation.</p>
          </div>
          <div class="cards-2">
            ${APP_STATE.venues.map(v => `
              <article class="editorial-card">
                ${renderArtImg(v.image, v.name, v.tone, '', v.num)}
                <div class="editorial-card-body">
                  <div class="editorial-card-head">
                    <h3>${escapeHtml(v.name)}</h3>
                  </div>
                  <div class="meta-pills">
                    <span class="meta-pill"><i data-lucide="users"></i> ${escapeHtml(v.capacityText)}</span>
                  </div>
                  <p>${escapeHtml(v.description)}</p>
                  <button type="button" class="btn btn--outline btn--sm" style="align-self:flex-start;" onclick="selectVenueForEnquiry('${escapeHtml(v.name)}')">
                    Enquire for this venue <i data-lucide="arrow-up-right"></i>
                  </button>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="section" id="banquet-enquiry">
        <div class="container">
          <div class="form-layout">
            <div class="form-aside">
              <span class="eyebrow">Banquet &amp; Corporate Enquiry</span>
              <h2 class="display-serif display-serif--dark">Book a venue <em>tour.</em></h2>
              <p>Submitting this form creates a live enquiry inside our <em>Events &amp; Enquiries</em> portal module and alerts the Event Manager immediately.</p>
            </div>
            <form class="form-card" onsubmit="submitEventEnquiry(event, document.getElementById('ven-type').value)">
              <div class="form-grid">
                <div class="form-group">
                  <label for="ven-name">Name / Organisation *</label>
                  <input id="ven-name" required placeholder="Full name or company" />
                </div>
                <div class="form-group">
                  <label for="ven-email">Email Address *</label>
                  <input id="ven-email" type="email" required placeholder="you@example.com" />
                </div>
                <div class="form-group">
                  <label for="ven-phone">Phone Number *</label>
                  <input id="ven-phone" required placeholder="+91 98XXX XXXXX" />
                </div>
                <div class="form-group">
                  <label for="ven-type">Event Type</label>
                  <select id="ven-type">
                    <option>Conference</option>
                    <option>Banquet dinner</option>
                    <option>Birthday party</option>
                    <option>Corporate offsite</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="ven-venue">Venue</label>
                  <select id="ven-venue">
                    ${APP_STATE.venues.map(v => `<option>${escapeHtml(v.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label for="ven-date">Event Date *</label>
                  <input id="ven-date" type="date" required value="${isoDateOffset(21)}" />
                </div>
                <div class="form-group">
                  <label for="ven-guests">Expected Guests *</label>
                  <input id="ven-guests" type="number" min="5" max="1000" value="80" required />
                </div>
                <div class="form-group form-group--full">
                  <label for="ven-notes">Requirements &amp; Notes</label>
                  <textarea id="ven-notes" placeholder="Seating style, audio-visual needs, meal preferences..."></textarea>
                </div>
              </div>
              <div style="margin-top:22px;">
                <button type="submit" class="btn btn--primary" style="width:100%;">
                  Submit Venue Enquiry <i data-lucide="arrow-up-right"></i>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  `;
}

function selectVenueForEnquiry(name) {
  const el = document.getElementById('ven-venue');
  if (el) el.value = name;
  document.getElementById('banquet-enquiry')?.scrollIntoView({ behavior: 'smooth' });
}

function submitEventEnquiry(e, eventType) {
  e.preventDefault();
  const isWed = eventType === 'Wedding celebration';
  const clientName = document.getElementById(isWed ? 'wed-name' : 'ven-name').value.trim();
  const email = document.getElementById(isWed ? 'wed-email' : 'ven-email').value.trim();
  const phone = document.getElementById(isWed ? 'wed-phone' : 'ven-phone').value.trim();
  const eventDate = document.getElementById(isWed ? 'wed-date' : 'ven-date').value;
  const guests = Number(document.getElementById(isWed ? 'wed-guests' : 'ven-guests').value);
  const venue = document.getElementById(isWed ? 'wed-venue' : 'ven-venue').value;
  const notes = document.getElementById(isWed ? 'wed-notes' : 'ven-notes').value.trim();

  const id = 'EVT-' + Math.floor(100 + Math.random() * 900);
  APP_STATE.events.unshift({
    id, clientName, email, phone, eventType, eventDate, guests, venue, notes, status: 'NEW', quotations: []
  });
  addNotification('EVENT', `New ${eventType.toLowerCase()} enquiry`, `${clientName} · ${guests} guests · ${venue}`);
  saveState();
  e.target.reset();
  openModal(
    'Enquiry received',
    `<p style="color:var(--ink-700);">Thank you, <strong>${escapeHtml(clientName)}</strong>. Your ${escapeHtml(eventType.toLowerCase())} enquiry (ref <code>${id}</code>) has been logged for <strong>${escapeHtml(venue)}</strong>.</p>
     <div class="notice-strip"><strong>Live prototype:</strong> Open the <em>Staff Portal → Events &amp; Enquiries</em> tab to inspect this lead and generate a versioned quotation.</div>`,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Close</button>
     <button class="btn btn--primary btn--sm" onclick="closeModal();ACTIVE_PORTAL_TAB='events';location.hash='#/portal/events'">Open in Staff Portal</button>`
  );
}

function renderFacilitiesPage() {
  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">The Kanchan Inn Experience</span>
          <h1 class="display-serif">More ways to<br /><em>feel at ease.</em></h1>
          <p>Explore the amenities listed for guests at Kanchan Inn. Exact operating hours and access policies will be published upon management confirmation.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="section-header">
            <span class="eyebrow">Thoughtful extras</span>
            <h2 class="display-serif display-serif--dark">Make time for <em>you.</em></h2>
          </div>
          <div class="cards-2">
            ${APP_STATE.facilities.map(f => `
              <article class="editorial-card">
                ${renderArtImg(f.image, f.name, f.tone, '', f.num)}
                <div class="editorial-card-body">
                  <h3>${escapeHtml(f.name)}</h3>
                  <p style="margin-top:10px;">${escapeHtml(f.short)}</p>
                  <button type="button" class="btn btn--text" style="color:var(--green-900);align-self:flex-start;" onclick="toggleAccordion('fac-${f.id}')">
                    View facility details <i data-lucide="chevron-down"></i>
                  </button>
                </div>
                <div class="accordion-details" id="fac-${f.id}">
                  <strong>Facility notes:</strong>
                  <ul>
                    ${f.details.map(d => `<li>${escapeHtml(d)}</li>`).join('')}
                  </ul>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    </main>
  `;
}

function renderBookPage() {
  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">Reservations · The Stay</span>
          <h1 class="display-serif">Your time at Kanchan Inn<br /><em>starts here.</em></h1>
          <p>Choose your dates and room category. Our front desk reviews availability and confirms final pricing before issuing a 24-hour payment link.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="form-layout">
            <div class="form-aside">
              <span class="eyebrow">Room Reservation Request</span>
              <h2 class="display-serif display-serif--dark">Let's plan <em>your stay.</em></h2>
              <p>A stay request is <strong>not yet confirmed</strong> until approved by our team and verified via Razorpay's signed payment webhook.</p>
              <ul class="journey-list">
                <li><span class="num">01</span> Submit your stay request with live availability check.</li>
                <li><span class="num">02</span> Front desk reviews and re-checks category inventory.</li>
                <li><span class="num">03</span> Approval opens a secure 24-hour payment window.</li>
                <li><span class="num">04</span> Verified online payment confirms your booking.</li>
              </ul>
              <div class="notice-strip" style="margin-top:26px;">
                <strong>Base rates:</strong> ${APP_STATE.categories.map(c => `${escapeHtml(c.name)} ${formatINR(c.baseRate)}`).join(' · ')} / night (editable in Staff Portal).
              </div>
            </div>

            <form class="form-card" id="stay-request-form" onsubmit="submitStayRequest(event)">
              <div class="form-grid">
                <div class="form-group">
                  <label for="bk-name">Your Name *</label>
                  <input id="bk-name" required placeholder="Full name" />
                </div>
                <div class="form-group">
                  <label for="bk-email">Email Address *</label>
                  <input id="bk-email" type="email" required placeholder="you@example.com" />
                </div>
                <div class="form-group">
                  <label for="bk-phone">Phone Number *</label>
                  <input id="bk-phone" required placeholder="+91 98XXX XXXXX" />
                </div>
                <div class="form-group">
                  <label for="bk-cat">Room Category *</label>
                  <select id="bk-cat" onchange="updateBookingLivePreview()">
                    ${APP_STATE.categories.map(c => `
                      <option value="${c.id}" ${c.id === PREFILL_BOOKING.categoryId ? 'selected' : ''}>
                        ${escapeHtml(c.name)} — ${formatINR(c.baseRate)}/night
                      </option>
                    `).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label for="bk-in">Arrival *</label>
                  <input id="bk-in" type="date" required value="${PREFILL_BOOKING.checkIn}" onchange="updateBookingLivePreview()" />
                </div>
                <div class="form-group">
                  <label for="bk-out">Departure *</label>
                  <input id="bk-out" type="date" required value="${PREFILL_BOOKING.checkOut}" onchange="updateBookingLivePreview()" />
                </div>
                <div class="form-group">
                  <label for="bk-adults">Adults</label>
                  <input id="bk-adults" type="number" min="1" max="10" value="${PREFILL_BOOKING.adults || 2}" />
                </div>
                <div class="form-group">
                  <label for="bk-children">Children</label>
                  <input id="bk-children" type="number" min="0" max="6" value="0" />
                </div>
                <div class="form-group form-group--full">
                  <label for="bk-rooms">Number of Rooms *</label>
                  <input id="bk-rooms" type="number" min="1" max="15" value="1" onchange="updateBookingLivePreview()" />
                </div>
                <div class="form-group form-group--full">
                  <label for="bk-req">Additional Requests</label>
                  <textarea id="bk-req" placeholder="Tell us about arrival timing, floor preferences, or any special occasion..."></textarea>
                </div>
              </div>

              <div id="bk-availability"></div>
              <div id="bk-estimate"></div>

              <div class="consent-block">
                <span class="eyebrow" style="margin-bottom:2px;">Reservation Communication &amp; Consent</span>
                <label class="consent-check">
                  <input type="checkbox" id="bk-consent-essential" required />
                  <span><strong>Essential reservation communications (required)</strong> — Allow Kanchan Inn to contact me by email, phone, SMS or WhatsApp regarding this enquiry, payment link and stay arrangements.</span>
                </label>
                <label class="consent-check">
                  <input type="checkbox" id="bk-consent-marketing" />
                  <span><strong>Email offers and promotions (optional)</strong> — Receive occasional seasonal offers, packages and event updates. Kept strictly separate from transactional updates.</span>
                </label>
              </div>

              <div style="margin-top:24px;">
                <button type="submit" id="bk-submit-btn" class="btn btn--primary" style="width:100%;">
                  Submit Stay Request <i data-lucide="arrow-up-right"></i>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  `;
}

function updateBookingLivePreview() {
  const catId = document.getElementById('bk-cat')?.value;
  if (!catId) return;
  const inDate = document.getElementById('bk-in').value;
  const outDate = document.getElementById('bk-out').value;
  const rooms = Math.max(1, Number(document.getElementById('bk-rooms').value || 1));
  const cat = getCategory(catId);
  const avail = getAvailableInventory(catId);
  const nights = calcNights(inDate, outDate);

  const availBox = document.getElementById('bk-availability');
  const submitBtn = document.getElementById('bk-submit-btn');
  if (avail >= rooms) {
    availBox.innerHTML = `<div class="availability-banner ok"><span><strong>Available:</strong> ${avail} ${escapeHtml(cat.name)}(s) open in live inventory.</span><span>✓ Ready</span></div>`;
    submitBtn.disabled = false;
  } else {
    availBox.innerHTML = `<div class="availability-banner warn"><span><strong>Limited inventory:</strong> Only ${avail} ${escapeHtml(cat.name)}(s) currently open.</span><span>Reduce rooms</span></div>`;
    submitBtn.disabled = true;
  }

  const sub = cat.baseRate * nights * rooms;
  const tax = Math.round(sub * (APP_STATE.settings.defaultTaxPercent / 100));
  document.getElementById('bk-estimate').innerHTML = `
    <div class="estimate-box">
      <div class="estimate-row"><span>${escapeHtml(cat.name)} · ${formatINR(cat.baseRate)} × ${nights} night(s) × ${rooms} room(s)</span><span class="tabular">${formatINR(sub)}</span></div>
      <div class="estimate-row"><span>Estimated GST (${APP_STATE.settings.defaultTaxPercent}% — finalised at approval)</span><span class="tabular">${formatINR(tax)}</span></div>
      <div class="estimate-row total"><span>Estimated Total (pending manager pricing)</span><span class="tabular">${formatINR(sub + tax)}</span></div>
    </div>
  `;
}

function submitStayRequest(e) {
  e.preventDefault();
  const ref = 'KIN-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  const catId = document.getElementById('bk-cat').value;
  const checkIn = document.getElementById('bk-in').value;
  const checkOut = document.getElementById('bk-out').value;
  const rooms = Number(document.getElementById('bk-rooms').value);
  const nights = calcNights(checkIn, checkOut);
  const guestName = document.getElementById('bk-name').value.trim();
  const email = document.getElementById('bk-email').value.trim();
  const phone = document.getElementById('bk-phone').value.trim();
  const adults = Number(document.getElementById('bk-adults').value);
  const children = Number(document.getElementById('bk-children').value);
  const specialRequest = document.getElementById('bk-req').value.trim();
  const marketingConsent = document.getElementById('bk-consent-marketing').checked;

  APP_STATE.reservations.unshift({
    id: ref,
    guestName, email, phone,
    categoryId: catId,
    checkIn, checkOut, nights, rooms, adults, children,
    specialRequest,
    status: 'PENDING_APPROVAL',
    paymentStatus: 'PENDING',
    pricing: null,
    assignedRooms: [],
    essentialConsent: true,
    marketingConsent,
    consentTimestamp: nowISTString(),
    createdAt: nowISTString(),
    holdExpiresAt: null,
    reviewStatus: null,
    source: 'WEBSITE'
  });

  addNotification('RESERVATION', 'New reservation request', `${guestName} · ${getCategory(catId).name} · ${nights} night(s)`);
  saveState();
  LAST_STATUS_LOOKUP = { ref, email };

  openModal(
    'Stay request submitted',
    `
      <p style="color:var(--ink-700);">Thank you, <strong>${escapeHtml(guestName)}</strong>. Your request is marked <strong>Pending Approval</strong> (not yet confirmed).</p>
      <div class="estimate-box" style="text-align:center;margin:20px 0;">
        <span class="eyebrow">Your Booking Reference</span>
        <div style="font-family:var(--font-mono);font-size:1.6rem;font-weight:600;color:var(--green-900);margin-top:6px;">${ref}</div>
      </div>
      <p style="font-size:0.84rem;color:var(--ink-500);">In production, an acknowledgement email (Brevo) &amp; optional WhatsApp/SMS alert are dispatched immediately. You can now review and approve this booking live inside the <strong>Staff Portal</strong>.</p>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal();location.hash='#/reservation-status'">Check Status</button>
     <button class="btn btn--primary btn--sm" onclick="closeModal();ACTIVE_PORTAL_TAB='reservations';location.hash='#/portal/reservations'">Review in Staff Portal</button>`
  );
  e.target.reset();
  updateBookingLivePreview();
}

function renderContactPage() {
  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">Get in touch</span>
          <h1 class="display-serif">Every good plan<br /><em>starts somewhere.</em></h1>
          <p>For stays, celebrations, conferences or general information, leave a note for the Kanchan Inn team.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="form-layout">
            <div class="form-aside">
              <span class="eyebrow">Connect with Kanchan Inn</span>
              <h2 class="display-serif display-serif--dark">We'd love to <em>hear from you.</em></h2>
              <p>Official phone number, email address, postal address and map location will be published here once verified by hotel management (NFR-09).</p>
              <div style="margin-top:28px;border-top:1px solid var(--border);display:grid;gap:0;">
                <div style="padding:14px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;font-size:0.88rem;">
                  <span class="eyebrow">Phone</span><span>${escapeHtml(APP_STATE.settings.phone)}</span>
                </div>
                <div style="padding:14px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;font-size:0.88rem;">
                  <span class="eyebrow">Email</span><span>${escapeHtml(APP_STATE.settings.email)}</span>
                </div>
                <div style="padding:14px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:20px;font-size:0.88rem;text-align:right;">
                  <span class="eyebrow">Address</span><span>${escapeHtml(APP_STATE.settings.address)}</span>
                </div>
              </div>
            </div>
            <form class="form-card" onsubmit="submitContactForm(event)">
              <div class="form-grid">
                <div class="form-group">
                  <label for="ct-name">Your Name *</label>
                  <input id="ct-name" required placeholder="Full name" />
                </div>
                <div class="form-group">
                  <label for="ct-email">Email Address *</label>
                  <input id="ct-email" type="email" required placeholder="you@example.com" />
                </div>
                <div class="form-group">
                  <label for="ct-phone">Phone Number</label>
                  <input id="ct-phone" placeholder="+91 98XXX XXXXX" />
                </div>
                <div class="form-group">
                  <label for="ct-type">Enquiry Type</label>
                  <select id="ct-type">
                    <option>Room Stay</option>
                    <option>Wedding &amp; Banquet</option>
                    <option>Corporate Meeting</option>
                    <option>Dining &amp; Facilities</option>
                    <option>Other</option>
                  </select>
                </div>
                <div class="form-group form-group--full">
                  <label for="ct-msg">How can we help? *</label>
                  <textarea id="ct-msg" required placeholder="Tell us about your plans or questions..."></textarea>
                </div>
              </div>
              <div style="margin-top:22px;">
                <button type="submit" class="btn btn--primary" style="width:100%;">
                  Submit Enquiry <i data-lucide="arrow-up-right"></i>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  `;
}

function submitContactForm(e) {
  e.preventDefault();
  const name = document.getElementById('ct-name').value.trim();
  const type = document.getElementById('ct-type').value;
  const msg = document.getElementById('ct-msg').value.trim();
  addNotification('CONTACT', `Contact enquiry · ${type}`, `${name}: ${msg.slice(0, 90)}`);
  e.target.reset();
  showToast('Enquiry sent to Kanchan Inn front desk & notifications feed.');
}

function renderPaymentPage() {
  const awaitingDemo = APP_STATE.reservations.find(r => r.status === 'AWAITING_PAYMENT');
  const preRef = LAST_PAY_LOOKUP?.ref || awaitingDemo?.id || '';
  const preEmail = LAST_PAY_LOOKUP?.email || awaitingDemo?.email || '';

  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">Secure Online Payment · Not Indexed</span>
          <h1 class="display-serif">Complete your<br /><em>reservation.</em></h1>
          <p>Enter the booking reference and email address provided when your stay was approved to pay securely within the 24-hour window.</p>
        </div>
      </section>
      <section class="section">
        <div class="container container--narrow">
          <div class="form-card">
            <form onsubmit="lookupPayment(event)" class="form-grid">
              <div class="form-group">
                <label for="pay-ref">Booking Reference *</label>
                <input id="pay-ref" required value="${escapeHtml(preRef)}" placeholder="e.g. KIN-1DA0A2C2" />
              </div>
              <div class="form-group">
                <label for="pay-email">Email Address *</label>
                <input id="pay-email" type="email" required value="${escapeHtml(preEmail)}" placeholder="guest@example.com" />
              </div>
              <div class="form-group form-group--full">
                <button type="submit" class="btn btn--primary">Retrieve Approved Reservation <i data-lucide="arrow-right"></i></button>
              </div>
            </form>
            <div id="pay-result" style="margin-top:26px;"></div>
          </div>
        </div>
      </section>
    </main>
  `;
}

function lookupPayment(e) {
  if (e) e.preventDefault();
  const ref = document.getElementById('pay-ref').value.trim().toUpperCase();
  const email = document.getElementById('pay-email').value.trim().toLowerCase();
  const res = APP_STATE.reservations.find(r => r.id.toUpperCase() === ref && r.email.toLowerCase() === email);
  const out = document.getElementById('pay-result');
  if (!res) {
    out.innerHTML = `<div class="availability-banner warn"><span>No reservation matched that reference and email address.</span></div>`;
    return;
  }
  const cat = getCategory(res.categoryId);
  if (res.status !== 'AWAITING_PAYMENT') {
    out.innerHTML = `
      <div class="notice-strip">
        <strong>Status:</strong> ${statusBadge(res.status)} — Payment is only required once a stay is approved and awaiting payment.
      </div>`;
    return;
  }
  const p = res.pricing;
  out.innerHTML = `
    <div style="border-top:1px solid var(--border);padding-top:22px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <span class="eyebrow">24-hour payment hold active</span>
          <h3 class="display-serif" style="font-size:1.9rem;color:var(--green-900);margin-top:4px;">${escapeHtml(res.guestName)} · ${res.id}</h3>
          <p style="margin:4px 0 0;font-size:0.86rem;color:var(--ink-500);">${escapeHtml(cat.name)} · ${res.checkIn} to ${res.checkOut} (${res.nights} nights · ${res.rooms} room)</p>
        </div>
        ${statusBadge(res.status)}
      </div>
      <div class="estimate-box" style="margin-top:18px;">
        <div class="estimate-row"><span>Room subtotal (${formatINR(p.nightlyRate)} × ${res.nights} × ${res.rooms})</span><span class="tabular">${formatINR(p.subtotal)}</span></div>
        ${p.additions ? `<div class="estimate-row"><span>Additions</span><span class="tabular">${formatINR(p.additions)}</span></div>` : ''}
        ${p.discount ? `<div class="estimate-row"><span>Discount</span><span class="tabular">−${formatINR(p.discount)}</span></div>` : ''}
        <div class="estimate-row"><span>GST (${p.taxPercent}%)</span><span class="tabular">${formatINR(p.tax)}</span></div>
        <div class="estimate-row total"><span>Payable Total</span><span class="tabular">${formatINR(p.total)}</span></div>
      </div>
      <button type="button" class="btn btn--gold" style="width:100%;margin-top:18px;" onclick="openRazorpayModal('${res.id}')">
        <i data-lucide="lock"></i> Pay ${formatINR(p.total)} via Razorpay (Demo Checkout)
      </button>
    </div>
  `;
  refreshIcons();
}

function openRazorpayModal(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  if (!res || !res.pricing) return;
  openModal(
    'Razorpay Checkout (Simulated)',
    `
      <div style="background:var(--green-900);color:#fff;padding:18px 20px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:0.65rem;letter-spacing:0.16em;text-transform:uppercase;color:var(--gold-300);">Kanchan Inn · Secure Payment</div>
          <div style="font-family:var(--font-serif);font-size:1.5rem;margin-top:4px;">${res.id}</div>
        </div>
        <div style="font-family:var(--font-mono);font-size:1.3rem;">${formatINR(res.pricing.total)}</div>
      </div>
      <p style="font-size:0.86rem;color:var(--ink-500);">
        In production, Razorpay's signed webhook verifies the amount, currency and signature with a timing-safe comparison before marking the reservation <strong>CONFIRMED</strong>.
      </p>
      <div class="notice-strip">Click below to simulate a verified <strong>CAPTURED</strong> payment webhook.</div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Cancel</button>
     <button class="btn btn--primary btn--sm" onclick="completeDemoPayment('${res.id}')">Simulate Verified Payment</button>`
  );
}

function completeDemoPayment(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  if (!res) return;
  const orderId = 'order_KIN' + Math.random().toString(36).substring(2, 8).toUpperCase();
  const payId = 'pay_KIN' + Math.random().toString(36).substring(2, 8).toUpperCase();
  res.status = 'CONFIRMED';
  res.paymentStatus = 'PAID';
  res.holdExpiresAt = null;
  res.orderRef = orderId;
  res.paymentRef = payId;

  APP_STATE.payments.unshift({
    id: 't' + Date.now(),
    bookingId: res.id,
    provider: 'razorpay',
    orderId, paymentId: payId,
    amount: res.pricing.total,
    status: 'CAPTURED',
    at: nowISTString()
  });

  addNotification('PAYMENT', 'Payment captured', `${formatINR(res.pricing.total)} received via Razorpay (${res.id})`);
  saveState();
  closeModal();
  LAST_STATUS_LOOKUP = { ref: res.id, email: res.email };
  showToast(`Payment verified! ${res.id} is now CONFIRMED.`);
  lookupPayment();
}

function renderStatusPage() {
  const sample = APP_STATE.reservations[2];
  const preRef = LAST_STATUS_LOOKUP?.ref || sample?.id || '';
  const preEmail = LAST_STATUS_LOOKUP?.email || sample?.email || '';

  return `
    <main id="main-content" class="reveal">
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow eyebrow--light">Self-Service Status · Not Indexed</span>
          <h1 class="display-serif">Check your<br /><em>reservation.</em></h1>
          <p>Enter your booking reference and email address to view live approval status, payment status and room assignment updates.</p>
        </div>
      </section>
      <section class="section">
        <div class="container container--narrow">
          <div class="form-card">
            <form onsubmit="lookupStatus(event)" class="form-grid">
              <div class="form-group">
                <label for="st-ref">Booking Reference *</label>
                <input id="st-ref" required value="${escapeHtml(preRef)}" placeholder="e.g. KIN-1E29A3C2" />
              </div>
              <div class="form-group">
                <label for="st-email">Email Address *</label>
                <input id="st-email" type="email" required value="${escapeHtml(preEmail)}" placeholder="guest@example.com" />
              </div>
              <div class="form-group form-group--full">
                <button type="submit" class="btn btn--primary">Check Status <i data-lucide="search"></i></button>
              </div>
            </form>
            <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:0.74rem;color:var(--ink-500);">
              Try sample:
              ${APP_STATE.reservations.slice(0, 4).map(r => `
                <button type="button" class="role-chip" onclick="fillStatusSample('${r.id}','${escapeHtml(r.email)}')">${r.id}</button>
              `).join('')}
            </div>
            <div id="st-result" style="margin-top:24px;"></div>
          </div>
        </div>
      </section>
    </main>
  `;
}

function fillStatusSample(ref, email) {
  document.getElementById('st-ref').value = ref;
  document.getElementById('st-email').value = email;
  lookupStatus();
}

function lookupStatus(e) {
  if (e) e.preventDefault();
  const ref = document.getElementById('st-ref').value.trim().toUpperCase();
  const email = document.getElementById('st-email').value.trim().toLowerCase();
  const res = APP_STATE.reservations.find(r => r.id.toUpperCase() === ref && r.email.toLowerCase() === email);
  const out = document.getElementById('st-result');
  if (!res) {
    out.innerHTML = `<div class="availability-banner warn"><span>No reservation found with that reference &amp; email.</span></div>`;
    return;
  }
  const order = ['PENDING_APPROVAL', 'AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'];
  const idx = order.indexOf(res.status);
  const labels = [
    ['01', 'Requested'],
    ['02', 'Approved / Hold'],
    ['03', 'Confirmed'],
    ['04', 'Checked in'],
    ['05', 'Checked out']
  ];
  out.innerHTML = `
    <div style="border-top:1px solid var(--border);padding-top:22px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
        <div>
          <span class="eyebrow">${res.id}</span>
          <h3 class="display-serif" style="font-size:2rem;color:var(--green-900);margin-top:4px;">${escapeHtml(res.guestName)}</h3>
          <p style="margin:4px 0 0;font-size:0.86rem;color:var(--ink-500);">
            ${escapeHtml(getCategory(res.categoryId).name)} · ${res.checkIn} to ${res.checkOut} · ${res.adults} adult(s), ${res.children} child(ren)
          </p>
        </div>
        ${statusBadge(res.status)}
      </div>
      <div class="stepper">
        ${labels.map(([n, l], i) => `
          <div class="step-node ${i < idx ? 'done' : i === idx ? 'current' : ''}">
            <strong>${n}</strong>${l}
          </div>
        `).join('')}
      </div>
      <div class="estimate-box">
        <div class="estimate-row"><span>Payment Status</span><span>${statusBadge(res.paymentStatus)}</span></div>
        <div class="estimate-row"><span>Assigned Room(s)</span><span>${res.assignedRooms.length ? 'Room ' + res.assignedRooms.join(', ') : 'Assigned at reception'}</span></div>
        <div class="estimate-row total"><span>Approved Total</span><span class="tabular">${res.pricing ? formatINR(res.pricing.total) : 'Awaiting pricing'}</span></div>
      </div>
      ${res.status === 'AWAITING_PAYMENT' ? `
        <button class="btn btn--gold" style="margin-top:16px;width:100%;" onclick="LAST_PAY_LOOKUP={ref:'${res.id}',email:'${escapeHtml(res.email)}'};location.hash='#/pay'">
          Proceed to Secure Payment <i data-lucide="arrow-up-right"></i>
        </button>
      ` : ''}
    </div>
  `;
  refreshIcons();
}

function renderStaffLoginPage() {
  return `
    <main id="main-content" class="signin-wrap reveal">
      <div class="signin-card">
        <span class="eyebrow">Kanchan Inn · Staff Portal</span>
        <h1 class="display-serif display-serif--dark" style="font-size:2.4rem;margin:10px 0 8px;">Welcome <em>back.</em></h1>
        <p style="font-size:0.88rem;color:var(--ink-500);margin:0 0 26px;">
          Sign in with your invite-only staff account. Public sign-up is disabled; all 7 roles are checked on the server.
        </p>
        <form onsubmit="handleStaffLogin(event)" style="display:grid;gap:16px;">
          <div class="form-group">
            <label for="login-email">Staff Email</label>
            <input id="login-email" type="email" value="admin@kanchaninn.example" required />
          </div>
          <div class="form-group">
            <label for="login-pass">Password</label>
            <input id="login-pass" type="password" value="••••••••••••" required />
          </div>
          <div>
            <span class="eyebrow" style="display:block;margin-bottom:6px;">Preview as Role (Interactive Demo)</span>
            <div class="role-demo-grid">
              ${Object.entries(ROLE_DEFS).map(([key, r]) => `
                <button type="button" class="role-chip ${CURRENT_ROLE === key ? 'active' : ''}" onclick="setLoginRole('${key}', this)">${r.short}</button>
              `).join('')}
            </div>
          </div>
          <button type="submit" class="btn btn--primary" style="width:100%;margin-top:6px;">
            Sign In to Operations Portal <i data-lucide="arrow-right"></i>
          </button>
        </form>
      </div>
    </main>
  `;
}

function setLoginRole(roleKey, btn) {
  CURRENT_ROLE = roleKey;
  document.querySelectorAll('.role-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function handleStaffLogin(e) {
  e.preventDefault();
  ACTIVE_PORTAL_TAB = 'overview';
  showToast(`Signed in as ${ROLE_DEFS[CURRENT_ROLE].label}.`);
  location.hash = '#/portal/overview';
}

/* =====================================================================
   STAFF MANAGEMENT PORTAL (ALL 11 MODULES)
   ===================================================================== */
const PORTAL_ITEMS = [
  ['overview', 'Overview', 'layout-dashboard'],
  ['reservations', 'Reservations', 'calendar-check'],
  ['rooms', 'Rooms', 'bed-double'],
  ['events', 'Events & Enquiries', 'sparkles'],
  ['finance', 'Finance', 'indian-rupee'],
  ['housekeeping', 'Housekeeping', 'spray-can'],
  ['staff', 'Staff & Access', 'users'],
  ['notifications', 'Notifications', 'bell'],
  ['calendar', 'Schedule & Calendar', 'clock'],
  ['integrations', 'Integrations', 'plug'],
  ['settings', 'Settings', 'settings']
];

function renderPortalShell(tab) {
  const allowed = ROLE_DEFS[CURRENT_ROLE].modules;
  if (!allowed.includes(tab)) tab = 'overview';
  ACTIVE_PORTAL_TAB = tab;

  const unreadCount = APP_STATE.notifications.filter(n => n.unread).length;
  const pendingCount = APP_STATE.reservations.filter(r => r.status === 'PENDING_APPROVAL').length;

  let contentHtml = '';
  switch (tab) {
    case 'overview': contentHtml = renderPortalOverview(); break;
    case 'reservations': contentHtml = renderPortalReservations(); break;
    case 'rooms': contentHtml = renderPortalRooms(); break;
    case 'events': contentHtml = renderPortalEvents(); break;
    case 'finance': contentHtml = renderPortalFinance(); break;
    case 'housekeeping': contentHtml = renderPortalHousekeeping(); break;
    case 'staff': contentHtml = renderPortalStaff(); break;
    case 'notifications': contentHtml = renderPortalNotifications(); break;
    case 'calendar': contentHtml = renderPortalCalendar(); break;
    case 'integrations': contentHtml = renderPortalIntegrations(); break;
    case 'settings': contentHtml = renderPortalSettings(); break;
  }

  return `
    <div class="portal-shell">
      <aside class="portal-sidebar" id="portal-sidebar">
        <div class="portal-sidebar-brand">
          <a href="#/" class="brand-mark brand-mark--light">
            <span class="brand-monogram">K</span>
            <span class="brand-text">
              <span class="brand-name">${escapeHtml(APP_STATE.settings.hotelName)}</span>
              <span class="brand-sub">${escapeHtml(APP_STATE.settings.tagline)}</span>
            </span>
          </a>
        </div>
        <div class="portal-sidebar-label">Management Portal</div>
        <nav class="portal-nav" aria-label="Portal modules">
          ${PORTAL_ITEMS.filter(([id]) => allowed.includes(id)).map(([id, label, icon]) => `
            <button type="button" class="portal-nav-btn ${tab === id ? 'active' : ''}" onclick="location.hash='#/portal/${id}';closePortalSidebar()">
              <span class="portal-nav-btn-left"><i data-lucide="${icon}"></i> ${label}</span>
              ${id === 'notifications' && unreadCount ? `<span class="portal-nav-count">${unreadCount}</span>` : ''}
              ${id === 'reservations' && pendingCount ? `<span class="portal-nav-count">${pendingCount}</span>` : ''}
            </button>
          `).join('')}
        </nav>
        <div class="portal-sidebar-foot">
          <div class="portal-user-box">
            <strong>Hotel Team Member</strong>
            <span>${ROLE_DEFS[CURRENT_ROLE].label}</span>
          </div>
          <label class="sr-only" for="role-switch-select">Preview role</label>
          <select id="role-switch-select" class="portal-role-select" onchange="switchPortalRole(this.value)">
            ${Object.entries(ROLE_DEFS).map(([k, r]) => `
              <option value="${k}" ${k === CURRENT_ROLE ? 'selected' : ''}>Role: ${r.label}</option>
            `).join('')}
          </select>
          <button type="button" class="btn btn--outline-light btn--sm" style="width:100%;" onclick="location.hash='#/'">
            <i data-lucide="log-out"></i> Exit to Guest Site
          </button>
        </div>
      </aside>

      <div class="portal-main">
        <header class="portal-topbar">
          <div class="portal-topbar-left">
            <button type="button" class="portal-mobile-toggle" onclick="togglePortalSidebar()" aria-label="Toggle sidebar">
              <i data-lucide="menu"></i>
            </button>
            <span class="live-pill">Live Database</span>
          </div>
          <div class="portal-topbar-right">
            <button type="button" class="alerts-btn" onclick="location.hash='#/portal/notifications'">
              <i data-lucide="bell" style="width:15px;height:15px;"></i>
              Alerts
              <span class="badge badge--pending">${unreadCount}</span>
            </button>
          </div>
        </header>
        <main class="portal-content reveal" id="main-content">
          ${contentHtml}
        </main>
      </div>
    </div>
  `;
}

function togglePortalSidebar() {
  document.getElementById('portal-sidebar')?.classList.toggle('open');
}

function closePortalSidebar() {
  document.getElementById('portal-sidebar')?.classList.remove('open');
}

function switchPortalRole(role) {
  CURRENT_ROLE = role;
  showToast(`Role switched to ${ROLE_DEFS[role].label} — RBAC modules updated.`);
  route();
}

/* 1. Overview */
function renderPortalOverview() {
  const totalRes = APP_STATE.reservations.length;
  const pending = APP_STATE.reservations.filter(r => r.status === 'PENDING_APPROVAL').length;
  const openEvents = APP_STATE.events.length;
  const totalCatInv = APP_STATE.categories.reduce((s, c) => s + c.inventory, 0);
  const physCount = APP_STATE.physicalRooms.length;
  const captured = APP_STATE.payments.filter(p => p.status === 'CAPTURED').reduce((s, p) => s + p.amount, 0);
  const allowed = ROLE_DEFS[CURRENT_ROLE].modules;

  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Hotel Operations</span>
        <h1>Management overview</h1>
        <p>Live operating snapshot for ${escapeHtml(APP_STATE.settings.hotelName)}.</p>
      </div>
      <span class="badge badge--confirmed badge--dot">Synced · IST</span>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="kpi-label">Reservations</span>
        <span class="kpi-value tabular">${totalRes}</span>
        <span class="kpi-sub">All booking channels</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Pending approvals</span>
        <span class="kpi-value tabular">${pending}</span>
        <span class="kpi-sub">Require manager review</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Open event enquiries</span>
        <span class="kpi-value tabular">${openEvents}</span>
        <span class="kpi-sub">Awaiting follow-up</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Physical rooms entered</span>
        <span class="kpi-value tabular">${physCount}</span>
        <span class="kpi-sub">Of ${totalCatInv} category inventory</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Verified gateway collections</span>
        <span class="kpi-value tabular">${formatINR(captured)}</span>
        <span class="kpi-sub">Captured transactions only</span>
      </div>
    </div>

    <div class="overview-grid">
      <section class="panel">
        <div class="panel-head">
          <h2>Recent notifications</h2>
          <button class="btn btn--text" style="color:var(--green-900);" onclick="location.hash='#/portal/notifications'">View all ↗</button>
        </div>
        <div class="notif-list">
          ${APP_STATE.notifications.slice(0, 5).map(n => `
            <div class="notif-item ${n.unread ? 'unread' : ''}">
              <div>
                <h4>${escapeHtml(n.title)}</h4>
                <p>${escapeHtml(n.body)}</p>
                <div class="notif-meta">${escapeHtml(n.time)} · ${n.unread ? 'Unread' : 'Read'}</div>
              </div>
              <span class="badge badge--neutral">${n.type}</span>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2>Quick actions</h2>
        </div>
        <div class="quick-action-list">
          ${allowed.includes('reservations') ? `<button class="quick-action-item" onclick="location.hash='#/portal/reservations'">Review reservation requests <span>↗</span></button>` : ''}
          ${allowed.includes('events') ? `<button class="quick-action-item" onclick="location.hash='#/portal/events'">Manage event enquiries <span>↗</span></button>` : ''}
          ${allowed.includes('rooms') ? `<button class="quick-action-item" onclick="location.hash='#/portal/rooms'">Review room inventory <span>↗</span></button>` : ''}
          ${allowed.includes('finance') ? `<button class="quick-action-item" onclick="location.hash='#/portal/finance'">View payment records <span>↗</span></button>` : ''}
          ${allowed.includes('housekeeping') ? `<button class="quick-action-item" onclick="location.hash='#/portal/housekeeping'">Open housekeeping <span>↗</span></button>` : ''}
          ${allowed.includes('calendar') ? `<button class="quick-action-item" onclick="location.hash='#/portal/calendar'">Open IST calendar <span>↗</span></button>` : ''}
          ${allowed.includes('integrations') ? `<button class="quick-action-item" onclick="location.hash='#/portal/integrations'">Configure integrations <span>↗</span></button>` : ''}
        </div>
      </section>
    </div>

    <section class="panel">
      <div class="panel-body">
        <span class="eyebrow">Inventory Overview</span>
        <p style="margin:6px 0 0;color:var(--ink-700);font-size:0.9rem;">
          Current brief: <strong>8 Deluxe rooms</strong> and <strong>2 Executive rooms</strong> (${totalCatInv} total). Enter verified physical room numbers under <em>Rooms &amp; Inventory</em> before assigning arriving guests.
        </p>
      </div>
    </section>
  `;
}

/* 2. Reservations */
function renderPortalReservations() {
  const filters = ['ALL', 'PENDING_APPROVAL', 'AWAITING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'];
  const list = RESERVATION_FILTER === 'ALL'
    ? APP_STATE.reservations
    : APP_STATE.reservations.filter(r => r.status === RESERVATION_FILTER);

  const pending = APP_STATE.reservations.filter(r => r.status === 'PENDING_APPROVAL').length;
  const holds = APP_STATE.reservations.filter(r => r.status === 'AWAITING_PAYMENT').length;
  const confirmed = APP_STATE.reservations.filter(r => ['CONFIRMED', 'CHECKED_IN'].includes(r.status)).length;
  const recordedValue = APP_STATE.reservations
    .filter(r => r.paymentStatus === 'PAID' && r.pricing)
    .reduce((s, r) => s + r.pricing.total, 0);

  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Front Desk · Guest Operations</span>
        <h1>Reservations</h1>
        <p>A complete working view for guest arrivals, pricing approvals, payment reconciliation and room allocation.</p>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><span class="kpi-label">Awaiting review</span><span class="kpi-value tabular">${pending}</span><span class="kpi-sub">New website requests</span></div>
      <div class="kpi-card"><span class="kpi-label">Payment holds</span><span class="kpi-value tabular">${holds}</span><span class="kpi-sub">24-hour window active</span></div>
      <div class="kpi-card"><span class="kpi-label">Confirmed / In-house</span><span class="kpi-value tabular">${confirmed}</span><span class="kpi-sub">Paid reservations</span></div>
      <div class="kpi-card"><span class="kpi-label">Recorded paid value</span><span class="kpi-value tabular">${formatINR(recordedValue)}</span><span class="kpi-sub">From paid stays</span></div>
    </div>

    <div class="tab-bar">
      ${filters.map(f => `
        <button class="tab-btn ${RESERVATION_FILTER === f ? 'active' : ''}" onclick="RESERVATION_FILTER='${f}';route()">
          ${f === 'ALL' ? 'All stays' : f.replace('_', ' ')}
        </button>
      `).join('')}
    </div>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Guest reservation register</h2>
          <p>Approve pricing, assign physical rooms, check guests in/out and trigger post-stay Google reviews.</p>
        </div>
        <span class="badge badge--neutral">${list.length} records</span>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Reference / Guest</th>
              <th>Stay Details</th>
              <th>Room</th>
              <th>Reservation</th>
              <th>Payment</th>
              <th>Front Desk Action</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => {
              const cat = getCategory(r.categoryId);
              const openRooms = APP_STATE.physicalRooms.filter(pr =>
                pr.categoryId === r.categoryId && pr.active && ['AVAILABLE', 'INSPECTED'].includes(pr.status)
              );
              return `
                <tr>
                  <td>
                    <strong style="font-family:var(--font-mono);font-size:0.8rem;color:var(--green-900);">${r.id}</strong><br />
                    <strong>${escapeHtml(r.guestName)}</strong><br />
                    <span style="font-size:0.75rem;color:var(--ink-500);">${escapeHtml(r.email)}</span><br />
                    <span style="font-size:0.74rem;color:var(--ink-400);">${escapeHtml(r.phone)}</span>
                    ${r.specialRequest ? `<div style="font-size:0.72rem;color:var(--gold-600);margin-top:4px;">Note: ${escapeHtml(r.specialRequest)}</div>` : ''}
                  </td>
                  <td>
                    <strong>${r.checkIn}</strong><br />
                    <span style="font-size:0.78rem;color:var(--ink-500);">to ${r.checkOut}</span><br />
                    <span style="font-size:0.74rem;color:var(--ink-400);">${r.nights} night(s) · ${r.adults} adults, ${r.children} child</span>
                  </td>
                  <td>
                    ${escapeHtml(cat.name)}<br />
                    <span style="font-size:0.75rem;color:var(--ink-500);">${r.rooms} room(s)</span>
                    ${r.assignedRooms.length ? `<div style="margin-top:4px;"><span class="badge badge--checkedin">Room ${r.assignedRooms.join(', ')}</span></div>` : ''}
                  </td>
                  <td>
                    ${statusBadge(r.status)}<br />
                    <span style="font-size:0.7rem;color:var(--ink-400);display:block;margin-top:5px;">${escapeHtml(r.createdAt)}</span>
                  </td>
                  <td>
                    ${statusBadge(r.paymentStatus)}<br />
                    <span class="tabular" style="font-size:0.82rem;font-weight:600;display:block;margin-top:4px;">
                      ${r.pricing ? formatINR(r.pricing.total) : 'Not priced'}
                    </span>
                  </td>
                  <td style="min-width:220px;">
                    ${r.status === 'PENDING_APPROVAL' ? `
                      <div style="display:grid;gap:6px;">
                        <button class="btn btn--primary btn--xs" onclick="openApproveModal('${r.id}')">Review, price &amp; approve</button>
                        <button class="btn btn--danger btn--xs" onclick="rejectReservation('${r.id}')">Reject request</button>
                      </div>
                    ` : ''}
                    ${r.status === 'AWAITING_PAYMENT' ? `
                      <div style="display:grid;gap:6px;">
                        <span style="font-size:0.74rem;color:var(--status-awaiting-fg);">24h hold active</span>
                        <button class="btn btn--gold btn--xs" onclick="LAST_PAY_LOOKUP={ref:'${r.id}',email:'${escapeHtml(r.email)}'};location.hash='#/pay'">Open Guest Payment Link ↗</button>
                      </div>
                    ` : ''}
                    ${r.status === 'CONFIRMED' ? `
                      <div style="display:grid;gap:6px;">
                        <select id="assign-${r.id}" style="padding:6px;font-size:0.76rem;border:1px solid var(--border-strong);background:var(--sand-50);">
                          <option value="">Assign physical room...</option>
                          ${openRooms.map(pr => `<option value="${pr.number}">Room ${pr.number} (Fl ${pr.floor} · ${pr.status})</option>`).join('')}
                        </select>
                        <button class="btn btn--outline btn--xs" onclick="assignRoomToBooking('${r.id}')">Assign Room</button>
                        <button class="btn btn--primary btn--xs" ${r.assignedRooms.length ? '' : 'disabled title="Assign a physical room first"'} onclick="checkInBooking('${r.id}')">Check In Guest</button>
                      </div>
                    ` : ''}
                    ${r.status === 'CHECKED_IN' ? `
                      <div style="display:grid;gap:6px;">
                        <button class="btn btn--primary btn--xs" onclick="checkOutBooking('${r.id}')">Check Out &amp; Mark Dirty</button>
                      </div>
                    ` : ''}
                    ${r.status === 'CHECKED_OUT' ? `
                      <div style="display:grid;gap:6px;">
                        <span style="font-size:0.73rem;color:var(--ink-500);">Google review: <strong>${r.reviewStatus || 'QUEUED'}</strong></span>
                        <button class="btn btn--outline btn--xs" onclick="sendReviewEmail('${r.id}')">
                          ${r.reviewStatus === 'SENT' ? 'Resend review request' : 'Send review request now'}
                        </button>
                      </div>
                    ` : ''}
                    ${r.status === 'REJECTED' ? `<span style="font-size:0.75rem;color:var(--ink-400);">Closed</span>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head"><h2>Recent gateway activity</h2></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Booking</th><th>Provider</th><th>Order / Payment Ref</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            ${APP_STATE.payments.slice(0, 5).map(p => `
              <tr>
                <td><strong style="font-family:var(--font-mono);font-size:0.8rem;">${p.bookingId}</strong></td>
                <td>${p.provider}</td>
                <td style="font-family:var(--font-mono);font-size:0.75rem;">${p.orderId}<br /><span style="color:var(--ink-400);">${p.paymentId}</span></td>
                <td class="tabular"><strong>${formatINR(p.amount)}</strong></td>
                <td>${statusBadge(p.status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function openApproveModal(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  const cat = getCategory(res.categoryId);
  openModal(
    `Approve & Price · ${res.id}`,
    `
      <p style="margin-top:0;font-size:0.88rem;color:var(--ink-500);">
        ${escapeHtml(res.guestName)} · ${escapeHtml(cat.name)} · ${res.nights} night(s) × ${res.rooms} room(s)
      </p>
      <div class="form-grid">
        <div class="form-group">
          <label for="ap-rate">Nightly Rate (₹)</label>
          <input id="ap-rate" type="number" value="${cat.baseRate}" oninput="recalcApproval('${resId}')" />
        </div>
        <div class="form-group">
          <label for="ap-add">Additional Charges (₹)</label>
          <input id="ap-add" type="number" value="0" oninput="recalcApproval('${resId}')" />
        </div>
        <div class="form-group">
          <label for="ap-disc">Discount (₹)</label>
          <input id="ap-disc" type="number" value="0" oninput="recalcApproval('${resId}')" />
        </div>
        <div class="form-group">
          <label for="ap-tax">Tax / GST (%)</label>
          <input id="ap-tax" type="number" value="${APP_STATE.settings.defaultTaxPercent}" oninput="recalcApproval('${resId}')" />
        </div>
      </div>
      <div id="ap-breakdown" style="margin-top:16px;"></div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Cancel</button>
     <button class="btn btn--primary btn--sm" onclick="confirmApprove('${resId}')">Approve &amp; Open 24h Hold</button>`
  );
  recalcApproval(resId);
}

function recalcApproval(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  const rate = Number(document.getElementById('ap-rate').value || 0);
  const add = Number(document.getElementById('ap-add').value || 0);
  const disc = Number(document.getElementById('ap-disc').value || 0);
  const taxPct = Number(document.getElementById('ap-tax').value || 0);
  const subtotal = rate * res.nights * res.rooms;
  const discounted = Math.max(0, subtotal + add - disc);
  const tax = Math.round(discounted * (taxPct / 100));
  const total = discounted + tax;
  document.getElementById('ap-breakdown').innerHTML = `
    <div class="estimate-box">
      <div class="estimate-row"><span>Room subtotal (${formatINR(rate)} × ${res.nights} × ${res.rooms})</span><span class="tabular">${formatINR(subtotal)}</span></div>
      <div class="estimate-row"><span>Additions − Discount</span><span class="tabular">${formatINR(add - disc)}</span></div>
      <div class="estimate-row"><span>Tax (${taxPct}% on discounted subtotal)</span><span class="tabular">${formatINR(tax)}</span></div>
      <div class="estimate-row total"><span>Final Payable Total</span><span class="tabular">${formatINR(total)}</span></div>
    </div>
  `;
}

function confirmApprove(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  const rate = Number(document.getElementById('ap-rate').value || 0);
  const additions = Number(document.getElementById('ap-add').value || 0);
  const discount = Number(document.getElementById('ap-disc').value || 0);
  const taxPercent = Number(document.getElementById('ap-tax').value || 0);
  const subtotal = rate * res.nights * res.rooms;
  const discounted = Math.max(0, subtotal + additions - discount);
  const tax = Math.round(discounted * (taxPercent / 100));
  const total = discounted + tax;

  res.pricing = { nightlyRate: rate, additions, discount, taxPercent, subtotal, tax, total };
  res.status = 'AWAITING_PAYMENT';
  res.holdExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  addNotification('RESERVATION', 'Reservation approved', `${res.id} priced at ${formatINR(total)} — 24h payment hold opened`);
  saveState();
  closeModal();
  showToast(`${res.id} approved! 24-hour payment hold is now active.`);
  route();
}

function rejectReservation(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  if (!res) return;
  res.status = 'REJECTED';
  saveState();
  showToast(`${res.id} rejected.`);
  route();
}

function assignRoomToBooking(resId) {
  const sel = document.getElementById(`assign-${resId}`);
  const roomNum = sel?.value;
  if (!roomNum) { showToast('Select an available room number first.', 'error'); return; }
  const res = APP_STATE.reservations.find(r => r.id === resId);
  const pr = APP_STATE.physicalRooms.find(r => r.number === roomNum);
  res.assignedRooms = [roomNum];
  if (pr) pr.status = 'OCCUPIED';
  saveState();
  showToast(`Room ${roomNum} assigned to ${res.id}. Check-in is now unlocked.`);
  route();
}

function checkInBooking(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  if (!res || res.paymentStatus !== 'PAID' || !res.assignedRooms.length) {
    showToast('Check-in requires full payment and assigned room(s).', 'error');
    return;
  }
  res.status = 'CHECKED_IN';
  saveState();
  showToast(`${res.guestName} checked in to Room ${res.assignedRooms.join(', ')}.`);
  route();
}

function checkOutBooking(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  if (!res) return;
  res.status = 'CHECKED_OUT';
  res.reviewStatus = 'QUEUED';
  res.assignedRooms.forEach(num => {
    const pr = APP_STATE.physicalRooms.find(r => r.number === num);
    if (pr) pr.status = 'DIRTY';
    APP_STATE.housekeeping.unshift({
      id: 'hk' + Date.now() + num,
      roomNumber: num,
      task: 'CLEANING',
      status: 'OPEN',
      due: 'Today · Post check-out',
      notes: `Checkout clean — ${res.guestName} departed`
    });
  });
  addNotification('RESERVATION', 'Guest checked out', `${res.id} completed · room marked DIRTY & review queued (+3h)`);
  saveState();
  showToast(`${res.id} checked out! Housekeeping task created & Google review queued.`);
  route();
}

function sendReviewEmail(resId) {
  const res = APP_STATE.reservations.find(r => r.id === resId);
  if (!res) return;
  res.reviewStatus = 'SENT';
  res.reviewTime = nowISTString();
  saveState();
  showToast(`Google review email sent to ${res.email}.`);
  route();
}

/* 3. Rooms & Inventory */
function renderPortalRooms() {
  const canEdit = ['SUPER_ADMIN', 'GENERAL_MANAGER'].includes(CURRENT_ROLE);
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Front Desk · Inventory</span>
        <h1>Room inventory</h1>
        <p>Manage room category names, nightly base prices, inventory counts and physical room records.</p>
      </div>
      ${canEdit ? `<button class="btn btn--primary btn--sm" onclick="openAddRoomModal()">+ Add Physical Room</button>` : ''}
    </div>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Room names, prices &amp; capacity</h2>
          <p>Changes update the public guest website immediately while existing bookings keep saved totals.</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Category Name</th><th>Nightly Base Rate</th><th>Inventory</th><th>Adults</th><th>Children</th><th>Visible</th><th>Action</th></tr></thead>
          <tbody>
            ${APP_STATE.categories.map(c => `
              <tr>
                <td><strong>${escapeHtml(c.name)}</strong><br /><span style="font-size:0.72rem;color:var(--ink-400);">${c.id}</span></td>
                <td class="tabular"><strong>${formatINR(c.baseRate)}</strong></td>
                <td class="tabular">${c.inventory}</td>
                <td>${c.adults}</td>
                <td>${c.children}</td>
                <td>${c.visible ? `<span class="badge badge--confirmed">Active</span>` : `<span class="badge badge--neutral">Hidden</span>`}</td>
                <td>${canEdit ? `<button class="btn btn--outline btn--xs" onclick="openEditCategoryModal('${c.id}')">Edit</button>` : `<span style="font-size:0.72rem;color:var(--ink-400);">View only</span>`}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>

    <div class="kpi-grid">
      ${APP_STATE.categories.map(c => `
        <div class="kpi-card">
          <span class="kpi-label">${escapeHtml(c.name)} category</span>
          <span class="kpi-value tabular">${c.inventory}</span>
          <span class="kpi-sub">Total listed inventory · ${getAvailableInventory(c.id)} currently open</span>
        </div>
      `).join('')}
    </div>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Individual room records</h2>
          <p>Physical room numbers, floors and live housekeeping states. Occupied rooms are guarded against category reassignment.</p>
        </div>
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Room Number</th><th>Floor</th><th>Category</th><th>Status</th><th>Active</th><th>Action</th></tr></thead>
          <tbody>
            ${APP_STATE.physicalRooms.map(pr => `
              <tr>
                <td><strong>${pr.number}</strong></td>
                <td>${pr.floor}</td>
                <td>${escapeHtml(getCategory(pr.categoryId).name)}</td>
                <td>${statusBadge(pr.status)}</td>
                <td>${pr.active ? 'Yes' : 'No'}</td>
                <td>
                  ${canEdit ? `<button class="btn btn--outline btn--xs" onclick="cycleRoomStatus('${pr.id}')">Cycle status</button>` : '—'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function openEditCategoryModal(catId) {
  const cat = getCategory(catId);
  openModal(
    `Edit ${escapeHtml(cat.name)}`,
    `
      <div class="form-grid">
        <div class="form-group form-group--full">
          <label for="ec-name">Category Name</label>
          <input id="ec-name" value="${escapeHtml(cat.name)}" />
        </div>
        <div class="form-group">
          <label for="ec-rate">Nightly Base Rate (₹)</label>
          <input id="ec-rate" type="number" value="${cat.baseRate}" />
        </div>
        <div class="form-group">
          <label for="ec-inv">Total Inventory</label>
          <input id="ec-inv" type="number" value="${cat.inventory}" />
        </div>
        <div class="form-group">
          <label for="ec-adults">Max Adults</label>
          <input id="ec-adults" type="number" value="${cat.adults}" />
        </div>
        <div class="form-group">
          <label for="ec-children">Max Children</label>
          <input id="ec-children" type="number" value="${cat.children}" />
        </div>
      </div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Cancel</button>
     <button class="btn btn--primary btn--sm" onclick="saveCategory('${catId}')">Save Changes</button>`
  );
}

function saveCategory(catId) {
  const cat = getCategory(catId);
  const newInv = Number(document.getElementById('ec-inv').value);
  const activeCount = APP_STATE.reservations.filter(r =>
    r.categoryId === catId && ['CONFIRMED', 'CHECKED_IN'].includes(r.status)
  ).length;
  if (newInv < activeCount) {
    showToast(`Guard blocked: cannot reduce inventory below ${activeCount} active room(s).`, 'error');
    return;
  }
  cat.name = document.getElementById('ec-name').value.trim();
  cat.baseRate = Number(document.getElementById('ec-rate').value);
  cat.inventory = newInv;
  cat.adults = Number(document.getElementById('ec-adults').value);
  cat.children = Number(document.getElementById('ec-children').value);
  saveState();
  closeModal();
  showToast(`${cat.name} updated — live on Guest Website.`);
  route();
}

function openAddRoomModal() {
  openModal(
    'Add Physical Room',
    `
      <div class="form-grid">
        <div class="form-group"><label for="ar-num">Room Number</label><input id="ar-num" placeholder="e.g. 204" /></div>
        <div class="form-group"><label for="ar-fl">Floor</label><input id="ar-fl" type="number" value="2" /></div>
        <div class="form-group form-group--full">
          <label for="ar-cat">Category</label>
          <select id="ar-cat">${APP_STATE.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select>
        </div>
      </div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Cancel</button>
     <button class="btn btn--primary btn--sm" onclick="addPhysicalRoom()">Add Room</button>`
  );
}

function addPhysicalRoom() {
  const num = document.getElementById('ar-num').value.trim();
  if (!num) return;
  APP_STATE.physicalRooms.push({
    id: 'r' + Date.now(),
    number: num,
    floor: Number(document.getElementById('ar-fl').value || 1),
    categoryId: document.getElementById('ar-cat').value,
    status: 'AVAILABLE',
    active: true
  });
  saveState();
  closeModal();
  showToast(`Room ${num} added to inventory.`);
  route();
}

function cycleRoomStatus(id) {
  const order = ['AVAILABLE', 'INSPECTED', 'DIRTY', 'MAINTENANCE'];
  const pr = APP_STATE.physicalRooms.find(r => r.id === id);
  if (!pr) return;
  if (pr.status === 'OCCUPIED') {
    showToast('Guard blocked: room is currently occupied by a guest.', 'error');
    return;
  }
  const idx = (order.indexOf(pr.status) + 1) % order.length;
  pr.status = order[idx];
  saveState();
  showToast(`Room ${pr.number} marked ${pr.status}.`);
  route();
}

/* 4. Events & Enquiries */
function renderPortalEvents() {
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Events &amp; Sales</span>
        <h1>Event enquiries</h1>
        <p>Wedding, conference, banquet and private celebration leads with versioned quotations.</p>
      </div>
    </div>
    <section class="panel">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Client</th><th>Event</th><th>Date</th><th>Guests</th><th>Venue</th><th>Status</th><th>Quotations</th></tr></thead>
          <tbody>
            ${APP_STATE.events.map(ev => `
              <tr>
                <td>
                  <strong>${escapeHtml(ev.clientName)}</strong><br />
                  <span style="font-size:0.74rem;color:var(--ink-500);">${escapeHtml(ev.email)}</span><br />
                  <span style="font-size:0.74rem;color:var(--ink-400);">${escapeHtml(ev.phone)}</span>
                </td>
                <td>${escapeHtml(ev.eventType)}${ev.notes ? `<div style="font-size:0.72rem;color:var(--ink-500);max-width:220px;margin-top:4px;">${escapeHtml(ev.notes)}</div>` : ''}</td>
                <td class="tabular">${ev.eventDate}</td>
                <td class="tabular">${ev.guests}</td>
                <td>${escapeHtml(ev.venue)}</td>
                <td>${statusBadge(ev.status)}</td>
                <td style="min-width:210px;">
                  ${ev.quotations.length ? ev.quotations.map(q => `
                    <div style="font-size:0.76rem;padding:4px 0;border-bottom:1px solid var(--border);">
                      <strong>v${q.version}</strong> · <span class="tabular">${formatINR(q.amount)}</span>
                      <div style="color:var(--ink-400);font-size:0.7rem;">${escapeHtml(q.note)}</div>
                    </div>
                  `).join('') : `<span style="font-size:0.75rem;color:var(--ink-400);">No quotes yet</span>`}
                  <button class="btn btn--primary btn--xs" style="margin-top:8px;" onclick="openQuoteModal('${ev.id}')">+ Create v${ev.quotations.length + 1} Quote</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function openQuoteModal(evId) {
  const ev = APP_STATE.events.find(e => e.id === evId);
  const nextV = ev.quotations.length + 1;
  openModal(
    `Create Quotation v${nextV} · ${escapeHtml(ev.clientName)}`,
    `
      <div class="form-grid">
        <div class="form-group form-group--full">
          <label for="qt-amt">Quote Amount (₹)</label>
          <input id="qt-amt" type="number" required placeholder="e.g. 240000" value="${ev.guests * 1800}" />
        </div>
        <div class="form-group form-group--full">
          <label for="qt-note">Scope / Revision Note</label>
          <textarea id="qt-note" placeholder="Venue hire, menu tier, room block inclusions..."></textarea>
        </div>
      </div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Cancel</button>
     <button class="btn btn--primary btn--sm" onclick="saveQuote('${evId}')">Save Quotation v${nextV}</button>`
  );
}

function saveQuote(evId) {
  const ev = APP_STATE.events.find(e => e.id === evId);
  const amount = Number(document.getElementById('qt-amt').value || 0);
  const note = document.getElementById('qt-note').value.trim() || 'Standard event quotation';
  ev.quotations.push({ version: ev.quotations.length + 1, amount, note, createdAt: nowISTString().split(',')[0] });
  ev.status = 'QUOTATION_SENT';
  addNotification('EVENT', `Quotation v${ev.quotations.length} created`, `${ev.clientName} · ${formatINR(amount)}`);
  saveState();
  closeModal();
  showToast(`Versioned quotation saved for ${ev.clientName}.`);
  route();
}

/* 5. Finance */
function renderPortalFinance() {
  const captured = APP_STATE.payments.filter(p => p.status === 'CAPTURED').reduce((s, p) => s + p.amount, 0);
  const pending = APP_STATE.payments.filter(p => p.status === 'PENDING').reduce((s, p) => s + p.amount, 0);
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Accounts · Reconciliation</span>
        <h1>Finance</h1>
        <p>Payment records populated from verified gateway events. Reconcile against Razorpay settlements.</p>
      </div>
      <button class="btn btn--outline btn--sm" onclick="exportPaymentsCSV()"><i data-lucide="download"></i> Export CSV</button>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card"><span class="kpi-label">Verified captured payments</span><span class="kpi-value tabular">${formatINR(captured)}</span><span class="kpi-sub">Based on recorded webhook events</span></div>
      <div class="kpi-card"><span class="kpi-label">Awaiting capture</span><span class="kpi-value tabular">${formatINR(pending)}</span><span class="kpi-sub">Pending holds</span></div>
      <div class="kpi-card"><span class="kpi-label">Transactions</span><span class="kpi-value tabular">${APP_STATE.payments.length}</span><span class="kpi-sub">Latest records</span></div>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Payment transactions</h2></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Booking</th><th>Provider</th><th>Order / Payment</th><th>Amount</th><th>Status</th><th>Timestamp</th></tr></thead>
          <tbody>
            ${APP_STATE.payments.map(p => `
              <tr>
                <td><strong style="font-family:var(--font-mono);font-size:0.8rem;">${p.bookingId}</strong></td>
                <td>${p.provider}</td>
                <td style="font-family:var(--font-mono);font-size:0.74rem;">${p.orderId}<br /><span style="color:var(--ink-400);">${p.paymentId}</span></td>
                <td class="tabular"><strong>${formatINR(p.amount)}</strong></td>
                <td>${statusBadge(p.status)}</td>
                <td style="font-size:0.76rem;color:var(--ink-500);">${escapeHtml(p.at)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function exportPaymentsCSV() {
  const rows = [['Booking', 'Provider', 'OrderID', 'PaymentID', 'AmountINR', 'Status', 'Timestamp']];
  APP_STATE.payments.forEach(p => rows.push([p.bookingId, p.provider, p.orderId, p.paymentId, p.amount, p.status, p.at]));
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'kanchan-inn-payments.csv'; a.click();
  URL.revokeObjectURL(url);
  showToast('Payments ledger exported as CSV.');
}

/* 6. Housekeeping */
function renderPortalHousekeeping() {
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Room Operations</span>
        <h1>Housekeeping</h1>
        <p>Daily cleaning and inspection tasks linked directly to physical room readiness.</p>
      </div>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Task board</h2></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Room</th><th>Task</th><th>Status</th><th>Due</th><th>Notes</th><th>Action</th></tr></thead>
          <tbody>
            ${APP_STATE.housekeeping.map(hk => `
              <tr>
                <td><strong>${hk.roomNumber}</strong></td>
                <td>${hk.task}</td>
                <td>${statusBadge(hk.status)}</td>
                <td style="font-size:0.8rem;">${escapeHtml(hk.due)}</td>
                <td style="color:var(--ink-500);">${escapeHtml(hk.notes)}</td>
                <td>
                  <button class="btn btn--outline btn--xs" onclick="advanceHousekeeping('${hk.id}')">
                    ${hk.status === 'OPEN' ? 'Start task' : hk.status === 'IN_PROGRESS' ? 'Mark done' : 'Reopen'}
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function advanceHousekeeping(id) {
  const hk = APP_STATE.housekeeping.find(x => x.id === id);
  if (!hk) return;
  if (hk.status === 'OPEN') hk.status = 'IN_PROGRESS';
  else if (hk.status === 'IN_PROGRESS') {
    hk.status = 'DONE';
    const pr = APP_STATE.physicalRooms.find(r => r.number === hk.roomNumber);
    if (pr && pr.status !== 'OCCUPIED') pr.status = hk.task === 'INSPECTION' ? 'AVAILABLE' : 'INSPECTED';
  } else hk.status = 'OPEN';
  saveState();
  showToast(`Room ${hk.roomNumber} task updated to ${hk.status}.`);
  route();
}

/* 7. Staff & Access */
function renderPortalStaff() {
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">People &amp; Permissions</span>
        <h1>Staff &amp; access</h1>
        <p>Invite-only accounts provisioned by administrators. Seven roles with server-side RBAC enforcement.</p>
      </div>
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Staff directory</h2></div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Access</th></tr></thead>
          <tbody>
            ${APP_STATE.staff.map(s => `
              <tr>
                <td><strong>${escapeHtml(s.name)}</strong></td>
                <td style="font-size:0.8rem;color:var(--ink-500);">${escapeHtml(s.email)}</td>
                <td><span class="badge badge--neutral">${s.role}</span></td>
                <td class="tabular" style="font-size:0.8rem;">${escapeHtml(s.phone)}</td>
                <td>${s.active ? `<span class="badge badge--confirmed">Active</span>` : `<span class="badge badge--neutral">Disabled</span>`}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head"><h2>Role permission matrix</h2></div>
      <div class="panel-body">
        <div style="display:grid;gap:10px;font-size:0.84rem;">
          ${Object.entries(ROLE_DEFS).map(([k, r]) => `
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);">
              <strong>${r.label}</strong>
              <span style="color:var(--ink-500);">${r.modules.join(' · ')}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

/* 8. Notifications */
function renderPortalNotifications() {
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Hotel Operations</span>
        <h1>Notifications</h1>
        <p>Booking, payment, event and contact enquiry feed. Auto-refreshes every 15 seconds in production.</p>
      </div>
      <button class="btn btn--outline btn--sm" onclick="markAllRead()">Mark all read</button>
    </div>
    <section class="panel">
      <div class="notif-list">
        ${APP_STATE.notifications.map(n => `
          <div class="notif-item ${n.unread ? 'unread' : ''}">
            <div>
              <h4>${escapeHtml(n.title)}</h4>
              <p>${escapeHtml(n.body)}</p>
              <div class="notif-meta">${escapeHtml(n.time)} · ${n.unread ? 'Unread' : 'Read'}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge badge--neutral">${n.type}</span>
              ${n.unread ? `<button class="btn btn--outline btn--xs" onclick="markNotifRead('${n.id}')">Mark read</button>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

function markNotifRead(id) {
  const n = APP_STATE.notifications.find(x => x.id === id);
  if (n) n.unread = false;
  saveState();
  route();
}

function markAllRead() {
  APP_STATE.notifications.forEach(n => n.unread = false);
  saveState();
  showToast('All notifications marked read.');
  route();
}

/* 9. Schedule & Calendar (with Live IST Clock) */
function renderPortalCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const todayStr = isoDateOffset(0);

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(`<div class="cal-cell muted"></div>`);
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const acts = APP_STATE.activities.filter(a => a.date === ds);
    cells.push(`
      <div class="cal-cell ${ds === todayStr ? 'today' : ''}">
        <strong style="font-size:0.75rem;">${d}</strong>
        ${acts.map(a => `<div class="cal-dot-item ${a.category.toLowerCase()}" title="${escapeHtml(a.title)}">${escapeHtml(a.time)} ${escapeHtml(a.title)}</div>`).join('')}
      </div>
    `);
  }

  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Hotel Operations · Planning</span>
        <h1>Schedule &amp; Calendar</h1>
        <p>All activities and email reminders are entered and displayed in India Standard Time (IST / UTC+05:30).</p>
      </div>
      <button class="btn btn--primary btn--sm" onclick="openAddActivityModal()">+ Add activity</button>
    </div>

    <div class="ist-clock-banner">
      <div>
        <span class="eyebrow">Live Hotel Clock · IST</span>
        <div class="ist-clock-time" id="live-ist-clock">--:--:--</div>
      </div>
      <div style="text-align:right;font-size:0.82rem;color:var(--ink-500);" id="live-ist-date">Asia/Kolkata (UTC+05:30)</div>
    </div>

    <div class="calendar-layout">
      <section class="panel">
        <div class="panel-head">
          <h2>${monthLabel}</h2>
          <span class="badge badge--neutral">IST</span>
        </div>
        <div class="cal-grid">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-dow">${d}</div>`).join('')}
          ${cells.join('')}
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>Upcoming activities</h2></div>
        <div class="notif-list">
          ${APP_STATE.activities.map(a => `
            <div class="notif-item">
              <div>
                <h4>${escapeHtml(a.title)}</h4>
                <p>${a.date} · ${a.time} IST · ${escapeHtml(a.assignee)}</p>
                <div class="notif-meta">${a.category} · Reminder: ${escapeHtml(a.reminder)}</div>
              </div>
              <button class="btn btn--outline btn--xs" onclick="toggleActivity('${a.id}')">${a.status === 'COMPLETED' ? '✓ Done' : 'Complete'}</button>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;
}

function startISTClock() {
  if (IST_CLOCK_TIMER) clearInterval(IST_CLOCK_TIMER);
  const tick = () => {
    const tEl = document.getElementById('live-ist-clock');
    const dEl = document.getElementById('live-ist-date');
    if (!tEl) return;
    const now = new Date();
    tEl.textContent = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    if (dEl) dEl.textContent = now.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · IST (UTC+05:30)';
  };
  tick();
  IST_CLOCK_TIMER = setInterval(tick, 1000);
}

function openAddActivityModal() {
  openModal(
    'Add Calendar Activity (IST)',
    `
      <div class="form-grid">
        <div class="form-group form-group--full"><label for="ac-title">Title</label><input id="ac-title" placeholder="e.g. Banquet linen inspection" /></div>
        <div class="form-group">
          <label for="ac-cat">Category</label>
          <select id="ac-cat"><option>GUEST</option><option>EVENT</option><option>PAYMENT</option><option>HOUSEKEEPING</option><option>STAFF</option></select>
        </div>
        <div class="form-group"><label for="ac-assign">Assignee</label><input id="ac-assign" value="Reception" /></div>
        <div class="form-group"><label for="ac-date">Date</label><input id="ac-date" type="date" value="${isoDateOffset(0)}" /></div>
        <div class="form-group"><label for="ac-time">Time (IST)</label><input id="ac-time" type="time" value="15:00" /></div>
        <div class="form-group form-group--full">
          <label for="ac-rem">Email Reminder</label>
          <select id="ac-rem">
            <option>At the time</option><option>15 min before</option><option selected>30 min before</option><option>60 min before</option><option>1 day before</option><option>1 week before</option>
          </select>
        </div>
      </div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Cancel</button>
     <button class="btn btn--primary btn--sm" onclick="saveActivity()">Add Activity</button>`
  );
}

function saveActivity() {
  const title = document.getElementById('ac-title').value.trim();
  if (!title) return;
  APP_STATE.activities.unshift({
    id: 'a' + Date.now(),
    title,
    category: document.getElementById('ac-cat').value,
    assignee: document.getElementById('ac-assign').value.trim() || 'Team',
    date: document.getElementById('ac-date').value,
    time: document.getElementById('ac-time').value,
    reminder: document.getElementById('ac-rem').value,
    status: 'SCHEDULED'
  });
  saveState();
  closeModal();
  showToast('Activity added to IST calendar.');
  route();
}

function toggleActivity(id) {
  const a = APP_STATE.activities.find(x => x.id === id);
  if (a) a.status = a.status === 'COMPLETED' ? 'SCHEDULED' : 'COMPLETED';
  saveState();
  route();
}

/* 10. Integrations */
function renderPortalIntegrations() {
  const configuredCount = APP_STATE.integrations.filter(i => i.status === 'CONFIGURED').length;
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Platform Connections</span>
        <h1>Integrations</h1>
        <p>Live configuration checks for all connected services. Click any card for required credentials.</p>
      </div>
      <span class="badge badge--confirmed">${configuredCount} / ${APP_STATE.integrations.length} Configured</span>
    </div>
    <div class="integrations-grid">
      ${APP_STATE.integrations.map(i => `
        <article class="int-card" onclick="openIntegrationModal('${i.id}')">
          <div class="int-card-top">
            <span class="int-num">${i.id}</span>
            ${statusBadge(i.status)}
          </div>
          <h3>${escapeHtml(i.name)}</h3>
          <p>${escapeHtml(i.summary)}</p>
          <div class="int-foot">Status: ${escapeHtml(i.note)}</div>
        </article>
      `).join('')}
    </div>
  `;
}

function openIntegrationModal(id) {
  const i = APP_STATE.integrations.find(x => x.id === id);
  openModal(
    `${i.id} · ${escapeHtml(i.name)}`,
    `
      <div style="margin-bottom:14px;">${statusBadge(i.status)}</div>
      <p style="font-size:0.9rem;color:var(--ink-700);">${escapeHtml(i.summary)}</p>
      <div class="notice-strip"><strong>Configuration requirement:</strong> ${escapeHtml(i.detail)}</div>
    `,
    `<button class="btn btn--outline btn--sm" onclick="closeModal()">Close</button>
     <button class="btn btn--primary btn--sm" onclick="toggleIntegrationDemo('${i.id}')">Toggle Status (Demo)</button>`
  );
}

function toggleIntegrationDemo(id) {
  const i = APP_STATE.integrations.find(x => x.id === id);
  i.status = i.status === 'CONFIGURED' ? 'AWAITING SETUP' : 'CONFIGURED';
  saveState();
  closeModal();
  showToast(`${i.name} marked ${i.status}.`);
  route();
}

/* 11. Settings */
function renderPortalSettings() {
  const s = APP_STATE.settings;
  return `
    <div class="portal-page-head">
      <div>
        <span class="eyebrow">Configuration</span>
        <h1>Hotel settings</h1>
        <p>Manage verified identity, policies, tax defaults and official Google &amp; social links.</p>
      </div>
    </div>
    <form class="panel" onsubmit="saveSettings(event)">
      <div class="panel-head"><h2>Brand &amp; Legal Identity</h2></div>
      <div class="panel-body">
        <div class="form-grid">
          <div class="form-group"><label for="set-name">Hotel Name</label><input id="set-name" value="${escapeHtml(s.hotelName)}" /></div>
          <div class="form-group"><label for="set-tag">Subtitle</label><input id="set-tag" value="${escapeHtml(s.tagline)}" /></div>
          <div class="form-group"><label for="set-phone">Official Phone</label><input id="set-phone" value="${escapeHtml(s.phone)}" /></div>
          <div class="form-group"><label for="set-email">Official Email</label><input id="set-email" value="${escapeHtml(s.email)}" /></div>
          <div class="form-group form-group--full"><label for="set-addr">Verified Address</label><input id="set-addr" value="${escapeHtml(s.address)}" /></div>
          <div class="form-group"><label for="set-tax">Default GST (%)</label><input id="set-tax" type="number" value="${s.defaultTaxPercent}" /></div>
          <div class="form-group"><label for="set-gstin">GSTIN</label><input id="set-gstin" value="${escapeHtml(s.gstin)}" /></div>
          <div class="form-group"><label for="set-ci">Check-in Time</label><input id="set-ci" value="${escapeHtml(s.checkInTime)}" /></div>
          <div class="form-group"><label for="set-co">Check-out Time</label><input id="set-co" value="${escapeHtml(s.checkOutTime)}" /></div>
          <div class="form-group form-group--full"><label for="set-gr">Google Review URL</label><input id="set-gr" value="${escapeHtml(s.googleReviewUrl)}" /></div>
        </div>
        <div style="margin-top:22px;display:flex;gap:12px;flex-wrap:wrap;">
          <button type="submit" class="btn btn--primary">Save Settings</button>
          <button type="button" class="btn btn--danger" onclick="resetDemoData()">Reset All Demo Data</button>
        </div>
      </div>
    </form>
  `;
}

function saveSettings(e) {
  e.preventDefault();
  APP_STATE.settings.hotelName = document.getElementById('set-name').value.trim();
  APP_STATE.settings.tagline = document.getElementById('set-tag').value.trim();
  APP_STATE.settings.phone = document.getElementById('set-phone').value.trim();
  APP_STATE.settings.email = document.getElementById('set-email').value.trim();
  APP_STATE.settings.address = document.getElementById('set-addr').value.trim();
  APP_STATE.settings.defaultTaxPercent = Number(document.getElementById('set-tax').value || 12);
  APP_STATE.settings.gstin = document.getElementById('set-gstin').value.trim();
  APP_STATE.settings.checkInTime = document.getElementById('set-ci').value.trim();
  APP_STATE.settings.checkOutTime = document.getElementById('set-co').value.trim();
  APP_STATE.settings.googleReviewUrl = document.getElementById('set-gr').value.trim();
  saveState();
  showToast('Hotel settings saved & synced across Guest Site.');
  route();
}

function resetDemoData() {
  localStorage.removeItem(STORAGE_KEY);
  APP_STATE = getDefaultState();
  saveState();
  showToast('Demo data reset to clean initial state.');
  route();
}

/* =====================================================================
   ROUTER
   ===================================================================== */
function route() {
  const hash = (location.hash || '#/').replace(/^#/, '');
  const app = document.getElementById('app');
  const isPortal = hash.startsWith('/portal');

  document.getElementById('sw-guest').classList.toggle('active', !isPortal);
  document.getElementById('sw-portal').classList.toggle('active', isPortal);

  if (IST_CLOCK_TIMER) { clearInterval(IST_CLOCK_TIMER); IST_CLOCK_TIMER = null; }

  if (isPortal) {
    const tab = hash.split('/')[2] || 'overview';
    app.innerHTML = renderPortalShell(tab);
    if (tab === 'calendar') startISTClock();
  } else {
    let body = '';
    switch (hash) {
      case '/rooms': body = renderRoomsPage(); break;
      case '/weddings': body = renderWeddingsPage(); break;
      case '/venues': body = renderVenuesPage(); break;
      case '/facilities': body = renderFacilitiesPage(); break;
      case '/book': body = renderBookPage(); break;
      case '/contact': body = renderContactPage(); break;
      case '/pay': body = renderPaymentPage(); break;
      case '/reservation-status': body = renderStatusPage(); break;
      case '/staff-login': body = renderStaffLoginPage(); break;
      default: body = renderHomePage();
    }
    const hideFooter = hash === '/staff-login';
    app.innerHTML = renderGuestHeader(hash) + body + (hideFooter ? '' : renderGuestFooter());
    if (hash === '/book') updateBookingLivePreview();
    if (hash === '/reservation-status' && LAST_STATUS_LOOKUP) lookupStatus();
    if (hash === '/pay' && LAST_PAY_LOOKUP) lookupPayment();
  }

  refreshIcons();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

window.addEventListener('hashchange', route);
window.addEventListener('scroll', () => {
  const h = document.getElementById('site-header');
  if (h) h.classList.toggle('scrolled', window.scrollY > 12);
});

document.addEventListener('DOMContentLoaded', () => {
  route();
  initCookieBanner();
});


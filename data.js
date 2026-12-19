/* =====================================================================
   KANCHAN INN — Shared Application State & Seed Data
   Note: All guest names, bookings & transactions are fictitious sample
   demonstration data (per NFR-09 content honesty guidelines).
   ===================================================================== */

const STORAGE_KEY = 'kanchan_inn_ui_state_v2';

const ROLE_DEFS = {
  SUPER_ADMIN: {
    label: 'Super Admin',
    short: 'Super Admin',
    modules: ['overview', 'reservations', 'rooms', 'events', 'finance', 'housekeeping', 'staff', 'notifications', 'calendar', 'integrations', 'settings']
  },
  GENERAL_MANAGER: {
    label: 'General Manager',
    short: 'General Manager',
    modules: ['overview', 'reservations', 'rooms', 'events', 'finance', 'housekeeping', 'staff', 'notifications', 'calendar', 'integrations', 'settings']
  },
  RECEPTION: {
    label: 'Reception',
    short: 'Reception',
    modules: ['overview', 'reservations', 'rooms', 'housekeeping', 'notifications', 'calendar']
  },
  EVENT_MANAGER: {
    label: 'Event Manager',
    short: 'Event Manager',
    modules: ['overview', 'events', 'notifications', 'calendar']
  },
  FINANCE: {
    label: 'Finance',
    short: 'Finance',
    modules: ['overview', 'reservations', 'finance', 'notifications', 'calendar']
  },
  HOUSEKEEPING: {
    label: 'Housekeeping',
    short: 'Housekeeping',
    modules: ['overview', 'housekeeping', 'notifications', 'calendar']
  },
  RESTAURANT_STAFF: {
    label: 'Restaurant Staff',
    short: 'Restaurant Staff',
    modules: ['overview', 'notifications', 'calendar']
  }
};

function isoDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function getDefaultState() {
  return {
    settings: {
      hotelName: 'Kanchan Inn',
      tagline: 'Hotel & Resort',
      gstin: 'To be confirmed',
      phone: 'To be confirmed',
      email: 'To be confirmed',
      address: 'Official address & map pin to be published once verified',
      checkInTime: '14:00 IST',
      checkOutTime: '11:00 IST',
      defaultTaxPercent: 12,
      googleReviewUrl: 'https://g.page/r/kanchan-inn-demo/review',
      googleBusinessUrl: 'https://maps.google.com/?q=Kanchan+Inn',
      instagramUrl: 'https://instagram.com/kanchaninn',
      cancellationPolicy: 'Free cancellation policy terms to be confirmed by hotel management prior to live launch.',
      refundPolicy: 'Approved refunds are processed manually via Razorpay dashboard during Phase 1.'
    },

    categories: [
      {
        id: 'deluxe',
        name: 'Deluxe Room',
        baseRate: 2500,
        inventory: 8,
        adults: 2,
        children: 1,
        visible: true,
        tone: 'amber',
        image: 'assets/room-deluxe.jpg',
        summary: 'A calm, welcoming sanctuary thoughtfully arranged for restful stays, family gatherings and celebration weekends.',
        highlights: [
          'Spacious king / twin bedding options (final bed types to be confirmed)',
          'Warm natural daylight with blackout linen drapery',
          'En-suite rain shower and curated bath essentials',
          'In-room inclusions to be finalised by management'
        ]
      },
      {
        id: 'executive',
        name: 'Executive Room',
        baseRate: 3000,
        inventory: 2,
        adults: 3,
        children: 1,
        visible: true,
        tone: 'slate',
        image: 'assets/room-executive.jpg',
        summary: 'An elevated corner category designed for guests seeking generous seating, quieter perspectives and unhurried mornings.',
        highlights: [
          'Dedicated lounge seating corner with writing desk',
          'Priority floor placement (exact room numbers mapped by admin)',
          'Accommodates up to 3 adults and 1 child',
          'Exclusive inclusions to be confirmed prior to launch'
        ]
      }
    ],

    physicalRooms: [
      { id: 'r101', number: '101', floor: 1, categoryId: 'deluxe', status: 'AVAILABLE', active: true },
      { id: 'r102', number: '102', floor: 1, categoryId: 'deluxe', status: 'OCCUPIED', active: true },
      { id: 'r103', number: '103', floor: 1, categoryId: 'deluxe', status: 'DIRTY', active: true },
      { id: 'r104', number: '104', floor: 1, categoryId: 'deluxe', status: 'AVAILABLE', active: true },
      { id: 'r201', number: '201', floor: 2, categoryId: 'deluxe', status: 'AVAILABLE', active: true },
      { id: 'r202', number: '202', floor: 2, categoryId: 'deluxe', status: 'INSPECTED', active: true },
      { id: 'r203', number: '203', floor: 2, categoryId: 'deluxe', status: 'AVAILABLE', active: true },
      { id: 'r204', number: '204', floor: 2, categoryId: 'deluxe', status: 'MAINTENANCE', active: true },
      { id: 'r301', number: '301', floor: 3, categoryId: 'executive', status: 'AVAILABLE', active: true },
      { id: 'r302', number: '302', floor: 3, categoryId: 'executive', status: 'AVAILABLE', active: true }
    ],

    venues: [
      {
        id: 'ground-banquet',
        num: '01',
        name: 'Ground-floor banquet',
        capacityText: 'Area supplied — requires confirmation',
        maxGuests: 500,
        tone: 'amber',
        image: 'assets/banquet-hall.jpg',
        description: 'Our primary indoor celebration hall suited for grand wedding receptions, sangeet nights and large milestone gatherings.',
        details: 'Ground-floor access with foyer pre-function zone. Exact floor area (sq. ft.) and final seating configurations to be verified by management.'
      },
      {
        id: 'second-banquet',
        num: '02',
        name: 'Second-floor banquet',
        capacityText: 'Up to 200 guests · Hotel-provided',
        maxGuests: 200,
        tone: 'burgundy',
        image: 'assets/banquet-hall.jpg',
        description: 'An intimate elevated hall ideal for engagements, anniversary dinners, cocktail evenings and private family celebrations.',
        details: 'Elevator access, adaptable round-table or theatre layouts, and dedicated catering pantry.'
      },
      {
        id: 'conference-room',
        num: '03',
        name: 'Conference room',
        capacityText: 'Up to 30 guests · Hotel-provided',
        maxGuests: 30,
        tone: 'moss',
        image: 'assets/conference-room.jpg',
        description: 'A quiet, daylight-filled boardroom built for executive offsites, strategy reviews and focused business conversations.',
        details: 'Long walnut boardroom seating, presentation display compatibility and refreshment service available on request.'
      },
      {
        id: 'restaurant',
        num: '04',
        name: 'Restaurant',
        capacityText: 'Up to 300 guests · Hotel-provided',
        maxGuests: 300,
        tone: 'emerald',
        image: 'assets/restaurant.jpg',
        description: 'Warm dining hospitality crafted for unhurried breakfasts, family lunches and celebratory evening feasts.',
        details: 'Indoor banquettes with courtyard outlook. Operating timings and menu notes to be published once confirmed.'
      },
      {
        id: 'poolside-garden',
        num: '05',
        name: 'Poolside garden',
        capacityText: 'Up to 500 guests · Subject to confirmation',
        maxGuests: 500,
        tone: 'plum',
        image: 'assets/wedding-poolside.jpg',
        description: 'An open-air lawn beside the reflecting pool, framed by palms for twilight pheras, receptions and outdoor soirées.',
        details: 'Flexible mandap and stage placement, ambient perimeter lighting and generous catering deck.'
      }
    ],

    facilities: [
      {
        id: 'pool',
        num: '01 · EXPERIENCE',
        name: 'Swimming pool',
        short: 'A calm courtyard lap pool designed to slow the afternoon down and invite quieter moments.',
        tone: 'emerald',
        image: 'assets/facility-pool.jpg',
        details: [
          'Poolside teak loungers and shaded deck seating',
          'Exact operating hours & guest access rules to be confirmed',
          'Towel service provided during swimming hours'
        ]
      },
      {
        id: 'gym',
        num: '02 · EXPERIENCE',
        name: 'Fitness & gym',
        short: 'Keep your movement routine steady while away, in a calm sunlit studio setting.',
        tone: 'burgundy',
        image: 'assets/fitness-gym.jpg',
        details: [
          'Cardio and strength fundamentals for daily workouts',
          'Exact equipment list & timings pending hotel verification',
          'Complimentary water station for resident guests'
        ]
      },
      {
        id: 'dining',
        num: '03 · EXPERIENCE',
        name: 'Restaurant & dining',
        short: 'Welcoming table service from morning tea to unhurried evening dinners with family.',
        tone: 'amber',
        image: 'assets/restaurant.jpg',
        details: [
          'Seated dining capacity listed up to 300 guests',
          'Group dining and event catering coordination available',
          'Full dining hours & menus to be confirmed by management'
        ]
      },
      {
        id: 'parking',
        num: '04 · EXPERIENCE',
        name: 'Parking',
        short: 'On-premise arrival and parking convenience for resident guests and visiting wedding parties.',
        tone: 'slate',
        image: 'assets/hero-kanchan.jpg',
        details: [
          'Direct arrival driveway for check-in drop-off',
          'Dedicated space coordination during large banquets',
          'Final parking capacity & valet details to be confirmed'
        ]
      }
    ],

    reservations: [
      {
        id: 'KIN-1D17A1C2',
        guestName: 'Riya Sharma',
        email: 'riya.sharma@example.com',
        phone: '+91 98110 22345',
        categoryId: 'deluxe',
        checkIn: isoDateOffset(2),
        checkOut: isoDateOffset(4),
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 1,
        specialRequest: 'High floor if available, travelling with a toddler.',
        status: 'PENDING_APPROVAL',
        paymentStatus: 'PENDING',
        pricing: null,
        assignedRooms: [],
        essentialConsent: true,
        marketingConsent: true,
        consentTimestamp: '18 Nov 2026, 04:29 pm IST',
        createdAt: '18 Nov 2026, 11:49 am IST',
        holdExpiresAt: null,
        reviewStatus: null,
        source: 'WEBSITE'
      },
      {
        id: 'KIN-1DA0A2C2',
        guestName: 'Arjun Mehta',
        email: 'arjun.m@example.com',
        phone: '+91 99582 11973',
        categoryId: 'executive',
        checkIn: isoDateOffset(1),
        checkOut: isoDateOffset(3),
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 0,
        specialRequest: 'Late evening check-in expected around 8 pm.',
        status: 'AWAITING_PAYMENT',
        paymentStatus: 'PENDING',
        pricing: { nightlyRate: 3000, additions: 0, discount: 0, taxPercent: 12, subtotal: 6000, tax: 720, total: 6720 },
        assignedRooms: [],
        essentialConsent: true,
        marketingConsent: false,
        consentTimestamp: '18 Nov 2026, 08:49 am IST',
        createdAt: '18 Nov 2026, 08:49 am IST',
        holdExpiresAt: new Date(Date.now() + 19 * 60 * 60 * 1000).toISOString(),
        reviewStatus: null,
        source: 'WEBSITE'
      },
      {
        id: 'KIN-1E29A3C2',
        guestName: 'Neha & Karan Gupta',
        email: 'neha.gupta@example.com',
        phone: '+91 97170 44120',
        categoryId: 'deluxe',
        checkIn: isoDateOffset(0),
        checkOut: isoDateOffset(2),
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 1,
        specialRequest: 'Quiet room away from lift.',
        status: 'CONFIRMED',
        paymentStatus: 'PAID',
        pricing: { nightlyRate: 2500, additions: 0, discount: 0, taxPercent: 12, subtotal: 5000, tax: 600, total: 5600 },
        assignedRooms: [],
        essentialConsent: true,
        marketingConsent: true,
        consentTimestamp: '18 Nov 2026, 01:49 am IST',
        createdAt: '18 Nov 2026, 01:49 am IST',
        holdExpiresAt: null,
        orderRef: 'order_PX12AB34CD',
        paymentRef: 'pay_PX90ZZ11',
        reviewStatus: null,
        source: 'WEBSITE'
      },
      {
        id: 'KIN-1E82A4C2',
        guestName: 'Vikram Singh',
        email: 'vikram.singh@example.com',
        phone: '+91 98721 66012',
        categoryId: 'deluxe',
        checkIn: isoDateOffset(-1),
        checkOut: isoDateOffset(1),
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 0,
        specialRequest: 'Early breakfast requested.',
        status: 'CHECKED_IN',
        paymentStatus: 'PAID',
        pricing: { nightlyRate: 2500, additions: 0, discount: 0, taxPercent: 12, subtotal: 5000, tax: 600, total: 5600 },
        assignedRooms: ['102'],
        essentialConsent: true,
        marketingConsent: false,
        consentTimestamp: '17 Nov 2026, 08:49 pm IST',
        createdAt: '17 Nov 2026, 08:49 pm IST',
        holdExpiresAt: null,
        orderRef: 'order_PX56EF78GH',
        paymentRef: 'pay_PX77YY22',
        reviewStatus: null,
        source: 'WEBSITE'
      },
      {
        id: 'KIN-1F38A5C2',
        guestName: 'Ananya Rao',
        email: 'ananya.rao@example.com',
        phone: '+91 90153 77845',
        categoryId: 'executive',
        checkIn: isoDateOffset(-3),
        checkOut: isoDateOffset(-1),
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 1,
        specialRequest: '',
        status: 'CHECKED_OUT',
        paymentStatus: 'PAID',
        pricing: { nightlyRate: 3000, additions: 0, discount: 0, taxPercent: 12, subtotal: 6000, tax: 720, total: 6720 },
        assignedRooms: ['301'],
        essentialConsent: true,
        marketingConsent: true,
        consentTimestamp: '17 Nov 2026, 03:49 pm IST',
        createdAt: '17 Nov 2026, 03:49 pm IST',
        holdExpiresAt: null,
        orderRef: 'order_PX90IJ12KL',
        paymentRef: 'pay_PX55XX33',
        reviewStatus: 'SENT',
        reviewTime: '18 Nov 2026, 07:59 pm IST',
        source: 'WEBSITE'
      },
      {
        id: 'KIN-1FC4A6C2',
        guestName: 'Rohit Verma',
        email: 'rohit.verma@example.com',
        phone: '+91 88003 21456',
        categoryId: 'deluxe',
        checkIn: isoDateOffset(-5),
        checkOut: isoDateOffset(-2),
        nights: 3,
        rooms: 1,
        adults: 2,
        children: 0,
        specialRequest: '',
        status: 'CHECKED_OUT',
        paymentStatus: 'PAID',
        pricing: { nightlyRate: 2500, additions: 0, discount: 0, taxPercent: 12, subtotal: 7500, tax: 900, total: 8400 },
        assignedRooms: ['103'],
        essentialConsent: true,
        marketingConsent: true,
        consentTimestamp: '17 Nov 2026, 10:49 am IST',
        createdAt: '17 Nov 2026, 10:49 am IST',
        holdExpiresAt: null,
        orderRef: 'order_PX34MN56OP',
        paymentRef: 'pay_PX33WW44',
        reviewStatus: 'QUEUED',
        reviewTime: 'Queued for 3 hrs post check-out',
        source: 'WEBSITE'
      }
    ],

    payments: [
      { id: 't1', bookingId: 'KIN-1E29A3C2', provider: 'razorpay', orderId: 'order_PX12AB34CD', paymentId: 'pay_PX90ZZ11', amount: 5600, status: 'CAPTURED', at: '18 Nov 2026, 01:55 am IST' },
      { id: 't2', bookingId: 'KIN-1E82A4C2', provider: 'razorpay', orderId: 'order_PX56EF78GH', paymentId: 'pay_PX77YY22', amount: 5600, status: 'CAPTURED', at: '17 Nov 2026, 08:54 pm IST' },
      { id: 't3', bookingId: 'KIN-1F38A5C2', provider: 'razorpay', orderId: 'order_PX90IJ12KL', paymentId: 'pay_PX55XX33', amount: 6720, status: 'CAPTURED', at: '17 Nov 2026, 03:52 pm IST' },
      { id: 't4', bookingId: 'KIN-1DA0A2C2', provider: 'razorpay', orderId: 'order_PX34MN56OP', paymentId: 'Awaiting capture', amount: 6720, status: 'PENDING', at: '18 Nov 2026, 08:50 am IST' }
    ],

    events: [
      {
        id: 'EVT-101',
        clientName: 'Malhotra Family',
        email: 'malhotra@example.com',
        phone: '+91 98100 55001',
        eventType: 'Wedding celebration',
        eventDate: isoDateOffset(42),
        guests: 450,
        venue: 'Poolside garden',
        notes: 'Evening pheras + dinner reception for 450 guests. Requesting full 10-room hotel block.',
        status: 'NEW',
        quotations: []
      },
      {
        id: 'EVT-102',
        clientName: 'Nava Infotech Pvt Ltd',
        email: 'hr@navatech.example.com',
        phone: '+91 98188 12311',
        eventType: 'Conference',
        eventDate: isoDateOffset(14),
        guests: 28,
        venue: 'Conference room',
        notes: 'Full-day strategy offsite with lunch and two tea breaks.',
        status: 'CONTACTED',
        quotations: [
          { version: 1, amount: 42000, note: 'Boardroom hire + catering for 28 delegates', createdAt: '17 Nov 2026' }
        ]
      },
      {
        id: 'EVT-103',
        clientName: 'Saxena Family',
        email: 'saxena@example.com',
        phone: '+91 99100 44889',
        eventType: 'Birthday party',
        eventDate: isoDateOffset(20),
        guests: 120,
        venue: 'Second-floor banquet',
        notes: 'Milestone evening dinner with live acoustic music.',
        status: 'QUOTATION_SENT',
        quotations: [
          { version: 1, amount: 185000, note: 'Venue + dinner buffet for 120 guests', createdAt: '15 Nov 2026' },
          { version: 2, amount: 172000, note: 'Revised menu selection + welcome drinks', createdAt: '17 Nov 2026' }
        ]
      }
    ],

    housekeeping: [
      { id: 'hk1', roomNumber: '103', task: 'CLEANING', status: 'OPEN', due: 'Today, 01:30 pm IST', notes: 'Checkout clean — guest departed at 11:05 am' },
      { id: 'hk2', roomNumber: '203', task: 'CLEANING', status: 'IN_PROGRESS', due: 'Today, 03:00 pm IST', notes: 'Deep clean, linen change & brass polish' },
      { id: 'hk3', roomNumber: '201', task: 'INSPECTION', status: 'OPEN', due: 'Today, 04:00 pm IST', notes: 'Final inspection before arrival' },
      { id: 'hk4', roomNumber: '202', task: 'INSPECTION', status: 'DONE', due: 'Today, 10:30 am IST', notes: 'Cleared & ready for check-in' }
    ],

    staff: [
      { id: 's1', name: 'Hotel Administrator', email: 'admin@kanchaninn.example', phone: '+91 98000 00001', role: 'SUPER_ADMIN', active: true },
      { id: 's2', name: 'General Manager', email: 'gm@kanchaninn.example', phone: '+91 98000 00002', role: 'GENERAL_MANAGER', active: true },
      { id: 's3', name: 'Front Desk — Pooja', email: 'pooja.fd@kanchaninn.example', phone: '+91 98000 00003', role: 'RECEPTION', active: true },
      { id: 's4', name: 'Events — Sameer', email: 'sameer.events@kanchaninn.example', phone: '+91 98000 00004', role: 'EVENT_MANAGER', active: true },
      { id: 's5', name: 'Accounts — Kavita', email: 'kavita.fin@kanchaninn.example', phone: '+91 98000 00005', role: 'FINANCE', active: true },
      { id: 's6', name: 'Housekeeping — Ramesh', email: 'ramesh.hk@kanchaninn.example', phone: '+91 98000 00006', role: 'HOUSEKEEPING', active: true },
      { id: 's7', name: 'Dining — Chef Anil', email: 'anil.rest@kanchaninn.example', phone: '+91 98000 00007', role: 'RESTAURANT_STAFF', active: true }
    ],

    notifications: [
      { id: 'n1', type: 'RESERVATION', title: 'New reservation request', body: 'Riya Sharma · Deluxe Room · 2 nights', time: '18 Nov 2026, 04:29 pm IST', unread: true },
      { id: 'n2', type: 'EVENT', title: 'New wedding enquiry', body: 'Malhotra Family · 450 guests · Poolside garden', time: '18 Nov 2026, 03:19 pm IST', unread: true },
      { id: 'n3', type: 'PAYMENT', title: 'Payment captured', body: '₹5,600 received via Razorpay (KIN-1E29A3C2)', time: '17 Nov 2026, 03:49 pm IST', unread: false },
      { id: 'n4', type: 'CONTACT', title: 'Contact enquiry', body: 'Question about parking and swimming pool timings', time: '16 Nov 2026, 11:09 pm IST', unread: false }
    ],

    activities: [
      { id: 'a1', title: 'VIP arrival — Room 301 welcome setup', category: 'GUEST', assignee: 'Reception', date: isoDateOffset(0), time: '17:30', reminder: '30 min before', status: 'SCHEDULED' },
      { id: 'a2', title: 'Staff briefing — weekend occupancy', category: 'STAFF', assignee: 'All departments', date: isoDateOffset(0), time: '11:45', reminder: '15 min before', status: 'COMPLETED' },
      { id: 'a3', title: 'Malhotra wedding — site visit', category: 'EVENT', assignee: 'Events — Sameer', date: isoDateOffset(1), time: '16:00', reminder: '60 min before', status: 'SCHEDULED' },
      { id: 'a4', title: 'Payment follow-up — KIN-1DA0A2C2 hold expiring', category: 'PAYMENT', assignee: 'Finance', date: isoDateOffset(1), time: '10:30', reminder: '60 min before', status: 'SCHEDULED' },
      { id: 'a5', title: 'Deep clean — 1st floor corridor', category: 'HOUSEKEEPING', assignee: 'Housekeeping', date: isoDateOffset(2), time: '18:30', reminder: '15 min before', status: 'SCHEDULED' }
    ],

    integrations: [
      { id: '01', name: 'Supabase', status: 'CONFIGURED', summary: 'PostgreSQL database, staff authentication, storage and row-level security.', detail: 'Project URL, publishable key and server-only service role key detected.', note: 'CORE PLATFORM' },
      { id: '02', name: 'Razorpay', status: 'AWAITING SETUP', summary: 'Room reservation checkout and signed payment webhooks.', detail: 'Merchant account, key ID, key secret and webhook secret required.', note: 'AWAITING HOTEL MERCHANT CREDENTIALS' },
      { id: '03', name: 'Brevo transactional email', status: 'CONFIGURED', summary: 'Guest acknowledgements, hotel alerts, event enquiries, contact replies and payment emails.', detail: 'Brevo API key, verified sender domain (SPF, DKIM, DMARC) and alert mailbox.', note: 'BREVO PRIMARY CONFIGURED' },
      { id: '04', name: 'Resend email (legacy fallback)', status: 'AWAITING SETUP', summary: 'Optional compatibility fallback if Brevo is unavailable.', detail: 'Optional Resend API key only if switching away from Brevo.', note: 'BREVO IS PRIMARY' },
      { id: '05', name: 'WhatsApp Business', status: 'AWAITING SETUP', summary: 'Hotel team alerts and approved guest acknowledgements via Meta Cloud API.', detail: 'Meta Business account, phone number ID, permanent token & approved templates.', note: 'AWAITING META CREDENTIALS' },
      { id: '06', name: 'Twilio SMS', status: 'AWAITING SETUP', summary: 'Guest acknowledgement by SMS for booking requests.', detail: 'India DLT registration (entity and approved templates).', note: 'OPTIONAL · DLT REQUIRED' },
      { id: '07', name: 'Google Business Profile', status: 'AWAITING SETUP', summary: 'Official hotel listing, directions, photos and Guestbook review entry point.', detail: 'Hotel-owned and verified Google Business Profile URL.', note: 'ADD OFFICIAL URL AFTER VERIFICATION' },
      { id: '08', name: 'Google Reviews', status: 'CONFIGURED', summary: 'Review link in homepage Guestbook and post-stay review email.', detail: 'Official Google review link ("Ask for reviews").', note: 'REVIEW LINK READY' },
      { id: '09', name: 'Post-stay review emails', status: 'CONFIGURED', summary: 'Emails every checked-out guest (with contact consent) 3 hours after check-out.', detail: 'Same neutral message to every guest, per Google policy; manual send/resend included.', note: 'PG_CRON SCHEDULED JOB' },
      { id: '10', name: 'Google Analytics 4', status: 'AWAITING SETUP', summary: 'Consent-first traffic & conversion tracking (generate_lead, begin_checkout).', detail: 'GA4 Measurement ID. Loads only after visitor accepts cookies; zero PII.', note: 'NEEDS MEASUREMENT ID' },
      { id: '11', name: 'Google Search Console + Bing', status: 'AWAITING SETUP', summary: 'Indexing, auto-generated sitemap.xml and search performance.', detail: 'Domain verification tokens in DNS / meta tag.', note: 'PENDING DOMAIN DNS' },
      { id: '12', name: 'Vercel hosting & Maps', status: 'CONFIGURED', summary: 'Global CDN, SSL, preview deployments, daily cron and Google Maps embed.', detail: 'Final custom domain & verified street pin recommended before launch.', note: 'READY FOR DOMAIN LINK' }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    // ignore storage errors
  }
  return getDefaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(APP_STATE));
  } catch (e) {
    // ignore quota errors
  }
}

let APP_STATE = loadState();


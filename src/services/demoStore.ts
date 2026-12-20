import { DEFAULT_CATEGORIES } from '../data/catalog'
import type {
  Booking,
  BookingStatus,
  ChatMessage,
  Conversation,
  PortfolioItem,
  Profile,
  Quotation,
  Report,
  Review,
  ServiceCategory,
  ServiceRequest,
  UserRole,
  VerificationStatus,
  WorkerProfile,
} from '../types/domain'

export const DEMO_STORAGE_KEY = 'roziroti.demo.state.v1'

export interface DemoAccountRecord {
  profile: Profile
  password: string
}

export interface DemoDatabaseState {
  accounts: DemoAccountRecord[]
  categories: ServiceCategory[]
  workerProfiles: WorkerProfile[]
  requests: ServiceRequest[]
  quotations: Quotation[]
  bookings: Booking[]
  conversations: Conversation[]
  messages: ChatMessage[]
  reviews: Review[]
  reports: Report[]
}

export const DEMO_CREDENTIALS = {
  customer: {
    email: 'ayesha.khan@demo.roziroti.pk',
    password: 'demo-customer-2026',
    label: 'Ayesha Khan (Customer · Karachi)',
  },
  worker: {
    email: 'tariq.mahmood@demo.roziroti.pk',
    password: 'demo-worker-2026',
    label: 'Tariq Mahmood (Electrician · Karachi)',
  },
  admin: {
    email: 'admin@demo.roziroti.pk',
    password: 'demo-admin-2026',
    label: 'Rozi Roti Moderator (Admin)',
  },
} as const

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export function createInitialDemoState(): DemoDatabaseState {
  const now = new Date()
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString()

  const accounts: DemoAccountRecord[] = [
    {
      password: DEMO_CREDENTIALS.customer.password,
      profile: {
        id: 'usr-cust-ayesha',
        role: 'customer',
        fullName: 'Ayesha Khan',
        email: DEMO_CREDENTIALS.customer.email,
        phone: '+92 300 0000101',
        cityId: 'city-khi',
        areaId: 'area-khi-dha',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(120),
      },
    },
    {
      password: DEMO_CREDENTIALS.worker.password,
      profile: {
        id: 'usr-wrk-tariq',
        role: 'worker',
        fullName: 'Tariq Mahmood',
        email: DEMO_CREDENTIALS.worker.email,
        phone: '+92 321 0000201',
        cityId: 'city-khi',
        areaId: 'area-khi-dha',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(240),
      },
    },
    {
      password: 'demo-worker-2026',
      profile: {
        id: 'usr-wrk-bilal',
        role: 'worker',
        fullName: 'Bilal Ahmed',
        email: 'bilal.mechanic@demo.roziroti.pk',
        phone: '+92 333 0000202',
        cityId: 'city-khi',
        areaId: 'area-khi-gulshan',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(220),
      },
    },
    {
      password: 'demo-worker-2026',
      profile: {
        id: 'usr-wrk-kamran',
        role: 'worker',
        fullName: 'Kamran Ali',
        email: 'kamran.plumber@demo.roziroti.pk',
        phone: '+92 345 0000203',
        cityId: 'city-khi',
        areaId: 'area-khi-pechs',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(200),
      },
    },
    {
      password: 'demo-worker-2026',
      profile: {
        id: 'usr-wrk-imran',
        role: 'worker',
        fullName: 'Imran Siddiqui',
        email: 'imran.ac@demo.roziroti.pk',
        phone: '+92 312 0000204',
        cityId: 'city-lhr',
        areaId: 'area-lhr-gulberg',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(180),
      },
    },
    {
      password: 'demo-worker-2026',
      profile: {
        id: 'usr-wrk-usman',
        role: 'worker',
        fullName: 'Usman Farooq',
        email: 'usman.carpenter@demo.roziroti.pk',
        phone: '+92 301 0000205',
        cityId: 'city-isb',
        areaId: 'area-isb-f6',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(160),
      },
    },
    {
      password: 'demo-worker-2026',
      profile: {
        id: 'usr-wrk-sanaullah',
        role: 'worker',
        fullName: 'Sanaullah Raza',
        email: 'sanaullah.painter@demo.roziroti.pk',
        phone: '+92 302 0000206',
        cityId: 'city-khi',
        areaId: 'area-khi-nazimabad',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(150),
      },
    },
    {
      password: DEMO_CREDENTIALS.admin.password,
      profile: {
        id: 'usr-admin-root',
        role: 'admin',
        fullName: 'Rozi Roti Moderator',
        email: DEMO_CREDENTIALS.admin.email,
        cityId: 'city-khi',
        areaId: 'area-khi-dha',
        suspended: false,
        isDemo: true,
        createdAt: hoursAgo(300),
      },
    },
  ]

  const workerProfiles: WorkerProfile[] = [
    {
      userId: 'usr-wrk-tariq',
      fullName: 'Tariq Mahmood',
      profession: 'Master Electrician & UPS Specialist',
      bio: 'Twelve years handling residential distribution boards, hybrid solar/UPS changeover panels, earthing diagnostics, and concealed wiring in Karachi.',
      yearsExperience: 12,
      skills: ['Main DB & Breakers', 'UPS / Inverter Wiring', 'Earthing & Load Balance', 'Ceiling Fans & Fixtures'],
      categorySlugs: ['electrical', 'appliance-repair'],
      cityId: 'city-khi',
      serviceAreaIds: ['area-khi-dha', 'area-khi-pechs', 'area-khi-gulshan'],
      available: true,
      pricingNote: 'Inspection visit from PKR 800; full quotation sent after job details.',
      startingPricePkr: 800,
      portfolio: [
        {
          id: 'port-1',
          title: 'Three-Phase Distribution Panel Rewire',
          summary: 'Replaced burnt busbars and labeled 18 circuit breakers in DHA Phase 5 residence.',
        },
        {
          id: 'port-2',
          title: '2.5kW Hybrid Inverter Changeover',
          summary: 'Separated essential lighting circuits and installed surge protection.',
        },
      ],
      verificationStatus: 'pending',
      isDemo: true,
      updatedAt: hoursAgo(6),
    },
    {
      userId: 'usr-wrk-bilal',
      fullName: 'Bilal Ahmed',
      profession: 'Mobile Car & Motorcycle Mechanic',
      bio: 'On-spot vehicle diagnostics, battery testing, alternator belts, clutch cable repairs, and routine 70cc/125cc and sedan maintenance.',
      yearsExperience: 9,
      skills: ['Battery & Starter Diagnostics', 'Brake Pad & Rotor Service', '70cc / 125cc Engine Tune', 'OBD Scanning'],
      categorySlugs: ['mechanics'],
      cityId: 'city-khi',
      serviceAreaIds: ['area-khi-gulshan', 'area-khi-jauhar', 'area-khi-pechs'],
      available: true,
      pricingNote: 'Doorstep diagnostic fee starts at PKR 1,000 depending on distance.',
      startingPricePkr: 1000,
      portfolio: [
        {
          id: 'port-3',
          title: 'Roadside Alternator & Battery Recovery',
          summary: 'Replaced worn brushes and voltage regulator in Gulshan Block 13-D.',
        },
      ],
      verificationStatus: 'unverified',
      isDemo: true,
      updatedAt: hoursAgo(12),
    },
    {
      userId: 'usr-wrk-kamran',
      fullName: 'Kamran Ali',
      profession: 'Sanitary & Motor Pump Plumber',
      bio: 'Specialist in residential water motor pumps, overhead tank float valves, gas geyser installations, and non-destructive bathroom leak tracing.',
      yearsExperience: 10,
      skills: ['Water Motor & Suction Pump', 'Gas & Electric Geysers', 'PPRC Pipe Welding', 'Concealed Leak Tracing'],
      categorySlugs: ['plumbing'],
      cityId: 'city-khi',
      serviceAreaIds: ['area-khi-pechs', 'area-khi-dha', 'area-khi-nazimabad'],
      available: true,
      pricingNote: 'Quotes provided upfront after reviewing photos or symptom description.',
      startingPricePkr: 900,
      portfolio: [
        {
          id: 'port-4',
          title: '1HP Donkey Pump & Non-Return Valve',
          summary: 'Rebuilt intake line and installed brass check valve for consistent roof tank pressure.',
        },
      ],
      verificationStatus: 'verified',
      isDemo: true,
      updatedAt: hoursAgo(18),
    },
    {
      userId: 'usr-wrk-imran',
      fullName: 'Imran Siddiqui',
      profession: 'Inverter Split AC & Fridge Technician',
      bio: 'Certified refrigeration technician covering inverter split AC servicing, nitrogen pressure leak testing, R32/R410A charging, and deep coil wash.',
      yearsExperience: 8,
      skills: ['Inverter AC Master Wash', 'Nitrogen Leak Test', 'R32 / R410A Charging', 'Refrigerator Compressor'],
      categorySlugs: ['ac-repair', 'appliance-repair'],
      cityId: 'city-lhr',
      serviceAreaIds: ['area-lhr-gulberg', 'area-lhr-dha', 'area-lhr-model'],
      available: true,
      pricingNote: 'Standard master wash PKR 1,800 per indoor/outdoor unit.',
      startingPricePkr: 1800,
      portfolio: [
        {
          id: 'port-5',
          title: 'Dual-Inverter Seasonal Overhaul',
          summary: 'Cleared drain line blockages and restored airflow on two 1.5-ton units in Gulberg III.',
        },
      ],
      verificationStatus: 'verified',
      isDemo: true,
      updatedAt: hoursAgo(4),
    },
    {
      userId: 'usr-wrk-usman',
      fullName: 'Usman Farooq',
      profession: 'Custom Woodwork & Locksmith Carpenter',
      bio: 'Precision cabinet hinge restoration, solid-wood door planing, mortise lock fitting, and custom wall-mounted shelving.',
      yearsExperience: 11,
      skills: ['Door Alignment & Locks', 'Kitchen Cabinet Hinges', 'Wardrobe Sliding Tracks', 'Custom Shelving'],
      categorySlugs: ['carpentry'],
      cityId: 'city-isb',
      serviceAreaIds: ['area-isb-f6', 'area-isb-f10', 'area-isb-g11'],
      available: true,
      pricingNote: 'Labor-only or material-included estimates sent before work begins.',
      startingPricePkr: 1200,
      portfolio: [],
      verificationStatus: 'pending',
      isDemo: true,
      updatedAt: hoursAgo(22),
    },
    {
      userId: 'usr-wrk-sanaullah',
      fullName: 'Sanaullah Raza',
      profession: 'Interior Painter & Dampness Specialist',
      bio: 'Seepage scraping, waterproof primer coats, wall putty finishing, and clean matte emulsion repaints for apartments and family homes.',
      yearsExperience: 14,
      skills: ['Seepage Treatment', 'Putty & Sanding', 'Matte & Weather-Shield', 'Wood Lacquer Polish'],
      categorySlugs: ['painting', 'cleaning'],
      cityId: 'city-khi',
      serviceAreaIds: ['area-khi-nazimabad', 'area-khi-gulshan', 'area-khi-jauhar'],
      available: false,
      pricingNote: 'Per-room quotes depend on wall condition and paint brand choice.',
      startingPricePkr: 2500,
      portfolio: [],
      verificationStatus: 'unverified',
      isDemo: true,
      updatedAt: hoursAgo(30),
    },
  ]

  const completedBookingId = 'bk-demo-completed-1'
  const completedReqId = 'req-demo-completed-1'

  const requests: ServiceRequest[] = [
    {
      id: completedReqId,
      customerId: 'usr-cust-ayesha',
      customerName: 'Ayesha Khan',
      workerId: 'usr-wrk-kamran',
      workerName: 'Kamran Ali',
      categorySlug: 'plumbing',
      title: 'Kitchen sink mixer valve & leak check',
      description: 'Water dripping below the kitchen sink trap and weak pressure on the hot line.',
      cityId: 'city-khi',
      areaId: 'area-khi-dha',
      privateAddress: 'House 14-B, Lane 4, Khayaban-e-Seher (Visible to assigned participants only)',
      preferredDate: new Date(now.getTime() - 48 * 3600_000).toISOString().slice(0, 10),
      preferredWindow: 'Afternoon (2 PM – 5 PM)',
      attachmentUrls: [],
      status: 'Completed',
      createdAt: hoursAgo(72),
    },
  ]

  const quotations: Quotation[] = [
    {
      id: 'qt-demo-1',
      requestId: completedReqId,
      workerId: 'usr-wrk-kamran',
      amountPkr: 1600,
      workScope:'Repair sink drain',serviceAddress:'DHA, Karachi',scheduledDate:new Date(now.getTime()-48*3600_000).toISOString().slice(0,10),scheduledWindow:'Afternoon',
      estimatedDuration: '90 minutes',
      note: 'Includes replacing worn PVC P-trap washer and tightening angle valve.',
      status: 'Accepted',
      createdAt: hoursAgo(68),
    },
  ]

  const bookings: Booking[] = [
    {
      id: completedBookingId,
      requestId: completedReqId,
      quotationId: 'qt-demo-1',
      customerId: 'usr-cust-ayesha',
      customerName: 'Ayesha Khan',
      workerId: 'usr-wrk-kamran',
      workerName: 'Kamran Ali',
      categorySlug: 'plumbing',
      title: 'Kitchen sink mixer valve & leak check',
      agreedAmountPkr: 1600,
      cityId: 'city-khi',
      areaId: 'area-khi-dha',
      privateAddress: 'House 14-B, Lane 4, Khayaban-e-Seher',
      scheduledDate: new Date(now.getTime() - 48 * 3600_000).toISOString().slice(0, 10),
      scheduledWindow: 'Afternoon (2 PM – 5 PM)',
      status: 'Completed',
      events: [
        {
          id: 'ev-1',
          status: 'Requested',
          actorId: 'usr-cust-ayesha',
          actorRole: 'customer',
          note: 'Service request submitted.',
          occurredAt: hoursAgo(72),
        },
        {
          id: 'ev-2',
          status: 'Quoted',
          actorId: 'usr-wrk-kamran',
          actorRole: 'worker',
          note: 'Quotation sent for PKR 1,600.',
          occurredAt: hoursAgo(68),
        },
        {
          id: 'ev-3',
          status: 'Confirmed',
          actorId: 'usr-cust-ayesha',
          actorRole: 'customer',
          note: 'Quotation accepted and booking confirmed.',
          occurredAt: hoursAgo(65),
        },
        {
          id: 'ev-4',
          status: 'In progress',
          actorId: 'usr-wrk-kamran',
          actorRole: 'worker',
          note: 'Arrived on site and started repair.',
          occurredAt: hoursAgo(48),
        },
        {
          id: 'ev-5',
          status: 'Completed',
          actorId: 'usr-cust-ayesha',
          actorRole: 'customer',
          note: 'Work confirmed complete. Payment settled offline.',
          occurredAt: hoursAgo(46),
        },
      ],
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(46),
    },
  ]

  const conversations: Conversation[] = [
    {
      id: 'conv-demo-1',
      bookingId: completedBookingId,
      requestId: completedReqId,
      participantIds: ['usr-cust-ayesha', 'usr-wrk-kamran'],
      participantNames: {
        'usr-cust-ayesha': 'Ayesha Khan',
        'usr-wrk-kamran': 'Kamran Ali',
      },
      participantRoles: {
        'usr-cust-ayesha': 'customer',
        'usr-wrk-kamran': 'worker',
      },
      blockedBy: [],
      lastMessageAt: hoursAgo(47),
      lastMessagePreview: 'Thank you, the sink seal is dry and working cleanly now.',
    },
  ]

  const messages: ChatMessage[] = [
    {
      id: 'msg-1',
      conversationId: 'conv-demo-1',
      senderId: 'usr-wrk-kamran',
      senderName: 'Kamran Ali',
      body: 'Salam Ayesha, I have reviewed your sink leak note and sent a PKR 1,600 quote for the afternoon slot.',
      readBy: ['usr-wrk-kamran', 'usr-cust-ayesha'],
      createdAt: hoursAgo(67),
    },
    {
      id: 'msg-2',
      conversationId: 'conv-demo-1',
      senderId: 'usr-cust-ayesha',
      senderName: 'Ayesha Khan',
      body: 'Thank you, the sink seal is dry and working cleanly now.',
      readBy: ['usr-cust-ayesha', 'usr-wrk-kamran'],
      createdAt: hoursAgo(47),
    },
  ]

  const reviews: Review[] = [
    {
      id: 'rev-demo-1',
      bookingId: completedBookingId,
      customerId: 'usr-cust-ayesha',
      customerName: 'Ayesha Khan',
      workerId: 'usr-wrk-kamran',
      rating: 5,
      comment: 'Arrived on time, diagnosed the worn trap washer immediately, and kept the cabinet clean.',
      createdAt: hoursAgo(45),
    },
  ]

  const reports: Report[] = []

  return {
    accounts,
    categories: DEFAULT_CATEGORIES,
    workerProfiles,
    requests,
    quotations,
    bookings,
    conversations,
    messages,
    reviews,
    reports,
  }
}

export function loadDemoState(): DemoDatabaseState {
  if (typeof window === 'undefined') {
    return createInitialDemoState()
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY)
    if (!raw) {
      const initial = createInitialDemoState()
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial))
      return initial
    }
    return JSON.parse(raw) as DemoDatabaseState
  } catch {
    return createInitialDemoState()
  }
}

export function saveDemoState(state: DemoDatabaseState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota issues
  }
}

export function resetDemoState(): DemoDatabaseState {
  const initial = createInitialDemoState()
  saveDemoState(initial)
  return initial
}

export function createEntityId(prefix: string): string {
  return makeId(prefix)
}

export const ALLOWED_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  Requested: ['Discussing', 'Rejected', 'Cancelled'],
  Discussing: ['In progress', 'Rejected', 'Cancelled'],
  Quoted: ['In progress', 'Rejected', 'Cancelled'],
  Rejected: [],
  Confirmed: ['In progress', 'Cancelled'],
  'In progress': ['Completed'],
  Completed: [],
  Cancelled: [],
}

export function updateWorkerVerificationInState(
  state: DemoDatabaseState,
  workerId: string,
  status: VerificationStatus,
): DemoDatabaseState {
  return {
    ...state,
    workerProfiles: state.workerProfiles.map((wp) =>
      wp.userId === workerId
        ? { ...wp, verificationStatus: status, updatedAt: new Date().toISOString() }
        : wp,
    ),
  }
}

export function updateWorkerPortfolioInState(
  state: DemoDatabaseState,
  workerId: string,
  portfolio: PortfolioItem[],
): DemoDatabaseState {
  return {
    ...state,
    workerProfiles: state.workerProfiles.map((wp) =>
      wp.userId === workerId
        ? { ...wp, portfolio, updatedAt: new Date().toISOString() }
        : wp,
    ),
  }
}

export function toggleRoleSafe(role: UserRole): UserRole {
  return role
}


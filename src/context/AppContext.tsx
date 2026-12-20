import { coversArea } from '../data/catalog'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import { matchSupportedLocation, PAKISTAN_CITIES } from '../data/catalog'
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase'
import { LiveAppProvider } from './LiveAppProvider'
import {
  ALLOWED_BOOKING_TRANSITIONS,
  createEntityId,
  loadDemoState,
  resetDemoState,
  saveDemoState,
  type DemoDatabaseState,
} from '../services/demoStore'
import type {
  AuthIntent,
  Booking,
  BookingStatus,
  ChatMessage,
  Conversation,
  LocationSelection,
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
import {
  AppContext,
  type AppContextValue,
  type CreateQuoteInput,
  type CreateRequestInput,
  type SignUpInput,
} from './useApp'

const SESSION_KEY = 'roziroti.session.userId'
const LOCATION_KEY = 'roziroti.location.v1'
const INTENT_KEY = 'roziroti.auth.intent.v1'

function loadSavedLocation(): LocationSelection {
  try {
    const raw = window.localStorage.getItem(LOCATION_KEY)
    if (raw) return JSON.parse(raw) as LocationSelection
  } catch {
    // ignore
  }
  return {
    cityId: PAKISTAN_CITIES[0].id,
    areaId: 'area-khi-dha',
    source: 'manual',
  }
}

function loadSavedIntent(): AuthIntent | null {
  try {
    const raw = window.sessionStorage.getItem(INTENT_KEY)
    if (raw) return JSON.parse(raw) as AuthIntent
  } catch {
    // ignore
  }
  return null
}

export function DemoAppProvider({ children }: PropsWithChildren) {
  const isDemoMode = !isSupabaseConfigured
  const [db, setDb] = useState<DemoDatabaseState>(() => loadDemoState())
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(SESSION_KEY)
    } catch {
      return null
    }
  })
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(!isDemoMode)
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false)
  const [location, setLocationState] = useState<LocationSelection>(loadSavedLocation)
  const [locationStatus, setLocationStatus] = useState<
    'idle' | 'detecting' | 'denied' | 'unavailable' | 'detected'
  >('idle')
  const [authIntent, setAuthIntentState] = useState<AuthIntent | null>(loadSavedIntent)

  const commitDb = useCallback((updater: (prev: DemoDatabaseState) => DemoDatabaseState) => {
    setDb((prev) => {
      const next = updater(prev)
      saveDemoState(next)
      return next
    })
  }, [])

  // Cross-tab realtime sync in Demo Mode
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'roziroti.demo.state.v1' && event.newValue) {
        try {
          setDb(JSON.parse(event.newValue) as DemoDatabaseState)
        } catch {
          // ignore corrupt payload
        }
      }
      if (event.key === SESSION_KEY) {
        setCurrentUserId(event.newValue)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  // Supabase session bootstrap if configured
  useEffect(() => {
    if (isDemoMode) {
      return
    }
    let mounted = true
    const supabase = getSupabaseClient()
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return
        setCurrentUserId(data.session?.user.id ?? null)
        setIsLoadingAuth(false)
      })
      .catch(() => {
        if (mounted) setIsLoadingAuth(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUserId(session?.user.id ?? null)
    })
    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [isDemoMode])

  const setLocation = useCallback((next: LocationSelection) => {
    setLocationState(next)
    try {
      window.localStorage.setItem(LOCATION_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }, [])

  const detectBrowserLocation = useCallback(async () => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('unavailable')
      return
    }
    setLocationStatus('detecting')
    return new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords
          const nearest = matchSupportedLocation(latitude, longitude, accuracy)
          if (nearest) {
            setLocation(nearest)
            setLocationStatus('detected')
          } else {
            setLocationStatus('unavailable')
          }
          resolve()
        },
        (error) => {
          setLocationStatus(
            error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable',
          )
          resolve()
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
      )
    })
  }, [setLocation])

  const setAuthIntent = useCallback((intent: AuthIntent | null) => {
    setAuthIntentState(intent)
    try {
      if (intent) {
        window.sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent))
      } else {
        window.sessionStorage.removeItem(INTENT_KEY)
      }
    } catch {
      // ignore
    }
  }, [])

  const consumeAuthIntent = useCallback(() => {
    const current = authIntent
    setAuthIntent(null)
    return current
  }, [authIntent, setAuthIntent])

  const currentUser = useMemo(() => {
    if (!currentUserId) return null
    const found = db.accounts.find((a) => a.profile.id === currentUserId)?.profile ?? null
    return found
  }, [db.accounts, currentUserId])

  const currentWorkerProfile = useMemo(() => {
    if (!currentUser || currentUser.role !== 'worker') return null
    return db.workerProfiles.find((wp) => wp.userId === currentUser.id) ?? null
  }, [currentUser, db.workerProfiles])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const normalized = email.trim().toLowerCase()
      if (!isDemoMode) {
        const supabase = getSupabaseClient()
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalized,
          password,
        })
        if (error || !data.user) {
          throw new Error(error?.message ?? 'Invalid email or password.')
        }
        const metaRole = (data.user.user_metadata?.role as UserRole | undefined) ?? 'customer'
        const profile: Profile = {
          id: data.user.id,
          role: metaRole,
          fullName: String(data.user.user_metadata?.full_name ?? data.user.email ?? 'Member'),
          email: data.user.email ?? normalized,
          suspended: false,
          createdAt: data.user.created_at,
        }
        setIsSigningOut(false)
        setCurrentUserId(profile.id)
        return { user: profile }
      }

      const account = db.accounts.find((a) => a.profile.email.toLowerCase() === normalized)
      if (!account || account.password !== password) {
        throw new Error('Invalid email or password.')
      }
      if (account.profile.suspended) {
        throw new Error('This account has been suspended by moderation.')
      }
      try {
        window.localStorage.setItem(SESSION_KEY, account.profile.id)
      } catch {
        // ignore
      }
      setIsSigningOut(false)
      setCurrentUserId(account.profile.id)
      return { user: account.profile }
    },
    [db.accounts, isDemoMode],
  )

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const normalized = input.email.trim().toLowerCase()
      if (!isDemoMode) {
        const supabase = getSupabaseClient()
        const { data, error } = await supabase.auth.signUp({
          email: normalized,
          password: input.password,
          options: {
            data: {
              full_name: input.fullName.trim(),
              role: input.role,
              city_id: input.cityId,
              area_id: input.areaId,
            },
          },
        })
        if (error || !data.user) {
          throw new Error(error?.message ?? 'Could not create account.')
        }
        const profile: Profile = {
          id: data.user.id,
          role: input.role,
          fullName: input.fullName.trim(),
          email: normalized,
          phone: input.phone,
          cityId: input.cityId,
          areaId: input.areaId,
          suspended: false,
          createdAt: new Date().toISOString(),
        }
        setIsSigningOut(false)
        setCurrentUserId(profile.id)
        return { user: profile }
      }

      if (db.accounts.some((a) => a.profile.email.toLowerCase() === normalized)) {
        throw new Error('An account with this email already exists.')
      }
      const userId = createEntityId(input.role === 'worker' ? 'usr-wrk' : 'usr-cust')
      const profile: Profile = {
        id: userId,
        role: input.role,
        fullName: input.fullName.trim(),
        email: normalized,
        phone: input.phone?.trim(),
        textFirst: input.textFirst??false,
        cityId: input.cityId,
        areaId: input.areaId,
        suspended: false,
        isDemo: true,
        createdAt: new Date().toISOString(),
      }
      commitDb((prev) => ({
        ...prev,
        accounts: [...prev.accounts, { password: input.password, profile }],
      }))
      try {
        window.localStorage.setItem(SESSION_KEY, profile.id)
      } catch {
        // ignore
      }
      setIsSigningOut(false)
      setCurrentUserId(profile.id)
      return { user: profile }
    },
    [commitDb, db.accounts, isDemoMode],
  )

  const signOut = useCallback(async () => {
    setIsSigningOut(true)
    if (!isDemoMode) {
      const supabase = getSupabaseClient()
      await supabase.auth.signOut()
    }
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
    setAuthIntent(null)
    setCurrentUserId(null)
  }, [isDemoMode, setAuthIntent])

  const requestPasswordReset = useCallback(
    async (email: string) => {
      const normalized = email.trim().toLowerCase()
      if (!isDemoMode) {
        const supabase = getSupabaseClient()
        const { error } = await supabase.auth.resetPasswordForEmail(normalized, {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        })
        if (error) throw new Error(error.message)
        return { message: 'Password reset link sent to your email.' }
      }
      const exists = db.accounts.some((a) => a.profile.email.toLowerCase() === normalized)
      return {
        message: exists
          ? 'Demo Mode: Password reset instructions prepared for this account.'
          : 'If an account matches that email, reset instructions are prepared.',
      }
    },
    [db.accounts, isDemoMode],
  )

  const updateOwnProfile = useCallback(
    async (
      patch: Partial<Pick<Profile, 'fullName' | 'phone' | 'cityId' | 'areaId' | 'avatarUrl' | 'textFirst'>>,
    ) => {
      if (!currentUser) throw new Error('Authentication required.')
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.profile.id === currentUser.id
            ? { ...acc, profile: { ...acc.profile, ...patch } }
            : acc,
        ),
        workerProfiles: prev.workerProfiles.map((wp) =>
          wp.userId === currentUser.id
            ? {
                ...wp,
                fullName: patch.fullName ?? wp.fullName,
                avatarUrl: patch.avatarUrl ?? wp.avatarUrl,
                updatedAt: new Date().toISOString(),
              }
            : wp,
        ),
      }))
    },
    [commitDb, currentUser],
  )

  const upsertWorkerProfile = useCallback(
    async (patch: Partial<WorkerProfile> & { profession?: string }) => {
      if (!currentUser || currentUser.role !== 'worker') {
        throw new Error('Worker account required.')
      }
      commitDb((prev) => {
        const exists = prev.workerProfiles.some((wp) => wp.userId === currentUser.id)
        const nowIso = new Date().toISOString()
        if (exists) {
          return {
            ...prev,
            workerProfiles: prev.workerProfiles.map((wp) =>
              wp.userId === currentUser.id
                ? {
                    ...wp,
                    ...patch,
                    // Never allow client self-verification
                    verificationStatus: wp.verificationStatus,
                    updatedAt: nowIso,
                  }
                : wp,
            ),
          }
        }
        const created: WorkerProfile = {
          userId: currentUser.id,
          fullName: patch.fullName ?? currentUser.fullName,
          avatarUrl: patch.avatarUrl ?? currentUser.avatarUrl,
          profession: patch.profession ?? 'Skilled Professional',
          bio: patch.bio ?? '',
          yearsExperience: patch.yearsExperience ?? 1,
          skills: patch.skills ?? [],
          categorySlugs: patch.categorySlugs ?? ['electrical'],
          cityId: patch.cityId ?? currentUser.cityId ?? PAKISTAN_CITIES[0].id,
          serviceAreaIds:
            patch.serviceAreaIds ??
            (currentUser.areaId ? [currentUser.areaId] : ['area-khi-dha']),
          available: patch.available ?? true,
          shopAddress:patch.shopAddress??'',shopLat:patch.shopLat??null,shopLng:patch.shopLng??null,
          pricingNote: patch.pricingNote ?? 'Quotation provided after job inspection.',
          startingPricePkr: patch.startingPricePkr ?? null,
          portfolio: patch.portfolio ?? [],
          verificationStatus: 'pending',
          isDemo: isDemoMode,
          updatedAt: nowIso,
        }
        return {
          ...prev,
          workerProfiles: [created, ...prev.workerProfiles],
        }
      })
    },
    [commitDb, currentUser, isDemoMode],
  )

  const toggleWorkerAvailability = useCallback(
    async (available: boolean) => {
      if(db.bookings.some(b=>b.workerId===currentUser?.id&&['Confirmed','In progress'].includes(b.status)))throw new Error('Work is in progress.')
      await upsertWorkerProfile({ available,manualAvailable:available })
    },
    [upsertWorkerProfile,db.bookings,currentUser],
  )

  const createServiceRequest = useCallback(
    async (input: CreateRequestInput) => {
      if (!currentUser || currentUser.role !== 'customer') {
        throw new Error('Sign in with a customer account to submit a service request.')
      }
      if (currentUser.suspended) {
        throw new Error('Suspended accounts cannot submit requests.')
      }
      if(db.bookings.some(b=>b.customerId===currentUser.id&&b.status==='Completed'&&!db.reviews.some(r=>r.bookingId===b.id)))throw new Error('Please rate your completed work before requesting another worker.')
      if(input.description.trim().length<3)throw new Error('Describe the work in at least three characters.')
      const targetWorker = db.workerProfiles.find((w) => w.userId === input.workerId)
      if (!targetWorker) {
        throw new Error('Selected professional was not found.')
      }
      if(!targetWorker.available||targetWorker.busy)throw new Error('Worker is currently unavailable.')
      if(!coversArea(targetWorker,input.cityId,input.areaId)||!targetWorker.categorySlugs.includes(input.categorySlug))throw new Error('Outside worker service area.')
      if(db.requests.some(r=>r.customerId===currentUser.id&&r.workerId===input.workerId&&!['Completed','Cancelled','Rejected'].includes(r.status)))throw new Error('An open request already exists.')
      if (targetWorker.userId === currentUser.id) {
        throw new Error('You cannot submit a service request to yourself.')
      }

      const nowIso = new Date().toISOString()
      const requestId = createEntityId('req')
      const bookingId = createEntityId('bk')
      const conversationId = createEntityId('conv')

      const request: ServiceRequest = {
        id: requestId,
        customerId: currentUser.id,
        customerName: currentUser.fullName,
        workerId: targetWorker.userId,
        workerName: targetWorker.fullName,
        categorySlug: input.categorySlug,
        title: input.title.trim(),
        description: input.description.trim(),
        cityId: input.cityId,
        areaId: input.areaId,
        privateAddress: input.privateAddress.trim(),
        preferredDate: input.preferredDate,
        preferredWindow: input.preferredWindow,
        attachmentUrls: input.attachmentUrls ?? [],
        status: 'Requested',
        createdAt: nowIso,
      }

      const booking: Booking = {
        id: bookingId,
        requestId,
        customerId: currentUser.id,
        customerName: currentUser.fullName,
        workerId: targetWorker.userId,
        workerName: targetWorker.fullName,
        categorySlug: input.categorySlug,
        title: request.title,
        agreedAmountPkr: null,
        cityId: input.cityId,
        areaId: input.areaId,
        privateAddress: request.privateAddress,
        scheduledDate: input.preferredDate,
        scheduledWindow: input.preferredWindow,
        status: 'Requested',
        events: [
          {
            id: createEntityId('ev'),
            status: 'Requested',
            actorId: currentUser.id,
            actorRole: 'customer',
            note: 'Service request submitted.',
            occurredAt: nowIso,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      }

      const existingConv = db.conversations.find(
        (c) =>
          c.participantIds.includes(currentUser.id) &&
          c.participantIds.includes(targetWorker.userId),
      )

      if(existingConv?.blockedBy.length) throw new Error('Conversation blocked.')
      const conversation: Conversation = {
        id: conversationId,
        bookingId,
        requestId,
        participantIds: [currentUser.id, targetWorker.userId],
        participantNames: {
          [currentUser.id]: currentUser.fullName,
          [targetWorker.userId]: targetWorker.fullName,
        },
        participantRoles: {
          [currentUser.id]: 'customer',
          [targetWorker.userId]: 'worker',
        },
        blockedBy: [],
        lastMessageAt: nowIso,
        lastMessagePreview: `Request: ${request.title}`,
      }

      const initialMessage: ChatMessage = {
        id: createEntityId('msg'),
        conversationId: conversation.id,
        senderId: currentUser.id,
        senderName: currentUser.fullName,
        body: `New request (${request.title}): ${request.description}`,
        readBy: [currentUser.id],
        createdAt: nowIso,
      }

      commitDb((prev) => ({
        ...prev,
        requests: [request, ...prev.requests],
        bookings: [booking, ...prev.bookings],
        conversations: [conversation, ...prev.conversations],
        messages: [...prev.messages, initialMessage],
      }))

      return { request, booking, conversation }
    },
    [commitDb, currentUser, db.conversations, db.workerProfiles, db.requests, db.bookings, db.reviews],
  )

  const submitQuotation = useCallback(
    async (input: CreateQuoteInput) => {
      if (!currentUser || currentUser.role !== 'worker') {
        throw new Error('Only the requested professional can submit a quotation.')
      }
      const req = db.requests.find((r) => r.id === input.requestId)
      if (!req || req.workerId !== currentUser.id) {
        throw new Error('Service request not assigned to your account.')
      }
      if (req.status !== 'Discussing' && req.status !== 'Quoted') {
        throw new Error('This request is no longer accepting quotations.')
      }

      const nowIso = new Date().toISOString()
      if(!input.workScope.trim() || !input.serviceAddress.trim() || !input.scheduledDate || !input.scheduledWindow.trim() || input.amountPkr<100 || input.amountPkr>2000000) throw new Error('Enter valid agreement details.')
      const quotation: Quotation = {
        id: createEntityId('qt'),
        requestId: req.id,
        workerId: currentUser.id,
        amountPkr: Math.round(input.amountPkr),
        workScope: input.workScope.trim(), serviceAddress: input.serviceAddress.trim(), scheduledDate: input.scheduledDate, scheduledWindow: input.scheduledWindow.trim(),
        estimatedDuration: input.estimatedDuration.trim(),
        note: input.note.trim(),
        status: 'Pending',
        createdAt: nowIso,
      }

      commitDb((prev) => ({
        ...prev,
        quotations: [quotation, ...prev.quotations.map(q=>q.requestId===req.id&&q.status==='Pending'?{...q,status:'Declined' as const}:q)],
        requests: prev.requests.map((r) =>
          r.id === req.id ? { ...r, status: 'Quoted' } : r,
        ),
        bookings: prev.bookings.map((b) =>
          b.requestId === req.id
            ? {
                ...b,
                status: 'Quoted',
                updatedAt: nowIso,
                events: [
                  ...b.events,
                  {
                    id: createEntityId('ev'),
                    status: 'Quoted',
                    actorId: currentUser.id,
                    actorRole: 'worker',
                    note: `Quotation sent for PKR ${quotation.amountPkr.toLocaleString('en-PK')}.`,
                    occurredAt: nowIso,
                  },
                ],
              }
            : b,
        ),
      }))

      return quotation
    },
    [commitDb, currentUser, db.requests],
  )

  const declineRequest = useCallback(
    async (requestId: string, reason = 'Declined by professional.') => {
      if (!currentUser || currentUser.role !== 'worker') {
        throw new Error('Worker authorization required.')
      }
      const req = db.requests.find((r) => r.id === requestId)
      if (!req || req.workerId !== currentUser.id || !['Requested','Discussing','Quoted'].includes(req.status)) {
        throw new Error('Request not found for this worker.')
      }
      const nowIso = new Date().toISOString()
      commitDb((prev) => ({
        ...prev,
        quotations: prev.quotations.map(q=>q.requestId===req.id&&q.status==='Pending'?{...q,status:'Declined'}:q),
        requests: prev.requests.map((r) =>
          r.id === requestId ? { ...r, status: 'Rejected' } : r,
        ),
        bookings: prev.bookings.map((b) =>
          b.requestId === requestId
            ? {
                ...b,
                status: 'Rejected',
                updatedAt: nowIso,
                events: [
                  ...b.events,
                  {
                    id: createEntityId('ev'),
                    status: 'Rejected',
                    actorId: currentUser.id,
                    actorRole: 'worker',
                    note: reason,
                    occurredAt: nowIso,
                  },
                ],
              }
            : b,
        ),
      }))
    },
    [commitDb, currentUser, db.requests],
  )

  const acceptQuotation = useCallback(
    async (quotationId: string) => {
      if (!currentUser || currentUser.role !== 'customer') {
        throw new Error('Customer authorization required.')
      }
      const quote = db.quotations.find((q) => q.id === quotationId)
      if (!quote) throw new Error('Quotation not found.')
      const req = db.requests.find((r) => r.id === quote.requestId)
      if (!req || req.customerId !== currentUser.id) {
        throw new Error('Only the requesting customer can accept this quotation.')
      }
      if (req.status !== 'Quoted' || quote.status !== 'Pending') {
        throw new Error('This booking has already been confirmed or closed.')
      }

      if(!db.workerProfiles.find(w=>w.userId===req.workerId)?.available||db.bookings.some(b=>b.workerId===req.workerId&&['Confirmed','In progress'].includes(b.status)))throw new Error('Worker is currently unavailable.')
      const nowIso = new Date().toISOString()
      let updatedBooking: Booking | null = null

      commitDb((prev) => {
        const nextBookings = prev.bookings.map((b) => {
          if (b.requestId !== req.id) return b
          updatedBooking = {
            ...b,
            quotationId: quote.id,
            agreedAmountPkr: quote.amountPkr, privateAddress:quote.serviceAddress, scheduledDate:quote.scheduledDate, scheduledWindow:quote.scheduledWindow,
            status: 'Confirmed',
            updatedAt: nowIso,
            events: [
              ...b.events,
              {
                id: createEntityId('ev'),
                status: 'Confirmed',
                actorId: currentUser.id,
                actorRole: 'customer',
                note: `Quotation of PKR ${quote.amountPkr.toLocaleString('en-PK')} accepted.`,
                occurredAt: nowIso,
              },
            ],
          }
          return updatedBooking
        })
        return {
          ...prev,
          quotations: prev.quotations.map((q) =>
            q.requestId === req.id
              ? { ...q, status: q.id === quote.id ? 'Accepted' : 'Declined' }
              : q,
          ),
          requests: prev.requests.map((r) =>
            r.id === req.id ? { ...r, status: 'Confirmed' } : r,
          ),
          bookings: nextBookings,
          workerProfiles:prev.workerProfiles.map(w=>w.userId===req.workerId?{...w,manualAvailable:w.manualAvailable??w.available,available:false,reserved:true}:w),
        }
      })

      if (!updatedBooking) {
        throw new Error('Associated booking record missing.')
      }
      return updatedBooking
    },
    [commitDb, currentUser, db.quotations, db.requests, db.workerProfiles, db.bookings],
  )

  const declineQuotation = useCallback(
    async (quotationId: string) => {
      if (!currentUser || currentUser.role !== 'customer') {
        throw new Error('Customer authorization required.')
      }
      const quote = db.quotations.find((q) => q.id === quotationId)
      if (!quote) throw new Error('Quotation not found.')
      const req = db.requests.find((r) => r.id === quote.requestId)
      if (!req || req.customerId !== currentUser.id || req.status!=='Quoted'||quote.status!=='Pending') {
        throw new Error('Not authorized to decline this quotation.')
      }
      commitDb((prev) => ({
        ...prev,
        requests:prev.requests.map(r=>r.id===req.id?{...r,status:'Discussing'}:r),
        bookings:prev.bookings.map(b=>b.requestId===req.id?{...b,status:'Discussing'}:b),
        quotations: prev.quotations.map((q) =>
          q.id === quotationId ? { ...q, status: 'Declined' } : q,
        ),
      }))
    },
    [commitDb, currentUser, db.quotations, db.requests],
  )

  const transitionBookingStatus = useCallback(
    async (bookingId: string, nextStatus: BookingStatus, note?: string) => {
      if (!currentUser) throw new Error('Authentication required.')
      const booking = db.bookings.find((b) => b.id === bookingId)
      if (!booking) throw new Error('Booking not found.')

      const isParticipant =
        booking.customerId === currentUser.id || booking.workerId === currentUser.id
      if (!isParticipant) {
        throw new Error('You are not authorized to update this booking.')
      }
      if (!ALLOWED_BOOKING_TRANSITIONS[booking.status].includes(nextStatus)) {
        throw new Error(`Invalid transition from ${booking.status} to ${nextStatus}.`)
      }
      if ((['Discussing','Rejected','In progress','Completed'].includes(nextStatus)) && currentUser.id !== booking.workerId) {
        throw new Error('Only the assigned professional can mark a job In progress.')
      }

      if(['Discussing','In progress'].includes(nextStatus)&&db.conversations.some(c=>c.bookingId===booking.id&&c.blockedBy.length))throw new Error('Conversation blocked.')
      if(['Discussing','In progress'].includes(nextStatus)&&booking.status!=='Confirmed'&&(!db.workerProfiles.find(w=>w.userId===booking.workerId)?.available||db.bookings.some(b=>b.id!==booking.id&&b.workerId===booking.workerId&&['Confirmed','In progress'].includes(b.status))))throw new Error('Worker unavailable.')
      const nowIso = new Date().toISOString()
      const updated: Booking = {
        ...booking,
        status: nextStatus,
        updatedAt: nowIso,
        events: [
          ...booking.events,
          {
            id: createEntityId('ev'),
            status: nextStatus,
            actorId: currentUser.id,
            actorRole: currentUser.role,
            note: note?.trim() || `Status updated to ${nextStatus}.`,
            occurredAt: nowIso,
          },
        ],
      }

      commitDb((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === bookingId ? updated : b)),
        quotations:prev.quotations.map(q=>q.requestId===booking.requestId&&['In progress','Cancelled','Rejected'].includes(nextStatus)&&q.status==='Pending'?{...q,status:'Declined'}:q),
        workerProfiles:prev.workerProfiles.map(w=>w.userId===booking.workerId?(nextStatus==='In progress'?{...w,available:false,reserved:false,busy:true}:['Completed','Cancelled'].includes(nextStatus)&&['Confirmed','In progress'].includes(booking.status)?{...w,available:w.manualAvailable??true,busy:false,reserved:false}:w):w),
        requests: prev.requests.map((r) =>
          r.id === booking.requestId ? { ...r, status: nextStatus } : r,
        ),
      }))

      return updated
    },
    [commitDb, currentUser, db.bookings,db.workerProfiles,db.conversations],
  )

  const ensureConversationWithWorker = useCallback(
    async (workerId: string, bookingId?: string, requestId?: string) => {
      if (!currentUser) throw new Error('Authentication required.')
      if (currentUser.id === workerId) {
        throw new Error('Cannot start a conversation with yourself.')
      }
      const existing = db.conversations.find(
        (c) =>
          c.participantIds.includes(currentUser.id) &&
          c.participantIds.includes(workerId),
      )
      if (existing) return existing

      const workerProfile = db.workerProfiles.find((w) => w.userId === workerId)
      const targetAccount = db.accounts.find((a) => a.profile.id === workerId)?.profile
      const targetName = workerProfile?.fullName ?? targetAccount?.fullName ?? 'Professional'
      const nowIso = new Date().toISOString()
      const conversation: Conversation = {
        id: createEntityId('conv'),
        bookingId,
        requestId,
        participantIds: [currentUser.id, workerId],
        participantNames: {
          [currentUser.id]: currentUser.fullName,
          [workerId]: targetName,
        },
        participantRoles: {
          [currentUser.id]: currentUser.role,
          [workerId]: targetAccount?.role ?? 'worker',
        },
        blockedBy: [],
        lastMessageAt: nowIso,
        lastMessagePreview: 'Conversation started.',
      }
      commitDb((prev) => ({
        ...prev,
        conversations: [conversation, ...prev.conversations],
      }))
      return conversation
    },
    [commitDb, currentUser, db.accounts, db.conversations, db.workerProfiles],
  )

  const sendMessage = useCallback(
    async (conversationId: string, body: string, attachmentUrl?: string, voice?:{blob:Blob;duration:number}) => {
      if (!currentUser) throw new Error('Authentication required.')
      const conv = db.conversations.find((c) => c.id === conversationId)
      if (!conv || !conv.participantIds.includes(currentUser.id)) {
        throw new Error('Access denied to this conversation.')
      }
      if(db.accounts.some(a=>conv.participantIds.includes(a.profile.id)&&(a.profile.deactivatedAt||a.profile.suspended)))throw new Error('Participant unavailable.')
      if (conv.blockedBy.length > 0) {
        throw new Error('Messaging is disabled because a participant blocked this thread.')
      }
      if(db.bookings.some(b=>b.id===conv.bookingId&&['Requested','Rejected','Cancelled'].includes(b.status)))throw new Error('Request must be accepted before chatting.')
      let audioUrl:string|undefined
      if(voice){if(voice.duration<1||voice.duration>90||voice.blob.size>1000000||attachmentUrl)throw new Error('Invalid voice note (demo limit 1 MB).');audioUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(voice.blob)})}
      const cleanBody = body.trim()
      if (!cleanBody && !attachmentUrl && !audioUrl) {
        throw new Error('Message cannot be empty.')
      }
      const nowIso = new Date().toISOString()
      const msg: ChatMessage = {
        id: createEntityId('msg'),
        conversationId,
        senderId: currentUser.id,
        senderName: currentUser.fullName,
        body: cleanBody || (audioUrl?'Voice note':'Shared an image attachment.'),
        audioUrl,audioDurationSeconds:voice?.duration,
        attachmentUrl,
        readBy: [currentUser.id],
        createdAt: nowIso,
      }
      commitDb((prev) => ({
        ...prev,
        messages: [...prev.messages, msg],
        conversations: prev.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                lastMessageAt: nowIso,
                lastMessagePreview: msg.body,
              }
            : c,
        ),
      }))
      return msg
    },
    [commitDb, currentUser, db.conversations,db.bookings,db.accounts],
  )

  const markConversationRead = useCallback(
    (conversationId: string) => {
      if (!currentUser) return
      const hasUnread = db.messages.some(
        (m) => m.conversationId === conversationId && !m.readBy.includes(currentUser.id),
      )
      if (!hasUnread) return
      commitDb((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.conversationId === conversationId && !m.readBy.includes(currentUser.id)
            ? { ...m, readBy: [...m.readBy, currentUser.id] }
            : m,
        ),
      }))
    },
    [commitDb, currentUser, db.messages],
  )

  const toggleBlockConversation = useCallback(
    (conversationId: string) => {
      if (!currentUser) return
      commitDb((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) => {
          if (c.id !== conversationId || !c.participantIds.includes(currentUser.id)) {
            return c
          }
          const isBlocked = c.blockedBy.includes(currentUser.id)
          return {
            ...c,
            blockedBy: isBlocked
              ? c.blockedBy.filter((id) => id !== currentUser.id)
              : [...c.blockedBy, currentUser.id],
          }
        }),
      }))
    },
    [commitDb, currentUser],
  )

  const submitReport = useCallback(
    async (
      targetUserId: string,
      reason: string,
      details: string,
      conversationId?: string,
    ) => {
      if (!currentUser) throw new Error('Authentication required.')
      const targetAccount = db.accounts.find((a) => a.profile.id === targetUserId)?.profile
      const report: Report = {
        id: createEntityId('rep'),
        reporterId: currentUser.id,
        reporterName: currentUser.fullName,
        targetUserId,
        targetUserName: targetAccount?.fullName ?? 'Account',
        conversationId,
        reason: reason.trim(),
        details: details.trim(),
        status: 'Open',
        createdAt: new Date().toISOString(),
      }
      commitDb((prev) => ({
        ...prev,
        reports: [report, ...prev.reports],
      }))
      return report
    },
    [commitDb, currentUser, db.accounts],
  )

  const submitReview = useCallback(
    async (bookingId: string, rating: number, comment: string) => {
      if (!currentUser || currentUser.role !== 'customer') {
        throw new Error('Only customers can submit service reviews.')
      }
      const booking = db.bookings.find((b) => b.id === bookingId)
      if (!booking || booking.customerId !== currentUser.id) {
        throw new Error('Booking not found for your account.')
      }
      if (booking.status !== 'Completed') {
        throw new Error('Only completed bookings can be reviewed.')
      }
      if (db.reviews.some((r) => r.bookingId === bookingId)) {
        throw new Error('A review has already been submitted for this booking.')
      }
      const review: Review = {
        id: createEntityId('rev'),
        bookingId,
        customerId: currentUser.id,
        customerName: currentUser.fullName,
        workerId: booking.workerId,
        rating: Math.max(1, Math.min(5, Math.round(rating))),
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      }
      commitDb((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
      }))
      return review
    },
    [commitDb, currentUser, db.bookings, db.reviews],
  )

  const adminVerifyWorker = useCallback(
    async (workerId: string, status: VerificationStatus) => {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Administrator privileges required.')
      }
      commitDb((prev) => ({
        ...prev,
        workerProfiles: prev.workerProfiles.map((wp) =>
          wp.userId === workerId
            ? { ...wp, verificationStatus: status, updatedAt: new Date().toISOString() }
            : wp,
        ),
      }))
    },
    [commitDb, currentUser],
  )

  const adminToggleSuspend = useCallback(
    async (userId: string, suspended: boolean) => {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Administrator privileges required.')
      }
      if (userId === currentUser.id) {
        throw new Error('Cannot suspend your own administrator account.')
      }
      commitDb((prev) => ({
        ...prev,
        accounts: prev.accounts.map((acc) =>
          acc.profile.id === userId && acc.profile.role !== 'admin'
            ? { ...acc, profile: { ...acc.profile, suspended } }
            : acc,
        ),
      }))
    },
    [commitDb, currentUser],
  )

  const adminToggleCategory = useCallback(
    async (categoryId: string, active: boolean) => {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Administrator privileges required.')
      }
      commitDb((prev) => ({
        ...prev,
        categories: prev.categories.map((cat) =>
          cat.id === categoryId ? { ...cat, active } : cat,
        ),
      }))
    },
    [commitDb, currentUser],
  )

  const adminAddCategory = useCallback(
    async (name: string, headline: string, description: string) => {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Administrator privileges required.')
      }
      const cleanName = name.trim()
      const slug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      if (!slug) throw new Error('Valid category name required.')
      if (db.categories.some((c) => c.slug === slug)) {
        throw new Error('Category already exists.')
      }
      const newCategory: ServiceCategory = {
        id: createEntityId('cat'),
        slug,
        name: cleanName,
        pluralName: cleanName,
        headline: headline.trim() || `${cleanName}.`,
        description: description.trim() || 'Local skilled services.',
        sampleJobs: [],
        panelTheme: 'concrete',
        active: true,
      }
      commitDb((prev) => ({
        ...prev,
        categories: [...prev.categories, newCategory],
      }))
    },
    [commitDb, currentUser, db.categories],
  )

  const adminResolveReport = useCallback(
    async (reportId: string, status: Report['status']) => {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Administrator privileges required.')
      }
      commitDb((prev) => ({
        ...prev,
        reports: prev.reports.map((rep) =>
          rep.id === reportId ? { ...rep, status } : rep,
        ),
      }))
    },
    [commitDb, currentUser],
  )

  const resetDemoData = useCallback(() => {
    const fresh = resetDemoState()
    setDb(fresh)
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
    setCurrentUserId(null)
  }, [])

  const allProfiles = useMemo(() => db.accounts.map((a) => a.profile), [db.accounts])

  const value: AppContextValue = {
    isDemoMode,
    isLoadingAuth,
    isSigningOut,
    currentUser,
    currentWorkerProfile,
    location,
    locationStatus,
    setLocation,
    detectBrowserLocation,
    authIntent,
    setAuthIntent,
    consumeAuthIntent,
    categories: db.categories,
    workerProfiles: db.workerProfiles.filter(w=>!db.accounts.find(a=>a.profile.id===w.userId)?.profile.deactivatedAt),
    allProfiles,
    requests: db.requests,
    quotations: db.quotations,
    bookings: db.bookings,
    conversations: db.conversations.map(c=>({...c,textFirstParticipantIds:c.participantIds.filter(id=>db.accounts.some(a=>a.profile.id===id&&a.profile.textFirst))})),
    messages: db.messages,
    reviews: db.reviews,
    reports: db.reports,
    signIn,
    signUp,
    signOut,
    requestPasswordReset,
    setAccountLifecycle:async(op)=>{if(!currentUser||currentUser.role==='admin')throw new Error('Account action unavailable.');if(op!=='reactivate'&&db.bookings.some(b=>[b.customerId,b.workerId].includes(currentUser.id)&&!['Completed','Cancelled','Rejected'].includes(b.status)))throw new Error('Close your open requests and jobs first.');commitDb(prev=>({...prev,accounts:prev.accounts.map(a=>a.profile.id===currentUser.id?{...a,profile:{...a.profile,deactivatedAt:op==='reactivate'?undefined:new Date().toISOString(),deletionRequestedAt:op==='request_deletion'?new Date().toISOString():op==='reactivate'?undefined:a.profile.deletionRequestedAt}}:a)}))},
    updateOwnProfile,
    upsertWorkerProfile,
    toggleWorkerAvailability,
    createServiceRequest,
    submitQuotation,
    declineRequest,
    acceptQuotation,
    declineQuotation,
    transitionBookingStatus,
    ensureConversationWithWorker,
    sendMessage,
    markConversationRead,
    toggleBlockConversation,
    submitReport,
    submitReview,
    adminVerifyWorker,
    adminToggleSuspend,
    adminToggleCategory,
    adminAddCategory,
    adminResolveReport,
    resetDemoData,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}


export function AppProvider({children}: PropsWithChildren) {
  return isSupabaseConfigured ? <LiveAppProvider>{children}</LiveAppProvider> : <DemoAppProvider>{children}</DemoAppProvider>
}

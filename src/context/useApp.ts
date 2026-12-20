import { createContext, useContext } from 'react'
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
  VerificationStatus,
  WorkerProfile,
} from '../types/domain'

export interface SignUpInput {
  fullName: string
  email: string
  password: string
  role: 'customer' | 'worker'
  cityId: string
  areaId: string
  phone?: string
  textFirst?: boolean
  captchaToken?: string
}

export interface CreateRequestInput {
  workerId: string
  categorySlug: string
  title: string
  description: string
  cityId: string
  areaId: string
  privateAddress: string
  preferredDate: string
  preferredWindow: string
  attachmentUrls?: string[]
}

export interface CreateQuoteInput {
  requestId: string
  amountPkr: number
  workScope: string
  serviceAddress: string
  scheduledDate: string
  scheduledWindow: string
  estimatedDuration: string
  note: string
}

export interface AppContextValue {
  isDemoMode: boolean
  isLoadingAuth: boolean
  isSigningOut: boolean
  currentUser: Profile | null
  currentWorkerProfile: WorkerProfile | null
  location: LocationSelection
  locationStatus: 'idle' | 'detecting' | 'denied' | 'unavailable' | 'detected'
  setLocation: (next: LocationSelection) => void
  detectBrowserLocation: () => Promise<void>
  authIntent: AuthIntent | null
  setAuthIntent: (intent: AuthIntent | null) => void
  consumeAuthIntent: () => AuthIntent | null
  categories: ServiceCategory[]
  workerProfiles: WorkerProfile[]
  allProfiles: Profile[]
  requests: ServiceRequest[]
  quotations: Quotation[]
  bookings: Booking[]
  conversations: Conversation[]
  messages: ChatMessage[]
  reviews: Review[]
  reports: Report[]
  signIn: (email: string, password: string, captchaToken?: string) => Promise<{ user: Profile; error?: string }>
  signUp: (input: SignUpInput) => Promise<{ user: Profile; error?: string; requiresEmailConfirmation?: boolean }>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string, captchaToken?: string) => Promise<{ message: string }>
  setAccountLifecycle: (op: 'deactivate'|'request_deletion'|'reactivate') => Promise<void>
  updateOwnProfile: (
    patch: Partial<Pick<Profile, 'fullName' | 'phone' | 'cityId' | 'areaId' | 'avatarUrl' | 'textFirst'>>,
  ) => Promise<void>
  upsertWorkerProfile: (
    patch: Partial<WorkerProfile> & { profession?: string },
  ) => Promise<void>
  toggleWorkerAvailability: (available: boolean) => Promise<void>
  createServiceRequest: (
    input: CreateRequestInput,
  ) => Promise<{ request: ServiceRequest; booking: Booking; conversation: Conversation }>
  submitQuotation: (input: CreateQuoteInput) => Promise<Quotation>
  declineRequest: (requestId: string, reason?: string) => Promise<void>
  acceptQuotation: (quotationId: string) => Promise<Booking>
  declineQuotation: (quotationId: string) => Promise<void>
  transitionBookingStatus: (
    bookingId: string,
    nextStatus: BookingStatus,
    note?: string,
  ) => Promise<Booking>
  ensureConversationWithWorker: (
    workerId: string,
    bookingId?: string,
    requestId?: string,
  ) => Promise<Conversation>
  sendMessage: (
    conversationId: string,
    body: string,
    attachmentUrl?: string,
    voice?: { blob: Blob; duration: number },
  ) => Promise<ChatMessage>
  markConversationRead: (conversationId: string) => void
  toggleBlockConversation: (conversationId: string) => void
  submitReport: (
    targetUserId: string,
    reason: string,
    details: string,
    conversationId?: string,
  ) => Promise<Report>
  submitReview: (bookingId: string, rating: number, comment: string) => Promise<Review>
  adminVerifyWorker: (workerId: string, status: VerificationStatus) => Promise<void>
  adminToggleSuspend: (userId: string, suspended: boolean) => Promise<void>
  adminToggleCategory: (categoryId: string, active: boolean) => Promise<void>
  adminAddCategory: (name: string, headline: string, description: string) => Promise<void>
  adminResolveReport: (reportId: string, status: Report['status']) => Promise<void>
  resetDemoData: () => void
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider')
  }
  return ctx
}


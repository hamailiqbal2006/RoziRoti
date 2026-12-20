export type UserRole = 'customer' | 'worker' | 'admin'

export type BookingStatus =
  | 'Requested'
  | 'Discussing'
  | 'Rejected'
  | 'Quoted'
  | 'Confirmed'
  | 'In progress'
  | 'Completed'
  | 'Cancelled'

export type VerificationStatus = 'unverified' | 'pending' | 'verified'

export interface City {
  id: string
  slug: string
  name: string
  province: string
  lat: number
  lng: number
}

export interface ServiceArea {
  id: string
  cityId: string
  name: string
  lat: number
  lng: number
}

export interface ServiceCategory {
  id: string
  slug: string
  name: string
  pluralName: string
  headline: string
  description: string
  sampleJobs: string[]
  panelTheme: 'dark' | 'light' | 'orange' | 'concrete'
  active: boolean
}

export interface PortfolioItem {
  id: string
  title: string
  summary: string
  imageUrl?: string
}

export interface Profile {
  id: string
  role: UserRole
  fullName: string
  email: string
  phone?: string
  avatarUrl?: string
  cityId?: string
  areaId?: string
  textFirst?: boolean
  suspended: boolean
  deactivatedAt?: string
  deletionRequestedAt?: string
  isDemo?: boolean
  createdAt: string
}

export interface WorkerProfile {
  userId: string
  fullName: string
  avatarUrl?: string
  profession: string
  bio: string
  yearsExperience: number
  skills: string[]
  categorySlugs: string[]
  cityId: string
  serviceAreaIds: string[]
  available: boolean
  busy?: boolean
  reserved?: boolean
  manualAvailable?: boolean
  shopAddress?: string
  shopLat?: number | null
  shopLng?: number | null
  pricingNote: string
  startingPricePkr: number | null
  portfolio: PortfolioItem[]
  verificationStatus: VerificationStatus
  isDemo: boolean
  updatedAt: string
}

export interface ServiceRequest {
  id: string
  customerId: string
  customerName: string
  workerId: string
  workerName: string
  categorySlug: string
  title: string
  description: string
  cityId: string
  areaId: string
  privateAddress: string
  preferredDate: string
  preferredWindow: string
  attachmentUrls: string[]
  status: BookingStatus
  createdAt: string
}

export interface Quotation {
  id: string
  requestId: string
  workerId: string
  amountPkr: number
  workScope: string
  serviceAddress: string
  scheduledDate: string
  scheduledWindow: string
  estimatedDuration: string
  note: string
  status: 'Pending' | 'Accepted' | 'Declined'
  createdAt: string
}

export interface BookingEvent {
  id: string
  status: BookingStatus
  actorId: string
  actorRole: UserRole
  note: string
  occurredAt: string
}

export interface Booking {
  id: string
  requestId: string
  quotationId?: string
  customerId: string
  customerName: string
  workerId: string
  workerName: string
  categorySlug: string
  title: string
  agreedAmountPkr: number | null
  cityId: string
  areaId: string
  privateAddress: string
  scheduledDate: string
  scheduledWindow: string
  status: BookingStatus
  events: BookingEvent[]
  createdAt: string
  updatedAt: string
}

export interface Conversation {
  id: string
  bookingId?: string
  requestId?: string
  participantIds: string[]
  participantNames: Record<string, string>
  participantRoles: Record<string, UserRole>
  textFirstParticipantIds?: string[]
  blockedBy: string[]
  lastMessageAt: string
  lastMessagePreview: string
}

export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  body: string
  attachmentUrl?: string
  audioUrl?: string
  audioDurationSeconds?: number
  eventStatus?: BookingStatus
  readBy: string[]
  createdAt: string
}

export interface Review {
  id: string
  bookingId: string
  customerId: string
  customerName: string
  workerId: string
  rating: number
  comment: string
  createdAt: string
}

export interface Report {
  id: string
  reporterId: string
  reporterName: string
  targetUserId: string
  targetUserName: string
  conversationId?: string
  reason: string
  details: string
  status: 'Open' | 'Reviewed' | 'Resolved'
  createdAt: string
}

export interface LocationSelection {
  cityId: string
  areaId: string | null
  source: 'manual' | 'gps'
  lat?: number
  lng?: number
}

export interface AuthIntent {
  redirectTo: string
  action?: 'hire' | 'message' | 'request' | 'review' | 'manage'
  targetWorkerId?: string
}


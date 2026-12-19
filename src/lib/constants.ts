export const USER_ROLES = {
  HIRE: 'hire',
  WORK: 'work',
} as const

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export const JOB_STATUSES = {
  OPEN: 'OPEN',
  ASSIGNED: 'ASSIGNED',
  WORK_DONE: 'WORK_DONE',
  COMPLETED: 'COMPLETED',
  CANCELED: 'CANCELED',
} as const

export type JobStatus = (typeof JOB_STATUSES)[keyof typeof JOB_STATUSES]

export const BID_STATUSES = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN',
} as const

export type BidStatus = (typeof BID_STATUSES)[keyof typeof BID_STATUSES]

export const RADIUS_OPTIONS_KM = [5, 10, 25] as const
export const DEFAULT_RADIUS_KM = 10

export const DEFAULT_CITY_SLUG = 'karachi'

import { z } from 'zod'

export const MIN_BUDGET_PKR = 100
export const MAX_BUDGET_PKR = 1_000_000

export const budgetPkrSchema = z
  .number()
  .int()
  .min(MIN_BUDGET_PKR)
  .max(MAX_BUDGET_PKR)

export const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
})

export const radiusKmSchema = z.union([z.literal(5), z.literal(10), z.literal(25)])

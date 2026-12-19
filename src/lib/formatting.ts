export function formatPkr(amountPkr: number, locale: string = 'en-PK'): string {
  const safeAmount = Number.isFinite(amountPkr) ? Math.round(amountPkr) : 0
  const formattedNumber = new Intl.NumberFormat(
    locale === 'ur' ? 'ur-PK' : 'en-PK',
    {
      maximumFractionDigits: 0,
    },
  ).format(safeAmount)

  return locale === 'ur' ? `${formattedNumber} روپے` : `Rs ${formattedNumber}`
}

export function formatDistanceKm(distanceKm: number, locale: string = 'en'): string {
  const rounded = Math.max(0.1, Math.round(distanceKm * 10) / 10)
  const formatted = new Intl.NumberFormat(locale === 'ur' ? 'ur-PK' : 'en-PK', {
    maximumFractionDigits: 1,
  }).format(rounded)

  return locale === 'ur' ? `~${formatted} کلومیٹر` : `~${formatted} km`
}

export function formatDateTime(
  isoDate: string | Date,
  locale: string = 'en',
): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat(locale === 'ur' ? 'ur-PK' : 'en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

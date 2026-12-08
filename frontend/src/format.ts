export const number = new Intl.NumberFormat('en-US')
export const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const percent = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2 })
// Format calendar dates in UTC so local time zones can't shift them by a day.
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function rate(value: number | null) {
  return value === null ? '—' : percent.format(value)
}

export function day(value: string) {
  return shortDate.format(new Date(value))
}

export function range(start: string, end: string, year = false) {
  if (start === end) return (year ? fullDate : shortDate).format(new Date(end))
  return day(start) + ' – ' + (year ? fullDate : shortDate).format(new Date(end))
}

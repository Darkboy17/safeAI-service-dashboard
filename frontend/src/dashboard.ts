export type Totals = {
  records: number
  requests: number
  errors: number
  error_rate: number | null
  cost_usd: number
}

export type Daily = { date: string; totals: Totals | null }
type Service = Totals & { service: string }
type Window = { start: string; end: string; rate: number }
export type Watch =
  | { status: 'insufficient' | 'clear' }
  | { status: 'flagged'; service: string; increase: number; previous: Window; current: Window }

export type SourceRow = {
  row: number
  date: string
  service: string
  region: string
  requests: number
  errors: number
  p95_ms: number | null
  cost_usd: number
}

export type Quality = {
  source_records: number
  counted_measurements: number
  repeated: { counted_row: number; rows: SourceRow[] }[]
  conflicts: { counted_row: SourceRow; excluded_row: SourceRow }[]
  missing_latency: SourceRow[]
  negative_costs: SourceRow[]
}

export type Filters = { service: string; start: string; end: string }
export type Dashboard = {
  options: { services: string[]; start: string; end: string }
  selection: Omit<Filters, 'service'> & { service: string | null }
  totals: Totals
  daily: Daily[]
  services: Service[]
  watch: Watch
  quality: Quality
}

export const number = new Intl.NumberFormat('en-US')
export const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const percent = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2 })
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

export async function fetchDashboard(filters: Filters, signal: AbortSignal): Promise<Dashboard> {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(filters)) {
    if (value) params.set(name, value)
  }
  const response = await fetch('/api/dashboard?' + params, { signal })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    throw new Error(result?.error ?? 'The usage API is unavailable. Try again.')
  }
  return response.json()
}

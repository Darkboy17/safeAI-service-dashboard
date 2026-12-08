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

export type Dates = { start: string; end: string }
export type Filters = Dates & { service: string }
export type Dashboard = {
  options: { services: string[]; start: string; end: string }
  selection: Dates & { service: string | null }
  totals: Totals
  daily: Daily[]
  services: Service[]
  watch: Watch
  quality: Quality
}

export async function fetchDashboard(filters: Filters, signal: AbortSignal): Promise<Dashboard> {
  // Omitting blank filters lets the API apply its snapshot defaults.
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

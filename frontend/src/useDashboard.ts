import { useEffect, useState } from 'react'
import { fetchDashboard } from './dashboard'
import type { Dashboard, Dates, Filters } from './dashboard'

const initialFilters: Filters = { service: '', start: '', end: '' }

export function useDashboard() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [filters, setFilters] = useState(initialFilters)
  // Wait for Apply dates before sending edits to the API.
  const [draft, setDraft] = useState<Dates | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchDashboard(filters, controller.signal).then(result => {
      setDashboard(result)
      setStatus('ready')
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return
      setError(reason instanceof Error ? reason.message : 'Could not load usage.')
      setStatus('error')
    })
    // Cancel the previous request when filters change or the page unmounts.
    return () => controller.abort()
  }, [filters, attempt])

  function chooseService(service: string) {
    if (service === filters.service) return
    setStatus('loading')
    setFilters({ ...filters, service })
  }

  function applyDates() {
    if (!draft) return
    setStatus('loading')
    setFilters({ ...filters, ...draft })
    setDraft(null)
  }

  function reset() {
    setStatus('loading')
    setFilters({ ...initialFilters })
    setDraft(null)
  }

  function retry() {
    setStatus('loading')
    setAttempt(current => current + 1)
  }

  const dates = draft ?? {
    start: filters.start || dashboard?.options.start || '',
    end: filters.end || dashboard?.options.end || '',
  }
  const dateChanged = dashboard &&
    (dates.start !== dashboard.selection.start || dates.end !== dashboard.selection.end)
  const isFiltered = dashboard && (filters.service ||
    dashboard.selection.start !== dashboard.options.start ||
    dashboard.selection.end !== dashboard.options.end || dateChanged)

  return {
    dashboard, filters, dates, status, error,
    canApplyDates: Boolean(dateChanged && status !== 'loading'),
    canReset: Boolean(isFiltered),
    chooseService, setDraft, applyDates, reset, retry,
  }
}

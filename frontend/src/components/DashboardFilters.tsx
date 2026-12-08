import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import type { Ref } from 'react'
import type { Dashboard, Dates } from '../dashboard'

type Props = {
  options: Dashboard['options']
  service: string
  serviceSelect: Ref<HTMLSelectElement>
  dates: Dates
  canApplyDates: boolean
  canReset: boolean
  onServiceChange: (service: string) => void
  onDateChange: (dates: Dates) => void
  onApplyDates: () => void
  onReset: () => void
}

export function DashboardFilters({
  options, service, serviceSelect, dates, canApplyDates, canReset,
  onServiceChange, onDateChange, onApplyDates, onReset,
}: Props) {
  return (
    <form className="filters panel" onSubmit={event => {
      event.preventDefault()
      onApplyDates()
    }} aria-label="Dashboard filters">
      <div className="filter-label"><SlidersHorizontal size={18} aria-hidden="true" /> Filters</div>
      <div className="filter-field service-field">
        <label htmlFor="service-filter">Service</label>
        <span className="select-wrap">
          <select id="service-filter" ref={serviceSelect} value={service} onChange={event => onServiceChange(event.target.value)}>
            <option value="">All services</option>
            {options.services.map(service => <option key={service}>{service}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </span>
      </div>
      <div className="filter-field">
        <label htmlFor="start-date">Start date</label>
        <input id="start-date" type="date" value={dates.start} required min={options.start}
          max={dates.end || options.end}
          onChange={event => onDateChange({ ...dates, start: event.target.value })} />
      </div>
      <div className="filter-field">
        <label htmlFor="end-date">End date</label>
        <input id="end-date" type="date" value={dates.end} required min={dates.start || options.start}
          max={options.end}
          onChange={event => onDateChange({ ...dates, end: event.target.value })} />
      </div>
      <button className="apply-button" type="submit" disabled={!canApplyDates}>Apply dates</button>
      <button className="reset-button" type="button" onClick={onReset} disabled={!canReset}>
        <RotateCcw size={15} aria-hidden="true" /> Reset
      </button>
    </form>
  )
}

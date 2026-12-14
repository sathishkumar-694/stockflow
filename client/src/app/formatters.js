const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatMinorCurrency(minorUnits) {
  const value = Number.isFinite(minorUnits) ? minorUnits : 0
  return currencyFormatter.format(value / 100)
}

export function parseNonNegativeInt(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+$/.test(text)) return null
  const parsed = Number(text)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null
}

export function parsePositiveInt(value) {
  const parsed = parseNonNegativeInt(value)
  return parsed !== null && parsed >= 1 ? parsed : null
}

export function parseMajorToMinor(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null
  const [whole, fraction = ''] = text.split('.')
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(minor) && minor >= 0 ? minor : null
}

export function minorToMajorInput(minorUnits) {
  if (!Number.isFinite(minorUnits)) return '0.00'
  return (minorUnits / 100).toFixed(2)
}

export function formatDateTime(isoValue) {
  if (!isoValue) return '—'
  const date = new Date(isoValue)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

export function buildQueryString(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ''
}


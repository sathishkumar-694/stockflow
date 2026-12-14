const TOKEN_STORAGE_KEY = 'stockflow.accessToken'

function readStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage failures when browser storage is restricted
  }
}

let accessToken = readStoredToken()
let unauthorizedHandler = null

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token) {
  accessToken = token ?? null
  writeStoredToken(accessToken)
}

export function onUnauthorized(handler) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers)
  const sentToken = accessToken
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  if (sentToken) headers.set('Authorization', `Bearer ${sentToken}`)

  let response
  try {
    response = await fetch(`/api/v1${path}`, {
      ...options,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError('Could not reach StockFlow. Check your connection and try again.', {
      status: 0,
      code: 'NETWORK_ERROR',
    })
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && sentToken) {
      setAccessToken(null)
      unauthorizedHandler?.()
    }
    throw new ApiError(payload?.error?.message ?? 'The request could not be completed.', {
      status: response.status,
      code: payload?.error?.code ?? 'API_ERROR',
      details: payload?.error?.details ?? null,
    })
  }
  return payload?.data
}

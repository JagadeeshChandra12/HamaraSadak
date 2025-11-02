// Cache the API URL to avoid multiple console warnings
let cachedApiUrl = null
let hasWarned = false

/**
 * Get the API base URL for axios requests
 * Handles both development and production deployments
 */
export function getApiUrl() {
  // Return cached value if available
  if (cachedApiUrl !== null) {
    return cachedApiUrl
  }
  
  // If environment variable is set, use it (for production)
  if (import.meta.env.VITE_API_URL) {
    // Ensure it ends with /api or add it
    let url = import.meta.env.VITE_API_URL
    if (url.startsWith('http')) {
      // Full URL provided
      if (!url.endsWith('/api')) {
        url = url.endsWith('/') ? `${url}api` : `${url}/api`
      }
      console.log('✅ Using VITE_API_URL:', url)
      cachedApiUrl = url
      return cachedApiUrl
    }
  }
  
  // For Netlify or other HTTPS deployments
  const isHTTPS = window.location.protocol === 'https:'
  const hostname = window.location.hostname
  
  // If on HTTPS (Netlify), backend MUST be deployed separately
  if (isHTTPS && (hostname.includes('netlify.app') || hostname.includes('vercel.app'))) {
    if (!hasWarned) {
      console.error('❌ VITE_API_URL not set! Please set it in Netlify environment variables.')
      console.error('   Go to: Netlify Dashboard → Site settings → Environment variables')
      console.error('   Add: VITE_API_URL=https://your-backend.railway.app/api')
      console.error('   Then: Trigger deploy → Clear cache and deploy site')
      hasWarned = true
    }
    // Return a URL that will fail with a clear error (better than silent failure)
    cachedApiUrl = `${window.location.protocol}//${hostname}/api`
    return cachedApiUrl
  }
  
  // For local development or network access
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    // Network IP access
    cachedApiUrl = `http://${hostname}:3001/api`
    return cachedApiUrl
  }
  
  // Default: localhost (Vite proxy will handle it)
  cachedApiUrl = '/api'
  return cachedApiUrl
}

/**
 * Check if API URL is properly configured
 */
export function isApiConfigured() {
  const url = getApiUrl()
  const isHTTPS = window.location.protocol === 'https:'
  const hostname = window.location.hostname
  
  // On Netlify, must have environment variable
  if (isHTTPS && (hostname.includes('netlify.app') || hostname.includes('vercel.app'))) {
    return import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.startsWith('http')
  }
  
  return true // Local development or network access should work
}

export const API_URL = getApiUrl()


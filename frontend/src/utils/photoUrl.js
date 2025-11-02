/**
 * Convert photo URL to absolute URL for cross-network access
 * Handles both relative URLs (/uploads/filename) and legacy absolute URLs
 */
export function getPhotoUrl(photoUrl) {
  if (!photoUrl) {
    console.warn('[getPhotoUrl] No photoUrl provided');
    return null;
  }
  
  console.log('[getPhotoUrl] Original URL:', photoUrl);
  console.log('[getPhotoUrl] Current hostname:', window.location.hostname);
  
  // If already an absolute URL (http:// or https://), check if it's localhost
  if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
    const currentHostname = window.location.hostname;
    const url = new URL(photoUrl);
    
    // ALWAYS replace localhost with current hostname when URL has localhost
    // This ensures network access works even if database has localhost URLs
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      url.hostname = currentHostname;
      const fixedUrl = url.toString();
      console.log('[getPhotoUrl] Converted localhost URL:', photoUrl, '→', fixedUrl);
      return fixedUrl;
    }
    
    // URL doesn't have localhost, return as is
    console.log('[getPhotoUrl] Using absolute URL as-is:', photoUrl);
    return photoUrl;
  }

  // Get the backend server URL based on current network
  const getBackendURL = () => {
    // Check if there's an environment variable
    if (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.startsWith('http')) {
      // Remove /api suffix if present for base URL
      const baseUrl = import.meta.env.VITE_API_URL.replace(/\/api$/, '');
      console.log('[getPhotoUrl] Using VITE_API_URL:', baseUrl);
      return baseUrl;
    }

    // If accessing via network IP, use that IP for backend
    const hostname = window.location.hostname;
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      const backendUrl = `http://${hostname}:3001`;
      console.log('[getPhotoUrl] Using network IP for backend:', backendUrl);
      return backendUrl;
    }

    // Default to localhost
    const localhostUrl = 'http://localhost:3001';
    console.log('[getPhotoUrl] Using localhost for backend:', localhostUrl);
    return localhostUrl;
  };

  const backendURL = getBackendURL();

  // Handle relative URLs (/uploads/filename or /api/photos/{fileId})
  if (photoUrl.startsWith('/')) {
    const finalUrl = `${backendURL}${photoUrl}`;
    console.log('[getPhotoUrl] Final URL:', finalUrl);
    return finalUrl;
  }

  // Otherwise return as is (might be a data URL or external URL)
  console.log('[getPhotoUrl] Returning as-is (not relative):', photoUrl);
  return photoUrl;
}

// Central API configuration for connecting the frontend to the backend.
// 1. For production (Vercel/Netlify/Render): set VITE_API_BASE_URL in your hosting env vars
//    or in frontend/.env (e.g. VITE_API_BASE_URL=https://your-backend.onrender.com).
// 2. For local development with Vite proxy: leave VITE_API_BASE_URL empty ('').
const DEFAULT_API_BASE_URL = '';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL
).replace(/\/$/, '');

export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

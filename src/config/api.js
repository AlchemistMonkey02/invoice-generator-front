// Set your backend API URL directly here (no trailing slash).
// For production, replace with your deployed backend URL, e.g.:
// export const API_BASE_URL = 'https://your-backend.onrender.com';
export const API_BASE_URL = 'http://127.0.0.1:5001';

export function apiUrl(path) {
  const base = API_BASE_URL.replace(/\/$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}

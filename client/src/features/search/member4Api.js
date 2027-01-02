// The auth page should store the login response's data.token as "token".
const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api').replace(/\/$/, '');

export async function member4Request(path, { method = 'GET', body, signal } = {}) {
  const token = sessionStorage.getItem('token') || localStorage.getItem('token');
  if (!token) throw new Error('Please sign in to continue.');
  const response = await fetch(baseUrl + path, {
    method,
    signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  if (!payload) throw new Error('Invalid response from server.');
  return payload;
}

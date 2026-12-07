import { getSession } from '../session.js';

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
let onUnauthorized;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

export async function request(path, { body, headers, ...options } = {}) {
  const token = getSession()?.token;
  const response = await fetch(apiUrl + path, {
    ...options,
    headers: {
      ...headers,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  if (response.status === 401 && token && token === getSession()?.token) {
    onUnauthorized?.();
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.details = data?.details ?? [];
    error.status = response.status;
    throw error;
  }
  return { data, headers: response.headers };
}

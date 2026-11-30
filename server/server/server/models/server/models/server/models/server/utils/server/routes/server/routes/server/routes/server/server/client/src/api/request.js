const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function request(path, options = {}) {
  const { headers, body, ...rest } = options;

  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest
  });

  if (res.status === 204) {
    return { data: null, headers: res.headers };
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = data?.details || [];
    throw err;
  }

  return { data, headers: res.headers };
}
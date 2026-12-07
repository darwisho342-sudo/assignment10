import { request } from './request.js';

export async function getAuthors(signal) {
  const { data } = await request('/api/authors', { signal });
  return data;
}

export async function createAuthor(body) {
  const { data } = await request('/api/authors', { method: 'POST', body });
  return data;
}

export async function patchAuthor(id, body) {
  const { data } = await request(`/api/authors/${id}`, { method: 'PATCH', body });
  return data;
}

export async function deleteAuthor(id) {
  await request(`/api/authors/${id}`, { method: 'DELETE' });
}

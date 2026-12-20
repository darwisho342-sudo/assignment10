import { request } from './request.js';

export async function getBooks(params = {}, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== null) {
      query.set(key, String(value));
    }
  }
  const qs = query.toString();
  const { data, headers } = await request(`/api/books${qs ? `?${qs}` : ''}`, { signal });
  const totalCount = Number(headers.get('X-Total-Count') ?? data.length);
  return { books: data, totalCount };
}

export async function createBook(bookData) {
  const { data } = await request('/api/books', {
    method: 'POST',
    body: bookData
  });
  return data;
}

export async function updateBook(id, bookData) {
  const { data } = await request(`/api/books/${id}`, {
    method: 'PUT',
    body: bookData
  });
  return data;
}

export async function patchBook(id, patchData) {
  const { data } = await request(`/api/books/${id}`, {
    method: 'PATCH',
    body: patchData
  });
  return data;
}

export async function deleteBook(id) {
  await request(`/api/books/${id}`, {
    method: 'DELETE'
  });
}

export async function getStats(signal) {
  const { data } = await request('/api/stats', { signal });
  return data;
}
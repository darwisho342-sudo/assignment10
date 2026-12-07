import { useState } from 'react';

export const genres = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const empty = {
  title: '', author: '', year: new Date().getFullYear(), genre: 'other',
  tags: '', read: false, rating: ''
};

export default function BookForm({ book, authors, pending, onSave, onCancel }) {
  const [form, setForm] = useState(() => book ? {
    title: book.title,
    author: book.author?.id ?? '',
    year: book.year,
    genre: book.genre,
    tags: book.tags.join(', '),
    read: book.read,
    rating: book.rating ?? ''
  } : empty);

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const saved = await onSave({
      ...form,
      year: Number(form.year),
      rating: form.read && form.rating !== '' ? Number(form.rating) : null,
      tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
    });
    if (saved && !book) setForm(empty);
  }

  return (
    <section className="panel">
      <h2>{book ? 'Edit book' : 'Add a book'}</h2>
      <form onSubmit={submit}>
        <fieldset className="form-grid two-columns" disabled={pending}>
          <label>Book title<input value={form.title} onChange={(event) => setField('title', event.target.value)} required /></label>
          <label>Author
            <select value={form.author} onChange={(event) => setField('author', event.target.value)} required>
              <option value="">Select author</option>
              {authors.map((author) => <option key={author.id} value={author.id}>{author.name}</option>)}
            </select>
          </label>
          <label>Publication year
            <input type="number" value={form.year} onChange={(event) => setField('year', event.target.value)} required />
          </label>
          <label>Genre
            <select value={form.genre} onChange={(event) => setField('genre', event.target.value)}>
              {genres.map((genre) => <option key={genre}>{genre}</option>)}
            </select>
          </label>
          <label>Tags
            <input placeholder="Separate with commas" value={form.tags} onChange={(event) => setField('tags', event.target.value)} />
          </label>
          {form.read && (
            <label>Rating
              <select value={form.rating} onChange={(event) => setField('rating', event.target.value)}>
                <option value="">Unrated</option>
                {[1, 2, 3, 4, 5].map((rating) => <option key={rating}>{rating}</option>)}
              </select>
            </label>
          )}
          <label className="checkbox"><input type="checkbox" checked={form.read} onChange={(event) => {
            const read = event.target.checked;
            setForm((current) => ({ ...current, read, rating: read ? current.rating : '' }));
          }} /> Mark as read</label>
          <div className="row">
            <button>{book ? 'Save changes' : 'Add book'}</button>
            {book && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
          </div>
        </fieldset>
      </form>
    </section>
  );
}

import { useState } from 'react';

const empty = { title: '', author: '', year: '', genre: 'other', read: false, rating: '', tags: '' };
const genres = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

export default function BookForm({ book, authors, busy, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => book ? {
    ...book, author: book.author?.id || '', rating: book.rating ?? '', tags: (book.tags || []).join(', ')
  } : empty);

  function update(field, value) {
    setDraft(previous => ({ ...previous, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    const saved = await onSave({
      title: draft.title, author: draft.author, year: Number(draft.year), genre: draft.genre,
      read: draft.read, rating: draft.read && draft.rating !== '' ? Number(draft.rating) : null,
      tags: draft.tags.split(',').map(tag => tag.trim().toLowerCase()).filter(Boolean)
    });
    if (saved && !book) setDraft(empty);
  }

  return (
    <section>
      <h2>{book ? 'Edit book' : 'Add book'}</h2>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="controls">
          <label>Title<input required maxLength="100" value={draft.title} onChange={e => update('title', e.target.value)} /></label>
          <label>Author<select required value={draft.author} onChange={e => update('author', e.target.value)}>
            <option value="">Select author</option>
            {authors.map(author => <option key={author.id} value={author.id}>{author.name}</option>)}
          </select></label>
          <label>Year<input required type="number" min="1000" max={new Date().getFullYear()} value={draft.year} onChange={e => update('year', e.target.value)} /></label>
          <label>Genre<select value={draft.genre} onChange={e => update('genre', e.target.value)}>
            {genres.map(genre => <option key={genre}>{genre}</option>)}
          </select></label>
          <label><input type="checkbox" checked={draft.read} onChange={e => {
            const read = e.target.checked;
            setDraft(previous => ({ ...previous, read, rating: read ? previous.rating : '' }));
          }} /> Read</label>
          <label>Rating<select disabled={!draft.read} value={draft.rating} onChange={e => update('rating', e.target.value)}>
            <option value="">Unrated</option>
            {[1, 2, 3, 4, 5].map(rating => <option key={rating}>{rating}</option>)}
          </select></label>
          <label>Tags, comma separated<input value={draft.tags} onChange={e => update('tags', e.target.value)} /></label>
          <button type="submit">{busy ? 'Saving…' : 'Save book'}</button>
          {book && <button type="button" onClick={onCancel}>Cancel</button>}
        </fieldset>
      </form>
    </section>
  );
}

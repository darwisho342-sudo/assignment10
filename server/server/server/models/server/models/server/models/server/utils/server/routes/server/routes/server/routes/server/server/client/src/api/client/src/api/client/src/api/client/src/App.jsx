import { useEffect, useState, useCallback } from 'react';
import {
  getBooks,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
  getStats
} from './api/books.js';
import { getAuthors, createAuthor, deleteAuthor } from './api/authors.js';

const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
const LIMIT = 5;

const EMPTY_BOOK_FORM = {
  title: '',
  author: '',
  year: new Date().getFullYear(),
  genre: 'other',
  read: false,
  rating: '',
  tags: ''
};

export default function App() {
  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Filters & Pagination
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);

  // Book Form (Create / Edit)
  const [editingId, setEditingId] = useState(null);
  const [bookForm, setBookForm] = useState(EMPTY_BOOK_FORM);

  // Author Form
  const [authorName, setAuthorName] = useState('');
  const [authorBorn, setAuthorBorn] = useState('');

  const loadAuthorsAndStats = useCallback(async (signal) => {
    const [authorsData, statsData] = await Promise.all([
      getAuthors(signal),
      getStats(signal)
    ]);
    setAuthors(authorsData);
    setStats(statsData);
  }, []);

  const loadBooks = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const { books: list, totalCount: count } = await getBooks(
          {
            q: q.trim(),
            genre,
            read: readFilter,
            author: authorFilter,
            sort,
            order,
            page,
            limit: LIMIT
          },
          signal
        );
        setBooks(list);
        setTotalCount(count);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError({ message: err.message, details: err.details || [] });
        }
      } finally {
        setLoading(false);
      }
    },
    [q, genre, readFilter, authorFilter, sort, order, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadAuthorsAndStats(controller.signal).catch((err) => {
      if (err.name !== 'AbortError') {
        setError({ message: err.message, details: err.details || [] });
      }
    });
    return () => controller.abort();
  }, [loadAuthorsAndStats]);

  useEffect(() => {
    const controller = new AbortController();
    loadBooks(controller.signal);
    return () => controller.abort();
  }, [loadBooks]);

  function handleFilterChange(setter) {
    return (e) => {
      setter(e.target.value);
      setPage(1);
    };
  }

  function parseTags(str) {
    return str
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
  }

  async function handleBookSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const payload = {
      title: bookForm.title,
      author: bookForm.author,
      year: Number(bookForm.year),
      genre: bookForm.genre,
      read: bookForm.read,
      rating: bookForm.read && bookForm.rating !== '' ? Number(bookForm.rating) : null,
      tags: parseTags(bookForm.tags)
    };

    try {
      if (editingId) {
        await updateBook(editingId, payload);
        setEditingId(null);
      } else {
        await createBook(payload);
      }
      setBookForm(EMPTY_BOOK_FORM);
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(book) {
    setEditingId(book.id);
    setBookForm({
      title: book.title,
      author: book.author?.id || '',
      year: book.year,
      genre: book.genre,
      read: book.read,
      rating: book.rating ?? '',
      tags: (book.tags || []).join(', ')
    });
  }

  async function handleToggleRead(book) {
    setSubmitting(true);
    setError(null);
    const nextRead = !book.read;
    try {
      await patchBook(book.id, {
        read: nextRead,
        rating: nextRead ? book.rating : null
      });
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRate(book, ratingValue) {
    setSubmitting(true);
    setError(null);
    try {
      await patchBook(book.id, {
        rating: ratingValue === '' ? null : Number(ratingValue)
      });
      await Promise.all([loadBooks(), loadAuthorsAndStats()]);
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteBook(id) {
    setSubmitting(true);
    setError(null);
    try {
      await deleteBook(id);
      if (books.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadBooks();
      }
      await loadAuthorsAndStats();
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddAuthor(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = { name: authorName };
      if (authorBorn !== '') payload.born = Number(authorBorn);
      await createAuthor(payload);
      setAuthorName('');
      setAuthorBorn('');
      await loadAuthorsAndStats();
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteAuthor(id) {
    setSubmitting(true);
    setError(null);
    try {
      await deleteAuthor(id);
      if (authorFilter === id) setAuthorFilter('');
      await loadAuthorsAndStats();
    } catch (err) {
      setError({ message: err.message, details: err.details || [] });
    } finally {
      setSubmitting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / LIMIT));

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '1rem', fontFamily: 'sans-serif' }}>
      <h1>Reading List</h1>

      {error && (
        <div role="alert" style={{ background: '#fee2e2', padding: '0.75rem', marginBottom: '1rem' }}>
          <strong>{error.message}</strong>
          {error.details?.length > 0 && (
            <ul>
              {error.details.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Statistics */}
      {stats && (
        <section style={{ marginBottom: '1.5rem', padding: '0.75rem', border: '1px solid #ccc' }}>
          <h2>Statistics</h2>
          <p>
            Total: {stats.total} | Read: {stats.read} | Unread: {stats.unread} | Avg Rating:{' '}
            {stats.averageRating ?? 'N/A'}
          </p>
          <p>
            By Genre:{' '}
            {Object.entries(stats.byGenre)
              .map(([g, c]) => `${g}: ${c}`)
              .join(', ') || 'None'}
          </p>
        </section>
      )}

      {/* Authors Management */}
      <section style={{ marginBottom: '1.5rem', padding: '0.75rem', border: '1px solid #ccc' }}>
        <h2>Authors</h2>
        <form onSubmit={handleAddAuthor} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <input
            placeholder="Author name"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            required
          />
          <input
            type="number"
            placeholder="Birth year (optional)"
            value={authorBorn}
            onChange={(e) => setAuthorBorn(e.target.value)}
          />
          <button type="submit" disabled={submitting}>
            Add Author
          </button>
        </form>
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', listStyle: 'none', padding: 0 }}>
          {authors.map((a) => (
            <li key={a.id} style={{ border: '1px solid #ddd', padding: '0.25rem 0.5rem' }}>
              {a.name} {a.born ? `(${a.born})` : ''}{' '}
              <button type="button" disabled={submitting} onClick={() => handleDeleteAuthor(a.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Book Add / Edit Form */}
      <section style={{ marginBottom: '1.5rem', padding: '0.75rem', border: '1px solid #ccc' }}>
        <h2>{editingId ? 'Edit Book' : 'Add Book'}</h2>
        <form onSubmit={handleBookSubmit} style={{ display: 'grid', gap: '0.5rem' }}>
          <input
            placeholder="Title"
            value={bookForm.title}
            onChange={(e) => setBookForm((f) => ({ ...f, title: e.target.value }))}
            required
          />
          <select
            value={bookForm.author}
            onChange={(e) => setBookForm((f) => ({ ...f, author: e.target.value }))}
            required
          >
            <option value="">-- Select Author --</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Year"
            value={bookForm.year}
            onChange={(e) => setBookForm((f) => ({ ...f, year: e.target.value }))}
            required
          />
          <select
            value={bookForm.genre}
            onChange={(e) => setBookForm((f) => ({ ...f, genre: e.target.value }))}
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <label>
            <input
              type="checkbox"
              checked={bookForm.read}
              onChange={(e) =>
                setBookForm((f) => ({
                  ...f,
                  read: e.target.checked,
                  rating: e.target.checked ? f.rating : ''
                }))
              }
            />{' '}
            Read
          </label>
          {bookForm.read && (
            <select
              value={bookForm.rating}
              onChange={(e) => setBookForm((f) => ({ ...f, rating: e.target.value }))}
            >
              <option value="">No rating</option>
              {[1, 2, 3, 4, 5].map((r) => (
                <option key={r} value={r}>
                  {r} / 5
                </option>
              ))}
            </select>
          )}
          <input
            placeholder="Tags (comma-separated, max 5)"
            value={bookForm.tags}
            onChange={(e) => setBookForm((f) => ({ ...f, tags: e.target.value }))}
          />
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" disabled={submitting}>
              {editingId ? 'Save Changes' : 'Add Book'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setBookForm(EMPTY_BOOK_FORM);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Filters & Sort */}
      <section style={{ marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <input placeholder="Search title..." value={q} onChange={handleFilterChange(setQ)} />
        <select value={authorFilter} onChange={handleFilterChange(setAuthorFilter)}>
          <option value="">All Authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select value={genre} onChange={handleFilterChange(setGenre)}>
          <option value="">All Genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
        <select value={readFilter} onChange={handleFilterChange(setReadFilter)}>
          <option value="">All Status</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
        <select value={sort} onChange={handleFilterChange(setSort)}>
          <option value="createdAt">Sort: Date Added</option>
          <option value="title">Sort: Title</option>
          <option value="year">Sort: Year</option>
          <option value="rating">Sort: Rating</option>
        </select>
        <select value={order} onChange={handleFilterChange(setOrder)}>
          <option value="asc">Asc</option>
          <option value="desc">Desc</option>
        </select>
      </section>

      {/* Book List */}
      {loading ? (
        <p>Loading books...</p>
      ) : books.length === 0 ? (
        <p>No books found.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {books.map((book) => (
            <li
              key={book.id}
              style={{ border: '1px solid #ddd', padding: '0.75rem', marginBottom: '0.5rem' }}
            >
              <div>
                <strong>{book.title}</strong> ({book.year}) — by{' '}
                <em>{book.author?.name || 'Unknown'}</em> [{book.genre}]
              </div>
              {book.tags?.length > 0 && (
                <div style={{ fontSize: '0.85rem', color: '#555' }}>
                  Tags: {book.tags.map((t) => `#${t}`).join(' ')}
                </div>
              )}
              <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button type="button" disabled={submitting} onClick={() => handleToggleRead(book)}>
                  {book.read ? 'Mark Unread' : 'Mark Read'}
                </button>
                {book.read && (
                  <select
                    value={book.rating ?? ''}
                    disabled={submitting}
                    onChange={(e) => handleRate(book, e.target.value)}
                  >
                    <option value="">Unrated</option>
                    {[1, 2, 3, 4, 5].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                )}
                <button type="button" disabled={submitting} onClick={() => startEdit(book)}>
                  Edit
                </button>
                <button type="button" disabled={submitting} onClick={() => handleDeleteBook(book.id)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Pagination */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1rem' }}>
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} of {totalPages} ({totalCount} total)
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
    </main>
  );
}
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { getAuthors } from '../api/authors.js';
import { createBook, deleteBook, getBooks, getStats, patchBook, updateBook } from '../api/books.js';
import AuthorsPanel from '../components/AuthorsPanel.jsx';
import BookFilters from '../components/BookFilters.jsx';
import BookForm from '../components/BookForm.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const pageSize = 5;
const initialFilters = { q: '', tag: '', author: '', genre: '', read: '', sort: 'createdAt', order: 'asc', page: 1 };

export default function BooksPage() {
  const { user, logout, checkError } = useAuth();
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [total, setTotal] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const showError = (failure) => {
      if (!signal.aborted) setError(failure);
    };
    getAuthors(signal).then((result) => {
      if (!signal.aborted) setAuthors(result);
    }).catch(showError);
    getStats(signal).then((result) => {
      if (!signal.aborted) setStats(result);
    }).catch(showError);
    return () => controller.abort();
  }, [refresh]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    getBooks({ ...filters, q: filters.q.trim(), tag: filters.tag.trim(), limit: pageSize }, signal)
      .then(({ books: list, totalCount }) => {
        if (signal.aborted) return;
        const page = Math.min(filters.page, Math.max(1, Math.ceil(totalCount / pageSize)));
        setTotal(totalCount);
        setBooks(list);
        if (page !== filters.page) setFilters((current) => ({ ...current, page }));
      })
      .catch((failure) => {
        if (!signal.aborted) setError(failure);
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, refresh]);

  function reload() {
    setRefresh((number) => number + 1);
  }

  function changeFilter(field, value) {
    setError(null);
    setFilters((current) => ({ ...current, [field]: value, page: 1 }));
  }

  function changePage(step) {
    setError(null);
    setFilters((current) => ({ ...current, page: current.page + step }));
  }

  async function mutate(operation) {
    setPending(true);
    setError(null);
    try {
      await operation();
      reload();
      return true;
    } catch (failure) {
      setError(failure);
      return false;
    } finally {
      setPending(false);
    }
  }

  function save(body) {
    return mutate(async () => {
      if (editing) {
        await updateBook(editing.id, body);
        setEditing(null);
      } else {
        await createBook(body);
      }
    });
  }

  function remove(book) {
    mutate(async () => {
      await deleteBook(book.id);
      if (editing?.id === book.id) setEditing(null);
    });
  }

  function refreshAuthors(deletedId) {
    if (deletedId && filters.author === deletedId) changeFilter('author', '');
    reload();
  }

  return (
    <main className="workspace">
      <header className="row topbar">
        <h1>Reading List</h1>
        <div className="row"><span>{user.email} ({user.role})</span><button type="button" className="secondary" onClick={logout}>Log out</button></div>
      </header>
      <ErrorMessage error={error || checkError} />

      {stats && (
        <section className="panel">
          <h2>Statistics</h2>
          <dl className="statistics">
            <div><dt>Total</dt><dd>{stats.total}</dd></div>
            <div><dt>Read</dt><dd>{stats.read}</dd></div>
            <div><dt>Unread</dt><dd>{stats.unread}</dd></div>
            <div><dt>Average rating</dt><dd>{stats.averageRating ?? 'N/A'}</dd></div>
          </dl>
          <p className="muted">By genre: {Object.entries(stats.byGenre).map(([genre, count]) => `${genre} (${count})`).join(', ') || 'None'}</p>
        </section>
      )}

      <AuthorsPanel authors={authors} admin={user.role === 'admin'} onSaved={refreshAuthors} />
      <BookForm key={editing?.id ?? 'new'} book={editing} authors={authors} pending={pending} onSave={save} onCancel={() => setEditing(null)} />

      <section className="panel">
        <h2>My books</h2>
        <BookFilters filters={filters} authors={authors} onChange={changeFilter} />
        {loading ? <p role="status">Loading books…</p> : books.length === 0 ? <p>No books found.</p> : (
          <ul className="records">
            {books.map((book) => (
              <li className="book" key={book.id}>
                <h3>{book.title}</h3>
                <p>{book.author?.name ?? 'Unknown author'} · {book.year} · {book.genre}</p>
                {book.tags.length > 0 && <p className="muted">{book.tags.map((tag) => '#' + tag).join(' ')}</p>}
                <div className="row actions">
                  <button type="button" className="secondary" disabled={pending} onClick={() => mutate(() => patchBook(book.id, { read: !book.read, rating: null }))}>
                    {book.read ? 'Mark unread' : 'Mark read'}
                  </button>
                  {book.read && (
                    <select aria-label={`Rating for ${book.title}`} value={book.rating ?? ''} disabled={pending} onChange={(event) => {
                      const rating = event.target.value;
                      mutate(() => patchBook(book.id, { rating: rating === '' ? null : Number(rating) }));
                    }}>
                      <option value="">Unrated</option>
                      {[1, 2, 3, 4, 5].map((rating) => <option key={rating}>{rating}</option>)}
                    </select>
                  )}
                  <button type="button" className="secondary" disabled={pending} onClick={() => setEditing(book)}>Edit book</button>
                  <button type="button" className="secondary" disabled={pending} onClick={() => remove(book)}>Delete book</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <nav className="row pagination" aria-label="Book pages">
          <button type="button" className="secondary" disabled={loading || filters.page <= 1} onClick={() => changePage(-1)}>Previous</button>
          <span>Page {filters.page} of {lastPage} ({total} total)</span>
          <button type="button" className="secondary" disabled={loading || filters.page >= lastPage} onClick={() => changePage(1)}>Next</button>
        </nav>
      </section>
    </main>
  );
}

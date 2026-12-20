import { useEffect, useState } from 'react';
import { getBooks, createBook, updateBook, patchBook, deleteBook, getStats } from './api/books.js';
import { getAuthors, createAuthor, deleteAuthor } from './api/authors.js';
import BookForm from './components/BookForm.jsx';
import BookFilters from './components/BookFilters.jsx';
import BookList from './components/BookList.jsx';
import AuthorsPanel from './components/AuthorsPanel.jsx';
import StatsPanel from './components/StatsPanel.jsx';

const limit = 5;
const initialFilters = { q: '', genre: '', read: '', author: '', tag: '', sort: 'createdAt', order: 'asc' };

export default function App() {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [version, setVersion] = useState(0);

  function showError(err) {
    setError({ message: err.message, details: err.details || [] });
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getBooks({ ...filters, page, limit }, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setBooks(result.books);
        setTotal(result.totalCount);
      })
      .catch(err => { if (!controller.signal.aborted) showError(err); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, page, version]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getAuthors(controller.signal), getStats(controller.signal)])
      .then(([nextAuthors, nextStats]) => {
        if (controller.signal.aborted) return;
        setAuthors(nextAuthors);
        setStats(nextStats);
      })
      .catch(err => { if (!controller.signal.aborted) showError(err); });
    return () => controller.abort();
  }, [version]);

  async function mutate(operation) {
    setBusy(true);
    setError(null);
    try {
      await operation();
      setVersion(value => value + 1);
      return true;
    } catch (err) {
      showError(err);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function changeFilter(field, value) {
    setFilters(previous => ({ ...previous, [field]: value }));
    setPage(1);
  }

  async function saveBook(body) {
    const saved = await mutate(() => editing ? updateBook(editing.id, body) : createBook(body));
    if (saved) setEditing(null);
    return saved;
  }

  async function removeBook(id) {
    const removed = await mutate(() => deleteBook(id));
    if (removed && books.length === 1 && page > 1) setPage(previous => previous - 1);
    if (removed && editing?.id === id) setEditing(null);
  }

  async function removeAuthor(id) {
    const removed = await mutate(() => deleteAuthor(id));
    if (removed && filters.author === id) changeFilter('author', '');
  }

  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <main>
      <h1>Reading List</h1>
      {error && <div role="alert"><strong>{error.message}</strong>
        {error.details.length > 0 && <ul>{error.details.map((detail, index) => <li key={index}>{detail}</li>)}</ul>}
      </div>}
      <StatsPanel stats={stats} />
      <AuthorsPanel authors={authors} busy={busy} onAdd={body => mutate(() => createAuthor(body))} onDelete={removeAuthor} />
      <BookForm key={editing?.id || 'new'} book={editing} authors={authors} busy={busy}
        onSave={saveBook} onCancel={() => setEditing(null)} />
      <BookFilters filters={filters} authors={authors} onChange={changeFilter} />
      {loading ? <p role="status">Loading books…</p> : books.length === 0 ? <p>No books found.</p> :
        <BookList books={books} busy={busy} onEdit={setEditing}
          onPatch={(id, body) => mutate(() => patchBook(id, body))} onDelete={removeBook} />}
      <nav aria-label="Book pages" className="controls">
        <button disabled={loading || page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page} of {pages} · {total} books</span>
        <button disabled={loading || page >= pages} onClick={() => setPage(value => value + 1)}>Next</button>
      </nav>
    </main>
  );
}

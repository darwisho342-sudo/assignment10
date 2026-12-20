export default function BookList({ books, busy, onEdit, onPatch, onDelete }) {
  return (
    <section>
      <h2>Books</h2>
      <ul className="books">
        {books.map(book => <li key={book.id}>
          <strong>{book.title}</strong> · {book.author?.name || 'Unknown author'} · {book.year} · {book.genre}
          <p>{(book.tags || []).join(', ')}</p>
          <div className="controls">
            <button disabled={busy} onClick={() => onPatch(book.id, { read: !book.read, rating: null })}>
              {book.read ? 'Mark unread' : 'Mark read'}
            </button>
            <label>Rating<select disabled={busy || !book.read} value={book.rating ?? ''} onChange={event =>
              onPatch(book.id, { rating: event.target.value ? Number(event.target.value) : null })}>
              <option value="">Unrated</option>
              {[1, 2, 3, 4, 5].map(rating => <option key={rating}>{rating}</option>)}
            </select></label>
            <button disabled={busy} onClick={() => onEdit(book)}>Edit</button>
            <button disabled={busy} onClick={() => onDelete(book.id)}>Delete</button>
          </div>
        </li>)}
      </ul>
    </section>
  );
}

import { useState } from 'react';

export default function AuthorsPanel({ authors, busy, onAdd, onDelete }) {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');

  async function submit(event) {
    event.preventDefault();
    const saved = await onAdd({ name, ...(born ? { born: Number(born) } : {}) });
    if (saved) {
      setName('');
      setBorn('');
    }
  }

  return (
    <section>
      <h2>Authors</h2>
      <form onSubmit={submit}>
        <fieldset className="controls" disabled={busy}>
          <label>Name<input required maxLength="100" value={name} onChange={e => setName(e.target.value)} /></label>
          <label>Born<input type="number" min="1000" max={new Date().getFullYear()} value={born} onChange={e => setBorn(e.target.value)} /></label>
          <button type="submit">Add author</button>
        </fieldset>
      </form>
      <ul>{authors.map(author => <li key={author.id}>
        {author.name} {author.born ? '(' + author.born + ')' : ''}{' '}
        <button disabled={busy} onClick={() => onDelete(author.id)}>Delete</button>
      </li>)}</ul>
    </section>
  );
}

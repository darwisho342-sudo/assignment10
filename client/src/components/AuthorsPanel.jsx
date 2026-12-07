import { useState } from 'react';
import { createAuthor, deleteAuthor, patchAuthor } from '../api/authors.js';
import ErrorMessage from './ErrorMessage.jsx';

const empty = { name: '', born: '' };

export default function AuthorsPanel({ authors, admin, onSaved }) {
  const [draft, setDraft] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  function reset() {
    setEditing(null);
    setDraft(empty);
  }

  async function run(operation) {
    setPending(true);
    setError(null);
    try {
      await operation();
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    run(async () => {
      const body = { name: draft.name };
      if (draft.born !== '') body.born = Number(draft.born);
      if (editing) await patchAuthor(editing, { born: null, ...body });
      else await createAuthor(body);
      reset();
      onSaved();
    });
  }

  function remove(id) {
    run(async () => {
      await deleteAuthor(id);
      if (editing === id) reset();
      onSaved(id);
    });
  }

  return (
    <section className="panel">
      <h2>Authors</h2>
      <ErrorMessage error={error} />
      <form onSubmit={submit}>
        <fieldset className="row" disabled={pending}>
          <label>Author name
            <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required />
          </label>
          <label>Birth year (optional)
            <input type="number" value={draft.born} onChange={(event) => setDraft({ ...draft, born: event.target.value })} />
          </label>
          <button>{editing ? 'Save author' : 'Add author'}</button>
          {editing && <button type="button" className="secondary" onClick={reset}>Cancel</button>}
        </fieldset>
      </form>
      <ul className="records">
        {authors.map((author) => (
          <li key={author.id} className="row">
            <span>{author.name}{author.born ? ` (${author.born})` : ''}</span>
            {admin && <>
              <button type="button" className="secondary" disabled={pending} onClick={() => {
                setEditing(author.id);
                setDraft({ name: author.name, born: author.born ?? '' });
                setError(null);
              }}>Edit author</button>
              <button type="button" className="secondary" disabled={pending} onClick={() => remove(author.id)}>Delete author</button>
            </>}
          </li>
        ))}
      </ul>
    </section>
  );
}

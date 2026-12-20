import { useState } from 'react';

const genres = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

export default function BookFilters({ filters, authors, onChange }) {
  function change(field) {
    return event => onChange(field, event.target.value);
  }

  return (
    <section>
      <h2>Find books</h2>
      <div className="controls">
        <label>Title<input value={filters.q} onChange={change('q')} /></label>
        <label>Author<select value={filters.author} onChange={change('author')}>
          <option value="">All authors</option>
          {authors.map(author => <option key={author.id} value={author.id}>{author.name}</option>)}
        </select></label>
        <label>Genre<select value={filters.genre} onChange={change('genre')}>
          <option value="">All genres</option>
          {genres.map(genre => <option key={genre}>{genre}</option>)}
        </select></label>
        <label>Read<select value={filters.read} onChange={change('read')}>
          <option value="">Any</option><option value="true">Read</option><option value="false">Unread</option>
        </select></label>
        <label>Tag<input value={filters.tag} onChange={change('tag')} /></label>
        <label>Sort<select value={filters.sort} onChange={change('sort')}>
          {['createdAt', 'title', 'year', 'rating'].map(field => <option key={field}>{field}</option>)}
        </select></label>
        <label>Order<select value={filters.order} onChange={change('order')}>
          <option value="asc">Ascending</option><option value="desc">Descending</option>
        </select></label>
      </div>
    </section>
  );
}

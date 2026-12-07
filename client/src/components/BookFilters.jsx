import { genres } from './BookForm.jsx';

export default function BookFilters({ filters, authors, onChange }) {
  const change = (field) => (event) => onChange(field, event.target.value);

  return (
    <div className="filter-grid">
      <label>Search title<input value={filters.q} onChange={change('q')} /></label>
      <label>Tag<input value={filters.tag} onChange={change('tag')} /></label>
      <label>Filter by author
        <select value={filters.author} onChange={change('author')}>
          <option value="">All authors</option>
          {authors.map((author) => <option key={author.id} value={author.id}>{author.name}</option>)}
        </select>
      </label>
      <label>Filter by genre
        <select value={filters.genre} onChange={change('genre')}>
          <option value="">All genres</option>
          {genres.map((genre) => <option key={genre}>{genre}</option>)}
        </select>
      </label>
      <label>Read status
        <select value={filters.read} onChange={change('read')}>
          <option value="">All statuses</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
      </label>
      <label>Sort by
        <select value={filters.sort} onChange={change('sort')}>
          <option value="createdAt">Date added</option>
          <option value="title">Title</option>
          <option value="year">Publication year</option>
          <option value="rating">Rating</option>
        </select>
      </label>
      <label>Sort order
        <select value={filters.order} onChange={change('order')}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>
    </div>
  );
}

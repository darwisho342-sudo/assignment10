export default function StatsPanel({ stats }) {
  return (
    <section>
      <h2>Statistics</h2>
      {!stats ? <p>Loading statistics…</p> : <>
        <p>{stats.total} total · {stats.read} read · {stats.unread} unread</p>
        <p>Average rating {stats.averageRating ?? '—'}</p>
        <ul>{Object.entries(stats.byGenre).map(([genre, count]) => <li key={genre}>{genre}: {count}</li>)}</ul>
      </>}
    </section>
  );
}

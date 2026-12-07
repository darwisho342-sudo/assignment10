export default function ErrorMessage({ error }) {
  if (!error) return null;
  return (
    <div className="error" role="alert">
      {error.message}
      {error.details?.length > 0 && (
        <ul>{error.details.map((detail, index) => <li key={index}>{detail}</li>)}</ul>
      )}
    </div>
  );
}

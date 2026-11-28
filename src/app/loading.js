export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat data">
      <div className="skeleton" style={{ height: 44, width: 280, marginBottom: 20 }} />
      <div className="stats">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton" style={{ height: 96 }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 320, marginTop: 20 }} />
    </div>
  );
}

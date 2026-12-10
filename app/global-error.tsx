"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          minHeight: "100vh",
          margin: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 24px",
        }}
      >
        <h1 style={{ fontSize: 20 }}>Terjadi kendala</h1>
        <p style={{ maxWidth: 360, color: "#4b5563", fontSize: 14 }}>
          Aplikasi gagal dimuat. Coba lagi atau muat ulang halaman.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
          <button onClick={() => retry()} style={{ padding: "10px 20px" }}>
            Coba lagi
          </button>
          <button onClick={() => window.location.reload()} style={{ padding: "10px 20px" }}>
            Muat ulang halaman
          </button>
        </div>
        {error.digest && <p style={{ marginTop: 24, fontSize: 12, color: "#9ca3af" }}>Kode: {error.digest}</p>}
      </body>
    </html>
  );
}

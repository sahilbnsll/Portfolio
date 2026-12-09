"use client";

/** Last resort when the root layout itself fails: no fonts, no theme, plain inline styles. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#f6f3ec", color: "#15171a", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 520, padding: 24 }}>
          <p style={{ fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: "#525458" }}>Something broke</p>
          <h1 style={{ fontSize: 36, lineHeight: 1.1, margin: "12px 0 16px" }}>The site failed to load.</h1>
          <p style={{ color: "#525458", lineHeight: 1.6 }}>Please try again in a moment.</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 20, padding: "12px 20px", border: 0, borderRadius: 999, background: "#15171a", color: "#f6f3ec", fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

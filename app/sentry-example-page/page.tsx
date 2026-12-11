"use client";

// Einnota prufusíða til að staðfesta að Sentry nái villum — má eyða
// hvenær sem er án afleiðinga.
export default function SentryExamplePage() {
  return (
    <main style={{ maxWidth: 480, margin: "80px auto", padding: "0 24px", fontFamily: "sans-serif" }}>
      <h1>Sentry prufusíða</h1>
      <p>Þessi síða er bara til að staðfesta að villuskráning virki — má eyða síðar.</p>
      <button
        type="button"
        onClick={() => {
          throw new Error("Sentry prufuvilla — vafri (má hunsa í Sentry)");
        }}
        style={{ padding: "10px 20px", marginTop: 16 }}
      >
        Framkalla villu í vafra
      </button>
      <p style={{ marginTop: 24 }}>
        Netþjónsvilla: farðu beint á <code>/api/sentry-example-api</code>.
      </p>
    </main>
  );
}

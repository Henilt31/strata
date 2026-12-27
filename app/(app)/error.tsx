'use client';
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="p-8 max-w-xl space-y-4">
      <h1>This page could not load</h1>
      <p className="text-muted">{error.message}</p>
      <p>Your ledger has not been changed.</p>
      <button className="btn btn-main" onClick={reset}>Try again</button>
    </div>
  );
}

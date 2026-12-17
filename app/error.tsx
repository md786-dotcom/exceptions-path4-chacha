'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="notice">
      <h1>We can’t load this right now</h1>
      <p>Check your connection, then try again.</p>
      <button type="button" onClick={reset}>Try again</button>
    </div>
  );
}

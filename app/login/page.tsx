'use client';
import { useState } from 'react';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <main className="min-h-dvh grid place-items-center p-6">
      <form className="sheet p-6 w-full max-w-sm space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
          const res = await fetch('/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ passphrase: new FormData(e.currentTarget).get('passphrase') }) });
          if (res.ok) { location.href = '/'; return; }
          setError((await res.json()).error);
        } catch { setError('Strata is not responding.'); }
        setBusy(false);
      }}>
        <h1>Strata</h1>
        <label><span className="lbl">Passphrase</span><input className="field" name="passphrase" type="password" autoComplete="current-password" required autoFocus /></label>
        {error && <p role="alert" className="text-flag">{error}</p>}
        <button className="btn btn-main w-full" disabled={busy}>Sign in</button>
      </form>
    </main>
  );
}

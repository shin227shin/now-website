import { useEffect, useRef, useState } from 'react';
import type { Content } from '../../types/content';
import { api } from '../../lib/api';
import { when } from './adminLib';

interface Version {
  key: string;
  savedAt: string;
}

// The "Older versions" dialog: lists the last saved versions and loads one into the editor.
// Nothing changes on the site until the admin presses Save & publish.
export function HistoryDialog({
  token,
  onClose,
  onLoad,
  toast,
  onAuthError,
}: {
  token: string;
  onClose: () => void;
  onLoad: (c: Content) => void;
  toast: (msg: string, bad?: boolean) => void;
  onAuthError: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<{ loading: boolean; versions?: Version[]; error?: string }>({ loading: true });

  useEffect(() => {
    ref.current?.showModal();
    let cancelled = false;
    (async () => {
      try {
        const { versions } = await api('/api/history', {}, token);
        if (!cancelled) setState({ loading: false, versions });
      } catch (e) {
        if (!cancelled) setState({ loading: false, error: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function load(key: string) {
    try {
      const c = await api('/api/history?key=' + encodeURIComponent(key), {}, token);
      onLoad(c);
      ref.current?.close();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'login') onAuthError();
      else toast(msg, true);
    }
  }

  return (
    <dialog ref={ref} onClose={onClose}>
      <h2>Older versions</h2>
      <p className="hint">
        A copy is kept each time you save (last 10). Loading one puts it in the editor. Nothing changes on the site
        until you press <b>Save &amp; publish</b>.
      </p>
      <ul>
        {state.loading && <li>Loading…</li>}
        {state.error && <li>{state.error}</li>}
        {state.versions &&
          (state.versions.length ? (
            state.versions.map((v) => (
              <li key={v.key}>
                <span>
                  Version replaced on <b>{when(v.savedAt)}</b>
                </span>
                <button onClick={() => load(v.key)}>Load</button>
              </li>
            ))
          ) : (
            <li>No older versions yet. One is kept each time you save.</li>
          ))}
      </ul>
      <form method="dialog">
        <button>Close</button>
      </form>
    </dialog>
  );
}

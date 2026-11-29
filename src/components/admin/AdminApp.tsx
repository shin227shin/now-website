import { useCallback, useEffect, useRef, useState } from 'react';
import './admin.css';
import type { Content } from '../../types/content';
import { TOKEN_KEY, api, fetchDefaultContent, tokenAlive } from '../../lib/api';
import {
  clone,
  contentForSave,
  defaultPastSlides,
  previewContent,
  problems,
  when,
  type Update,
} from './adminLib';
import { LoginForm } from './LoginForm';
import { PreviewPane } from './PreviewPane';
import { HistoryDialog } from './HistoryDialog';
import { HeaderSection } from './HeaderSection';
import { CountriesSection } from './CountriesSection';
import { ActivitiesSection } from './ActivitiesSection';
import { ScheduleSection } from './ScheduleSection';
import { QuotesSection } from './QuotesSection';
import { SlidesSection } from './SlidesSection';
import { JoinSection } from './JoinSection';

function Toast({ msg, bad, show }: { msg: string; bad: boolean; show: boolean }) {
  return <div className={`toast${show ? ' show' : ''}${bad ? ' bad' : ''}`}>{msg}</div>;
}

export default function AdminApp() {
  const [token, setToken] = useState(() => {
    const t = localStorage.getItem(TOKEN_KEY) || '';
    return tokenAlive(t) ? t : '';
  });
  const [loginMsg, setLoginMsg] = useState('');
  const [content, setContent] = useState<Content | null>(null);
  const [savedText, setSavedText] = useState('');
  const [preview, setPreview] = useState<Content | null>(null);
  const [toastState, setToastState] = useState({ msg: '', bad: false, show: false });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const lastSection = useRef('');

  const dirty = content ? JSON.stringify(contentForSave(content)) !== savedText : false;

  // Don't index the admin route.
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex';
    document.head.appendChild(m);
    return () => {
      m.remove();
    };
  }, []);

  const toast = useCallback((msg: string, bad = false) => {
    setToastState({ msg, bad, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastState((s) => ({ ...s, show: false })), bad ? 5000 : 2500);
  }, []);

  const logout = useCallback((msg: string) => {
    setToken('');
    localStorage.removeItem(TOKEN_KEY);
    setContent(null);
    setPreview(null);
    setLoginMsg(msg);
  }, []);

  const onAuthError = useCallback(() => logout('Your login has expired. Please log in again.'), [logout]);

  const update: Update = useCallback((fn) => {
    setContent((prev) => {
      if (!prev) return prev;
      const draft = clone(prev);
      fn(draft);
      return draft;
    });
  }, []);

  const applyContent = useCallback((c: Content, markSaved: boolean) => {
    c.pastSlides ??= defaultPastSlides();
    setContent(c);
    if (markSaved) setSavedText(JSON.stringify(contentForSave(c)));
  }, []);

  // Load the saved content (default fallback) when logged in; add missing region notes from the default.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      let c: Content;
      try {
        const saved = await api('/api/content', {}, token);
        c = saved || (await fetchDefaultContent());
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg === 'login') {
          onAuthError();
          return;
        }
        toast('Could not read saved content, showing the default. (' + msg + ')', true);
        c = await fetchDefaultContent();
      }
      if (cancelled) return;
      applyContent(c, true);

      if ((c.regions || []).some((r) => !r.note)) {
        const d = await fetchDefaultContent().catch(() => null);
        const add = (c.regions || []).filter((r) => !r.note && d?.regions?.find((x) => x.id === r.id)?.note);
        if (add.length && d) {
          setContent((prev) => {
            if (!prev) return prev;
            const draft = clone(prev);
            (draft.regions || []).forEach((r) => {
              if (!r.note) {
                const dn = d.regions?.find((x) => x.id === r.id)?.note;
                if (dn) r.note = clone(dn);
              }
            });
            return draft;
          });
          toast('Added the region notes from the default. Press “Save & publish” to keep them.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, applyContent, onAuthError, toast]);

  // Debounced live preview (120 ms after the last edit), with invalid time zones filtered out.
  useEffect(() => {
    if (!content) return;
    const id = setTimeout(() => setPreview(previewContent(content)), 120);
    return () => clearTimeout(id);
  }, [content]);

  async function doSave() {
    if (!content) return;
    const errs = problems(content);
    if (errs.length) return toast(errs.join(' '), true);
    setSaving(true);
    try {
      const c = contentForSave(content);
      const r = await api('/api/content', { method: 'PUT', body: JSON.stringify(c) }, token);
      setContent((prev) => (prev ? { ...prev, updatedAt: r.updatedAt } : prev));
      setSavedText(JSON.stringify(c));
      toast('Saved. The public page is updated.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg === 'login') onAuthError();
      else toast('Could not save: ' + msg, true);
    } finally {
      setSaving(false);
    }
  }

  // Keep Ctrl/Cmd+S and beforeunload wired to the latest state without re-binding listeners.
  const saveRef = useRef(doSave);
  saveRef.current = doSave;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const contentRef = useRef(content);
  contentRef.current = content;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && contentRef.current) {
        e.preventDefault();
        if (dirtyRef.current) saveRef.current();
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (contentRef.current && dirtyRef.current) e.preventDefault();
    };
    addEventListener('keydown', onKey);
    addEventListener('beforeunload', onBeforeUnload);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  async function startFromDefault() {
    if (!confirm('Load the original default content into the editor? Nothing changes on the site until you save.')) return;
    try {
      const c = await fetchDefaultContent();
      c.updatedAt = content?.updatedAt;
      applyContent(c, false);
      toast('Default content loaded. Press “Save & publish” to use it.');
    } catch {
      toast('Could not load the default content.', true);
    }
  }

  function downloadBackup() {
    if (!content) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(contentForSave(content), null, 2)], { type: 'application/json' }));
    a.download = `cce-content-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function loadVersion(c: Content) {
    c.updatedAt = content?.updatedAt;
    applyContent(c, false);
    toast('Older version loaded. Press “Save & publish” to use it.');
  }

  function handleLogout() {
    if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return;
    logout('');
  }

  function onEditorFocus(e: React.FocusEvent<HTMLDivElement>) {
    const sec = (e.target as HTMLElement).closest<HTMLElement>('[data-scroll]');
    if (!sec) return;
    const id = sec.dataset.scroll!;
    if (id === lastSection.current) return;
    lastSection.current = id;
    previewRef.current?.querySelector('#' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function onLogin(t: string) {
    localStorage.setItem(TOKEN_KEY, t);
    setLoginMsg('');
    setToken(t);
  }

  if (!token) return <LoginForm message={loginMsg} onLogin={onLogin} />;

  if (!content)
    return (
      <div className="app">
        <header className="bar">
          <div className="logo">
            CLAUDE CODE <em>on Earth</em> <span>Admin</span>
          </div>
          <div className="status">Loading…</div>
        </header>
      </div>
    );

  const statusText = dirty
    ? 'Unsaved changes'
    : content.updatedAt
      ? 'Published · last saved ' + when(content.updatedAt)
      : 'Showing the default content (not saved yet)';

  return (
    <div className="app">
      <header className="bar">
        <div className="logo">
          CLAUDE CODE <em>on Earth</em> <span>Admin</span>
        </div>
        <div className={`status${dirty ? ' dirty' : ''}`}>{statusText}</div>
        <div className="actions">
          <button onClick={() => setHistoryOpen(true)} title="See and load older saved versions">
            History
          </button>
          <button onClick={startFromDefault} title="Load the original content into the editor">
            Start from default
          </button>
          <button onClick={downloadBackup} title="Download the content as a JSON file">
            Download backup
          </button>
          <a className="btn" href="/" target="_blank" rel="noopener">
            View site ↗
          </a>
          <button onClick={handleLogout}>Log out</button>
          <button className="primary" onClick={doSave} disabled={!dirty || saving}>
            Save &amp; publish
          </button>
        </div>
      </header>

      <main className="split">
        <div className="editor" onFocus={onEditorFocus}>
          <HeaderSection content={content} update={update} />
          <CountriesSection content={content} update={update} />
          <ActivitiesSection content={content} update={update} />
          <ScheduleSection content={content} update={update} />
          <QuotesSection content={content} update={update} />
          <SlidesSection content={content} update={update} token={token} toast={toast} onAuthError={onAuthError} />
          <JoinSection content={content} update={update} toast={toast} />
        </div>
        {preview && <PreviewPane content={preview} previewRef={previewRef} />}
      </main>

      {historyOpen && (
        <HistoryDialog
          token={token}
          onClose={() => setHistoryOpen(false)}
          onLoad={loadVersion}
          toast={toast}
          onAuthError={onAuthError}
        />
      )}
      <Toast {...toastState} />
    </div>
  );
}

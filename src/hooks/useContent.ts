import { useEffect, useState } from 'react';
import type { Content } from '../types/content';
import { fetchDefaultContent, fetchSavedContent } from '../lib/api';

// Loads the saved content from /api/content, falling back to the bundled default JSON when
// nothing is saved yet (or the API is unreachable, e.g. offline / local preview). Mirrors the
// original index.html loader, including its coral error banner on total failure.
export function useContent(): { content: Content | null; error: string | null } {
  const [content, setContent] = useState<Content | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let c: Content | null = null;
        try {
          c = await fetchSavedContent();
          if (!c) throw new Error('nothing saved yet');
        } catch {
          c = await fetchDefaultContent();
        }
        if (!cancelled) setContent(c);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { content, error };
}

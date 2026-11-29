// Thin wrappers around the /api/* Netlify Functions. The API shape is a fixed contract and
// must not change during the migration: GET/PUT /api/content, GET /api/history, POST /api/login,
// GET/PUT /api/slides/<name>. The admin token lives in localStorage under 'cce-token' and is
// sent as "Authorization: Bearer <token>".

import type { Content } from '../types/content';

export const TOKEN_KEY = 'cce-token';
export const DEFAULT_URL = '/data/default-content.json';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// ---------- Public content ----------
// The saved content (null when nothing is saved yet -> caller falls back to the default JSON).
export async function fetchSavedContent(): Promise<Content | null> {
  const r = await fetch('/api/content', { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export async function fetchDefaultContent(): Promise<Content> {
  const r = await fetch(DEFAULT_URL, { cache: 'no-store' });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

// ---------- Admin (authenticated) ----------
// Throws ApiError; a 401 (other than on login) means the token is gone/expired — callers log out.
export async function api(
  path: string,
  opts: RequestInit & { headers?: Record<string, string> } = {},
  token = '',
): Promise<any> {
  const r = await fetch(path, {
    ...opts,
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + token,
      ...opts.headers,
    },
  });
  const body = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/api/login') throw new ApiError('login', 401);
  if (!r.ok) throw new ApiError(body.error || `Error ${r.status}`, r.status);
  return body;
}

// True while the base64url-encoded token still has at least a minute of life left.
export function tokenAlive(t: string): boolean {
  try {
    const payload = JSON.parse(atob(t.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp > Date.now() + 60000;
  } catch {
    return false;
  }
}

// Helpers for the admin editor: validation, the time-zone suggestion list, factories for new list
// items, time-zone / preview filtering, and the slide (PDF.js) + photo upload pipelines. Ported
// from the original assets/admin.js, now typed and sharing src/lib/content.ts with the public page.

import type {
  Activity,
  Content,
  Country,
  Quote,
  Region,
  ScheduleItem,
  TimeZone,
} from '../../types/content';
import { PAST_DEFAULT } from '../../lib/content';
import { api } from '../../lib/api';

export const DEFAULT_PHOTO = 'assets/img/contact.jpg';

// A typed, immutable update: the section mutates a draft clone, which becomes the next content.
export type Update = (fn: (c: Content) => void) => void;

export const ZONES = [
  'Asia/Tokyo', 'Europe/Berlin', 'Europe/London', 'Europe/Lisbon', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Manila',
  'Australia/Sydney', 'Australia/Perth', 'Pacific/Auckland', 'Asia/Dubai', 'Africa/Johannesburg', 'Africa/Lagos',
  'Africa/Nairobi', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Sao_Paulo', 'UTC',
];

export const MARKUP_HINT =
  'Use <code>**bold**</code> and <code>*coral text*</code>. Press Enter for a new line.';

export const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export function validZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return !!tz;
  } catch {
    return false;
  }
}

export function when(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

// The content as it is saved / compared (without the server-managed updatedAt).
export function contentForSave(c: Content): Content {
  const x = clone(c);
  delete x.updatedAt;
  return x;
}

// Checks the overall shape before saving, matching the public page's expectations.
export function problems(c: Content): string[] {
  const out: string[] = [];
  [c.timeZones, ...(c.regions || []).map((r) => r.timeZones || [])]
    .flat()
    .forEach((z) => {
      if (!validZone(z.tz)) out.push(`Time zone "${z.tz}" is not valid.`);
    });
  c.countries.forEach((x) => {
    if (!x.name?.trim()) out.push('A country has no name.');
  });
  // No date and no time = "Date TBD"; only one of the two is a mistake.
  c.schedule.forEach((s) => {
    if (!s.date !== !s.startJST)
      out.push(`"${s.label}" needs both a date and a start time (or neither, for “Date TBD”).`);
  });
  return out;
}

// The content handed to the live preview: drop invalid time zones so it never throws.
export function previewContent(c: Content): Content {
  const x = contentForSave(c);
  x.timeZones = x.timeZones.filter((z) => validZone(z.tz));
  (x.regions || []).forEach((r) => {
    if (r.timeZones) r.timeZones = r.timeZones.filter((z) => validZone(z.tz));
  });
  return x;
}

// Factories for a freshly added list item (used by the "+ Add …" buttons).
export const NEW = {
  countries: (): Country => ({ name: '', count: 1 }),
  quotes: (): Quote => ({ text: '', name: '', country: '' }),
  activities: (): Activity => ({ id: 'activity-' + Date.now(), icon: 'terminal', title: 'New activity', sub: '', body: '' }),
  schedule: (): ScheduleItem => ({
    id: 'session-' + Date.now(),
    label: 'NEW SESSION',
    date: new Date(Date.now() + 9 * 3600000 + 7 * 86400000).toISOString().slice(0, 10),
    startJST: '20:00',
    durationMin: 45,
    repeatEveryDays: null,
  }),
  timeZones: (): TimeZone => ({ tz: 'Europe/London', label: 'auto' }),
  regions: (): Region => ({ id: 'region-' + Date.now(), label: 'New region' }),
};

export const defaultPastSlides = () => clone(PAST_DEFAULT);

// Move arr[i] one step up (-1) or down (+1), in place.
export function moveItem<T>(arr: T[], i: number, dir: -1 | 1): void {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
}

// ---------- Slide upload (PDF.js, loaded from cdnjs on demand) ----------
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfPromise: Promise<any> | null = null;
export function loadPdfJs(): Promise<any> {
  return (pdfPromise ??= new Promise((ok, no) => {
    const sc = document.createElement('script');
    sc.src = PDFJS + 'pdf.min.js';
    sc.onload = () => {
      (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
      ok((window as any).pdfjsLib);
    };
    sc.onerror = () => {
      pdfPromise = null;
      no(new Error('Could not load the PDF reader. Check your connection.'));
    };
    document.head.appendChild(sc);
  }));
}

async function putSlide(name: string, blob: Blob, token: string): Promise<string> {
  const r = await api(
    '/api/slides/' + name,
    { method: 'PUT', body: blob, headers: { 'content-type': 'application/octet-stream' } },
    token,
  );
  return r.url;
}

// The first page of the PDF becomes a thumbnail; the PDF and the thumbnail are both stored on the site.
export async function uploadSlide(file: File, token: string): Promise<{ id: string; pdf: string; thumb: string }> {
  if (file.size > 5 * 1024 * 1024) throw new Error('The PDF is too big (max 5 MB).');
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await pdf.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: 960 / base.width });
  const cv = document.createElement('canvas');
  cv.width = vp.width;
  cv.height = vp.height;
  await page.render({ canvasContext: cv.getContext('2d')!, viewport: vp }).promise;
  const thumb: Blob = await new Promise((ok) => cv.toBlob((b) => ok(b!), 'image/jpeg', 0.85));
  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  return { id, pdf: await putSlide(id + '.pdf', file, token), thumb: await putSlide(id + '.jpg', thumb, token) };
}

// Photo upload: crop to a square, shrink to 400 px, return a JPEG data URL stored inside the content.
export function cropPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = Math.min(img.width, img.height);
      const cv = document.createElement('canvas');
      cv.width = cv.height = 400;
      cv.getContext('2d')!.drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 400, 400);
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = URL.createObjectURL(file);
  });
}

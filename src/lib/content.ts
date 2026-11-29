// Pure, DOM-free helpers ported from the original assets/render.js.
// The old file built HTML strings; here the same logic returns typed data that the
// public-page React components (and the admin editor) render as JSX. The single source
// of truth for both pages, so the live preview and the real page always agree.

import type {
  Content,
  Activity,
  Region,
  ScheduleItem,
  TimeZone,
} from '../types/content';

// ---------- Icons ----------
// Inner SVG for each activity icon (drawn inside a <svg viewBox="0 0 24 24">).
export const ICONS: Record<string, string> = {
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  swap: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
};
export const SPARKLE =
  '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 6.3L21 10l-6.8 1.7L12 18l-2.2-6.3L3 10l6.8-1.7z"/></svg>';

// ---------- Text ----------
export function esc(s: unknown): string {
  return String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!),
  );
}

// Tiny markup: **text** = strong, *text* = coral highlight, new line = line break.
// Returns an HTML string (consumed by <Md>). esc() is applied first, so it stays safe.
export function md(s: unknown, hlTag = 'span class="hl"'): string {
  const close = hlTag.split(' ')[0];
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, `<${hlTag}>$1</${close}>`)
    .replace(/\n/g, '<br>');
}

export function totals(c: Content): { members: number; countries: number } {
  const members = c.countries.reduce((n, x) => n + (Number(x.count) || 0), 0);
  return {
    members: c.stats?.membersOverride ?? members,
    countries: c.stats?.countriesOverride ?? c.countries.length,
  };
}

export const titleCase = (s: string): string =>
  s.toLowerCase().replace(/(^|[\s&])\S/g, (m) => m.toUpperCase());

// ---------- Time zones ----------
export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'],
    v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function tzOffsetHours(date: Date, tz: string): number {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' })
    .formatToParts(date)
    .find((x) => x.type === 'timeZoneName')!.value; // "GMT+2"
  const m = p.match(/GMT([+-]\d+)(?::(\d+))?/);
  return m ? Number(m[1]) + Math.sign(Number(m[1])) * (Number(m[2] || 0) / 60) : 0;
}

export function tzLabel(date: Date, zone: TimeZone): string {
  if (zone.label && zone.label !== 'auto') return zone.label;
  const off = tzOffsetHours(date, zone.tz);
  if (zone.tz.startsWith('Europe/') && (off === 1 || off === 2)) return off === 2 ? 'CEST' : 'CET';
  if (zone.tz === 'Australia/Sydney') return off === 11 ? 'AEDT' : 'AEST';
  if (zone.tz === 'Europe/London' || zone.tz === 'Europe/Lisbon') return off === 1 ? 'BST' : 'GMT';
  if (zone.tz.startsWith('America/')) {
    // EDT, PDT, ... (US-style names follow summer time too)
    const n = new Intl.DateTimeFormat('en-US', { timeZone: zone.tz, timeZoneName: 'short' })
      .formatToParts(date)
      .find((x) => x.type === 'timeZoneName')!.value;
    if (!n.startsWith('GMT')) return n;
  }
  return 'UTC' + (off >= 0 ? '+' : '') + off;
}

export function hm(date: Date, tz: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

// Next start time (Date) for a schedule item, rolling forward when it repeats. null when past/unset.
export function nextStart(item: ScheduleItem, now: Date = new Date()): Date | null {
  if (!item.date || !item.startJST) return null;
  let start = new Date(`${item.date}T${item.startJST}:00+09:00`);
  if (isNaN(start.getTime())) return null;
  const dur = (Number(item.durationMin) || 0) * 60000;
  const step = (Number(item.repeatEveryDays) || 0) * 86400000;
  if (step > 0) while (start.getTime() + dur < now.getTime()) start = new Date(start.getTime() + step);
  return start.getTime() + dur < now.getTime() ? null : start;
}

// The start used for an activity card: the next occurrence, or the raw (possibly past) date.
export function cardStart(item: ScheduleItem): Date | null {
  const s = nextStart(item);
  if (s) return s;
  if (!item.date || !item.startJST) return null;
  const d = new Date(`${item.date}T${item.startJST}:00+09:00`);
  return isNaN(d.getTime()) ? null : d;
}

// There are no region tabs: every session is shown to everyone. A schedule item's "region"
// only picks which time-zone list its times are shown in (a region with no zones uses the main ones).
export function zonesFor(c: Content, item?: ScheduleItem): TimeZone[] {
  const own = (c.regions || []).find((r) => r.id === item?.region)?.timeZones;
  return own?.length ? own : c.timeZones;
}

export interface TimeRow {
  label: string;
  time: string; // "20:00 – 20:45"
}
// Time rows for a session's zones, earliest clock time at the top (labels follow summer time).
export function timeRows(
  c: Content,
  start: Date,
  durationMin: number | undefined,
  item?: ScheduleItem,
): TimeRow[] {
  const end = new Date(start.getTime() + (Number(durationMin) || 0) * 60000);
  return zonesFor(c, item)
    .map((z) => ({ z, from: hm(start, z.tz) }))
    .sort((a, b) => a.from.localeCompare(b.from))
    .map(({ z, from }) => ({ label: tzLabel(start, z), time: `${from} – ${hm(end, z.tz)}` }));
}

// "8th November" on the calendar of the given zone (Japan by default; the page passes UTC).
export function dayLabel(start: Date, tz = 'Asia/Tokyo'): string {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'long' }).formatToParts(
    start,
  );
  return `${ordinal(Number(p.find((x) => x.type === 'day')!.value))} ${
    p.find((x) => x.type === 'month')!.value
  }`;
}

// Every session for the hero stats row: upcoming ones soonest first, then the ones with no date yet.
export function upcoming(c: Content, now: Date = new Date()): { item: ScheduleItem; start: Date | null }[] {
  return c.schedule
    .map((item) => ({ item, start: nextStart(item, now) }))
    .sort(
      (a, b) =>
        Number(!a.start) - Number(!b.start) ||
        (a.start && b.start ? a.start.getTime() - b.start.getTime() : 0),
    );
}

// Hover / tap bubble on a hero session: one city per region (Asia, Europe, Oceania, Americas).
export const HERO_ZONES: (TimeZone & { name: string; utc?: string })[] = [
  { tz: 'Asia/Tokyo', name: 'Asia', label: 'JST', utc: 'UTC+9' },
  { tz: 'Europe/Berlin', name: 'Europe' },
  { tz: 'Australia/Sydney', name: 'Oceania' },
  { tz: 'America/New_York', name: 'Americas' },
];

export interface HeroTipRow {
  name: string;
  zone: string;
  day: string;
  time: string;
}
export function heroTipRows(start: Date, durationMin: number | undefined): HeroTipRow[] {
  const end = new Date(start.getTime() + (Number(durationMin) || 0) * 60000);
  const day = (tz: string) =>
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).format(
      start,
    );
  return HERO_ZONES.map((z) => ({
    name: z.name,
    zone: tzLabel(start, z) + (z.utc ? `=${z.utc}` : ''),
    day: day(z.tz),
    time: `${hm(start, z.tz)} – ${hm(end, z.tz)}`,
  }));
}

// The note for a session with no date yet: one line = one bullet point.
export function tbdLines(item: ScheduleItem): string[] {
  return String(item.tbdText || 'Next date coming soon.')
    .split('\n')
    .filter((s) => s.trim());
}

// Fixed-time activities show their time in each zone, taken from a linked schedule item.
export function activityItem(a: Activity, c: Content): ScheduleItem | undefined {
  return c.schedule.find(
    (x) => (a.timesFrom && (x.id === a.timesFrom || x.activity === a.timesFrom)) || (x.region && x.activity === a.id),
  );
}

// ---------- Past slides ----------
export interface PastDefaultSlide {
  id: string;
  title: string;
  pdf: string;
  thumb: string;
  name?: string;
  country?: string;
  linkedin?: string;
}
// Content saved before "pastSlides" existed has none; show the two original slides then.
export const PAST_DEFAULT: PastDefaultSlide[] = [
  { id: 'mcp-qgis', title: 'MCP × QGIS', pdf: 'assets/slides/mcp-qgis.pdf', thumb: 'assets/slides/mcp-qgis.png' },
  {
    id: 'critic',
    title: 'Critic',
    pdf: 'assets/slides/critic.pdf',
    thumb: 'assets/slides/critic.png',
    name: 'shintaro',
    country: 'Japan',
    linkedin: 'https://www.linkedin.com/in/shintaro-yasuda-6738602a9/',
  },
];

// Only our own files (relative asset path or /api/slides/...) are linked, so a bad entry can't
// point somewhere else. Returns a root-absolute URL so it also resolves on non-root routes.
export const slideUrl = (u?: string): string => {
  const s = u || '';
  if (/^assets\//.test(s)) return '/' + s;
  if (/^\/api\/slides\//.test(s)) return s;
  return '';
};

// Used by regions that need a region note headed by a time zone when converting in the editor.
export function regionById(c: Content, id?: string): Region | undefined {
  return (c.regions || []).find((r) => r.id === id);
}

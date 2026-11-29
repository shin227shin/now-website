// The shape of the content JSON, shared by the public page, the admin editor and api.ts.
// Kept deliberately loose (many optional fields) so it is never stricter than the server's
// own validation (netlify/functions/content.mjs -> problems()). Older saved content and
// in-progress edits must always type-check.

export interface Header {
  label?: string;
  year?: string;
  titleLine1?: string;
  titleLine2?: string;
  tagline?: string;
  introTitle?: string;
}

export interface Stats {
  membersOverride?: number | null;
  countriesOverride?: number | null;
}

export interface Country {
  name: string;
  count?: number;
  /** Hand-set [lat, lon] for countries not on the built-in map. */
  pin?: [number, number];
}

export interface Quote {
  text?: string;
  name?: string;
  country?: string;
}

export interface Activity {
  id: string;
  icon?: string;
  title?: string;
  sub?: string;
  body?: string;
  steps?: string[];
  status?: string; // 'coming-soon' | undefined
  statusLabel?: string;
  meetup?: boolean;
  meetupText?: string;
  /** Link to a schedule item whose times are shown on the card. */
  timesFrom?: string;
}

export interface TimeZone {
  tz: string;
  /** 'auto' (or empty) picks the label from the date; otherwise shown verbatim. */
  label?: string;
}

export interface RegionNote {
  title?: string;
  items?: string[];
}

export interface Region {
  id: string;
  label?: string;
  heroLabel?: string;
  timeZones?: TimeZone[];
  note?: RegionNote;
}

export interface ScheduleItem {
  id: string;
  label?: string;
  region?: string;
  activity?: string;
  date?: string;      // "2026-11-30"
  startJST?: string;  // "19:00"
  durationMin?: number;
  repeatEveryDays?: number | null;
  cardSub?: string;
  tbdText?: string;
}

export interface Contact {
  label?: string;
  name?: string;
  location?: string;
  photo?: string;
  link?: string;
}

export interface Join {
  title?: string;
  subtitle?: string;
  recruiting?: string;
  needTitle?: string;
  requirements?: string[];
  contact?: Contact;
}

export interface PastSlide {
  id?: string;
  title?: string;
  pdf?: string;
  thumb?: string;
  name?: string;
  country?: string;
  linkedin?: string;
}

export interface Content {
  header: Header;
  stats?: Stats;
  countries: Country[];
  quotes: Quote[];
  activitiesTitle?: string;
  activities: Activity[];
  nextUpTitle?: string;
  regions?: Region[];
  timeZones: TimeZone[];
  schedule: ScheduleItem[];
  join: Join;
  pastSlides?: PastSlide[];
  updatedAt?: string;
}

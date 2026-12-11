// Admin dashboard: log in, edit every part of the content, see it live, save to Netlify.
// Uses esc / ICONS / nextStart / dayLabel / tzLabel / hm / totals from render.js and COUNTRIES / countryLatLon from countries.js.

const DEFAULT_URL = '/data/default-content.json';
const DEFAULT_PHOTO = 'assets/img/contact.jpg';
const VOICE_LEVELS = ['New Associate', 'Assistant', 'Associate', 'Analyst', 'Senior Analyst', 'Consultant', 'Specialist', 'Team Lead',
  'Associate Manager', 'Associate Principal', 'Manager', 'Principal', 'Senior Manager', 'Senior Principal',
  'Associate Director', 'Principal Director', 'Managing Director (MD)'];
// Drop-down choices; a level saved earlier that is not in the list stays selectable
const levelOptions = cur => [['', '— Select —'], ...(cur && !VOICE_LEVELS.includes(cur) ? [[cur, cur]] : []), ...VOICE_LEVELS.map(l => [l, l])];
const ZONES = ['Asia/Tokyo', 'Europe/Berlin', 'Europe/London', 'Europe/Lisbon', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Manila',
  'Australia/Sydney', 'Australia/Perth', 'Pacific/Auckland', 'Asia/Dubai', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi',
  'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Sao_Paulo', 'UTC'];

let token = localStorage.getItem('cce-token') || '';
let state = null;      // content being edited
let savedText = '';    // last saved / loaded version, to know if there are unsaved changes
let previewReady = false;
let lastSection = '';

const $ = id => document.getElementById(id);

// ---------- Small helpers ----------
function toast(msg, bad = false) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = 'toast' + (bad ? ' bad' : '')), bad ? 5000 : 2500);
}
function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => (o[k] ??= {}), obj);
  if (value === undefined) delete target[last]; else target[last] = value;
}
const clone = v => JSON.parse(JSON.stringify(v));
const content = () => { const c = clone(state); delete c.updatedAt; return c; };
const isDirty = () => JSON.stringify(content()) !== savedText;
function validZone(tz) {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return !!tz; } catch { return false; }
}
function tokenAlive(t) {
  try { return JSON.parse(atob(t.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).exp > Date.now() + 60000; } catch { return false; }
}
function when(iso) {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token, ...opts.headers } });
  const body = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/api/login') { logout('Your login has expired. Please log in again.'); throw new Error('login'); }
  if (!r.ok) throw Object.assign(new Error(body.error || `Error ${r.status}`), { status: r.status });
  return body;
}

// ---------- Login ----------
function showLogin(msg = '') {
  $('app').hidden = true;
  $('login').hidden = false;
  $('login-err').textContent = msg;
  $('password').focus();
}
function logout(msg) {
  token = '';
  localStorage.removeItem('cce-token');
  showLogin(msg);
}
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  $('login-err').textContent = '';
  try {
    const { token: t } = await api('/api/login', { method: 'POST', body: JSON.stringify({ password: $('password').value }) });
    token = t;
    localStorage.setItem('cce-token', t);
    $('password').value = '';
    start();
  } catch (err) {
    $('login-err').textContent = err.status === 404 ? 'The login service is not available here. Run "netlify dev" or use the deployed site.' : err.message;
  }
});

// ---------- Load / save ----------
async function loadContent() {
  try {
    const saved = await api('/api/content');
    if (saved) return saved;
  } catch (e) {
    if (e.message === 'login') throw e;
    toast('Could not read saved content, showing the default. (' + e.message + ')', true);
  }
  return fetch(DEFAULT_URL, { cache: 'no-store' }).then(r => r.json());
}
function setContent(c, markSaved) {
  c.news ??= [];
  // The two Learn & Build cards show a "recorded" note by default (see render.js); put it in the field so it can be edited
  (c.activities || []).forEach(a => { if (a.note === undefined && REC_NOTE_IDS.includes(a.id)) a.note = REC_NOTE; });
  c.voices ??= []; // older saved content has none
  c.pastSlides ??= clone(PAST_DEFAULT); // older saved content has none: start from the two original slides
  state = c;
  if (markSaved) savedText = JSON.stringify(content());
  renderEditor();
  changed();
}
async function start() {
  $('login').hidden = true;
  $('app').hidden = false;
  const c = await loadContent();
  setContent(c, true);
  // Content saved before region notes could be edited here has none; take them from the default (shows as unsaved)
  if ((c.regions || []).some(r => !r.note)) {
    const d = await fetch(DEFAULT_URL, { cache: 'no-store' }).then(r => r.json()).catch(() => null);
    const add = (c.regions || []).filter(r => !r.note && d?.regions?.find(x => x.id === r.id)?.note);
    add.forEach(r => { r.note = clone(d.regions.find(x => x.id === r.id).note); });
    if (add.length) { renderEditor(); changed(); toast('Added the region notes from the default. Press “Save & publish” to keep them.'); }
  }
  status();
}

function problems() {
  const out = [];
  [state.timeZones, ...(state.regions || []).map(r => r.timeZones || [])].flat()
    .forEach(z => { if (!validZone(z.tz)) out.push(`Time zone "${z.tz}" is not valid.`); });
  state.countries.forEach(x => { if (!x.name?.trim()) out.push('A country has no name.'); });
  // No date and no time = "Date TBD"; only one of the two is a mistake
  state.schedule.forEach(s => { if (!s.date !== !s.startJST) out.push(`"${s.label}" needs both a date and a start time (or neither, for “Date TBD”).`); });
  return out;
}
async function save() {
  const errs = problems();
  if (errs.length) return toast(errs.join(' '), true);
  $('btn-save').disabled = true;
  try {
    const c = content();
    const r = await api('/api/content', { method: 'PUT', body: JSON.stringify(c) });
    state.updatedAt = r.updatedAt;
    savedText = JSON.stringify(c);
    toast('Saved. The public page is updated.');
  } catch (e) {
    if (e.message !== 'login') toast('Could not save: ' + e.message, true);
  }
  status();
}
function status() {
  const s = $('status');
  const dirty = isDirty();
  s.className = 'status' + (dirty ? ' dirty' : '');
  s.textContent = dirty ? 'Unsaved changes' : (state.updatedAt ? 'Published · last saved ' + when(state.updatedAt) : 'Showing the default content (not saved yet)');
  $('btn-save').disabled = !dirty;
}

// ---------- Preview ----------
function previewContent() {
  const c = content();
  c.timeZones = c.timeZones.filter(z => validZone(z.tz));
  (c.regions || []).forEach(r => { if (r.timeZones) r.timeZones = r.timeZones.filter(z => validZone(z.tz)); });
  return c;
}
function sendPreview() {
  if (!previewReady || !state) return;
  try { $('pv').contentWindow.postMessage({ type: 'cce-preview', content: previewContent() }, location.origin); } catch { }
}
addEventListener('message', e => {
  if (e.origin === location.origin && e.data?.type === 'cce-preview-ready') { previewReady = true; sendPreview(); }
});
let deviceW = 1280;
function fitPreview() {
  const f = $('frame'), pv = $('pv');
  if (!f.clientWidth) return;
  const scale = Math.min(1, f.clientWidth / deviceW);
  pv.style.width = deviceW + 'px';
  pv.style.height = f.clientHeight / scale + 'px';
  pv.style.transform = `scale(${scale})`;
  pv.style.left = Math.max(0, (f.clientWidth - deviceW * scale) / 2) + 'px';
}
$('device').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  deviceW = Number(b.dataset.w);
  $('device').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  fitPreview();
});
addEventListener('resize', fitPreview);

let pvTimer;
function changed() {
  clearTimeout(pvTimer);
  pvTimer = setTimeout(sendPreview, 120);
  renderLive();
  status();
}

// ---------- Form building blocks (each input knows its path in the content) ----------
const attr = (path, kind) => `data-path="${path}" data-kind="${kind}"`;
function text(label, path, o = {}) {
  return `<label class="f"><span>${label}</span><input type="${o.type || 'text'}" ${attr(path, 'text')} value="${esc(getPath(state, path) ?? '')}" placeholder="${esc(o.ph || '')}"${o.list ? ` list="${o.list}"` : ''}>${o.hint ? `<div class="hint">${o.hint}</div>` : ''}</label>`;
}
function area(label, path, o = {}) {
  return `<label class="f"><span>${label}</span><textarea rows="${o.rows || 3}" ${attr(path, 'text')} placeholder="${esc(o.ph || '')}">${esc(getPath(state, path) ?? '')}</textarea>${o.hint ? `<div class="hint">${o.hint}</div>` : ''}</label>`;
}
function lines(label, path, o = {}) {
  return `<label class="f"><span>${label}</span><textarea rows="${o.rows || 3}" ${attr(path, 'lines')}>${esc((getPath(state, path) || []).join('\n'))}</textarea><div class="hint">${o.hint || 'One per line.'}</div></label>`;
}
function num(label, path, o = {}) {
  const v = getPath(state, path);
  return `<label class="f"><span>${label}</span><input type="number" min="${o.min ?? 0}" ${attr(path, o.nullable ? 'numOrNull' : 'num')} value="${v ?? ''}" placeholder="${esc(o.ph || '')}">${o.hint ? `<div class="hint">${o.hint}</div>` : ''}</label>`;
}
function check(label, path) {
  return `<label class="check"><input type="checkbox" ${attr(path, 'bool')}${getPath(state, path) ? ' checked' : ''}>${label}</label>`;
}
function select(label, path, options, o = {}) {
  const v = getPath(state, path) ?? '';
  return `<label class="f"><span>${label}</span><select ${attr(path, 'text')}>${options.map(([val, lab]) => `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(lab)}</option>`).join('')}</select>${o.hint ? `<div class="hint">${o.hint}</div>` : ''}</label>`;
}
const btn = (act, list, i, label, cls = 'icon', title = '') => `<button type="button" class="${cls}" data-act="${act}" data-list="${list}" data-i="${i}" title="${title}">${label}</button>`;
function itemHead(title, list, i, n) {
  return `<div class="item-h"><b>${esc(title || 'Untitled')}</b>${btn('up', list, i, '↑', 'icon', 'Move up')}${btn('down', list, i, '↓', 'icon', 'Move down')}${btn('remove', list, i, '✕', 'icon danger', 'Remove')}</div>`;
}
const section = (id, scrollTo, title, body, note = '') =>
  `<details class="sec" open data-scroll="${scrollTo}" id="sec-${id}"><summary>${title}${note ? `<small data-live="${note}"></small>` : ''}</summary><div class="sec-body">${body}</div></details>`;
const MARKUP_HINT = 'Use <code>**bold**</code> and <code>*coral text*</code>. Press Enter for a new line.';

// ---------- Sections ----------
function headerSection() {
  return section('header', 'top', 'Header', `
    ${text('Small label above the title', 'header.label')}
    <div class="row">${text('Title, first part', 'header.titleLine1')}${text('Title, second part (italic)', 'header.titleLine2')}</div>
    ${text('Year (top right and footer)', 'header.year')}
    <div class="sub-h">Community intro</div>
    ${text('Heading', 'header.introTitle')}
    ${area('Text under the heading', 'header.tagline', { hint: MARKUP_HINT })}`);
}

function newsSection() {
  const items = state.news.map((n, i) => `<div class="item">${itemHead((n.text || 'New item').split('\n')[0].slice(0, 40), 'news', i)}
    <div class="row">${text('Date (optional)', `news.${i}.date`, { type: 'date', hint: 'Leave empty to show no date.' })}${text('Link (optional)', `news.${i}.link`, { ph: 'https://…', hint: 'Starts with https://. Leave empty for no link.' })}</div>
    ${area('Text', `news.${i}.text`, { rows: 2, hint: 'One or two short lines. ' + MARKUP_HINT })}</div>`).join('');
  return section('news', 'top', 'Latest Info (top of the page)', `${items}
    <button type="button" class="add" data-act="add" data-list="news">+ Add news</button>
    <div class="hint">Shown in a small “Latest Info” box at the right edge of the top screen (under the globe on narrow screens), in the order listed here (put the newest first). Only the first three are shown. With no items, the box is hidden.</div>`);
}

function countriesSection() {
  const rows = state.countries.map((x, i) => {
    const known = !!COUNTRIES[x.name];
    const pin = Array.isArray(x.pin) ? x.pin.join(', ') : '';
    return `<div class="ctry">
      <input ${attr(`countries.${i}.name`, 'text')} value="${esc(x.name)}" list="country-names" placeholder="Country name">
      <div class="count">${btn('dec', 'countries', i, '−', '')}<input type="number" min="1" ${attr(`countries.${i}.count`, 'num')} value="${Number(x.count) || 0}">${btn('inc', 'countries', i, '+', '')}</div>
      ${btn('remove', 'countries', i, '✕', 'icon danger', 'Remove country')}
      ${(known || !x.name) && !pin ? '' : `<div class="ctry-extra">${known ? '' : '<span class="warn">Not on the built-in map list.</span>'} Globe position lat, lon:
        <input ${attr(`countries.${i}.pin`, 'pair')} value="${esc(pin)}" placeholder="e.g. 35.7, 139.7"> <span>(degrees; south and west are minus)</span></div>`}
    </div>`;
  }).join('');
  return section('countries', 'top', 'Members &amp; countries', `
    <div class="totals" data-live="totals"></div>
    <div>${rows}</div>
    <button type="button" class="add" data-act="add" data-list="countries">+ Add country</button>
    <datalist id="country-names">${Object.keys(COUNTRIES).sort().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="hint">The totals, the globe pins and the country chips all follow this list. Pins are placed automatically for countries on the built-in list.</div>
    <div class="sub-h">Override the totals (optional)</div>
    <div class="row">${num('Members shown', 'stats.membersOverride', { nullable: true, ph: 'auto' })}${num('Countries shown', 'stats.countriesOverride', { nullable: true, ph: 'auto' })}</div>
    <div class="hint">Leave empty to count automatically.</div>`, 'countries-note');
}

function voicesSection() {
  const items = state.voices.map((v, i) => `<div class="item">${itemHead(v.name || 'Member', 'voices', i)}
    <div class="slide-row"><div class="photo">${v.photo ? `<img src="${esc(/^(data:|https?:|\/)/.test(v.photo) ? v.photo : '/' + v.photo)}" alt="">` : '<div class="voice-ph">No photo</div>'}</div>
      <div class="slide-f"><div class="btns">
        <label class="btn">${v.photo ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/*" data-voice-photo="${i}" hidden></label>
        ${v.photo ? btn('voice-photo-none', 'voices', i, 'No photo', 'danger') : ''}</div></div></div>
    <div class="row">${text('Name', `voices.${i}.name`)}${select('Management level', `voices.${i}.level`, levelOptions(v.level))}</div>
    ${text('Country', `voices.${i}.country`, { list: 'country-names' })}
    ${area('Comment', `voices.${i}.comment`, { rows: 3 })}
    ${text('LinkedIn URL', `voices.${i}.linkedin`, { ph: 'https://www.linkedin.com/in/…', hint: 'Must start with https://' })}</div>`).join('');
  return section('voices', 'voices', 'Voices from members', `${items}
    <button type="button" class="add" data-act="add" data-list="voices">+ Add member</button>
    <div class="hint">Shown as small cards under the founding story: photo, level, name, country and only the first line of the comment. Clicking a card opens a pop-up with the whole comment. Only the name or the comment is needed: photo, LinkedIn, country and level can be left empty. Photos are cropped to a square and made smaller automatically. Until the first member is added, the site shows the founding quote from Vangelis here instead. More than three? They are laid out on two rows that scroll sideways.</div>`);
}

function activitiesSection() {
  const icons = [['', 'No icon'], ...Object.keys(ICONS).map(k => [k, k])];
  const links = [['', 'No times'], ...state.schedule.map(s => [s.id, `${s.label} (${s.id})`])];
  const items = state.activities.map((a, i) => {
    const p = `activities.${i}`;
    const steps = Array.isArray(a.steps);
    const soon = a.status === 'coming-soon';
    return `<div class="item">${itemHead(a.title, 'activities', i)}
      ${text('Title', `${p}.title`)}
      <div class="row">${select('Icon', `${p}.icon`, icons)}${select('Status', `${p}.status`, [['', 'Running'], ['coming-soon', 'Coming soon (dashed card)']])}</div>
      ${soon ? text('Coming-soon label', `${p}.statusLabel`, { ph: 'COMING SOON' }) : text('Small line under the title', `${p}.sub`, { ph: 'e.g. 45 MIN · EVERY OTHER SUNDAY' })}
      <div class="item-h"><span class="hint" style="flex:1;margin:0">Text shown as:</span>${btn('mode', 'activities', i, steps ? 'Switch to paragraph' : 'Switch to numbered steps', '')}</div>
      ${steps ? lines('Steps', `${p}.steps`, { hint: 'One step per line. ' + MARKUP_HINT.split('.')[0] + '.' }) : area('Text', `${p}.body`, { hint: MARKUP_HINT })}
      ${area('Highlight note (optional)', `${p}.note`, { rows: 2, hint: 'A bold box inside the card, e.g. “Normally recorded”. First line is the headline. Leave empty for none.' })}
      ${select('Show session times from', `${p}.timesFrom`, links, { hint: 'Shows the JST / CET / IST times of a "Next Up" item on this card.' })}
      ${check('Show the “Casual Meetup” badge', `${p}.meetup`)}
      ${a.meetup ? text('Badge text', `${p}.meetupText`, { ph: 'After the session: Casual Meetup!!' }) : ''}
    </div>`;
  }).join('');
  return section('activities', 'activities', 'What You Can Do', `
    ${text('Section heading', 'activitiesTitle')}
    ${items}
    <button type="button" class="add" data-act="add" data-list="activities">+ Add activity</button>`);
}

// Time zone rows for the main list ("timeZones") or a region's own list ("regions.1.timeZones")
function zoneRows(list) {
  const rows = (getPath(state, list) || []).map((z, i) => `<div class="zone">
      <input ${attr(`${list}.${i}.tz`, 'text')} value="${esc(z.tz)}" list="zone-names" placeholder="e.g. Europe/Berlin">
      <input ${attr(`${list}.${i}.label`, 'text')} value="${esc(z.label ?? '')}" placeholder="auto">
      ${btn('up', list, i, '↑', 'icon', 'Move up')}${btn('down', list, i, '↓', 'icon', 'Move down')}${btn('remove', list, i, '✕', 'icon danger', 'Remove')}
      <span class="warn" data-live="zone-${list}-${i}"></span></div>`).join('');
  return `<div><div class="zone zone-h"><span>Time zone</span><span>Label</span></div>${rows}</div>
    <button type="button" class="add" data-act="add" data-list="${list}">+ Add time zone</button>`;
}

function scheduleSection() {
  const regions = state.regions || [];
  const items = state.schedule.map((s, i) => {
    const p = `schedule.${i}`;
    const regionRow = regions.length ? `<div class="row">
        ${select('Region tab', `${p}.region`, [['', 'All regions'], ...regions.map(r => [r.id, r.label])], { hint: 'Shown only on this tab of Activities and Next Up.' })}
        ${s.region ? select('Activity card', `${p}.activity`, [['', 'None'], ...state.activities.map(a => [a.id, a.title])], { hint: 'On this tab, the card shows these times (or the note below).' }) : ''}</div>` : '';
    return `<div class="item">${itemHead(s.label, 'schedule', i)}
      <div class="row">${text('Name on the ticket', `${p}.label`)}${text('Link name', `${p}.id`, { hint: 'Used to show these times on an activity card.' })}</div>
      ${regionRow}
      <div class="row3">${text('Date (Japan)', `${p}.date`, { type: 'date' })}${text('Start time (JST)', `${p}.startJST`, { type: 'time' })}${num('Length (minutes)', `${p}.durationMin`, { min: 5 })}</div>
      <div class="hint">Not decided yet? Leave the date and the start time empty. The page shows “Date TBD” with the note below.</div>
      ${num('Repeat every … days', `${p}.repeatEveryDays`, { nullable: true, ph: 'no repeat', hint: '14 = every other week. Leave empty for a one-time session. Repeating sessions move to the next date by themselves.' })}
      ${s.region ? text('Small line on the card (optional)', `${p}.cardSub`, { ph: 'the card’s own line', hint: 'On this tab, replaces the small line under the card title, e.g. 45 MIN · DAY &amp; TIME TBD.' }) : ''}
      ${area('Note while the date is TBD', `${p}.tbdText`, { rows: 3, ph: 'Next date coming soon.', hint: 'One line = one bullet point. ' + MARKUP_HINT.split('.')[0] + '.' })}
      <div class="conv" data-live="conv-${i}"></div>
    </div>`;
  }).join('');
  const regionItems = regions.map((r, i) => {
    const p = `regions.${i}`;
    const points = (r.note?.items || []).map((s, j) => `<div class="item">${itemHead(`Point ${String(j + 1).padStart(2, '0')}`, `${p}.note.items`, j)}
        <textarea rows="4" ${attr(`${p}.note.items.${j}`, 'text')}>${esc(s)}</textarea></div>`).join('');
    return `<div class="item">${itemHead(r.label, 'regions', i)}
      <div class="row">${text('Tab name', `${p}.label`)}${text('Link name', `${p}.id`, { hint: 'Sessions pick their tab by this name. Use <code>americas</code> for the Americas tab.' })}</div>
      ${text('Region name in the hero (optional)', `${p}.heroLabel`, { ph: r.label || '', hint: 'Shown under “Next: …” at the top of the page.' })}
      <div class="sub-h">Time zones on this tab</div>
      ${zoneRows(`${p}.timeZones`)}
      <div class="hint">Leave empty to use the time zones above.</div>
      <div class="sub-h">Note under Next Up (optional)</div>
      ${text('Heading', `${p}.note.title`, { ph: 'e.g. What Americas members can do for now' })}
      ${points}
      <button type="button" class="add" data-act="add" data-list="${p}.note.items">+ Add point</button>
      <div class="hint">A highlighted panel under the tickets, on this tab only. Each point gets a number (01, 02 …). Start a line with <code>- </code> for a bullet point. ${MARKUP_HINT} Remove every point to hide the panel.</div>
    </div>`;
  }).join('');
  return section('schedule', 'next', 'Next Up (sessions &amp; times)', `
    ${text('Section heading', 'nextUpTitle')}
    ${items}
    <button type="button" class="add" data-act="add" data-list="schedule">+ Add session</button>
    <div class="sub-h">Time zones shown</div>
    ${zoneRows('timeZones')}
    <div class="hint">Label <code>auto</code> picks CET / CEST (or GMT / BST, EDT / EST …) by the date.</div>
    <div class="sub-h">Region tabs</div>
    ${regionItems}
    <button type="button" class="add" data-act="add" data-list="regions">+ Add region</button>
    <div class="hint">With two or more regions, a switch shows above the cards and Next Up. The first tab is picked from the visitor’s time zone: the Americas go to the <code>americas</code> tab, everyone else to the first tab.</div>
    <datalist id="zone-names">${ZONES.map(z => `<option value="${z}">`).join('')}</datalist>`);
}

function joinSection() {
  const photo = state.join.contact?.photo || '';
  const src = /^(data:|https?:|\/)/.test(photo) ? photo : '/' + photo;
  return section('join', 'join', 'Join Us', `
    <div class="row">${text('Heading', 'join.title')}${text('Text under the heading', 'join.subtitle')}</div>
    ${text('Recruiting notice (optional)', 'join.recruiting', { hint: 'Shown as a small badge under the heading. Leave empty to hide it.' })}
    ${text('“All you need” title', 'join.needTitle')}
    ${lines('Requirements', 'join.requirements')}
    <div class="sub-h">Contact person</div>
    <div class="photo">${photo ? `<img src="${esc(src)}" alt="">` : ''}<div class="btns">
      <label class="btn">Upload new photo<input type="file" accept="image/*" id="photo-file" hidden></label>
      ${photo !== DEFAULT_PHOTO ? `<button type="button" data-act="photo-default">Use original photo</button>` : ''}
      ${photo ? `<button type="button" class="danger" data-act="photo-none">No photo</button>` : ''}</div></div>
    <div class="hint">Photos are cropped to a square and made smaller automatically.</div>
    ${text('Label', 'join.contact.label')}
    <div class="row">${text('Name', 'join.contact.name')}${text('Location', 'join.contact.location')}</div>
    ${text('“Get in touch” link (optional)', 'join.contact.link', { ph: 'https://teams.microsoft.com/l/chat/… or mailto:…', hint: 'When set, a “Get in touch” button is shown.' })}`);
}

function slidesSection() {
  const items = state.pastSlides.map((s, i) => `<div class="item">${itemHead(s.title, 'pastSlides', i)}
    <div class="slide-row"><img class="slide-thumb" src="${esc(/^(https?:|\/)/.test(s.thumb) ? s.thumb : '/' + s.thumb)}" alt="">
      <div class="slide-f">${text('Title', `pastSlides.${i}.title`)}
        <div class="row">${text('Held in (month)', `pastSlides.${i}.date`, { type: 'month', hint: 'Shown above the title, e.g. Nov 2026.' })}${text('Session', `pastSlides.${i}.session`, { ph: 'Learn & Build Session', hint: 'Leave empty for Learn &amp; Build Session.' })}</div>
        <div class="row">${text('Presenter name', `pastSlides.${i}.name`)}${text('Country', `pastSlides.${i}.country`, { list: 'country-names' })}</div>
        ${text('LinkedIn URL', `pastSlides.${i}.linkedin`, { ph: 'https://www.linkedin.com/in/…', hint: 'Shown under the slide. Must start with https://' })}
        <div class="btns"><a class="btn" href="${esc(/^(https?:|\/)/.test(s.pdf) ? s.pdf : '/' + s.pdf)}" target="_blank" rel="noopener">Open PDF ↗</a>
        <label class="btn">Replace PDF<input type="file" accept="application/pdf" data-slide="${i}" hidden></label></div></div></div></div>`).join('');
  return section('slides', 'past', 'Past session slides', `${items}
    <label class="btn add" id="slide-add">+ Add slide (upload a PDF)<input type="file" accept="application/pdf" data-slide="new" hidden></label>
    <div class="hint">The first page becomes the thumbnail. PDFs up to 5 MB. More than three slides? The page scrolls sideways.</div>`);
}

function renderEditor() {
  const ed = $('editor');
  const top = ed.scrollTop;
  const closed = [...ed.querySelectorAll('details:not([open])')].map(d => d.id);
  ed.innerHTML = headerSection() + newsSection() + countriesSection() + activitiesSection() + scheduleSection() + voicesSection() + slidesSection() + joinSection();
  closed.forEach(id => $(id)?.removeAttribute('open'));
  ed.scrollTop = top;
  $('photo-file').addEventListener('change', uploadPhoto);
  renderLive(); // fill the converted times and warnings of the new form right away
}

// Parts that change while typing (totals, converted times, warnings)
function renderLive() {
  const live = k => document.querySelector(`[data-live="${k}"]`);
  const t = totals(state);
  const box = live('totals');
  if (box) box.innerHTML = `<div><b>${t.members}</b><span>Members${state.stats?.membersOverride != null ? ' (set by hand)' : ''}</span></div><div><b>${t.countries}</b><span>Countries${state.stats?.countriesOverride != null ? ' (set by hand)' : ''}</span></div>`;
  const note = live('countries-note');
  if (note) note.textContent = `${t.members} members · ${t.countries} countries`;

  state.schedule.forEach((s, i) => {
    const el = live('conv-' + i);
    if (!el) return;
    const start = nextStart(s);
    // A region session uses that region's own time zones, when it has some
    const own = state.regions?.find(r => r.id === s.region)?.timeZones;
    const zones = (own?.length ? own : state.timeZones).filter(z => validZone(z.tz));
    if (!s.date && !s.startJST) { el.innerHTML = '<b>No date yet.</b> The page shows “Date TBD” with the note above.'; return; }
    if (!s.date || !s.startJST) { el.textContent = 'Set both a date and a start time, or leave both empty.'; return; }
    if (!start) { el.innerHTML = '<b>This date has passed.</b> The page shows “Date TBD” until you set a new date.'; return; }
    const end = new Date(start.getTime() + (Number(s.durationMin) || 0) * 60000);
    el.innerHTML = `<b>Next: ${dayLabel(start, zones[0]?.tz)}</b> &nbsp;·&nbsp; ` + zones.map(z => `${esc(tzLabel(start, z))} ${hm(start, z.tz)}–${hm(end, z.tz)}`).join(' &nbsp;·&nbsp; ');
  });
  ['timeZones', ...(state.regions || []).map((r, i) => `regions.${i}.timeZones`)].forEach(list =>
    (getPath(state, list) || []).forEach((z, i) => {
      const el = live(`zone-${list}-${i}`);
      if (el) el.textContent = validZone(z.tz) ? '' : 'Not a valid time zone (e.g. Europe/Berlin).';
    }));
}

// ---------- Editing ----------
const NEW = {
  countries: () => ({ name: '', count: 1 }),
  news: () => ({ date: new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), text: '', link: '' }),
  voices: () => ({ name: '', level: '', country: '', comment: '', photo: '', linkedin: '' }),
  activities: () => ({ id: 'activity-' + Date.now(), icon: 'terminal', title: 'New activity', sub: '', body: '' }),
  schedule: () => ({ id: 'session-' + Date.now(), label: 'NEW SESSION', date: new Date(Date.now() + 9 * 3600000 + 7 * 86400000).toISOString().slice(0, 10), startJST: '20:00', durationMin: 45, repeatEveryDays: null }),
  timeZones: () => ({ tz: 'Europe/London', label: 'auto' }),
  regions: () => ({ id: 'region-' + Date.now(), label: 'New region' }),
  items: () => '' // a point of a region's note
};

$('editor').addEventListener('input', e => {
  const el = e.target;
  const path = el.dataset.path;
  if (!path) return;
  let v = el.value;
  switch (el.dataset.kind) {
    case 'num': v = v === '' ? 0 : Number(v); break;
    case 'numOrNull': v = v === '' ? null : Number(v); break;
    case 'bool': v = el.checked; break;
    case 'lines': v = v.split('\n').map(s => s.trim()).filter(Boolean); break;
    case 'pair': {
      const m = v.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
      v = m ? [Number(m[1]), Number(m[2])] : undefined;
      break;
    }
    default: if (el.tagName === 'SELECT' && v === '') v = undefined;
  }
  // Sessions keep their tab when the region's link name is changed
  if (/^regions\.\d+\.id$/.test(path)) { const old = getPath(state, path); state.schedule.forEach(s => { if (s.region === old) s.region = v; }); }
  setPath(state, path, v);
  changed();
  // Some changes show or hide other fields
  if (el.tagName === 'SELECT' || el.type === 'checkbox') return renderEditor();
  if (/^(activities\.\d+\.title|news\.\d+\.text|schedule\.\d+\.label|regions\.\d+\.label)$/.test(path)) el.closest('.item').querySelector('.item-h b').textContent = v || 'Untitled';
  if (/^schedule\.\d+\.(id|label)$/.test(path)) updateTitles();
});
// The "Show session times from" menus list the sessions by name
function updateTitles() {
  const links = document.querySelectorAll('select[data-path$=".timesFrom"]');
  links.forEach(sel => {
    const cur = sel.value;
    sel.innerHTML = `<option value="">No times</option>` + state.schedule.map(s => `<option value="${esc(s.id)}"${s.id === cur ? ' selected' : ''}>${esc(s.label)} (${esc(s.id)})</option>`).join('');
  });
}
$('editor').addEventListener('change', e => {
  // A region was renamed: re-draw so the "Region tab" menus of the sessions follow
  if (/^regions\.\d+\.(id|label)$/.test(e.target.dataset.path || '')) return renderEditor();
  // A country name was changed: re-draw only if the map-position row has to appear or go away
  const m = (e.target.dataset.path || '').match(/^countries\.(\d+)\.name$/);
  if (!m) return;
  const x = state.countries[m[1]];
  const hasRow = !!e.target.closest('.ctry').querySelector('.ctry-extra');
  if (hasRow !== !((COUNTRIES[x.name] || !x.name) && !x.pin)) renderEditor();
});

$('editor').addEventListener('click', e => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const { act, list } = b.dataset;
  const i = Number(b.dataset.i);
  // "list" is a path, e.g. "schedule" or "regions.1.timeZones"; a list that does not exist yet is made on "add"
  let arr = list && getPath(state, list);
  switch (act) {
    case 'add':
      if (!arr) setPath(state, list, arr = []);
      arr.push(NEW[list.split('.').pop()]()); break;
    case 'remove':
      if (list !== 'countries' && !confirm('Remove this item?')) return;
      arr.splice(i, 1); break;
    case 'up': if (i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; break;
    case 'down': if (i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; break;
    case 'inc': arr[i].count = (Number(arr[i].count) || 0) + 1; break;
    case 'dec': arr[i].count = Math.max(1, (Number(arr[i].count) || 0) - 1); break;
    case 'mode': {
      const a = arr[i];
      if (Array.isArray(a.steps)) { a.body = a.steps.join('\n'); delete a.steps; }
      else { a.steps = (a.body || '').split('\n').map(s => s.trim()).filter(Boolean); delete a.body; }
      break;
    }
    case 'photo-default': state.join.contact.photo = DEFAULT_PHOTO; break;
    case 'photo-none': state.join.contact.photo = ''; break;
    case 'voice-photo-none': state.voices[i].photo = ''; break;
  }
  renderEditor();
  changed();
  if (act === 'add') document.querySelector(`[data-path^="${list}.${arr.length - 1}."], [data-path="${list}.${arr.length - 1}"]`)?.focus();
});

// Scroll the preview to the part being edited
$('editor').addEventListener('focusin', e => {
  const sec = e.target.closest('[data-scroll]');
  if (!sec || sec.dataset.scroll === lastSection || !previewReady) return;
  lastSection = sec.dataset.scroll;
  $('pv').contentWindow.postMessage({ type: 'cce-scroll', id: lastSection }, location.origin);
});

// Slide upload: the first page of the PDF is drawn (pdf.js) into a thumbnail; the PDF and the thumbnail are both stored on the site
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function loadPdfJs() {
  return (loadPdfJs.p ??= new Promise((ok, no) => {
    const sc = document.createElement('script');
    sc.src = PDFJS + 'pdf.min.js';
    sc.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(pdfjsLib); };
    sc.onerror = () => { loadPdfJs.p = null; no(new Error('Could not load the PDF reader. Check your connection.')); };
    document.head.appendChild(sc);
  }));
}
async function putSlide(name, blob) {
  const r = await api('/api/slides/' + name, { method: 'PUT', body: blob, headers: { 'content-type': 'application/octet-stream' } });
  return r.url;
}
async function uploadSlide(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('The PDF is too big (max 5 MB).');
  const lib = await loadPdfJs();
  const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const page = await pdf.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: 960 / base.width });
  const cv = document.createElement('canvas');
  cv.width = vp.width; cv.height = vp.height;
  await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
  const thumb = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.85));
  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  return { id, pdf: await putSlide(id + '.pdf', file), thumb: await putSlide(id + '.jpg', thumb) };
}
$('editor').addEventListener('change', async e => {
  const el = e.target, file = el.files?.[0], which = el.dataset?.slide;
  if (!file || which === undefined) return;
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) { el.value = ''; return toast('Please choose a PDF file.', true); }
  toast('Uploading…');
  try {
    const up = await uploadSlide(file);
    if (which === 'new') state.pastSlides.push({ id: up.id, title: file.name.replace(/\.pdf$/i, ''), pdf: up.pdf, thumb: up.thumb });
    else Object.assign(state.pastSlides[Number(which)], { pdf: up.pdf, thumb: up.thumb });
    renderEditor();
    changed();
    toast('Uploaded. Press “Save & publish” to show it on the site.');
  } catch (err) {
    if (err.message !== 'login') toast('Upload failed: ' + err.message, true);
    el.value = '';
  }
});

// Photo upload: crop to a square, shrink, store inside the content as a JPEG
function cropSquare(file, size, quality) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const cv = document.createElement('canvas');
      cv.width = cv.height = size;
      cv.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(img.src);
      ok(cv.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => no(new Error('Could not read that image.'));
    img.src = URL.createObjectURL(file);
  });
}
async function uploadPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    state.join.contact.photo = await cropSquare(file, 400, 0.85);
    renderEditor();
    changed();
  } catch (err) { toast(err.message, true); }
}
// A member photo (Voices from members): 360 px keeps each one around 30 KB
$('editor').addEventListener('change', async e => {
  const el = e.target, file = el.files?.[0], i = el.dataset?.voicePhoto;
  if (!file || i === undefined) return;
  try {
    state.voices[Number(i)].photo = await cropSquare(file, 360, 0.82);
    renderEditor();
    changed();
  } catch (err) { toast(err.message, true); el.value = ''; }
});

// ---------- Top bar ----------
$('btn-save').addEventListener('click', save);
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's' && !$('app').hidden) { e.preventDefault(); if (isDirty()) save(); }
});
$('btn-logout').addEventListener('click', () => {
  if (isDirty() && !confirm('You have unsaved changes. Log out anyway?')) return;
  logout('');
});
$('btn-default').addEventListener('click', async () => {
  if (!confirm('Load the original default content into the editor? Nothing changes on the site until you save.')) return;
  const c = await fetch(DEFAULT_URL, { cache: 'no-store' }).then(r => r.json());
  c.updatedAt = state.updatedAt;
  setContent(c, false);
  toast('Default content loaded. Press “Save & publish” to use it.');
});
$('btn-backup').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(content(), null, 2)], { type: 'application/json' }));
  a.download = `cce-content-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});
$('btn-history').addEventListener('click', async () => {
  const ul = $('history-list');
  ul.innerHTML = '<li>Loading…</li>';
  $('history').showModal();
  try {
    const { versions } = await api('/api/history');
    ul.innerHTML = versions.length
      ? versions.map(v => `<li><span>Version replaced on <b>${when(v.savedAt)}</b></span><button data-key="${v.key}">Load</button></li>`).join('')
      : '<li>No older versions yet. One is kept each time you save.</li>';
  } catch (e) {
    ul.innerHTML = `<li>${esc(e.message)}</li>`;
  }
});
$('history-list').addEventListener('click', async e => {
  const key = e.target.dataset.key;
  if (!key) return;
  try {
    const c = await api('/api/history?key=' + encodeURIComponent(key));
    c.updatedAt = state.updatedAt;
    setContent(c, false);
    $('history').close();
    toast('Older version loaded. Press “Save & publish” to use it.');
  } catch (err) {
    if (err.message !== 'login') toast(err.message, true);
  }
});
addEventListener('beforeunload', e => { if (state && isDirty()) e.preventDefault(); });

// ---------- Go ----------
new ResizeObserver(fitPreview).observe($('frame'));
$('pv').src = '/index.html?preview'; // set here, after the "ready" listener exists
if (tokenAlive(token)) start(); else showLogin();

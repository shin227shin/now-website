import type { Content, ScheduleItem, TimeZone } from '../../types/content';
import { dayLabel, hm, nextStart, tzLabel } from '../../lib/content';
import {
  AddButton,
  AreaField,
  Hint,
  ItemHead,
  NumField,
  NumOrNullField,
  Section,
  SelectField,
  SubH,
  TextField,
} from './fields';
import { MARKUP_HINT, NEW, ZONES, moveItem, type Update, validZone } from './adminLib';

// Time-zone rows for the main list or a region's own list. `mutate` ensures the list exists
// (a region's timeZones may be undefined until the first "+ Add time zone").
function ZoneRows({ zones, mutate }: { zones: TimeZone[]; mutate: (fn: (list: TimeZone[]) => void) => void }) {
  return (
    <div>
      <div>
        <div className="zone zone-h">
          <span>Time zone</span>
          <span>Label</span>
        </div>
        {zones.map((z, i) => (
          <div className="zone" key={i}>
            <input value={z.tz} list="zone-names" placeholder="e.g. Europe/Berlin" onChange={(e) => mutate((l) => { l[i].tz = e.target.value; })} />
            <input value={z.label ?? ''} placeholder="auto" onChange={(e) => mutate((l) => { l[i].label = e.target.value; })} />
            <button type="button" className="icon" title="Move up" onClick={() => mutate((l) => moveItem(l, i, -1))}>↑</button>
            <button type="button" className="icon" title="Move down" onClick={() => mutate((l) => moveItem(l, i, 1))}>↓</button>
            <button type="button" className="icon danger" title="Remove" onClick={() => mutate((l) => { l.splice(i, 1); })}>✕</button>
            <span className="warn">{validZone(z.tz) ? '' : 'Not a valid time zone (e.g. Europe/Berlin).'}</span>
          </div>
        ))}
      </div>
      <AddButton label="+ Add time zone" onClick={() => mutate((l) => { l.push(NEW.timeZones()); })} />
    </div>
  );
}

// The live "converted times" line under each session.
function ConvLine({ content, s }: { content: Content; s: ScheduleItem }) {
  const start = nextStart(s);
  const own = content.regions?.find((r) => r.id === s.region)?.timeZones;
  const zones = (own?.length ? own : content.timeZones).filter((z) => validZone(z.tz));
  if (!s.date && !s.startJST)
    return (
      <div className="conv">
        <b>No date yet.</b> The page shows “Date TBD” with the note above.
      </div>
    );
  if (!s.date || !s.startJST) return <div className="conv">Set both a date and a start time, or leave both empty.</div>;
  if (!start)
    return (
      <div className="conv">
        <b>This date has passed.</b> The page shows “Date TBD” until you set a new date.
      </div>
    );
  const end = new Date(start.getTime() + (Number(s.durationMin) || 0) * 60000);
  return (
    <div className="conv">
      <b>Next: {dayLabel(start, zones[0]?.tz)}</b>
      {zones.map((z, i) => (
        <span key={i}>
          {' · '}
          {tzLabel(start, z)} {hm(start, z.tz)}–{hm(end, z.tz)}
        </span>
      ))}
    </div>
  );
}

export function ScheduleSection({ content, update }: { content: Content; update: Update }) {
  const regions = content.regions || [];

  return (
    <Section id="schedule" scrollTo="next" title="Next Up (sessions & times)">
      <TextField label="Section heading" value={content.nextUpTitle} onChange={(v) => update((c) => { c.nextUpTitle = v; })} />

      {content.schedule.map((s, i) => (
        <div className="item" key={i}>
          <ItemHead
            title={s.label}
            onUp={() => update((c) => moveItem(c.schedule, i, -1))}
            onDown={() => update((c) => moveItem(c.schedule, i, 1))}
            onRemove={() => { if (confirm('Remove this item?')) update((c) => { c.schedule.splice(i, 1); }); }}
          />
          <div className="row">
            <TextField label="Name on the ticket" value={s.label} onChange={(v) => update((c) => { c.schedule[i].label = v; })} />
            <TextField label="Link name" value={s.id} hint="Used to show these times on an activity card." onChange={(v) => update((c) => { c.schedule[i].id = v; })} />
          </div>
          {regions.length > 0 && (
            <div className="row">
              <SelectField
                label="Region tab"
                value={s.region}
                options={[['', 'All regions'], ...regions.map((r) => [r.id, r.label ?? ''] as [string, string])]}
                hint="Shown only on this tab of Activities and Next Up."
                onChange={(v) => update((c) => { c.schedule[i].region = v; })}
              />
              {s.region && (
                <SelectField
                  label="Activity card"
                  value={s.activity}
                  options={[['', 'None'], ...content.activities.map((a) => [a.id, a.title ?? ''] as [string, string])]}
                  hint="On this tab, the card shows these times (or the note below)."
                  onChange={(v) => update((c) => { c.schedule[i].activity = v; })}
                />
              )}
            </div>
          )}
          <div className="row3">
            <TextField label="Date (Japan)" type="date" value={s.date} onChange={(v) => update((c) => { c.schedule[i].date = v; })} />
            <TextField label="Start time (JST)" type="time" value={s.startJST} onChange={(v) => update((c) => { c.schedule[i].startJST = v; })} />
            <NumField label="Length (minutes)" min={5} value={s.durationMin} onChange={(v) => update((c) => { c.schedule[i].durationMin = v; })} />
          </div>
          <Hint html="Not decided yet? Leave the date and the start time empty. The page shows “Date TBD” with the note below." />
          <NumOrNullField
            label="Repeat every … days"
            value={s.repeatEveryDays}
            ph="no repeat"
            hint="14 = every other week. Leave empty for a one-time session. Repeating sessions move to the next date by themselves."
            onChange={(v) => update((c) => { c.schedule[i].repeatEveryDays = v; })}
          />
          {s.region && (
            <TextField
              label="Small line on the card (optional)"
              value={s.cardSub}
              ph="the card’s own line"
              hint="On this tab, replaces the small line under the card title, e.g. 45 MIN · DAY &amp; TIME TBD."
              onChange={(v) => update((c) => { c.schedule[i].cardSub = v; })}
            />
          )}
          <AreaField
            label="Note while the date is TBD"
            value={s.tbdText}
            rows={3}
            ph="Next date coming soon."
            hint={'One line = one bullet point. ' + MARKUP_HINT.split('.')[0] + '.'}
            onChange={(v) => update((c) => { c.schedule[i].tbdText = v; })}
          />
          <ConvLine content={content} s={s} />
        </div>
      ))}

      <AddButton label="+ Add session" onClick={() => update((c) => { c.schedule.push(NEW.schedule()); })} />

      <SubH>Time zones shown</SubH>
      <ZoneRows zones={content.timeZones} mutate={(fn) => update((c) => fn(c.timeZones))} />
      <Hint html="Label <code>auto</code> picks CET / CEST (or GMT / BST, EDT / EST …) by the date." />

      <SubH>Region tabs</SubH>
      {regions.map((r, ri) => {
        const points = r.note?.items || [];
        return (
          <div className="item" key={ri}>
            <ItemHead
              title={r.label}
              onUp={() => update((c) => moveItem(c.regions!, ri, -1))}
              onDown={() => update((c) => moveItem(c.regions!, ri, 1))}
              onRemove={() => { if (confirm('Remove this item?')) update((c) => { c.regions!.splice(ri, 1); }); }}
            />
            <div className="row">
              <TextField label="Tab name" value={r.label} onChange={(v) => update((c) => { c.regions![ri].label = v; })} />
              <TextField
                label="Link name"
                value={r.id}
                hint="Sessions pick their tab by this name. Use <code>americas</code> for the Americas tab."
                onChange={(v) =>
                  update((c) => {
                    const old = c.regions![ri].id;
                    c.schedule.forEach((s) => { if (s.region === old) s.region = v; });
                    c.regions![ri].id = v;
                  })
                }
              />
            </div>
            <TextField
              label="Region name in the hero (optional)"
              value={r.heroLabel}
              ph={r.label || ''}
              hint="Shown under “Next: …” at the top of the page."
              onChange={(v) => update((c) => { c.regions![ri].heroLabel = v; })}
            />
            <SubH>Time zones on this tab</SubH>
            <ZoneRows
              zones={r.timeZones || []}
              mutate={(fn) => update((c) => { const rr = c.regions![ri]; rr.timeZones ??= []; fn(rr.timeZones); })}
            />
            <Hint html="Leave empty to use the time zones above." />
            <SubH>Note under Next Up (optional)</SubH>
            <TextField
              label="Heading"
              value={r.note?.title}
              ph="e.g. What Americas members can do for now"
              onChange={(v) => update((c) => { const rr = c.regions![ri]; (rr.note ??= {}).title = v; })}
            />
            {points.map((pt, j) => (
              <div className="item" key={j}>
                <ItemHead
                  title={`Point ${String(j + 1).padStart(2, '0')}`}
                  onUp={() => update((c) => moveItem(c.regions![ri].note!.items!, j, -1))}
                  onDown={() => update((c) => moveItem(c.regions![ri].note!.items!, j, 1))}
                  onRemove={() => { if (confirm('Remove this item?')) update((c) => { c.regions![ri].note!.items!.splice(j, 1); }); }}
                />
                <textarea rows={4} value={pt} onChange={(e) => update((c) => { c.regions![ri].note!.items![j] = e.target.value; })} />
              </div>
            ))}
            <AddButton
              label="+ Add point"
              onClick={() => update((c) => { const rr = c.regions![ri]; (rr.note ??= {}).items ??= []; rr.note.items!.push(''); })}
            />
            <Hint
              html={
                'A highlighted panel under the tickets, on this tab only. Each point gets a number (01, 02 …). Start a line with <code>- </code> for a bullet point. ' +
                MARKUP_HINT +
                ' Remove every point to hide the panel.'
              }
            />
          </div>
        );
      })}
      <AddButton label="+ Add region" onClick={() => update((c) => { (c.regions ??= []).push(NEW.regions()); })} />
      <Hint html="With two or more regions, a switch shows above the cards and Next Up. The first tab is picked from the visitor’s time zone: the Americas go to the <code>americas</code> tab, everyone else to the first tab." />

      <datalist id="zone-names">
        {ZONES.map((z) => (
          <option key={z} value={z} />
        ))}
      </datalist>
    </Section>
  );
}

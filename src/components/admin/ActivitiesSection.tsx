import type { Content } from '../../types/content';
import { ICONS } from '../../lib/content';
import { AddButton, AreaField, CheckField, ItemHead, LinesField, Section, SelectField, TextField } from './fields';
import { MARKUP_HINT, NEW, moveItem, type Update } from './adminLib';

export function ActivitiesSection({ content, update }: { content: Content; update: Update }) {
  const icons: [string, string][] = [['', 'No icon'], ...Object.keys(ICONS).map((k) => [k, k] as [string, string])];
  const links: [string, string][] = [
    ['', 'No times'],
    ...content.schedule.map((s) => [s.id, `${s.label} (${s.id})`] as [string, string]),
  ];

  return (
    <Section id="activities" scrollTo="activities" title="What You Can Do">
      <TextField label="Section heading" value={content.activitiesTitle} onChange={(v) => update((c) => { c.activitiesTitle = v; })} />

      {content.activities.map((a, i) => {
        const steps = Array.isArray(a.steps);
        const soon = a.status === 'coming-soon';
        return (
          <div className="item" key={i}>
            <ItemHead
              title={a.title}
              onUp={() => update((c) => moveItem(c.activities, i, -1))}
              onDown={() => update((c) => moveItem(c.activities, i, 1))}
              onRemove={() => { if (confirm('Remove this item?')) update((c) => { c.activities.splice(i, 1); }); }}
            />
            <TextField label="Title" value={a.title} onChange={(v) => update((c) => { c.activities[i].title = v; })} />
            <div className="row">
              <SelectField label="Icon" value={a.icon} options={icons} onChange={(v) => update((c) => { c.activities[i].icon = v; })} />
              <SelectField
                label="Status"
                value={a.status}
                options={[['', 'Running'], ['coming-soon', 'Coming soon (dashed card)']]}
                onChange={(v) => update((c) => { c.activities[i].status = v; })}
              />
            </div>
            {soon ? (
              <TextField label="Coming-soon label" value={a.statusLabel} ph="COMING SOON" onChange={(v) => update((c) => { c.activities[i].statusLabel = v; })} />
            ) : (
              <TextField label="Small line under the title" value={a.sub} ph="e.g. 45 MIN · EVERY OTHER SUNDAY" onChange={(v) => update((c) => { c.activities[i].sub = v; })} />
            )}
            <div className="item-h">
              <span className="hint" style={{ flex: 1, margin: 0 }}>Text shown as:</span>
              <button
                type="button"
                onClick={() =>
                  update((c) => {
                    const act = c.activities[i];
                    if (Array.isArray(act.steps)) {
                      act.body = act.steps.join('\n');
                      delete act.steps;
                    } else {
                      act.steps = (act.body || '').split('\n').map((s) => s.trim()).filter(Boolean);
                      delete act.body;
                    }
                  })
                }
              >
                {steps ? 'Switch to paragraph' : 'Switch to numbered steps'}
              </button>
            </div>
            {steps ? (
              <LinesField label="Steps" value={a.steps} hint={'One step per line. ' + MARKUP_HINT.split('.')[0] + '.'} onChange={(v) => update((c) => { c.activities[i].steps = v; })} />
            ) : (
              <AreaField label="Text" value={a.body} hint={MARKUP_HINT} onChange={(v) => update((c) => { c.activities[i].body = v; })} />
            )}
            <SelectField
              label="Show session times from"
              value={a.timesFrom}
              options={links}
              hint='Shows the JST / CET / IST times of a "Next Up" item on this card.'
              onChange={(v) => update((c) => { c.activities[i].timesFrom = v; })}
            />
            <CheckField label="Show the “Casual Meetup” badge" value={a.meetup} onChange={(v) => update((c) => { c.activities[i].meetup = v; })} />
            {a.meetup && (
              <TextField label="Badge text" value={a.meetupText} ph="After the session: Casual Meetup!!" onChange={(v) => update((c) => { c.activities[i].meetupText = v; })} />
            )}
          </div>
        );
      })}

      <AddButton label="+ Add activity" onClick={() => update((c) => { c.activities.push(NEW.activities()); })} />
    </Section>
  );
}

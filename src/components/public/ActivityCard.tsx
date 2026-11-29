import { Fragment } from 'react';
import type { Activity, Content } from '../../types/content';
import { ICONS, activityItem, cardStart, timeRows } from '../../lib/content';
import { Md } from './Md';
import { TbdNote } from './TbdNote';
import { Sparkle } from './icons';

export function ActivityCard({ a, content }: { a: Activity; content: Content }) {
  const soon = a.status === 'coming-soon';
  // Fixed-time activities show their times in each zone, taken from the linked schedule item.
  const item = activityItem(a, content);
  const sub = soon ? a.statusLabel || 'COMING SOON' : item?.cardSub || a.sub;
  const start = item ? cardStart(item) : null;
  const rows = start ? timeRows(content, start, item?.durationMin, item) : [];

  return (
    <div className={`card${soon ? ' soon' : ''}`}>
      {a.icon && ICONS[a.icon] && (
        <div className="ic">
          <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: ICONS[a.icon] }} />
        </div>
      )}
      <h3>{a.title}</h3>
      {sub && <div className="sub">{sub}</div>}

      {a.steps?.length ? (
        <ol>
          {a.steps.map((s, i) => (
            <Md as="li" key={i} text={s} />
          ))}
        </ol>
      ) : a.body ? (
        <Md as="p" text={a.body} />
      ) : null}

      {start ? (
        <div className="times">
          {rows.map((r, i) => (
            <Fragment key={i}>
              <span>{r.label}</span>
              <span>{r.time}</span>
            </Fragment>
          ))}
        </div>
      ) : item ? (
        <div className="times tbd">
          <span>TBD</span>
          <TbdNote item={item} />
        </div>
      ) : null}

      {a.meetup && (
        <div className="meet">
          <Sparkle />
          {a.meetupText || 'After the session: Casual Meetup!!'}
        </div>
      )}
    </div>
  );
}

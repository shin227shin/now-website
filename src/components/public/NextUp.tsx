import { Fragment } from 'react';
import type { Content } from '../../types/content';
import { dayLabel, nextStart, timeRows } from '../../lib/content';
import { Reveal } from './Reveal';
import { TbdNote } from './TbdNote';

// The ticket list ("Next Up"). Hidden when there are no sessions at all.
export function NextUp({ content }: { content: Content }) {
  const now = new Date();
  return (
    <section className="next" id="next" style={{ display: content.schedule.length ? undefined : 'none' }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div>
            <div className="idx">Schedule</div>
            <h2>{content.nextUpTitle || 'Next Up'}</h2>
          </div>
        </Reveal>
        <Reveal className="ticket">
          {content.schedule.map((item, idx) => {
            const start = nextStart(item, now);
            if (!start) {
              return (
                <div className="tbd" key={idx}>
                  <div className="k">{item.label}</div>
                  <div className="d">Date TBD</div>
                  <div className="t">
                    <span></span>
                    <TbdNote item={item} />
                  </div>
                </div>
              );
            }
            return (
              <div key={idx}>
                <div className="k">{item.label}</div>
                <div className="d">{dayLabel(start, 'UTC')}</div>
                <div className="t">
                  {timeRows(content, start, item.durationMin, item).map((r, i) => (
                    <Fragment key={i}>
                      <span>{r.label}</span>
                      <span>{r.time}</span>
                    </Fragment>
                  ))}
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}

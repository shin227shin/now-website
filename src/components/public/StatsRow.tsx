import { Fragment, useEffect, useRef } from 'react';
import type { Content, ScheduleItem } from '../../types/content';
import { dayLabel, heroTipRows, titleCase, totals, upcoming } from '../../lib/content';

// Hover / tap bubble on a hero session: the time in one city per region.
function HeroTip({ start, durationMin }: { start: Date; durationMin?: number }) {
  return (
    <div className="stat-tip" role="tooltip">
      {heroTipRows(start, durationMin).map((r, i) => (
        <Fragment key={i}>
          <span className="r">{r.name}</span>
          <span className="z">{r.zone}</span>
          <span className="d">{r.day}</span>
          <span className="t">{r.time}</span>
        </Fragment>
      ))}
    </div>
  );
}

// "Next: …" label, breaking a "A - B" session name onto a second line (only the first " - ").
function NextLabel({ label }: { label: string }) {
  const parts = titleCase(label).split(' - ');
  return (
    <span>
      Next: {parts[0]}
      {parts.length > 1 && (
        <>
          <br />- {parts.slice(1).join(' - ')}
        </>
      )}
    </span>
  );
}

function NextTile({ item, start }: { item: ScheduleItem; start: Date | null }) {
  const label = item.label ?? '';
  if (!start) {
    return (
      <div className="stat is-next tbd">
        <b>Date TBD</b>
        <NextLabel label={label} />
      </div>
    );
  }
  // "8th Nov": abbreviate the month on the hero tile
  const day = dayLabel(start, 'UTC').replace(/ (\w{3})\w*$/, ' $1');
  return (
    <div className="stat is-next has-tip" tabIndex={0}>
      <HeroTip start={start} durationMin={item.durationMin} />
      <b>{day}</b>
      <NextLabel label={label} />
    </div>
  );
}

// Members / Countries, then a row of upcoming sessions (the original render.js "is-next" tiles).
export function StatsRow({ content }: { content: Content }) {
  const statsRef = useRef<HTMLDivElement>(null);
  const t = totals(content);
  const next = upcoming(content);

  // Keep each session tooltip inside the screen: nudge it sideways by how much it overflows.
  useEffect(() => {
    const stats = statsRef.current;
    if (!stats) return;
    const cleanups: (() => void)[] = [];
    stats.querySelectorAll<HTMLElement>('.has-tip').forEach((el) => {
      const fit = () => {
        const tip = el.querySelector<HTMLElement>('.stat-tip');
        if (!tip) return;
        // Measure with the slide animation off: on phones a tap fires this twice.
        tip.style.transition = 'none';
        tip.style.setProperty('--tx', '0px');
        const r = tip.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const tx = Math.round(Math.max(8 - r.left, Math.min(0, vw - 8 - r.right)));
        const sr = el.getBoundingClientRect();
        tip.style.setProperty('--tx', tx + 'px');
        tip.style.setProperty('--ax', Math.round(sr.left + sr.width / 2 - (r.left + tx)) + 'px');
        void tip.offsetWidth;
        tip.style.transition = '';
      };
      (['mouseenter', 'focus', 'touchstart'] as const).forEach((ev) => {
        el.addEventListener(ev, fit, { passive: true });
        cleanups.push(() => el.removeEventListener(ev, fit));
      });
    });
    return () => cleanups.forEach((c) => c());
  }, [content]);

  return (
    <div className="stats" id="stats" ref={statsRef}>
      <div className="stat">
        <b id="members">{t.members}</b>
        <span>Members</span>
      </div>
      <div className="stat">
        <b id="countries">{t.countries}</b>
        <span>Countries</span>
      </div>
      <div className="stats-br is-next"></div>
      {next.length ? (
        next.map((x, i) => <NextTile key={i} item={x.item} start={x.start} />)
      ) : (
        <div className="stat is-next">
          <b>TBD</b>
          <span>Next session</span>
        </div>
      )}
    </div>
  );
}

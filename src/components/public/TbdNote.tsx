import type { ScheduleItem } from '../../types/content';
import { tbdLines } from '../../lib/content';
import { Md } from './Md';

// The note for a session with no date yet: one line = one bullet point (a list when there are
// several, a single span otherwise). Shared by the activity cards and the Next Up tickets.
export function TbdNote({ item }: { item: ScheduleItem }) {
  const lines = tbdLines(item);
  if (lines.length > 1) {
    return (
      <ul className="tbd-list">
        {lines.map((s, i) => (
          <Md as="li" key={i} text={s} />
        ))}
      </ul>
    );
  }
  return <Md as="span" text={lines[0] || ''} />;
}

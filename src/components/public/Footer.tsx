import type { Content } from '../../types/content';
import { titleCase } from '../../lib/content';

export function Footer({ content }: { content: Content }) {
  const h = content.header;
  return (
    <footer>
      <img className="foot-logo" src="/assets/img/logo-primary.png" alt="Claude Code on Earth" />
      <p>{`${h.titleLine1 ?? ''} ${h.titleLine2 ?? ''} © ${h.year ?? ''} · ${titleCase(h.label || '')}`}</p>
    </footer>
  );
}

import type { Content } from '../../types/content';
import { Globe } from './Globe';
import { StatsRow } from './StatsRow';

export function Hero({ content }: { content: Content }) {
  const h = content.header;
  return (
    <header className="hero" id="top">
      {/* hidden heading for screen readers and search engines */}
      <h1 className="sr-only" id="title">
        {`${h.titleLine1 ?? ''} ${h.titleLine2 ?? ''}`}
      </h1>
      <Globe countries={content.countries} />
      <StatsRow content={content} />
    </header>
  );
}

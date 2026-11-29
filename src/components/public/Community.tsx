import type { Content } from '../../types/content';
import { Md } from './Md';
import { Reveal } from './Reveal';
import { QuoteRotator } from './QuoteRotator';

export function Community({ content }: { content: Content }) {
  const h = content.header;
  return (
    <section id="community">
      <div className="wrap">
        <Reveal className="sec-head">
          <div>
            <div className="idx">Community</div>
            <h2>{h.introTitle}</h2>
          </div>
          <Md as="p" className="lead" text={h.tagline} />
        </Reveal>

        <Reveal className="chips">
          {content.countries.map((x, i) => (
            <span key={i} className={`chip${(x.count ?? 0) > 1 ? ' many' : ''}`}>
              <span>{x.name}</span>
              <s>{String(Number(x.count) || 0).padStart(2, '0')}</s>
            </span>
          ))}
        </Reveal>

        <QuoteRotator quotes={content.quotes} />

        <Reveal className="story">
          <h3>How "Claude Code on Earth" began</h3>
          <p>
            I got crazy about Claude Code, and I wanted to connect with people who have the same interest. Also,
            I've always loved interacting with people around the world.
            <br />
            Those two things came together, and that is how this community started!
          </p>
          <small>— SHINTARO (FOUNDER & LEAD), JAPAN</small>
        </Reveal>
      </div>
    </section>
  );
}

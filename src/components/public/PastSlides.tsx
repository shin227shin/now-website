import type { Content } from '../../types/content';
import { PAST_DEFAULT, slideUrl } from '../../lib/content';
import { Reveal } from './Reveal';
import { SlideCard } from './SlideCard';

// Past session slides. Content saved before "pastSlides" existed falls back to the two originals;
// the whole section hides when there is nothing linkable.
export function PastSlides({ content }: { content: Content }) {
  const list = (content.pastSlides ?? PAST_DEFAULT).filter((s) => slideUrl(s.pdf));
  return (
    <section className="past" id="past" style={{ display: list.length ? undefined : 'none' }}>
      <div className="wrap">
        <Reveal className="sec-head">
          <div>
            <div className="idx">Examples</div>
            <h2>Past session slides</h2>
          </div>
          <p className="lead">A look at what we covered in earlier Learn & Build Sessions.</p>
        </Reveal>
        <Reveal className="past-grid">
          {list.map((s, i) => (
            <SlideCard key={s.id ?? i} s={s} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

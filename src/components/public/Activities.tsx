import type { Content } from '../../types/content';
import { Reveal } from './Reveal';
import { ActivityCard } from './ActivityCard';

export function Activities({ content }: { content: Content }) {
  return (
    <section className="acts" id="activities">
      <div className="wrap">
        <Reveal className="sec-head">
          <div>
            <div className="idx">Activities</div>
            <h2>{content.activitiesTitle || 'What You Can Do'}</h2>
          </div>
        </Reveal>
        <Reveal className="grid">
          {content.activities.map((a) => (
            <ActivityCard key={a.id} a={a} content={content} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

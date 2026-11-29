import type { PastSlide } from '../../types/content';
import { slideUrl } from '../../lib/content';
import { PinSvg } from './icons';

// One past-session slide card, with an optional presenter line (name · country + LinkedIn, https only).
export function SlideCard({ s }: { s: PastSlide }) {
  const li = /^https:\/\//i.test(s.linkedin || '') ? s.linkedin! : '';
  const hasWho = !!(s.name || s.country || li);

  return (
    <div className="past-card">
      <a className="past-open" href={slideUrl(s.pdf)} target="_blank" rel="noopener">
        <img src={slideUrl(s.thumb)} alt="" loading="lazy" />
        <div className="k">LEARN & BUILD SESSION</div>
        <div className="t">{s.title}</div>
      </a>
      {hasWho && (
        <div className="who">
          <span className="who-id">
            {s.name && <span className="who-av">{[...s.name.trim()][0]?.toUpperCase() || ''}</span>}
            {(s.name || s.country) && (
              <span className="who-txt">
                {s.name && <span className="who-name">{s.name}</span>}
                {s.country && (
                  <span className="who-country">
                    <PinSvg />
                    {s.country}
                  </span>
                )}
              </span>
            )}
          </span>
          {li && (
            <a className="who-li" href={li} target="_blank" rel="noopener">
              Linkedin
              <svg viewBox="0 0 24 24">
                <path d="M7 17L17 7M8 7h9v9" />
              </svg>
            </a>
          )}
        </div>
      )}
    </div>
  );
}

import type { Content } from '../../types/content';
import { Md } from './Md';
import { Reveal } from './Reveal';
import { PinSvg } from './icons';

export function Join({ content }: { content: Content }) {
  const j = content.join;
  const p = j.contact || {};
  // Content saved before this field existed has no "recruiting", so fall back to the current notice.
  const rec = j.recruiting ?? 'Now recruiting members from **North & South America** only';
  // Resolve relative photo paths to root-absolute so they also work in the /admin live preview.
  const photoSrc = p.photo ? (/^(data:|https?:|\/)/.test(p.photo) ? p.photo : '/' + p.photo) : '';

  return (
    <section id="join">
      <div className="wrap join-split">
        <Reveal className="join-intro">
          <div className="idx">Join</div>
          <h2>{j.title}</h2>
          <p className="lead">{j.subtitle}</p>
          <div className="rec">
            <p style={{ display: rec ? undefined : 'none' }}>
              {rec && (
                <>
                  <span className="live"></span>
                  <Md as="span" text={rec} />
                </>
              )}
            </p>
          </div>
        </Reveal>

        <Reveal className="join-side">
          <div className="need">
            <div className="eyebrow">{j.needTitle}</div>
            <ul>
              {(j.requirements ?? []).map((r, i) => (
                <Md as="li" key={i} text={r} />
              ))}
            </ul>
          </div>
          <div className="contact">
            {p.photo && <img src={photoSrc} alt={p.name} />}
            <div>
              <div className="eyebrow">{p.label || 'Contact'}</div>
              <div className="name">{p.name}</div>
              {p.location && (
                <div className="loc">
                  <PinSvg />
                  {p.location}
                  <a
                    className="loc-link"
                    href="https://www.linkedin.com/in/shintaro-yasuda-6738602a9/"
                    target="_blank"
                    rel="noopener"
                  >
                    Linkedin
                  </a>
                </div>
              )}
              {p.link && (
                <a className="btn" href={p.link} target="_blank" rel="noopener">
                  Get in touch
                </a>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import type { ChangeEvent } from 'react';
import type { Content } from '../../types/content';
import { Hint, LinesField, Section, SubH, TextField } from './fields';
import { DEFAULT_PHOTO, cropPhoto, type Update } from './adminLib';

export function JoinSection({
  content,
  update,
  toast,
}: {
  content: Content;
  update: Update;
  toast: (msg: string, bad?: boolean) => void;
}) {
  const j = content.join;
  const photo = j.contact?.photo || '';
  const src = /^(data:|https?:|\/)/.test(photo) ? photo : '/' + photo;

  function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    cropPhoto(file)
      .then((url) => update((c) => { (c.join.contact ??= {}).photo = url; }))
      .catch(() => toast('Could not read that image.', true));
  }

  return (
    <Section id="join" scrollTo="join" title="Join Us">
      <div className="row">
        <TextField label="Heading" value={j.title} onChange={(v) => update((c) => { c.join.title = v; })} />
        <TextField label="Text under the heading" value={j.subtitle} onChange={(v) => update((c) => { c.join.subtitle = v; })} />
      </div>
      <TextField
        label="Recruiting notice (optional)"
        value={j.recruiting}
        hint="Shown as a small badge under the heading. Leave empty to hide it."
        onChange={(v) => update((c) => { c.join.recruiting = v; })}
      />
      <TextField label="“All you need” title" value={j.needTitle} onChange={(v) => update((c) => { c.join.needTitle = v; })} />
      <LinesField label="Requirements" value={j.requirements} onChange={(v) => update((c) => { c.join.requirements = v; })} />

      <SubH>Contact person</SubH>
      <div className="photo">
        {photo && <img src={src} alt="" />}
        <div className="btns">
          <label className="btn">
            Upload new photo
            <input type="file" accept="image/*" hidden onChange={onPhoto} />
          </label>
          {photo !== DEFAULT_PHOTO && (
            <button type="button" onClick={() => update((c) => { (c.join.contact ??= {}).photo = DEFAULT_PHOTO; })}>
              Use original photo
            </button>
          )}
          {photo && (
            <button type="button" className="danger" onClick={() => update((c) => { (c.join.contact ??= {}).photo = ''; })}>
              No photo
            </button>
          )}
        </div>
      </div>
      <Hint html="Photos are cropped to a square and made smaller automatically." />

      <TextField label="Label" value={j.contact?.label} onChange={(v) => update((c) => { (c.join.contact ??= {}).label = v; })} />
      <div className="row">
        <TextField label="Name" value={j.contact?.name} onChange={(v) => update((c) => { (c.join.contact ??= {}).name = v; })} />
        <TextField label="Location" value={j.contact?.location} onChange={(v) => update((c) => { (c.join.contact ??= {}).location = v; })} />
      </div>
      <TextField
        label="“Get in touch” link (optional)"
        value={j.contact?.link}
        ph="https://teams.microsoft.com/l/chat/… or mailto:…"
        hint="When set, a “Get in touch” button is shown."
        onChange={(v) => update((c) => { (c.join.contact ??= {}).link = v; })}
      />
    </Section>
  );
}

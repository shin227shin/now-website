import type { ChangeEvent } from 'react';
import type { Content } from '../../types/content';
import { Hint, ItemHead, Section, TextField } from './fields';
import { moveItem, uploadSlide, type Update } from './adminLib';

const localPath = (u?: string) => (/^(https?:|\/)/.test(u || '') ? (u as string) : '/' + (u || ''));

export function SlidesSection({
  content,
  update,
  token,
  toast,
  onAuthError,
}: {
  content: Content;
  update: Update;
  token: string;
  toast: (msg: string, bad?: boolean) => void;
  onAuthError: () => void;
}) {
  const slides = content.pastSlides ?? [];

  async function onFile(e: ChangeEvent<HTMLInputElement>, which: number | 'new') {
    const el = e.target;
    const file = el.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      el.value = '';
      return toast('Please choose a PDF file.', true);
    }
    toast('Uploading…');
    try {
      const up = await uploadSlide(file, token);
      update((c) => {
        c.pastSlides ??= [];
        if (which === 'new')
          c.pastSlides.push({ id: up.id, title: file.name.replace(/\.pdf$/i, ''), pdf: up.pdf, thumb: up.thumb });
        else Object.assign(c.pastSlides[which], { pdf: up.pdf, thumb: up.thumb });
      });
      toast('Uploaded. Press “Save & publish” to show it on the site.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'login') onAuthError();
      else toast('Upload failed: ' + msg, true);
      el.value = '';
    }
  }

  return (
    <Section id="slides" scrollTo="past" title="Past session slides">
      {slides.map((s, i) => (
        <div className="item" key={i}>
          <ItemHead
            title={s.title}
            onUp={() => update((c) => moveItem(c.pastSlides!, i, -1))}
            onDown={() => update((c) => moveItem(c.pastSlides!, i, 1))}
            onRemove={() => { if (confirm('Remove this item?')) update((c) => { c.pastSlides!.splice(i, 1); }); }}
          />
          <div className="slide-row">
            <img className="slide-thumb" src={localPath(s.thumb)} alt="" />
            <div className="slide-f">
              <TextField label="Title" value={s.title} onChange={(v) => update((c) => { c.pastSlides![i].title = v; })} />
              <div className="row">
                <TextField label="Presenter name" value={s.name} onChange={(v) => update((c) => { c.pastSlides![i].name = v; })} />
                <TextField label="Country" value={s.country} list="country-names" onChange={(v) => update((c) => { c.pastSlides![i].country = v; })} />
              </div>
              <TextField
                label="LinkedIn URL"
                value={s.linkedin}
                ph="https://www.linkedin.com/in/…"
                hint="Shown under the slide. Must start with https://"
                onChange={(v) => update((c) => { c.pastSlides![i].linkedin = v; })}
              />
              <div className="btns">
                <a className="btn" href={localPath(s.pdf)} target="_blank" rel="noopener">
                  Open PDF ↗
                </a>
                <label className="btn">
                  Replace PDF
                  <input type="file" accept="application/pdf" hidden onChange={(e) => onFile(e, i)} />
                </label>
              </div>
            </div>
          </div>
        </div>
      ))}
      <label className="btn add">
        + Add slide (upload a PDF)
        <input type="file" accept="application/pdf" hidden onChange={(e) => onFile(e, 'new')} />
      </label>
      <Hint html="The first page becomes the thumbnail. PDFs up to 5 MB. More than three slides? The page scrolls sideways." />
    </Section>
  );
}

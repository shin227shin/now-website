import type { Content } from '../../types/content';
import { AreaField, Section, SubH, TextField } from './fields';
import { MARKUP_HINT, type Update } from './adminLib';

export function HeaderSection({ content, update }: { content: Content; update: Update }) {
  const h = content.header;
  return (
    <Section id="header" scrollTo="top" title="Header">
      <TextField label="Small label above the title" value={h.label} onChange={(v) => update((c) => { c.header.label = v; })} />
      <div className="row">
        <TextField label="Title, first part" value={h.titleLine1} onChange={(v) => update((c) => { c.header.titleLine1 = v; })} />
        <TextField label="Title, second part (italic)" value={h.titleLine2} onChange={(v) => update((c) => { c.header.titleLine2 = v; })} />
      </div>
      <TextField label="Year (top right and footer)" value={h.year} onChange={(v) => update((c) => { c.header.year = v; })} />
      <SubH>Community intro</SubH>
      <TextField label="Heading" value={h.introTitle} onChange={(v) => update((c) => { c.header.introTitle = v; })} />
      <AreaField
        label="Text under the heading"
        value={h.tagline}
        hint={MARKUP_HINT}
        onChange={(v) => update((c) => { c.header.tagline = v; })}
      />
    </Section>
  );
}

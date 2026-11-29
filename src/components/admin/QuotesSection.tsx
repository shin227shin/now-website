import type { Content } from '../../types/content';
import { AddButton, AreaField, Hint, ItemHead, Section, TextField } from './fields';
import { NEW, moveItem, type Update } from './adminLib';

export function QuotesSection({ content, update }: { content: Content; update: Update }) {
  return (
    <Section id="quotes" scrollTo="community" title="Member quotes">
      {content.quotes.map((q, i) => (
        <div className="item" key={i}>
          <ItemHead
            title={q.name ? `${q.name}${q.country ? ', ' + q.country : ''}` : 'Quote'}
            onUp={() => update((c) => moveItem(c.quotes, i, -1))}
            onDown={() => update((c) => moveItem(c.quotes, i, 1))}
            onRemove={() => { if (confirm('Remove this item?')) update((c) => { c.quotes.splice(i, 1); }); }}
          />
          <AreaField label="Quote" value={q.text} rows={2} onChange={(v) => update((c) => { c.quotes[i].text = v; })} />
          <div className="row">
            <TextField label="Name" value={q.name} onChange={(v) => update((c) => { c.quotes[i].name = v; })} />
            <TextField label="Country" value={q.country} onChange={(v) => update((c) => { c.quotes[i].country = v; })} />
          </div>
        </div>
      ))}
      <AddButton label="+ Add quote" onClick={() => update((c) => { c.quotes.push(NEW.quotes()); })} />
      <Hint html="With more than one quote, they take turns every 8 seconds." />
    </Section>
  );
}

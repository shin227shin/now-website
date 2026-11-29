import type { Content } from '../../types/content';
import { COUNTRIES } from '../../lib/countries';
import { totals } from '../../lib/content';
import { AddButton, Hint, NumOrNullField, PairField, Section, SubH } from './fields';
import type { Update } from './adminLib';

const COUNTRY_NAMES = Object.keys(COUNTRIES).sort();

export function CountriesSection({ content, update }: { content: Content; update: Update }) {
  const t = totals(content);
  return (
    <Section id="countries" scrollTo="top" title="Members & countries" note={`${t.members} members · ${t.countries} countries`}>
      <div className="totals">
        <div>
          <b>{t.members}</b>
          <span>Members{content.stats?.membersOverride != null ? ' (set by hand)' : ''}</span>
        </div>
        <div>
          <b>{t.countries}</b>
          <span>Countries{content.stats?.countriesOverride != null ? ' (set by hand)' : ''}</span>
        </div>
      </div>

      <div>
        {content.countries.map((x, i) => {
          const known = !!COUNTRIES[x.name];
          const pin = Array.isArray(x.pin) ? x.pin.join(', ') : '';
          const showExtra = !((known || !x.name) && !pin);
          return (
            <div className="ctry" key={i}>
              <input
                value={x.name}
                list="country-names"
                placeholder="Country name"
                onChange={(e) => update((c) => { c.countries[i].name = e.target.value; })}
              />
              <div className="count">
                <button
                  type="button"
                  onClick={() => update((c) => { c.countries[i].count = Math.max(1, (Number(c.countries[i].count) || 0) - 1); })}
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  value={Number(x.count) || 0}
                  onChange={(e) => update((c) => { c.countries[i].count = e.target.value === '' ? 0 : Number(e.target.value); })}
                />
                <button
                  type="button"
                  onClick={() => update((c) => { c.countries[i].count = (Number(c.countries[i].count) || 0) + 1; })}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="icon danger"
                title="Remove country"
                onClick={() => update((c) => { c.countries.splice(i, 1); })}
              >
                ✕
              </button>
              {showExtra && (
                <div className="ctry-extra">
                  {!known && <span className="warn">Not on the built-in map list.</span>} Globe position lat, lon:
                  <PairField
                    value={x.pin}
                    ph="e.g. 35.7, 139.7"
                    onChange={(v) => update((c) => { if (v) c.countries[i].pin = v; else delete c.countries[i].pin; })}
                  />{' '}
                  <span>(degrees; south and west are minus)</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <AddButton label="+ Add country" onClick={() => update((c) => { c.countries.push({ name: '', count: 1 }); })} />
      <datalist id="country-names">
        {COUNTRY_NAMES.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <Hint html="The totals, the globe pins and the country chips all follow this list. Pins are placed automatically for countries on the built-in list." />

      <SubH>Override the totals (optional)</SubH>
      <div className="row">
        <NumOrNullField
          label="Members shown"
          value={content.stats?.membersOverride}
          ph="auto"
          onChange={(v) => update((c) => { (c.stats ??= {}).membersOverride = v; })}
        />
        <NumOrNullField
          label="Countries shown"
          value={content.stats?.countriesOverride}
          ph="auto"
          onChange={(v) => update((c) => { (c.stats ??= {}).countriesOverride = v; })}
        />
      </div>
      <Hint html="Leave empty to count automatically." />
    </Section>
  );
}

// Controlled form building blocks for the admin editor. These replace the original admin.js
// string-builders + event delegation + getPath/setPath with plain controlled React inputs; the
// sections wire each onChange to a typed, immutable update of the content.

import { useEffect, useState, type ReactNode } from 'react';

export function Hint({ html }: { html: string }) {
  return <div className="hint" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Section({
  id,
  scrollTo,
  title,
  note,
  children,
}: {
  id: string;
  scrollTo: string;
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
}) {
  // `open` is set once (React only writes it on change), so collapsing a section sticks.
  return (
    <details className="sec" open data-scroll={scrollTo} id={`sec-${id}`}>
      <summary>
        {title}
        {note != null && note !== '' && <small>{note}</small>}
      </summary>
      <div className="sec-body">{children}</div>
    </details>
  );
}

export function SubH({ children }: { children: ReactNode }) {
  return <div className="sub-h">{children}</div>;
}

export function ItemHead({
  title,
  onUp,
  onDown,
  onRemove,
}: {
  title?: string;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="item-h">
      <b>{title || 'Untitled'}</b>
      <button type="button" className="icon" title="Move up" onClick={onUp}>
        ↑
      </button>
      <button type="button" className="icon" title="Move down" onClick={onDown}>
        ↓
      </button>
      <button type="button" className="icon danger" title="Remove" onClick={onRemove}>
        ✕
      </button>
    </div>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="add" onClick={onClick}>
      {label}
    </button>
  );
}

export function TextField({
  label,
  value,
  onChange,
  type = 'text',
  ph = '',
  hint,
  list,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  type?: string;
  ph?: string;
  hint?: string;
  list?: string;
}) {
  return (
    <label className="f">
      <span>{label}</span>
      <input
        type={type}
        value={value ?? ''}
        placeholder={ph}
        list={list}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <Hint html={hint} />}
    </label>
  );
}

export function AreaField({
  label,
  value,
  onChange,
  rows = 3,
  ph = '',
  hint,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  rows?: number;
  ph?: string;
  hint?: string;
}) {
  return (
    <label className="f">
      <span>{label}</span>
      <textarea rows={rows} value={value ?? ''} placeholder={ph} onChange={(e) => onChange(e.target.value)} />
      {hint && <Hint html={hint} />}
    </label>
  );
}

const toLines = (t: string) => t.split('\n').map((s) => s.trim()).filter(Boolean);

// A textarea whose lines become a string[] (trimmed, blanks dropped). The textarea keeps the raw
// text locally so the user can press Enter / type freely; only external changes (load / version /
// default) replace it. (The original admin.js got this for free by not re-rendering the textarea.)
export function LinesField({
  label,
  value,
  onChange,
  rows = 3,
  hint = 'One per line.',
}: {
  label: string;
  value?: string[];
  onChange: (v: string[]) => void;
  rows?: number;
  hint?: string;
}) {
  const external = (value || []).join('\n');
  const [text, setText] = useState(external);
  useEffect(() => {
    // Adopt the external value only when it no longer matches what we have typed.
    if (toLines(text).join('\n') !== external) setText(external);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [external]);

  return (
    <label className="f">
      <span>{label}</span>
      <textarea
        rows={rows}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(toLines(e.target.value));
        }}
      />
      <Hint html={hint} />
    </label>
  );
}

const PIN_RE = /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/;
const parsePin = (t: string): [number, number] | undefined => {
  const m = t.match(PIN_RE);
  return m ? [Number(m[1]), Number(m[2])] : undefined;
};

// A "lat, lon" text input that parses to a [number, number] pair (or undefined while incomplete).
// Keeps the raw text locally so a partial entry like "35.7," is not erased mid-type.
export function PairField({
  value,
  onChange,
  ph,
}: {
  value?: [number, number];
  onChange: (v: [number, number] | undefined) => void;
  ph?: string;
}) {
  const external = Array.isArray(value) ? value.join(', ') : '';
  const [text, setText] = useState(external);
  useEffect(() => {
    const cur = parsePin(text);
    if ((cur ? cur.join(', ') : '') !== external) setText(external);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [external]);

  return (
    <input
      value={text}
      placeholder={ph}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parsePin(e.target.value));
      }}
    />
  );
}

export function NumField({
  label,
  value,
  onChange,
  min = 0,
  ph = '',
  hint,
}: {
  label: string;
  value?: number;
  onChange: (v: number) => void;
  min?: number;
  ph?: string;
  hint?: string;
}) {
  return (
    <label className="f">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        value={value ?? ''}
        placeholder={ph}
        onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
      />
      {hint && <Hint html={hint} />}
    </label>
  );
}

// Like NumField, but an empty value means "unset" (null) rather than 0.
export function NumOrNullField({
  label,
  value,
  onChange,
  min = 0,
  ph = '',
  hint,
}: {
  label: string;
  value?: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  ph?: string;
  hint?: string;
}) {
  return (
    <label className="f">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        value={value ?? ''}
        placeholder={ph}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      />
      {hint && <Hint html={hint} />}
    </label>
  );
}

export function CheckField({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="check">
      <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

// A <select>; an empty option value becomes undefined (matches the original editor).
export function SelectField({
  label,
  value,
  options,
  onChange,
  hint,
}: {
  label: string;
  value?: string;
  options: [string, string][];
  onChange: (v: string | undefined) => void;
  hint?: string;
}) {
  return (
    <label className="f">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? undefined : e.target.value)}>
        {options.map(([val, lab]) => (
          <option key={val} value={val}>
            {lab}
          </option>
        ))}
      </select>
      {hint && <Hint html={hint} />}
    </label>
  );
}

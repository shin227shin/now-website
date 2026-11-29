import { useEffect, useState } from 'react';
import type { Quote } from '../../types/content';
import { Reveal } from './Reveal';

// Member quotes. With more than one, they take turns every 8 seconds (fading between).
export function QuoteRotator({ quotes }: { quotes: Quote[] }) {
  const list = quotes.filter((q) => q.text);
  const [i, setI] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (list.length <= 1) return;
    const id = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setI((x) => x + 1);
        setFading(false);
      }, 500);
    }, 8000);
    return () => clearInterval(id);
  }, [list.length]);

  if (!list.length) return null;
  const q = list[i % list.length];
  return (
    <Reveal className="quote">
      <div style={{ opacity: fading ? 0 : 1 }}>
        <q>{q.text}</q>
        <small>— {[q.name, q.country].filter(Boolean).join(', ').toUpperCase()}</small>
      </div>
    </Reveal>
  );
}

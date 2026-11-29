import { useContext, useEffect, useRef, useState } from 'react';
import { PreviewContext } from './context';

// Sections fade up gently as they come into view (the original .reveal + IntersectionObserver).
// The hidden starting state only applies when <html> has the js-reveal class (set by the loader
// when IO is available and motion is allowed), so with reduced motion / no IO everything just shows.
export function Reveal({
  as,
  className = '',
  children,
}: {
  as?: keyof JSX.IntrinsicElements;
  className?: string;
  children?: React.ReactNode;
}) {
  const Tag = (as || 'div') as any;
  const preview = useContext(PreviewContext);
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (preview || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            setShown(true);
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -10% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [preview]);

  return (
    <Tag ref={ref} className={`${className} reveal${shown ? ' in' : ''}`.trim()}>
      {children}
    </Tag>
  );
}

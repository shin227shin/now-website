import { useEffect, useRef } from 'react';

// Top nav. Turns solid once the hero is scrolled past (like tesla.com).
export function Nav({ year }: { year?: string }) {
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const onScroll = () => {
      const hero = document.getElementById('top');
      nav.classList.toggle('solid', window.scrollY > (hero?.offsetHeight ?? 0) - 70);
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav className="nav" id="nav" ref={navRef}>
      <a className="logo" href="#top" aria-label="Claude Code on Earth">
        <img className="on-dark" src="/assets/img/logo-primary-white.png" alt="" />
        <img className="on-light" src="/assets/img/logo-primary.png" alt="" />
      </a>
      <ul>
        <li><a href="#community">Community</a></li>
        <li><a href="#activities">Activities</a></li>
        <li><a href="#next">Next Up</a></li>
        <li><a href="#past">Examples</a></li>
        <li><a href="#join">Join</a></li>
      </ul>
      <span className="yr" id="year">{year}</span>
    </nav>
  );
}

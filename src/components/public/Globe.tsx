import { useEffect, useRef, useState } from 'react';
import type { Country } from '../../types/content';
import { countryLatLon } from '../../lib/countries';
import { esc } from '../../lib/content';

// The hero globe. Renders the exact #globe / #pins / .zoom / .globe-hint DOM the vendored
// globe.js expects (ids and classes unchanged), places the member pins declaratively from the
// content, then mounts the WebGL globe (earth.js + globe.js) once that DOM exists.
export function Globe({ countries }: { countries: Country[] }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  // Pins from the content; --i orders them west → east so the intro can light them in a sweep.
  const pts = countries
    .map((x) => ({ x, p: countryLatLon(x.name, x.pin) }))
    .filter((o): o is { x: Country; p: [number, number] } => !!o.p);
  const order = pts.map((o) => o.p[1]).slice().sort((a, b) => a - b);

  // Bring in the vendored globe after the #globe DOM is on the page, then read the pins.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await import('../../lib/vendor/earth.js');
      await import('../../lib/vendor/globe.js');
      if (cancelled) return;
      window.heroGlobe?.update();
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-read the pins whenever the country list changes (globe.js walks the .pin-pos nodes again).
  useEffect(() => {
    if (ready) window.heroGlobe?.update();
  }, [ready, countries]);

  // Tap (or hover) a pin to show the country name in a small label above it (ported from render.js).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const tip = document.createElement('div');
    tip.className = 'map-tip';
    map.appendChild(tip);
    let cur: Element | null = null;
    const show = (pin: Element) => {
      if (cur) cur.classList.remove('on');
      cur = pin;
      pin.classList.add('on');
      const data = (pin as unknown as { dataset: DOMStringMap }).dataset;
      const n = Number(data.count);
      tip.innerHTML = `<b>${esc(data.name)}</b>${n ? `<span>${n} member${n > 1 ? 's' : ''}</span>` : ''}`;
      const d = pin.querySelector('.dot')!.getBoundingClientRect();
      const m = map.getBoundingClientRect();
      // Keep the label inside the map; the little arrow still points at the pin
      const x = d.left + d.width / 2 - m.left;
      const half = tip.offsetWidth / 2;
      const left = Math.min(Math.max(x, half + 8), m.width - half - 8);
      tip.style.left = `${left}px`;
      tip.style.setProperty('--arrow', `${x - left}px`);
      tip.style.top = `${d.top - m.top}px`;
      tip.classList.add('show');
      map.classList.add('hold'); // the globe stops turning while a label is open
    };
    const hide = () => {
      if (cur) cur.classList.remove('on');
      cur = null;
      tip.classList.remove('show');
      map.classList.remove('hold');
    };
    const pinOf = (e: Event) => (e.target as Element | null)?.closest?.('.pin-g') ?? null;
    const onClick = (e: Event) => {
      const p = pinOf(e);
      p && p !== cur ? show(p) : hide();
    };
    const onOver = (e: PointerEvent) => {
      const p = pinOf(e);
      if (p && e.pointerType === 'mouse') show(p);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hide();
    };
    const onKey = (e: KeyboardEvent) => {
      const p = pinOf(e);
      if (p && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        show(p);
      }
      if (e.key === 'Escape') hide();
    };
    const onResize = () => hide();
    const onMove = () => hide(); // the globe was dragged or zoomed (globe.js)
    map.addEventListener('click', onClick);
    map.addEventListener('pointerover', onOver);
    map.addEventListener('pointerleave', onLeave);
    map.addEventListener('keydown', onKey);
    addEventListener('resize', onResize);
    map.addEventListener('globe-move', onMove);
    return () => {
      map.removeEventListener('click', onClick);
      map.removeEventListener('pointerover', onOver);
      map.removeEventListener('pointerleave', onLeave);
      map.removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
      map.removeEventListener('globe-move', onMove);
      tip.remove();
    };
  }, []);

  return (
    <div className="map" ref={mapRef}>
      <div className="globe" id="globe">
        <canvas></canvas>
        <svg xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="pin-glow">
              <stop offset="0" stopColor="#FFB08F" stopOpacity=".95" />
              <stop offset=".3" stopColor="#FF9A76" stopOpacity=".45" />
              <stop offset="1" stopColor="#D97757" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g id="pins" style={{ opacity: ready ? undefined : 0 }}>
            {pts.map(({ x, p: [lat, lon] }, i) => {
              const n = Number(x.count) || 0;
              return (
                <g className="pin-pos" data-lat={lat} data-lon={lon} key={`${x.name}-${i}`}>
                  <g
                    className="pin-g"
                    style={{ '--i': order.indexOf(lon) } as React.CSSProperties}
                    tabIndex={0}
                    role="button"
                    aria-label={x.name}
                    data-name={x.name}
                    data-count={n}
                  >
                    <circle r="22" fill="transparent" />
                    <circle className="halo" r="30" fill="url(#pin-glow)" />
                    <circle className="pin" r="11" fill="#D97757" opacity=".28" />
                    <circle className="dot" r="5" fill="#FF9A76" stroke="#fff" strokeWidth="1.5" />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
        <div className="zoom">
          <button type="button" aria-label="Zoom in">
            +
          </button>
          <button type="button" aria-label="Zoom out">
            −
          </button>
        </div>
        <div className="globe-hint" aria-hidden="true">
          Hold Ctrl and scroll to zoom
        </div>
      </div>
    </div>
  );
}

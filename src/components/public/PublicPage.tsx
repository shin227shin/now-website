import { useEffect, useState } from 'react';
import type { Content } from '../../types/content';
import { nextStart } from '../../lib/content';
import { PreviewContext } from './context';
import { Nav } from './Nav';
import { Hero } from './Hero';
import { Community } from './Community';
import { Activities } from './Activities';
import { NextUp } from './NextUp';
import { PastSlides } from './PastSlides';
import { Join } from './Join';
import { Footer } from './Footer';

// Redraw the page when the soonest session ends (so every date rolls forward without a reload) and
// when the tab becomes visible again (timers lag in hidden tabs / after sleep). The time helpers
// read new Date() each render, so a re-render is all that is needed.
function useScheduleClock(content: Content) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const ends = content.schedule
      .map((item) => {
        const s = nextStart(item);
        return s ? s.getTime() + (Number(item.durationMin) || 0) * 60000 : null;
      })
      .filter((x): x is number => x != null);
    const wait = ends.length ? Math.min(...ends) - Date.now() + 1000 : null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (wait !== null && wait < 2147483647) timer = setTimeout(() => setTick((t) => t + 1), Math.max(wait, 1000));
    const onShow = () => {
      if (document.visibilityState === 'visible') setTick((t) => t + 1);
    };
    document.addEventListener('visibilitychange', onShow);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [content, tick]);
}

// The whole public page, driven purely by the content object. Shared by the live site and the
// admin live preview (preview=true skips the intro and shows reveal sections immediately).
export function PublicPage({ content, preview = false }: { content: Content; preview?: boolean }) {
  useScheduleClock(content);
  const h = content.header;
  return (
    <PreviewContext.Provider value={preview}>
      <Nav year={h.year} />
      <Hero content={content} />
      <Community content={content} />
      <Activities content={content} />
      <NextUp content={content} />
      <PastSlides content={content} />
      <Join content={content} />
      <Footer content={content} />
    </PreviewContext.Provider>
  );
}

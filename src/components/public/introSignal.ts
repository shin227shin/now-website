// Tiny coordination between the <Intro> component and the page loader. The opening intro waits
// for a "page-rendered" event before it starts its flight; the loader must only fire that event
// once intro.js has actually been imported (and registered its listener), or the intro would
// stall until its 4s safety fallback. markIntroReady() resolves after intro.js is loaded.
let resolve: () => void = () => {};
export const introReady: Promise<void> = new Promise((r) => {
  resolve = r;
});
export const markIntroReady = () => resolve();

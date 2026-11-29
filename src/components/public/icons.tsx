// Small inline SVGs reused across the public page (kept as JSX so they sit inline in the markup,
// exactly like the originals, without a wrapping span).

export const PinSvg = () => (
  <svg viewBox="0 0 24 24">
    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

export const Sparkle = () => (
  <svg viewBox="0 0 24 24">
    <path d="M12 2l2.2 6.3L21 10l-6.8 1.7L12 18l-2.2-6.3L3 10l6.8-1.7z" />
  </svg>
);

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Content } from '../../types/content';
import { PublicPage } from '../public/PublicPage';

// The live preview pane: renders <PublicPage> in-process (no iframe / postMessage) and scales it
// to the chosen device width, exactly like the original iframe preview did.
export function PreviewPane({ content, previewRef }: { content: Content; previewRef: RefObject<HTMLDivElement> }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [deviceW, setDeviceW] = useState(1280);
  const [dims, setDims] = useState({ scale: 1, width: 1280, height: 0, left: 0 });

  const fit = useCallback(() => {
    const f = frameRef.current;
    if (!f || !f.clientWidth) return;
    const scale = Math.min(1, f.clientWidth / deviceW);
    setDims({
      scale,
      width: deviceW,
      height: f.clientHeight / scale,
      left: Math.max(0, (f.clientWidth - deviceW * scale) / 2),
    });
  }, [deviceW]);

  useEffect(() => {
    fit();
    const f = frameRef.current;
    if (!f) return;
    const ro = new ResizeObserver(fit);
    ro.observe(f);
    addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      removeEventListener('resize', fit);
    };
  }, [fit]);

  return (
    <div className="preview">
      <div className="preview-bar">
        <span>Live preview</span>
        <div className="seg">
          <button className={deviceW === 1280 ? 'on' : ''} onClick={() => setDeviceW(1280)}>
            Desktop
          </button>
          <button className={deviceW === 390 ? 'on' : ''} onClick={() => setDeviceW(390)}>
            Mobile
          </button>
        </div>
      </div>
      <div className="frame" ref={frameRef}>
        <div
          className="pv"
          ref={previewRef}
          style={{
            width: dims.width,
            height: dims.height,
            left: dims.left,
            transform: `scale(${dims.scale})`,
          }}
        >
          <PublicPage content={content} preview />
        </div>
      </div>
    </div>
  );
}

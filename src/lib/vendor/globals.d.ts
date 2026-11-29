// The vendored globe scripts (earth.js / globe.js) attach themselves to window so the other
// side-effect modules and the <Globe> component can reach them. Declared here for TypeScript.
export {};

declare global {
  interface Window {
    earth?: {
      load: () => Promise<{ tex: unknown; mask: unknown; cloud: unknown }>;
      surfaceBig: () => Promise<unknown>;
      renderer: (cv: HTMLCanvasElement) => unknown;
    };
    heroGlobe?: {
      view: () => { spin: number; tilt: number };
      update: () => void;
    };
  }
}

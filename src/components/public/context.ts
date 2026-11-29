import { createContext } from 'react';

// True inside the admin live preview. Components use it to skip the opening intro, show
// reveal sections immediately (no scroll animation churn as the preview re-renders), and
// optionally calm the globe.
export const PreviewContext = createContext(false);

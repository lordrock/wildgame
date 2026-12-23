import type { Stage } from './types';

/** Reports "visible" on first sight and "viewable" after 50% stays on screen for 1 second. */
export function watchViewability(element: Element, report: (stage: Stage) => void): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  let ratio = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seen = false;
  let done = false;

  const evaluate = () => {
    clearTimeout(timer);
    if (done || document.hidden || ratio <= 0) return;
    if (!seen) {
      seen = true;
      report('visible');
    }
    if (ratio >= 0.5) {
      timer = setTimeout(() => {
        done = true;
        report('viewable');
      }, 1000);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
      evaluate();
    },
    { threshold: [0, 0.5, 1] }
  );
  observer.observe(element);
  document.addEventListener('visibilitychange', evaluate);

  return () => {
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener('visibilitychange', evaluate);
  };
}

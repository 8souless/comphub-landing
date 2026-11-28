// Scroll reveal for the acts below the stage: adds `is-in` to `.reveal` elements once visible.
// Safe without JS (content stays visible: the `.js` class gates the hidden state) and under reduced motion.

const ROOT_MARGIN = '0px 0px -12% 0px';

export function initReveal(doc: Document = document): void {
  doc.documentElement.classList.add('js');
  const items = Array.from(doc.querySelectorAll<HTMLElement>('.reveal'));
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver === 'undefined') {
    for (const el of items) el.classList.add('is-in');
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: ROOT_MARGIN, threshold: 0.08 },
  );
  for (const el of items) io.observe(el);
}

if (typeof document !== 'undefined') initReveal();

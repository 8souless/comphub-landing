import type { Effect } from './types';
import { DESK_CAMERA, parallaxRange } from './math';

/** The desk scene (plate + screen overlay + chibi move together, so the overlay stays on the glass). */
const SCENE = '#desk [data-fx~="parallax"]';
/** Partner mark backdrop and copy column: the other two depths. */
const LOGO = '#desk [data-desk-logo]';
const COPY = '#desk [data-desk-copy]';

/** Depth factors relative to the plate's drift: the backdrop moves further, the copy against it, gently. */
export const DESK_DEPTH = { logo: 2.4, copyPx: 28 } as const;

/** Effect 3: the desk camera. While the section crosses the viewport the scene (plate + screen + chibi, one box)
 * pushes in towards the monitor (scale DESK_CAMERA.from -> to around the transform-origin set in desk.css: a close
 * "primo piano" on the PC), while the partner mark and the copy drift at their own depths. Returns a cleanup
 * (gsap.context revert) that kills the tweens and their ScrollTriggers and clears the inline transforms. */
export const deskParallax: Effect = (root, { gsap }) => {
  const scene = root.querySelector<HTMLElement>(SCENE);
  const stage = scene?.closest<HTMLElement>('#desk');
  if (!scene || !stage) return undefined;
  const logo = root.querySelector<HTMLElement>(LOGO);
  const copy = root.querySelector<HTMLElement>(COPY);
  const { from, to } = parallaxRange();
  const scrollTrigger = { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: true };
  const ctx = gsap.context(() => {
    gsap.fromTo(
      scene,
      { yPercent: -from * DESK_CAMERA.drift, scale: DESK_CAMERA.from },
      { yPercent: -to * DESK_CAMERA.drift, scale: DESK_CAMERA.to, ease: 'none', scrollTrigger },
    );
    if (logo) {
      gsap.fromTo(
        logo,
        { yPercent: -from * DESK_DEPTH.logo },
        { yPercent: -to * DESK_DEPTH.logo, ease: 'none', scrollTrigger: { ...scrollTrigger } },
      );
    }
    if (copy) {
      gsap.fromTo(copy, { y: DESK_DEPTH.copyPx }, { y: -DESK_DEPTH.copyPx, ease: 'none', scrollTrigger: { ...scrollTrigger } });
    }
  });
  return () => ctx.revert();
};

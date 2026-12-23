import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Draggable } from 'gsap/Draggable';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, MotionPathPlugin, DrawSVGPlugin);
export { gsap, ScrollTrigger };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Entrance motion for a freshly rendered page. Returns a cleanup function. */
export function animatePage(root) {
  if (calm()) return () => {};
  const drags = [];
  const ctx = gsap.context(() => {
    const $ = (s) => gsap.utils.toArray(s, root);

    for (const el of $('[data-lines]')) {
      const hero = el.hasAttribute('data-now');
      SplitText.create(el, {
        type: hero ? 'chars' : 'lines', mask: hero ? undefined : 'lines', autoSplit: !hero, linesClass: 'line',
        onSplit: (s) => gsap.from(hero ? s.chars : s.lines, {
          yPercent: hero ? 40 : 105, opacity: hero ? 0 : 1, duration: hero ? 0.7 : 0.9, stagger: hero ? 0.03 : 0.09, ease: 'power3.out',
          scrollTrigger: hero ? undefined : { trigger: el, start: 'top 88%', once: true },
        }),
      });
    }
    for (const el of $('[data-polaroid]')) {
      gsap.from(el, { rotation: '+=14', y: 60, opacity: 0, duration: 0.9, ease: 'back.out(1.5)', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    }
    for (const el of $('[data-draw]')) {
      gsap.from(el.querySelector('path'), { drawSVG: '0%', duration: 1.8, delay: Number(el.dataset.draw) || 0, ease: 'power2.inOut', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    }

    const cards = $('[data-float]');
    if (cards.length) {
      gsap.from(cards, { y: 160, rotation: (i) => [-14, 12, 22][i] ?? 8, opacity: 0, duration: 1.1, stagger: 0.12, delay: 0.35, ease: 'back.out(1.2)' });
      const pills = $('[data-drop]');
      gsap.from(pills, { y: -260, rotation: '+=40', duration: 1, stagger: 0.13, delay: 0.9, ease: 'bounce.out' });
      gsap.from(pills, { opacity: 0, duration: 0.15, stagger: 0.13, delay: 0.9 });
      if (matchMedia('(pointer: fine)').matches) {
        for (const c of cards) {
          drags.push(...Draggable.create(c, {
            type: 'x,y', zIndexBoost: false, cursor: 'grab', activeCursor: 'grabbing', dragResistance: 0.35,
            onRelease() { gsap.to(this.target, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.45)' }); },
          }));
        }
      }
    }
  }, root);
  const settle = setTimeout(() => ScrollTrigger.refresh(), 400);
  return () => { clearTimeout(settle); drags.forEach((d) => d.kill()); ctx.revert(); };
}

export function wobble(jar) {
  if (calm()) return;
  const body = jar.querySelector('.jbody');
  gsap.timeline()
    .to(body, { rotation: 7, duration: 0.1, svgOrigin: '150 338' })
    .to(body, { rotation: 0, duration: 1.3, ease: 'elastic.out(1.4, 0.25)', svgOrigin: '150 338' })
    .fromTo(jar.querySelector('.jcork'), { y: -34 }, { y: 0, duration: 0.7, ease: 'bounce.out' }, 0)
    .fromTo(jar.querySelector('.jglow'), { opacity: 1 }, { opacity: 0.6, duration: 1.6 }, 0);
}

/** The paper folds, arcs over and drops into the jar. Resolves when it lands. */
export function dropNote(paper, jar) {
  if (calm()) return Promise.resolve();
  const a = paper.getBoundingClientRect(), b = jar.getBoundingClientRect();
  const fly = paper.cloneNode(true);
  fly.removeAttribute('id');
  fly.setAttribute('aria-hidden', 'true');
  Object.assign(fly.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 90, pointerEvents: 'none', transform: 'none' });
  document.body.append(fly);
  paper.style.visibility = 'hidden';
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * 0.2 - (a.top + a.height / 2);
  return new Promise((done) => {
    gsap.timeline({ onComplete: () => { fly.remove(); done(); } })
      .to(fly, { scaleY: 0.5, rotation: -6, duration: 0.35, ease: 'power2.in' })
      .to(fly, { scaleX: 0.3, scaleY: 0.22, rotation: 14, duration: 0.35, ease: 'power2.inOut' })
      .to(jar.querySelector('.jcork'), { y: -60, rotation: 24, transformOrigin: '80% 100%', duration: 0.35, ease: 'back.out(2)' }, '<')
      .to(fly, { motionPath: { path: [{ x: 0, y: 0 }, { x: dx * 0.45, y: Math.min(dy, 0) - 170 }, { x: dx, y: dy - 50 }, { x: dx, y: dy + b.height * 0.3 }], curviness: 1.2 }, rotation: 380, duration: 1.05, ease: 'power1.in' })
      .to(fly, { scale: 0.08, opacity: 0, duration: 0.2 }, '-=0.2')
      .set(jar.querySelector('.jcork'), { rotation: 0, y: 0 });
  });
}

import gsap from 'gsap';

// VolunteerHub card: one sample event screen goes through the four jobs.
// Design draws it, Build fills it in, AI clean-up wipes the generic look away, Testing uses it.
const SAY = [
  'I lay out the screens before building them.',
  'I build them in React, TypeScript and Node.js.',
  'I replace the generic AI look with clear, careful design.',
  'I use every feature and fix what breaks.',
];

export function startVolunteer(root, still) {
  const q = gsap.utils.selector(root);
  const steps = q('.vh-steps button'), say = q('.vh-say')[0], bars = q('.vh-steps i');
  let now = -1;
  const step = i => {
    if (i === now) return;
    now = i; say.textContent = SAY[i];
    steps.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  };

  const tl = gsap.timeline({ paused: true, repeat: 2, repeatDelay: 1.6, defaults: { ease: 'power3.out' }, onUpdate: () => {
    const t = tl.time(), l = tl.labels, at = [l.design, l.build, l.clean, l.test, tl.duration()];
    let k = 3; while (k && t < at[k]) k--;
    step(k);
    bars.forEach((b, i) => { b.style.transform = `scaleX(${gsap.utils.clamp(0, 1, (t - at[i]) / (at[i + 1] - at[i]))})`; });
  } });

  const wires = q('.wire > *'), cur = q('.cursor'), pen = q('.pen');
  gsap.set(wires, { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(q('.slop-p'), { transformOrigin: '50% 50%' });
  gsap.set(q('.tick, .new-face'), { transformOrigin: '50% 50%', scale: 0 });

  tl.addLabel('design')
    .set(q('.wire'), { opacity: 1 })
    .fromTo(pen, { x: 30, y: 40, opacity: 0 }, { opacity: 1, duration: 0.25 })
    .to(pen, { keyframes: [{ x: 440, y: 60 }, { x: 250, y: 190 }, { x: 140, y: 238 }, { x: 300, y: 238 }, { x: 130, y: 314 }, { x: 440, y: 314 }], duration: 2.3, ease: 'none' }, '<')
    .to(wires, { strokeDashoffset: 0, duration: 0.75, stagger: 0.23, ease: 'power2.inOut' }, '<')
    .to(pen, { opacity: 0, duration: 0.2 })
    .addLabel('build', '+=0.35')
    .fromTo(q('.slop-p'), { scale: 0.4, opacity: 0, y: 26 }, { scale: 1, opacity: 1, y: 0, duration: 0.6, stagger: 0.16, ease: 'back.out(1.8)' }, 'build')
    .to(q('.wire'), { opacity: 0, duration: 0.4 }, 'build+=0.7')
    .to(q('.slop-p'), { rotation: i => [0, -2, 3, -4, 0, 2][i % 6], duration: 0.5, stagger: 0.04, ease: 'sine.inOut' }, 'build+=1.5')
    .addLabel('clean', 'build+=2.6')
    .fromTo(q('.wipe'), { opacity: 0, x: 0 }, { opacity: 1, duration: 0.2 }, 'clean')
    .to(q('.wipe'), { x: 480, duration: 1.7, ease: 'power2.inOut' }, 'clean+=0.1')
    .to(q('.wipe'), { opacity: 0, duration: 0.2 }, 'clean+=1.7')
    .fromTo(q('#vh-in rect'), { attr: { width: 0 } }, { attr: { width: 480 }, duration: 1.7, ease: 'power2.inOut' }, 'clean+=0.1')
    .fromTo(q('#vh-out rect'), { attr: { x: 0 } }, { attr: { x: 480 }, duration: 1.7, ease: 'power2.inOut' }, 'clean+=0.1')
    .fromTo(q('.sun'), { y: 46 }, { y: 0, duration: 1.1 }, 'clean+=1')
    .fromTo(q('.tree'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.7, stagger: 0.12, ease: 'back.out(2)' }, 'clean+=0.8')
    .addLabel('test', 'clean+=2.6')
    .fromTo(cur, { x: 470, y: 400, opacity: 0 }, { x: 90, y: 246, opacity: 1, duration: 0.7, ease: 'power2.inOut' }, 'test')
    .to(q('.t1'), { scale: 1, duration: 0.4, ease: 'back.out(3)' })
    .to(cur, { x: 236, duration: 0.45, ease: 'power2.inOut' })
    .to(q('.t2'), { scale: 1, duration: 0.4, ease: 'back.out(3)' })
    .to(cur, { x: 376, y: 322, duration: 0.5, ease: 'power2.inOut' })
    .to(q('.join'), { scale: 0.93, transformOrigin: '50% 50%', duration: 0.1 })
    .to(q('.join'), { scale: 1, duration: 0.35, ease: 'back.out(3)' })
    .to(q('.join rect'), { fill: '#17794b', duration: 0.25 }, '<')
    .to(q('.join-a'), { opacity: 0, duration: 0.12 }, '<')
    .to(q('.join-b'), { opacity: 1, duration: 0.2 }, '<0.08')
    .to(q('.new-face'), { scale: 1, duration: 0.5, ease: 'back.out(2.6)' }, '<')
    .to(q('.t3'), { scale: 1, duration: 0.4, ease: 'back.out(3)' }, '<0.25')
    .to(cur, { x: 430, y: 400, opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=0.3')
    .to({}, { duration: 0.5 });

  const starts = () => [0, tl.labels.build, tl.labels.clean, tl.labels.test];
  const ends = () => [tl.labels.build - 0.05, tl.labels.clean - 0.05, tl.labels.test - 0.05, tl.duration()];
  if (still) tl.time(tl.duration());
  steps.forEach((b, i) => b.addEventListener('click', () => {
    if (still) tl.time(ends()[i]);
    else { if (tl.totalProgress() === 1) tl.restart(); tl.time(starts()[i]); tl.play(); }
  }));
  if (!still) {
    tl.time(0); step(0);
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) tl.pause(); else if (tl.totalProgress() < 1) tl.play();
    }, { threshold: 0.5 }).observe(root.querySelector('svg'));
  }
}

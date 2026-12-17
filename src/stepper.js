import gsap from 'gsap';

// Shared player for the product cards: a looping GSAP story split into labelled
// steps, with a line of text, progress bars, and buttons that jump to a step.
export function stepper(root, { names, say, build, still }) {
  const q = gsap.utils.selector(root);
  const steps = q('.vh-steps button'), line = q('.vh-say')[0], bars = q('.vh-steps i');
  let now = -1;
  const tl = gsap.timeline({ paused: true, repeat: 2, repeatDelay: 1.8, defaults: { ease: 'power3.out' }, onUpdate: () => {
    const t = tl.time(), at = marks();
    let k = names.length - 1; while (k && t < at[k]) k--;
    if (k !== now) { now = k; line.textContent = say[k]; steps.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); }
    bars.forEach((b, i) => { b.style.transform = `scaleX(${gsap.utils.clamp(0, 1, (t - at[i]) / (at[i + 1] - at[i]))})`; });
  } });
  const marks = () => [...names.map(n => tl.labels[n]), tl.duration()];
  build(tl, q);
  steps.forEach((b, i) => b.addEventListener('click', () => {
    const at = marks();
    if (still) return tl.time(i === names.length - 1 ? tl.duration() : at[i + 1] - 0.35);
    if (tl.totalProgress() === 1) tl.restart();
    tl.time(at[i]); tl.play();
  }));
  if (still) return tl.time(tl.duration());
  tl.time(0.001);
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) tl.pause(); else if (tl.totalProgress() < 1) tl.play();
  }, { threshold: 0.5 }).observe(q('.scene')[0]);
  return tl;
}

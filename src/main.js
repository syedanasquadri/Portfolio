import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero -------------------------------------------------------------------
const status = $('#wave-status'), sendBtn = $('#send');
import('./hero.js').then(({ startHero }) => {
  const hero = startHero({
    canvas: $('#field'), host: $('.hero'), still,
    onState: ({ alerted, accepted }) => {
      status.textContent = accepted ? `${alerted} alerted. One said yes.` : `${alerted} nearest donors alerted`;
    },
  });
  sendBtn.addEventListener('click', hero.send);
}).catch(() => { $('.hero').classList.add('no-gl'); });

if (!still) gsap.from('.hero h1 .line > span', { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09, delay: 0.1 });

// DUA: pinned walk through the real screens on wide windows ----------------
const mm = gsap.matchMedia();
mm.add('(min-width: 960px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)', () => {
  const root = $('.dua'), steps = $$('.dua-step'), shots = $$('.phone img');
  root.classList.add('is-live');
  let now = -1;
  const show = i => {
    if (i === now) return;
    now = i;
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
    shots.forEach((s, k) => gsap.to(s, { yPercent: k === i ? 0 : k < i ? -22 : 100, autoAlpha: k > i ? 1 : k === i ? 1 : 0.999, duration: 0.75, ease: 'power3.inOut', overwrite: true }));
  };
  shots.forEach((s, k) => gsap.set(s, { yPercent: k ? 100 : 0 }));
  show(0);
  const st = ScrollTrigger.create({
    trigger: '.dua-stage', start: 'top top', end: '+=2400', pin: true,
    onUpdate: s => { show(Math.min(3, Math.floor(s.progress * 4))); gsap.set('.dua-bar i', { scaleY: s.progress }); },
  });
  const go = steps.map((s, i) => { const f = () => scrollTo({ top: st.start + (st.end - st.start) * (i / 4 + 0.1), behavior: 'smooth' }); s.addEventListener('click', f); return f; });
  return () => { root.classList.remove('is-live'); steps.forEach((s, i) => { s.classList.remove('on'); s.removeEventListener('click', go[i]); }); gsap.set(shots, { clearProps: 'all' }); };
});

// Phones and tablets: swiping a screen shows its step
mm.add('(max-width: 959px)', () => {
  const root = $('.dua'), rail = $('.phone'), shots = $$('img', rail), steps = $$('.dua-step');
  const dots = document.createElement('div');
  dots.className = 'dots-nav';
  shots.forEach((im, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.ariaLabel = `Show step ${i + 1}: ${$('strong', steps[i]).textContent}`;
    b.onclick = () => rail.scrollTo({ left: im.offsetLeft - rail.offsetLeft - (rail.clientWidth - im.clientWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    dots.append(b);
  });
  rail.after(dots); root.classList.add('is-swipe');
  const sync = () => {
    const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2;
    const gaps = shots.map(m => { const b = m.getBoundingClientRect(); return Math.abs(b.left + b.width / 2 - mid); });
    const k = gaps.indexOf(Math.min(...gaps));
    steps.forEach((s, i) => s.classList.toggle('on', i === k));
    [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === k));
  };
  rail.addEventListener('scroll', sync, { passive: true }); sync();
  return () => { rail.removeEventListener('scroll', sync); dots.remove(); root.classList.remove('is-swipe'); steps.forEach(s => s.classList.remove('on')); };
});

// Phone menu
const nav = $('.nav'), menuBtn = $('.menu-btn');
const menu = open => {
  nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu'; document.documentElement.style.overflow = open ? 'hidden' : '';
};
menuBtn.addEventListener('click', () => menu(!nav.classList.contains('open')));
$$('.nav a').forEach(a => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); menuBtn.focus(); } });
matchMedia('(min-width: 820px)').addEventListener('change', () => menu(false));

// Stacked builds: the covered card steps back as the next one arrives -------
mm.add('(min-width: 960px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)', () => {
  const cards = $$('.build');
  cards.slice(0, -1).forEach((c, i) => gsap.to(c.firstElementChild, {
    scale: 0.94, ease: 'none',
    scrollTrigger: { trigger: cards[i + 1], start: 'top 90%', end: 'top 12%', scrub: true },
  }));
});

// Campaign rows: one open at a time ----------------------------------------
const rows = $$('.camp');
const setRow = (row, open) => {
  const b = $('button', row), p = $('.camp-more', row);
  b.setAttribute('aria-expanded', open); p.inert = !open; row.classList.toggle('open', open);
  gsap.to(p, { height: open ? 'auto' : 0, duration: still ? 0 : 0.45, ease: 'power3.inOut', overwrite: true, onComplete: () => ScrollTrigger.refresh() });
};
rows.forEach((row, i) => {
  if (i) { gsap.set($('.camp-more', row), { height: 0 }); $('.camp-more', row).inert = true; $('button', row).setAttribute('aria-expanded', 'false'); }
  else row.classList.add('open');
  $('button', row).addEventListener('click', () => {
    const open = !row.classList.contains('open');
    rows.forEach(r => r !== row && r.classList.contains('open') && setRow(r, false));
    setRow(row, open);
  });
});

// Nav colour follows the section under it ------------------------------------
$$('[data-nav]').forEach(s => ScrollTrigger.create({
  trigger: s, start: 'top 40px', end: 'bottom 40px',
  onToggle: st => st.isActive && (document.documentElement.dataset.navOn = s.dataset.nav),
}));

// Liquid metal button loads only when the contact section is close ------------
const lm = $('#stage');
new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); import('./liquid-metal.js'); } }, { rootMargin: '400px' }).observe(lm);

document.fonts.ready.then(() => ScrollTrigger.refresh());

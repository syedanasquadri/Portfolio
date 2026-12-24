import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startVolunteer } from './volunteer.js';
import { startDarpan } from './darpan.js';
import { startHandbook } from './handbook.js';
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero -------------------------------------------------------------------
const status = $('#wave-status'), sendBtn = $('#send');
import('./hero.js').then(({ startHero }) => {
  const hero = startHero({
    canvas: $('#field'), host: $('.hero'), still,
    onState: ({ alerted, accepted }) => {
      status.textContent = accepted ? 'Donor found! The big white flower said yes.'
        : alerted === 10 ? 'Asking the 10 nearest donors, shown in red.' : `No reply yet, so it asks 10 more. ${alerted} asked.`;
      sendBtn.textContent = accepted ? 'Play again' : 'Playing';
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
  const go = steps.map((s, i) => { const f = () => gsap.to({ y: scrollY }, { y: st.start + (st.end - st.start) * (i / 4 + 0.1), duration: 0.6, ease: 'power2.inOut', onUpdate() { scrollTo(0, this.targets()[0].y); } }); s.addEventListener('click', f); return f; });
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
$('.nav-name').addEventListener('click', () => menu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); menuBtn.focus(); } });
matchMedia('(min-width: 820px)').addEventListener('change', () => menu(false));

// Links inside the page, and the menu highlight that follows the section on screen
const secs = $$('[data-sec]'), links = $$('#menu a'), pill = $('.nav-pill');
let here = '', held = '', ride;
const mark = id => {
  const a = links.find(l => l.hash === '#' + id);
  links.forEach(l => l === a ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
  if (a) { pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`; }
  pill.style.opacity = a ? 1 : 0; here = id;
};
const track = () => {
  let id = 'top';
  for (const s of secs) if (s.getBoundingClientRect().top <= innerHeight * 0.4) id = s.dataset.sec;
  if (held) return;
  if (id !== here) mark(id);
};
const release = () => { ride?.kill(); ride = null; held = ''; track(); };
const glide = y => {
  ride?.kill();
  const at = { y: scrollY }, to = Math.min(y, document.documentElement.scrollHeight - innerHeight);
  ride = gsap.to(at, { y: to, duration: still ? 0 : Math.min(1.3, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, at.y), onComplete: release });
};
// Wheel, touch or keys take over from a menu scroll at once
['wheel', 'touchstart', 'keydown'].forEach(n => addEventListener(n, () => held && release(), { passive: true }));
addEventListener('scroll', track, { passive: true });
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.hash.slice(1), to = document.getElementById(id);
  if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if (a.closest('#menu')) menu(false);
  held = id; mark(id); glide(id === 'top' ? 0 : to.getBoundingClientRect().top + scrollY);
  if (a.matches('.skip')) { to.tabIndex = -1; to.focus({ preventScroll: true }); }
  try { history.replaceState(null, '', a.hash); } catch {}
}));
const remark = () => here && mark(here);
addEventListener('resize', remark); document.fonts.ready.then(remark); track();

// Stacked builds: the covered card steps back as the next one arrives -------
mm.add('(min-width: 960px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)', () => {
  const cards = $$('.build');
  cards.slice(0, -1).forEach((c, i) => gsap.to(c.firstElementChild, {
    scale: 0.94, ease: 'none',
    scrollTrigger: { trigger: cards[i + 1], start: 'top 90%', end: 'top 12%', scrub: true },
  }));
});

startVolunteer($('#vh-demo'), still);
startDarpan($('#dar-demo'), still);
startHandbook($('#bvc-demo'), still);

// Explain My App: the tour recording plays while it is on screen, until someone pauses it
{
  const clip = $('.clip video'), btn = $('.clip-btn');
  let paused = still;
  const label = () => { btn.textContent = clip.paused ? 'Play tour' : 'Pause tour'; };
  clip.addEventListener('play', label); clip.addEventListener('pause', label);
  btn.addEventListener('click', () => { paused = !clip.paused; paused ? clip.pause() : clip.play().catch(() => {}); });
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) clip.pause(); else if (!paused) clip.play().catch(() => {});
  }, { threshold: 0.4 }).observe(clip);
}

// Reels play in the page with Instagram's player. Some networks block Instagram and put another
// page in its place, so the picture stays on top until the player itself reports in.
if (window.top === window) {
  const waiting = new Map();
  addEventListener('message', e => {
    if (e.origin !== 'https://www.instagram.com') return;
    for (const [frame, box] of waiting) if (frame.contentWindow === e.source) {
      waiting.delete(frame); $('.reel-note', box).textContent = ''; box.classList.add('ready');
    }
  });
  const near = new IntersectionObserver((seen, ob) => seen.forEach(({ isIntersecting, target: box }) => {
    if (!isIntersecting) return;
    ob.unobserve(box);
    const reel = box.closest('[data-reel]'), frame = document.createElement('iframe');
    frame.title = $('strong', reel).textContent;
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true; frame.setAttribute('scrolling', 'no');
    waiting.set(frame, box);
    const blocked = () => { $('.reel-note', box).textContent = 'This network blocks Instagram, so the video can\'t play here.'; };
    frame.addEventListener('load', () => {
      // If we can read the page inside, it is not Instagram's
      let ours = false;
      try { ours = !!frame.contentWindow.location.href; } catch {}
      if (ours) { waiting.delete(frame); frame.remove(); blocked(); }
    });
    setTimeout(() => waiting.has(frame) && blocked(), 10000);
    frame.src = `https://www.instagram.com/reel/${reel.dataset.reel}/embed/`;
    box.append(frame);
  }), { rootMargin: '500px' });
  $$('.reel-frame').forEach(b => near.observe(b));
}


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

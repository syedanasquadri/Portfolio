import gsap from 'gsap';
import { stepper } from './stepper.js';

// Beyond Vibe Coding: AI writes code fast, the reader learns to spot and fix what is wrong with it.
export const startHandbook = (root, still) => stepper(root, {
  still,
  names: ['ask', 'read', 'fix', 'ship'],
  say: [
    'AI writes the code in seconds. It looks finished.',
    'You read it line by line and find what is wrong.',
    'You tell AI exactly what to change.',
    'You test it yourself, then put it live.',
  ],
  build(tl, q) {
    const lines = q('.ln:not(.new)'), type = (el, d, at) => tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: d, ease: 'steps(24)' }, at);
    const notes = q('.note'), show = (n, at) => tl.fromTo(notes[n], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'back.out(1.8)', immediateRender: false }, at);
    const hide = (n, at) => tl.to(notes[n], { autoAlpha: 0, y: -8, duration: 0.25 }, at);
    gsap.set(notes, { autoAlpha: 0 }); gsap.set(q('.new'), { clipPath: 'inset(0 100% 0 0)' });

    tl.addLabel('ask');
    type(q('.ask span'), 0.9, 'ask+=0.2');
    lines.forEach((l, i) => type(l, 0.28, `ask+=${1.35 + i * 0.26}`));
    show(0, 'ask+=2.75');
    tl.addLabel('read', 'ask+=4'); hide(0, 'read');
    tl.to(q('.scan'), { opacity: 1, duration: 0.2 }, 'read')
      .fromTo(q('.scan'), { yPercent: 0 }, { yPercent: 0, duration: 0.35 }, 'read')
      .to(q('.bad1'), { backgroundColor: 'rgb(226 75 75 / .28)', duration: 0.25 }, 'read+=0.35');
    show(1, 'read+=0.45'); hide(1, 'read+=2.3');
    tl.to(q('.scan'), { yPercent: 100, duration: 0.3 }, 'read+=2.3').to(q('.scan'), { yPercent: 200, duration: 0.3 }, 'read+=2.65')
      .to(q('.bad2'), { backgroundColor: 'rgb(226 75 75 / .28)', duration: 0.25 }, 'read+=2.95');
    show(2, 'read+=3.05'); hide(2, 'read+=4.9');
    tl.to(q('.scan'), { opacity: 0, duration: 0.2 }, 'read+=4.9')
      .addLabel('fix', 'read+=5.1');
    [['.bad1', '.new1', 0], ['.bad2', '.new2', 0.75]].forEach(([a, b, d]) => {
      tl.to(q(a + ' .old'), { clipPath: 'inset(0 0% 0 100%)', duration: 0.25, ease: 'none' }, `fix+=${d + 0.1}`)
        .to(q(a), { backgroundColor: 'rgb(64 170 110 / .26)', duration: 0.3 }, `fix+=${d + 0.35}`);
      type(q(b), 0.45, `fix+=${d + 0.35}`);
    });
    show(3, 'fix+=1.4');
    tl.addLabel('ship', 'fix+=3'); hide(3, 'ship');
    tl.fromTo(q('.checks li'), { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.4 }, 'ship+=0.2')
      .fromTo(q('.checks svg'), { scale: 0 }, { scale: 1, duration: 0.4, stagger: 0.4, ease: 'back.out(3)' }, 'ship+=0.35')
      .fromTo(q('.live'), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2.4)' }, 'ship+=1.5')
      .to({}, { duration: 0.6 });
  },
});

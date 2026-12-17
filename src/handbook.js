import gsap from 'gsap';
import { stepper } from './stepper.js';

// Beyond Vibe Coding: a beginner drives from an idea to a live app with AI as the passenger.
// Each pothole is a mistake the handbook warns about; a good habit covers it.
const STOPS = [0, -400, -960, -1520, -2080];

export const startHandbook = (root, still) => stepper(root, {
  still,
  names: ['idea', 'plan', 'build', 'launch'],
  say: [
    'You start with only an idea. You drive, and AI helps.',
    'Pothole: asking for the whole app at once. Plan small steps instead.',
    'Pothole: accepting code you don\'t understand. Ask AI to explain it, and you learn.',
    'Pothole: believing AI when it says it works. Test it yourself, then launch.',
  ],
  build(tl, q) {
    const pop = 'back.out(2)', talk = q('.talk');
    gsap.set(talk, { opacity: 0, transformOrigin: '20% 100%' });
    gsap.set(q('.warn'), { scale: 0, transformOrigin: '50% 100%' });
    gsap.set(q('.plank'), { y: -230, opacity: 0, transformOrigin: '50% 50%' });
    gsap.set(q('.wheel2'), { transformOrigin: '50% 50%' });
    gsap.set(q('.bit'), { opacity: 0 });
    let spin = 0;
    const say = (i, at) => tl.fromTo(talk[i], { opacity: 0, scale: 0.7, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: pop, immediateRender: false }, at);
    const hush = (ids, at) => tl.to(ids.map(i => talk[i]), { opacity: 0, duration: 0.2 }, at);
    const drive = (n, d, at) => {
      spin += STOPS[n - 1] - STOPS[n];
      tl.to(q('.world'), { x: STOPS[n], duration: d, ease: 'power2.inOut' }, at)
        .to(q('.far'), { x: STOPS[n] * 0.22, duration: d, ease: 'power2.inOut' }, at)
        .to(q('.wheel2'), { rotation: (spin / 17) * 57.3, duration: d, ease: 'power2.inOut' }, at)
        .fromTo(q('.car-body'), { y: 0 }, { y: -2.5, duration: 0.13, repeat: 2 * Math.round(d / 0.26) - 1, yoyo: true, ease: 'sine.inOut', immediateRender: false }, at);
    };
    // the car brakes, AI makes its offer, you answer, the habit covers the hole
    const hole = (k, label, at) => {
      tl.addLabel(label, at);
      drive(k + 1, 1.5, label);
      tl.to(q('.car'), { rotation: 3, transformOrigin: '80% 100%', duration: 0.12 }, `${label}+=1.3`).to(q('.car'), { rotation: 0, duration: 0.35, ease: 'back.out(3)' }, `${label}+=1.42`)
        .to(q('.warn')[k], { scale: 1, duration: 0.45, ease: pop }, `${label}+=1.35`);
      say(2 + k * 2, `${label}+=1.6`);
      say(3 + k * 2, `${label}+=2.9`);
      tl.to(q('.plank')[k], { opacity: 1, duration: 0.1 }, `${label}+=3.7`)
        .to(q('.plank')[k], { y: 0, duration: 0.6, ease: 'bounce.out' }, `${label}+=3.7`)
        .to(q('.warn')[k], { scale: 0, duration: 0.25, ease: 'back.in(2)' }, `${label}+=3.9`);
      hush([2 + k * 2, 3 + k * 2], `${label}+=5.1`);
    };

    tl.addLabel('idea', 0);
    tl.fromTo(q('.car'), { x: -230 }, { x: 0, duration: 0.9 }, 0);
    say(0, 0.8); say(1, 2); hush([0, 1], 3.9);
    hole(0, 'plan', 4.1);
    hole(1, 'build', 9.5);
    hole(2, 'launch', 14.9);
    drive(4, 1.9, 'launch+=5.2');
    say(8, 'launch+=7.1');
    tl.fromTo(q('.app-on'), { opacity: 0 }, { opacity: 1, duration: 0.25 }, 'launch+=6.9')
      .set(q('.bit'), { opacity: 1 }, 'launch+=7')
      .fromTo(q('.bit'), { x: 0, y: 0, rotation: 0 }, { x: i => Math.cos(i * 2.4) * (60 + (i % 5) * 26), y: i => -60 - (i % 4) * 34, rotation: i => i * 70, duration: 0.7, ease: 'power3.out', immediateRender: false }, 'launch+=7')
      .to(q('.bit'), { y: 130, rotation: '+=200', opacity: 0, duration: 1.3, ease: 'power1.in' }, 'launch+=7.7')
      .to(q('.car'), { y: -16, duration: 0.2, repeat: 3, yoyo: true, ease: 'power2.out' }, 'launch+=7.2')
      .to({}, { duration: 0.5 });
  },
});

import gsap from 'gsap';
import { stepper } from './stepper.js';

// Darpan Traders: one order travels from a shop's phone to the wholesaler and back.
export const startDarpan = (root, still) => stepper(root, {
  still,
  names: ['pick', 'send', 'accept', 'deliver'],
  say: [
    'A shop owner adds stock by the case.',
    'Darpan Traders gets the order straight away.',
    'They accept it, and the shop sees that at once.',
    'The shop follows the order until it arrives.',
  ],
  build(tl, q) {
    const tap = q('.tap'), pop = 'back.out(2.6)';
    gsap.set(q('.good, .qty, .step-dot, .parcel, .o-card, .tap'), { transformOrigin: '50% 50%' });
    gsap.set(q('.qty'), { scale: 0 });
    const press = (x, y, at) => tl
      .fromTo(tap, { x, y, scale: 1.7, opacity: 0 }, { scale: 1, opacity: 0.45, duration: 0.2, immediateRender: false }, at)
      .to(tap, { scale: 0.6, opacity: 0, duration: 0.3 });

    tl.addLabel('pick')
      .fromTo(q('.good'), { scale: 0.5, opacity: 0, y: 20 }, { scale: 1, opacity: 1, y: 0, duration: 0.5, stagger: 0.09, ease: 'back.out(1.7)' }, 'pick');
    press(85, 134, 'pick+=0.95');
    tl.to(q('.q1'), { scale: 1, duration: 0.35, ease: pop }, 'pick+=1.1')
      .fromTo(q('.bar'), { y: 70 }, { y: 0, duration: 0.5 }, 'pick+=1.15');
    press(85, 134, 'pick+=1.6');
    tl.set(q('.q1a, .c1'), { opacity: 0 }, 'pick+=1.75').set(q('.q1b, .c2'), { opacity: 1 }, 'pick+=1.75')
      .fromTo(q('.q1'), { scale: 1.35 }, { scale: 1, duration: 0.3, immediateRender: false }, 'pick+=1.75');
    press(177, 242, 'pick+=2.2');
    tl.to(q('.q4'), { scale: 1, duration: 0.35, ease: pop }, 'pick+=2.35')
      .set(q('.c2'), { opacity: 0 }, 'pick+=2.35').set(q('.c3'), { opacity: 1 }, 'pick+=2.35');

    tl.addLabel('send', 'pick+=3.2');
    press(112, 296, 'send');
    tl.fromTo(q('.parcel'), { x: 112, y: 290, scale: 0, rotation: -30 }, { scale: 1, duration: 0.3, ease: pop }, 'send+=0.2')
      .to(q('.parcel'), { x: 368, duration: 0.85, ease: 'power1.inOut' }, 'send+=0.45')
      .to(q('.parcel'), { y: 60, duration: 0.42, ease: 'power2.out' }, 'send+=0.45')
      .to(q('.parcel'), { y: 130, duration: 0.43, ease: 'power2.in' }, 'send+=0.87')
      .to(q('.parcel'), { rotation: 340, duration: 0.85, ease: 'none' }, 'send+=0.45')
      .to(q('.parcel'), { scale: 0, duration: 0.15 }, 'send+=1.3')
      .to(q('.shop-a'), { x: -210, duration: 0.6, ease: 'power3.inOut' }, 'send+=0.5')
      .fromTo(q('.shop-b'), { x: 210 }, { x: 0, duration: 0.6, ease: 'power3.inOut' }, 'send+=0.5')
      .fromTo(q('.s1'), { scale: 0 }, { scale: 1, duration: 0.4, ease: pop }, 'send+=1.05')
      .to(q('.none'), { opacity: 0, duration: 0.15 }, 'send+=1.2')
      .fromTo(q('.o-card'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.9)' }, 'send+=1.25')
      .fromTo(q('.admin'), { rotation: 0, transformOrigin: '50% 50%' }, { rotation: 2, duration: 0.06, repeat: 7, yoyo: true, ease: 'none' }, 'send+=1.3')
      .set(q('.admin'), { rotation: 0 });

    tl.addLabel('accept', 'send+=2.9');
    press(368, 234, 'accept');
    tl.to(q('.acc rect'), { attr: { fill: '#17794b' }, duration: 0.25 }, 'accept+=0.2')
      .to(q('.acc-a'), { opacity: 0, duration: 0.1 }, 'accept+=0.2').to(q('.acc-b'), { opacity: 1, duration: 0.2 }, 'accept+=0.28')
      .fromTo(q('.beam'), { opacity: 1, attr: { x1: 262, x2: 262 } }, { attr: { x1: 218 }, duration: 0.25, ease: 'none', immediateRender: false }, 'accept+=0.45')
      .to(q('.beam'), { attr: { x2: 218 }, duration: 0.25, ease: 'none' }, 'accept+=0.7').set(q('.beam'), { opacity: 0 })
      .fromTo(q('.prog'), { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1 / 3, duration: 0.4 }, 'accept+=0.85')
      .fromTo(q('.s2'), { scale: 0 }, { scale: 1, duration: 0.4, ease: pop }, 'accept+=1.1');

    tl.addLabel('deliver', 'accept+=2.3')
      .fromTo(q('.truck'), { x: 490 }, { x: 70, duration: 2.5, ease: 'power1.inOut' }, 'deliver')
      .fromTo(q('.wheel'), { rotation: 0, transformOrigin: '50% 50%' }, { rotation: -1080, duration: 2.5, ease: 'power1.inOut' }, 'deliver')
      .fromTo(q('.truck-body'), { y: 0 }, { y: -2, duration: 0.12, repeat: 19, yoyo: true, ease: 'sine.inOut' }, 'deliver')
      .to(q('.prog'), { scaleY: 2 / 3, duration: 0.5 }, 'deliver+=0.3')
      .fromTo(q('.s3'), { scale: 0 }, { scale: 1, duration: 0.4, ease: pop }, 'deliver+=0.65')
      .to(q('.prog'), { scaleY: 1, duration: 0.5 }, 'deliver+=2.4')
      .fromTo(q('.s4'), { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, 'deliver+=2.75')
      .to({}, { duration: 0.6 });
  },
});

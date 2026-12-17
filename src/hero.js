import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Shape, ExtrudeGeometry, MeshStandardMaterial,
  InstancedMesh, Object3D, PMREMGenerator, PointLight, DirectionalLight, Raycaster, Plane, Vector2,
  Vector3, PlaneGeometry, Mesh, DynamicDrawUsage, ACESFilmicToneMapping,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// A bidri-style field: silver pieces set into blackened metal. Sending a request
// runs the rule DUA uses: alert the 10 nearest, then 10 more, a little farther out.
const WAVE = 10, WAVES = 4, WAVE_GAP = 0.95;

const SILVER = new Color('#c3ccd2'), ALERT = new Color('#d4152f'), YES = new Color('#ffffff');

function flower(petals, outer, inner) {
  const s = new Shape();
  const step = (Math.PI * 2) / petals;
  for (let i = 0; i < petals; i++) {
    const a = i * step - step / 2, b = a + step, m = a + step / 2;
    const p = (r, t) => [Math.cos(t) * r, Math.sin(t) * r];
    if (!i) s.moveTo(...p(inner, a));
    s.bezierCurveTo(...p(outer * 0.8, a + step * 0.02), ...p(outer * 0.92, m - step * 0.2), ...p(outer, m));
    s.bezierCurveTo(...p(outer * 0.92, m + step * 0.2), ...p(outer * 0.8, b - step * 0.02), ...p(inner, b));
  }
  return s;
}
function leaf(len, wide) {
  const s = new Shape();
  s.moveTo(0, -len);
  s.quadraticCurveTo(wide, 0, 0, len);
  s.quadraticCurveTo(-wide, 0, 0, -len);
  return s;
}
const solid = (shape, depth, bevel) => {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 });
  g.center();
  return g;
};

export function startHero({ canvas, host, onState, still }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene();
  scene.background = new Color('#101317');
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.5;

  const cam = new PerspectiveCamera(32, 1, 0.1, 100);
  const ground = new Mesh(new PlaneGeometry(90, 90), new MeshStandardMaterial({ color: '#0a0c0f', roughness: 0.85, metalness: 0 }));
  ground.position.z = -0.1;
  scene.add(ground);
  const key = new DirectionalLight('#dfe9f2', 1.1); key.position.set(-6, 8, 9); scene.add(key);
  const lamp = new PointLight('#f4f8ff', 46, 18, 1.7); lamp.position.set(4, 1, 3.2); scene.add(lamp);

  const metal = () => new MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.27 });
  // Hexagonal lattice: a flower on each node, leaves on the links between nodes.
  const G = 1.5, H = G * Math.sqrt(3) / 2, nodes = [], links = [];
  for (let r = -12; r <= 18; r++) for (let c = -20; c <= 20; c++) {
    const x = c * G + (r & 1 ? G / 2 : 0), y = r * H;
    nodes.push({ x, y, rot: 0 });
    for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3])
      links.push({ x: x + Math.cos(a) * G / 2, y: y + Math.sin(a) * G / 2, rot: a - Math.PI / 2 });
  }
  const mk = (geo, list) => {
    const m = new InstancedMesh(geo, metal(), list.length);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    list.forEach((_, i) => m.setColorAt(i, SILVER));
    scene.add(m);
    return m;
  };
  const flowers = mk(solid(flower(8, 0.4, 0.13), 0.015, 0.06), nodes);
  const leaves = mk(solid(leaf(0.17, 0.075), 0.005, 0.03), links);

  const o = new Object3D(), col = new Color(), v = new Vector3();
  const look = new Vector3();
  let small = false;

  function layout() {
    const w = host.clientWidth, h = host.clientHeight;
    small = w < 820;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 1.5));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = small ? 44 : 32;
    cam.position.set(small ? 0 : -2.2, small ? -13 : -11.6, small ? 18.5 : 13.2);
    look.set(small ? 0 : -0.6, small ? 0.6 : 0.4, 0);
    cam.up.set(0.08, 1, 0);
    cam.lookAt(look);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // Keep the words clear: pieces shrink to nothing where the headline sits.
    const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
    const top = 1 - 2 * (host.querySelector('.actions').getBoundingClientRect().bottom - host.getBoundingClientRect().top + 26) / h;
    lamp.intensity = small ? 22 : 46;
    for (const n of [...nodes, ...links]) {
      v.set(n.x, n.y, 0).project(cam);
      n.sx = v.x; n.sy = v.y;
      n.room = small ? ss(top, top - 0.16, v.y) : ss(0.14, 0.5, v.x - v.y * 0.06);
      n.on = n.room > 0.01 && Math.abs(v.x) < 1.12 && Math.abs(v.y) < 1.15;
    }
    liveN = nodes.filter(n => n.on); liveL = links.filter(n => n.on);
    flowers.count = liveN.length; leaves.count = liveL.length;
    paintAll = true;
  }

  let liveN = [], liveL = [], paintAll = true, t = 0, born = -1, wave = null, stopped = false;
  const ptr = new Vector2(0.5, 0), want = new Vector3(4, 1, 3.2);
  const ray = new Raycaster(), flat = new Plane(new Vector3(0, 0, 1), 0), hit = new Vector3();

  const at = (cx, cy) => {
    const b = host.getBoundingClientRect();
    ptr.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
    return ray.ray.intersectPlane(flat, hit);
  };

  function send(x, y) {
    const near = nodes.filter(n => n.room > 0.55 && Math.abs(n.sx) < 0.97 && Math.abs(n.sy) < 0.95)
      .map(n => ({ n, d: Math.hypot(n.x - x, n.y - y) })).sort((a, b) => a.d - b.d);
    const total = Math.min(WAVES - 1, Math.floor(near.length / WAVE));
    if (!total) return;
    nodes.forEach(n => { n.lit = undefined; n.yes = false; });
    const alerted = near.slice(0, total * WAVE);
    alerted.forEach((e, i) => { e.n.lit = t + Math.floor(i / WAVE) * WAVE_GAP + (i % WAVE) * 0.035; });
    const last = alerted.slice(-WAVE).sort((a, b) => Math.hypot(a.n.sx - (small ? 0 : 0.7), a.n.sy) - Math.hypot(b.n.sx - (small ? 0 : 0.7), b.n.sy));
    const pick = last[0].n;
    pick.yes = true;
    wave = { start: t, total, said: 0, done: t + total * WAVE_GAP + 0.5, end: t + total * WAVE_GAP + 5 };
    if (still) { t = wave.done + 0.6; paintAll = true; step(0); onState({ alerted: total * WAVE, accepted: true }); renderer.render(scene, cam); }
  }

  const back = u => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
  function step(dt) {
    t += dt;
    if (born < 0) born = t;
    const intro = still ? 9 : t - born;
    const moving = intro < 2.6 || wave || paintAll;
    if (wave) {
      const k = Math.min(wave.total, Math.floor((t - wave.start) / WAVE_GAP) + 1);
      if (k > wave.said && t < wave.done) { wave.said = k; onState({ alerted: k * WAVE, accepted: false }); }
      if (t >= wave.done && !wave.ok) { wave.ok = true; onState({ alerted: wave.total * WAVE, accepted: true }); }
    }
    if (moving) {
      liveN.forEach((n, i) => {
        let s = n.on ? n.room : 0;
        const u = Math.min(1, Math.max(0, (intro - 0.15 - Math.hypot(n.sx - 0.6, n.sy) * 0.75) / 0.7));
        s *= u ? back(u) : 0;
        let z = 0, flip = 0;
        col.copy(SILVER);
        if (n.lit !== undefined && wave) {
          const a = Math.min(1, Math.max(0, (t - n.lit) / 0.55));
          const off = Math.min(1, Math.max(0, (t - wave.done - 0.1) / 0.8));
          flip = (1 - Math.pow(1 - a, 3)) * Math.PI;
          z = Math.sin(a * Math.PI) * 0.5;
          col.lerp(ALERT, a);
          const fade = Math.min(1, Math.max(0, (t - wave.end) / 0.9));
          if (n.yes) { z += off * 0.55; s *= 1 + off * 0.75; col.lerp(YES, off); }
          if (fade) { col.lerp(SILVER, fade); if (n.yes) { z *= 1 - fade; s /= 1 + fade * 0.75; } }
        }
        o.position.set(n.x, n.y, z);
        o.rotation.set(flip, 0, (1 - u) * 1.2);
        o.scale.setScalar(Math.max(s, 0.0001));
        o.updateMatrix();
        flowers.setMatrixAt(i, o.matrix); flowers.setColorAt(i, col);
      });
      if (intro < 2.7 || paintAll) {
        liveL.forEach((n, i) => {
          const u = Math.min(1, Math.max(0, (intro - 0.5 - Math.hypot(n.sx - 0.6, n.sy) * 0.75) / 0.6));
          o.position.set(n.x, n.y, -0.03); o.rotation.set(0, 0, n.rot);
          o.scale.setScalar(Math.max((n.on ? n.room : 0) * u, 0.0001)); o.updateMatrix();
          leaves.setMatrixAt(i, o.matrix);
        });
        leaves.instanceMatrix.needsUpdate = true;
      }
      flowers.instanceMatrix.needsUpdate = true; flowers.instanceColor.needsUpdate = true;
      paintAll = false;
      if (wave && t > wave.end + 1) wave = null;
    }
    lamp.position.lerp(want, 1 - Math.pow(0.03, dt));
  }

  let last = 0, seen = true, queued = false;
  const next = () => { if (seen && !still && !stopped && !queued) { queued = true; requestAnimationFrame(loop); } };
  function loop(now) {
    queued = false;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    step(dt); renderer.render(scene, cam); next();
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; next(); }).observe(host);
  new ResizeObserver(() => { layout(); step(0); renderer.render(scene, cam); }).observe(host);
  layout();

  host.addEventListener('pointermove', e => { const p = at(e.clientX, e.clientY); if (p) want.set(p.x, p.y, 2.6); }, { passive: true });
  host.addEventListener('click', e => {
    if (e.target.closest('a,button')) return;
    const p = at(e.clientX, e.clientY); if (p) send(p.x, p.y);
  });
  const sendCentre = () => {
    const b = host.getBoundingClientRect();
    const p = at(b.left + b.width * (small ? 0.5 : 0.74), b.top + b.height * (small ? 0.8 : 0.5));
    if (p) send(p.x, p.y);
  };
  if (still) { step(0); renderer.render(scene, cam); } else setTimeout(sendCentre, 2600);
  next();
  return { send: sendCentre };
}

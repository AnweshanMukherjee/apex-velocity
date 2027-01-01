/**
 * @file Roadside furniture, finish and arrest moments, podium and camera motion.
 */

/* --------------------------------------------------------- roadside furniture */

/** Galvanised crash barrier with a pressed W profile. */
const railMap = tex(64, 16, (q, R) => {
  const g = q.createLinearGradient(0, 0, 64, 0);
  ['#6d737a', '#e2e6ea', '#7b8188', '#d5dade', '#60666d'].forEach((c, i) => g.addColorStop(i / 4, c));
  R(g, 0, 0, 64, 16);
});
const railMat = new THREE.MeshStandardMaterial({ map: railMap, roughness: 0.4, metalness: 0.8 });
const rails = [-11, 11].map((off) => ribbon(0.22, off, 0xaeb4bb, 0.75, railMat.clone(), 4));

/** Furniture that repeats along both sides. */
const roadside = [];
function place(spacing, count, offset, make) {
  const made = {};
  for (let i = 0; i < count; i++) {
    const kind = i % 4;
    if (!made[kind]) {
      const model = new THREE.Group();
      make(model, i);
      made[kind] = model;
    }
    const g = made[kind].clone();
    scene.add(g);
    roadside.push({ g, s: i * spacing + 20, loop: spacing * count, off: offset * (i % 2 ? 1 : -1) });
  }
}

/** Barrier posts with red and white reflectors. */
place(6, 50, 11.07, (g, i) => {
  mesh(g, BOX, MAT.galvanised, 0, 0.44, 0, 0.09, 0.9, 0.13);
  mesh(g, BOX, i % 2 ? MAT.taillight : glow(0xffffff, 0.35), i % 2 ? -0.16 : 0.16, 0.9, 0.07, 0.05, 0.09, 0.02);
  g.userData.reach = 110;
  g.traverse((o) => (o.castShadow = false));
});

/** Street lamps: tapered pole, curved arm, lamp head, light cone and pool. */
const lampGlass = glow(0xffe6b0, 1.8);
place(40, 8, 11.9, (g, i) => {
  const k = i % 2 ? -1 : 1;
  mesh(g, new THREE.CylinderGeometry(0.08, 0.15, 6.6, 12), MAT.galvanised, 0, 3.3, 0);
  mesh(g, CYL, trimMat, 0, 0.2, 0, 0.55, 0.4, 0.55);
  mesh(g, tube([[0, 6.5, 0], [k * 0.35, 7.1, 0], [k * 1.3, 7.3, 0], [k * 2.4, 7.22, 0]], 0.06, 20), MAT.galvanised);
  mesh(g, rbox(0.85, 0.18, 0.36, 0.08), MAT.engine, k * 2.65, 7.18, 0);
  mesh(g, rbox(0.6, 0.07, 0.26, 0.03), lampGlass, k * 2.67, 7.07, 0);
  const cone = mesh(g, new THREE.CylinderGeometry(0.2, 2.5, 7, 24, 1, true), coneMat, k * 2.65, 3.55, 0);
  cone.castShadow = cone.receiveShadow = false;
  cone.userData.keep = true;
  cone.userData.lampCone = true;
  pool(g, 0xffd79a, 3.4, 4.6, k * 2.65, 0.075, 0);
  bake(g);
});
for (const item of roadside) item.g.traverse((o) => o.userData.lampCone && lampCones.push(o));

/** Road signs on two posts. */
place(130, 4, 12.6, (g, i) => {
  const text = ['SPEED ZONE', 'SHARP BEND', 'DRIVE SAFE', 'CHECKPOINT'][i];
  const map = tex(512, 256, (q, R) => {
    R('#0b5d3b', 0, 0, 512, 256);
    q.strokeStyle = '#eef2ee';
    q.lineWidth = 10;
    q.strokeRect(16, 16, 480, 224);
    q.fillStyle = '#eef2ee';
    q.font = 'bold 62px system-ui, sans-serif';
    q.textAlign = 'center';
    q.fillText(text, 256, 118, 450);
    q.font = 'bold 54px system-ui, sans-serif';
    q.fillText(['\u2191  80', '\u21b1  40', '\u2726  \u2726  \u2726', '\u2193  2 km'][i], 256, 196);
  });
  /* Reflective sheeting stays readable after dark. */
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.15, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.14 });
  for (const x of [-0.9, 0.9]) mesh(g, CYL, MAT.galvanised, x, 1.5, -0.08, 0.12, 3, 0.12);
  mesh(g, BOX, MAT.galvanised, 0, 3.25, -0.02, 2.7, 1.38, 0.06);
  mesh(g, new THREE.PlaneGeometry(2.62, 1.3), face, 0, 3.25, 0.02);
});

/* -------------------------------------------------------------------- moments */

const cineText = document.body.appendChild(document.createElement('div'));
cineText.id = 'moment';
let moment = null;
/** Slow-motion pause with a title, then carry on with done(). */
function cinematic(kind, seconds, done) {
  moment = { kind, at: s };
  state = 'slow';
  cineText.textContent = kind === 'busted' ? 'BUSTED' : 'FINISH';
  cineText.className = kind;
  if (kind === 'busted') for (let i = 0; i < 6; i++) setTimeout(() => tone(i % 2 ? 700 : 950, 0.35, 0.18), i * 380);
  setTimeout(() => {
    cineText.textContent = cineText.className = '';
    const m = moment;
    moment = null;
    if (state !== 'slow') return;
    state = 'ride';
    if (m.kind === 'finish') s = len;
    done();
  }, seconds * 1000);
}
const plainEnd = end;
end = function (msg) {
  if (state === 'ride' && msg.startsWith('Busted')) cinematic('busted', 2.8, () => plainEnd(msg));
  else plainEnd(msg);
};

/** Polished metal podium for the top three. */
const podium = new THREE.Group();
for (const [px, h, c] of [[0, 1.2, 0xd4af37], [2.4, 0.8, 0xc0c5cc], [-2.4, 0.5, 0xa8693a]]) {
  mesh(podium, rbox(2.2, h, 2.6, 0.07), new THREE.MeshStandardMaterial({ color: lin(c), roughness: 0.28, metalness: 1 }), px, h / 2, 0);
  mesh(podium, BOX, MAT.plastic, px, h + 0.02, 0, 1.8, 0.04, 2.2);
}
podium.visible = false;
scene.add(podium);
let place3 = 0;
const others = [0x1d4ed8, 0x16a34a].map((c) => {
  const m = bike(c);
  m.visible = false;
  scene.add(m);
  return m;
});
const plainFinish = finish;
finish = function () {
  if (state !== 'ride') return;
  cinematic('finish', 2.2, () => {
    const pos = 1 + rivals.filter((r) => r.s > s).length;
    const ok = mode === 'chrono' || pos <= 3;
    plainFinish();
    if (!ok) return;
    place3 = mode === 'chrono' ? 1 : pos;
    garage = true;
    $('menu').classList.add('side');
  });
};

/* --------------------------------------------------------------- every frame */

let lastT = performance.now(), lastSpeed = 0, pull = 0;
const drawCine = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000) || 0.016;
  lastT = now;
  const base = cx(s), moving = state === 'ride' || state === 'slow';
  if (state === 'slow' && moment.kind === 'finish') s += v * 0.25 * dt;
  if (moving && !garage) {
    const accel = (v - lastSpeed) / dt;
    pull += (Math.max(-0.7, Math.min(1.4, accel * 0.06)) - pull) * Math.min(1, dt * 3);
    /* Vibration builds with speed. */
    const shakeNow = Math.max(0, v - 25) * 0.0012;
    cam.position.x += (Math.random() - 0.5) * shakeNow;
    cam.position.y += (Math.random() - 0.5) * shakeNow;
    cam.position.z += pull;
    cam.rotateZ(-me.rotation.z * 0.07);
  }
  lastSpeed = v;
  for (const rail of rails) {
    const a = rail.g.attributes.position;
    for (let i = 0; i <= N; i++) {
      const d = i * STEP - 15, mid = cx(s + d) - base + rail.off;
      a.setXYZ(i * 2, mid, 0.62, -d);
      a.setXYZ(i * 2 + 1, mid, 0.9, -d);
    }
    a.needsUpdate = true;
  }
  for (const item of roadside) {
    while (item.s < s - 15) item.s += item.loop;
    while (item.s > s - 15 + item.loop) item.s -= item.loop;
    item.g.position.set(cx(item.s) - base + item.off, 0, s - item.s);
    item.g.visible = item.s - s < (item.g.userData.reach || 240) && !(city === 'Mumbai' && item.off < -11.5);
  }
  if (state === 'slow' && moment.kind === 'busted') {
    cop.visible = true;
    cop.position.set(x + 1.6, 0, -1.5);
    siren.material = M(now % 300 < 150 ? 0xff0000 : 0x0000ff);
  }
  const onStage = place3 > 0 && state === 'menu' && !$('result').hidden;
  if (!onStage && !moving) place3 = 0;
  podium.visible = onStage;
  others.forEach((o) => (o.visible = onStage));
  if (onStage) {
    const spots = { 1: [0, 1.2], 2: [2.4, 0.8], 3: [-2.4, 0.5] };
    const mine = spots[place3];
    me.position.set(mine[0], mine[1], 0);
    me.rotation.y = 0.5;
    Object.keys(spots).filter((k) => +k !== place3).forEach((k, i) => others[i].position.set(spots[k][0], spots[k][1], 0));
    cam.position.set(3, 3.2, -8.5);
    cam.lookAt(0, 1.6, 0);
  }
  drawCine(sc, c);
};

/** @file Camera feel, roadside detail, times of day, fog, headlight, spray, slow finish, podium and arrest. */
let sky = 'day', fogOn = false;
const MOODS = { dawn: ['#3d4f7a', '#f2b8a0', 0xffc2a8], sunset: ['#2b2a5c', '#ff8a3d', 0xff9a4a] };

// Cracks, patches and skid marks painted onto the asphalt
const pen = asphalt.image.getContext('2d');
for (let i = 0; i < 3; i++) {
  pen.fillStyle = '#26272b99';
  pen.fillRect(20 + Math.random() * 180, Math.random() * 210, 18 + Math.random() * 30, 14 + Math.random() * 30);
}
pen.strokeStyle = '#141416';
for (let i = 0; i < 9; i++) {
  let px = Math.random() * 256, py = Math.random() * 256;
  pen.beginPath();
  pen.moveTo(px, py);
  for (let j = 0; j < 7; j++) pen.lineTo((px += Math.random() * 18 - 9), (py += Math.random() * 14 - 4));
  pen.stroke();
}
pen.fillStyle = '#0c0c0e77';
for (const px of [82, 94]) pen.fillRect(px, 40, 5, 130);
asphalt.needsUpdate = true;

// Guard rails follow the road on both sides
const rails = [-11, 11].map((off) => ribbon(0.22, off, 0xaeb4bb, 0.75));
// Posts, street lights and signs that pass close by and are reused
const roadside = [];
function place(spacing, count, offset, make) {
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    make(g, i);
    scene.add(g);
    roadside.push({ g, s: i * spacing + 20, loop: spacing * count, off: offset * (i % 2 ? 1 : -1) });
  }
}
place(6, 50, 11, (g) => P(g, BOX, 0x8b9096, 0.12, 0.8, 0.12, 0, 0.4, 0));
place(40, 8, 10, (g, i) => {
  const k = i % 2 ? -1 : 1;
  P(g, CYL, 0x5c6168, 0.22, 7, 0.22, 0, 3.5, 0);
  P(g, BOX, 0x5c6168, 2, 0.12, 0.12, k, 7, 0);
  P(g, BOX, 0, 0.6, 0.18, 0.35, k * 2, 6.9, 0).material = new THREE.MeshBasicMaterial({ color: 0xffe9b0 });
});
place(130, 4, 9.6, (g, i) => {
  const text = ['SPEED ZONE', 'SHARP BEND', 'DRIVE SAFE', 'CHECKPOINT'][i];
  const face = tex(256, 128, (q, R) => {
    R('#0b5d3b', 0, 0, 256, 128);
    q.strokeStyle = '#fff';
    q.lineWidth = 8;
    q.strokeRect(8, 8, 240, 112);
    q.fillStyle = '#fff';
    q.font = 'bold 32px sans-serif';
    q.textAlign = 'center';
    q.fillText(text, 128, 75);
  });
  P(g, CYL, 0x5c6168, 0.16, 3, 0.16, 0, 1.5, 0);
  P(g, BOX, 0, 2.6, 1.3, 0.1, 0, 3.4, 0).material = new THREE.MeshBasicMaterial({ map: face });
});

// Dawn, sunset and fog are applied after the usual scenery is built
const sunNow = scene.children.find((o) => o.isDirectionalLight);
const priorBuild = build;
build = function () {
  priorBuild();
  sunNow.color.set(0xfff0d0);
  const mood = !night && MOODS[sky];
  if (mood) {
    scene.background = tex(64, 512, (q, R) => {
      const g = q.createLinearGradient(0, 0, 0, 300);
      g.addColorStop(0, mood[0]);
      g.addColorStop(1, mood[1]);
      R(g, 0, 0, 64, 512);
    });
    scene.fog.color.set(mood[1]);
    sunNow.color.set(mood[2]);
  }
  scene.fog.near = fogOn ? 8 : 45;
  scene.fog.far = fogOn ? 120 : 280;
  if (fogOn) {
    const grey = night ? 0x1a1f2a : 0xaab2b8;
    scene.fog.color.set(grey);
    scene.background = new THREE.Color(grey);
  }
};

// Headlight beam
const beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending }));
beam.rotation.x = Math.PI / 2;
scene.add(beam);
// Water thrown up by the rear wheel
const spray = Array.from({ length: 24 }, (_, i) => {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xbfd3ee, transparent: true, opacity: 0.3, depthWrite: false }));
  scene.add(m);
  return { m, age: i / 24 };
});

// Large on-screen word for the finish and the arrest
const cineText = document.body.appendChild(document.createElement('div'));
cineText.id = 'moment';
let moment = null;
/** Holds the race for a short scene, then carries on with the normal ending. */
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
    // The player may have left for the menu meanwhile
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

// Podium with the player's own rider
const podium = new THREE.Group();
for (const [px, h, c] of [[0, 1.2, 0xd4af37], [2.4, 0.8, 0xc0c5cc], [-2.4, 0.5, 0xa8693a]]) P(podium, BOX, c, 2.2, h, 2.6, px, h / 2, 0);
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

let lastT = performance.now(), lastSpeed = 0, pull = 0;
const drawCine = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000) || 0.016;
  lastT = now;
  const base = cx(s), moving = state === 'ride' || state === 'slow';
  if (state === 'slow' && moment.kind === 'finish') s += v * 0.25 * dt;
  // Camera: lean with the bike, tremble at speed, drop back under acceleration
  if (moving && !garage) {
    const accel = (v - lastSpeed) / dt;
    pull += (Math.max(-0.7, Math.min(1.4, accel * 0.06)) - pull) * Math.min(1, dt * 3);
    const shakeNow = Math.max(0, v - 25) * 0.0012;
    cam.position.x += (Math.random() - 0.5) * shakeNow;
    cam.position.y += (Math.random() - 0.5) * shakeNow;
    cam.position.z += pull;
    cam.rotateZ(-me.rotation.z * 0.22);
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
    item.g.visible = item.s - s < 260;
  }
  beam.visible = moving && (night || fogOn || rain);
  beam.position.set(x, 0.9, -8);
  for (const drop of spray) {
    drop.age = (drop.age + dt * 2.5) % 1;
    drop.m.visible = rain && moving && v > 8;
    drop.m.position.set(x + Math.sin(drop.age * 40) * drop.age * 0.7, 0.3 + drop.age * 1.1, 1 + drop.age * 3);
    drop.m.scale.setScalar(0.3 + drop.age);
  }
  if (state === 'slow' && moment.kind === 'busted') {
    cop.visible = true;
    cop.position.set(x + 1.6, 0, -1.5);
    siren.material = M(now % 300 < 150 ? 0xff0000 : 0x0000ff);
  }
  // Podium stays only while its results are on screen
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

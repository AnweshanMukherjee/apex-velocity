/**
 * @file Rain and the pooled particle system: metal sparks that bounce, glass and
 * plastic debris, impact smoke, exhaust, tyre smoke, dirt clouds and road spray.
 */

let lastV = 0, lastHp = 100, lastFx = performance.now();

$('go').insertAdjacentHTML('beforebegin', '<div>Weather <button id="dry">Dry</button><button id="wet">Rain</button></div>');
/** Switch rain on or off and rebuild the scene. */
const setRain = (r) => { rain = r; $('wet').className = r ? 'on' : ''; $('dry').className = r ? '' : 'on'; pick(city); };

/* ----------------------------------------------------------------------- rain */

const DROPS = phone ? 500 : 900;
const drops = new Float32Array(DROPS * 6);
for (let i = 0; i < DROPS; i++) {
  const x0 = Math.random() * 44 - 22, y = Math.random() * 14, z = 8 - Math.random() * 48;
  drops.set([x0, y, z, x0, y + 0.6, z - 0.08], i * 6);
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(drops, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9fb2c8, transparent: true, opacity: 0.38, depthWrite: false }));
rainLines.frustumCulled = false;
rainLines.visible = false;
scene.add(rainLines);

/* -------------------------------------------------------- soft puffs (points) */

const PUFFS = phone ? 420 : 700;
const puffData = {
  position: new Float32Array(PUFFS * 3),
  tint: new Float32Array(PUFFS * 3),
  size: new Float32Array(PUFFS),
  alpha: new Float32Array(PUFFS),
};
const puffGeo = new THREE.BufferGeometry();
for (const [name, per] of [['position', 3], ['tint', 3], ['size', 1], ['alpha', 1]])
  puffGeo.setAttribute(name, new THREE.BufferAttribute(puffData[name], per).setUsage(THREE.DynamicDrawUsage));
const puffMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: softDot }, scale: { value: 500 } },
  vertexShader: `
    attribute vec3 tint; attribute float size, alpha; uniform float scale;
    varying vec3 vTint; varying float vAlpha;
    void main() {
      vec4 seen = modelViewMatrix * vec4(position, 1.0);
      vTint = tint;
      vAlpha = alpha * smoothstep(0.6, 3.5, -seen.z);
      gl_PointSize = min(size * scale / max(0.5, -seen.z), 320.0);
      gl_Position = projectionMatrix * seen;
    }`,
  fragmentShader: `
    uniform sampler2D map; varying vec3 vTint; varying float vAlpha;
    void main() {
      float a = texture2D(map, gl_PointCoord).a * vAlpha;
      if (a < 0.004) discard;
      gl_FragColor = vec4(vTint, a);
    }`,
  transparent: true,
  depthWrite: false,
});
const puffCloud = new THREE.Points(puffGeo, puffMat);
puffCloud.frustumCulled = false;
scene.add(puffCloud);
const puffs = Array.from({ length: PUFFS }, () => ({ life: 0, max: 1, v: new THREE.Vector3(), grow: 0, from: 0, strength: 0 }));
let nextPuff = 0;

/** Kinds of puff: colour, start size, growth, lifetime, opacity, lift. */
const KINDS = {
  smoke: { colour: 0x24211f, size: 0.9, grow: 2.4, life: 1.5, alpha: 0.75, lift: 1.3 },
  exhaust: { colour: 0x8c9096, size: 0.18, grow: 1.1, life: 0.55, alpha: 0.24, lift: 0.5 },
  tyre: { colour: 0xcfd2d6, size: 0.45, grow: 2.2, life: 0.9, alpha: 0.4, lift: 0.7 },
  dirt: { colour: 0x8a6c4a, size: 0.5, grow: 2.6, life: 1.1, alpha: 0.55, lift: 0.9 },
  spray: { colour: 0xb9c6d6, size: 0.35, grow: 1.8, life: 0.5, alpha: 0.28, lift: 0.8 },
};
for (const kind of Object.values(KINDS)) kind.rgb = lin(kind.colour);

/** Emit one puff. */
function emit(name, px, py, pz, spread = 0.4) {
  const k = KINDS[name], i = nextPuff, p = puffs[i];
  nextPuff = (nextPuff + 1) % PUFFS;
  puffData.position.set([px + rnd(-0.15, 0.15), py + rnd(-0.05, 0.15), pz + rnd(-0.15, 0.15)], i * 3);
  const dim = night ? 0.35 : 1;
  puffData.tint.set([k.rgb.r * dim, k.rgb.g * dim, k.rgb.b * dim], i * 3);
  p.v.set(rnd(-spread, spread), rnd(0.2, 1) * k.lift, rnd(-spread, spread));
  p.life = p.max = k.life * rnd(0.7, 1.25);
  p.from = k.size * rnd(0.7, 1.3);
  p.grow = k.grow;
  p.strength = k.alpha;
}

/* ------------------------------------------------- solid bits: sparks, debris */

/** A pool of identical flying pieces drawn with one instanced mesh. */
function pieces(geo, material, count, tumble) {
  const im = new THREE.InstancedMesh(geo, material, count);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  im.castShadow = tumble && !phone;
  scene.add(im);
  const list = Array.from({ length: count }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), size: 1 }));
  return { im, list, next: 0, tumble };
}
const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.2, 0.9) });
const sparks = pieces(new THREE.BoxGeometry(0.014, 0.014, 1), sparkMat, phone ? 180 : 300, false);
const glassBits = pieces(new THREE.TetrahedronGeometry(0.035), new THREE.MeshStandardMaterial({ color: lin(0xbfe0ea), roughness: 0.03, metalness: 0.9, envMapIntensity: 2 }), 80, true);
const plasticBits = pieces(new THREE.BoxGeometry(0.11, 0.018, 0.06), new THREE.MeshStandardMaterial({ color: lin(0x1b1d22), roughness: 0.4, metalness: 0.3 }), 60, true);
const paintBits = pieces(new THREE.TetrahedronGeometry(0.055), gloss(0xb01c1c), 40, true);
const FLYING = [sparks, glassBits, plasticBits, paintBits];
const dummy = new THREE.Object3D();
for (const set of FLYING) {
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  set.list.forEach((_, i) => set.im.setMatrixAt(i, dummy.matrix));
}

/** Throw a number of pieces out of one point. */
function burst(set, count, px, py, pz, spread, up, drift, life) {
  for (let n = 0; n < count; n++) {
    const b = set.list[set.next];
    set.next = (set.next + 1) % set.list.length;
    b.p.set(px + rnd(-0.2, 0.2), py + rnd(-0.1, 0.2), pz + rnd(-0.2, 0.2));
    b.v.set(rnd(-spread, spread), rnd(0.4, up), drift + rnd(-spread, spread));
    b.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    b.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14));
    b.size = rnd(0.5, 1.5);
    b.life = life * rnd(0.5, 1.2);
  }
}

/** Crash: sparks, broken glass and trim, and a dark cloud of smoke. */
function fracture(px, pz, speed) {
  const drift = -speed * 0.3;
  burst(sparks, 70, px, 0.5, pz, 7, 6, drift, 0.8);
  burst(glassBits, 30, px, 0.9, pz, 4, 5, drift, 1.6);
  burst(plasticBits, 16, px, 0.7, pz, 3.5, 4.5, drift, 1.8);
  burst(paintBits, 10, px, 0.8, pz, 3.5, 4.5, drift, 1.8);
  for (let i = 0; i < 20; i++) emit('smoke', px + rnd(-0.6, 0.6), rnd(0.2, 1), pz + rnd(-0.5, 0.5), 1.2);
}

/** Move every flying piece: gravity, bounce off the tarmac, ride with the road. */
function fly(dt, scroll) {
  for (const set of FLYING) {
    for (let i = 0; i < set.list.length; i++) {
      const b = set.list[i];
      if (b.life <= 0) continue;
      b.life -= dt;
      b.v.y -= 14 * dt;
      b.p.addScaledVector(b.v, dt);
      b.p.z += scroll * dt;
      if (b.p.y < 0.03) {
        b.p.y = 0.03;
        b.v.y = Math.abs(b.v.y) * 0.45;
        b.v.x *= 0.7;
        b.v.z *= 0.7;
        b.w.multiplyScalar(0.6);
      }
      dummy.position.copy(b.p);
      if (set.tumble) {
        b.r.x += b.w.x * dt;
        b.r.y += b.w.y * dt;
        b.r.z += b.w.z * dt;
        dummy.rotation.copy(b.r);
        dummy.scale.setScalar(b.life > 0 ? b.size * Math.min(1, b.life * 3) : 0);
      } else {
        /* Sparks stretch along their own motion. */
        dummy.lookAt(b.p.x + b.v.x, b.p.y + b.v.y, b.p.z + b.v.z + scroll);
        const heat = b.life > 0 ? Math.min(1, b.life * 3) : 0;
        dummy.scale.set(heat, heat, heat * Math.min(0.5, 0.04 + b.v.length() * 0.028));
      }
      dummy.updateMatrix();
      set.im.setMatrixAt(i, dummy.matrix);
    }
    set.im.instanceMatrix.needsUpdate = true;
  }
}

/* ---------------------------------------------------------------- every frame */

/** Chance test that gives a steady rate whatever the frame rate. */
const every = (rate, dt) => Math.random() < rate * dt;

const drawFx = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.max(0.001, Math.min(0.05, (now - lastFx) / 1000));
  lastFx = now;
  const racing = state === 'ride', scroll = racing || state === 'slow' ? v : 0;

  pose(me, me.rotation.z * -2.2);
  rivals.forEach((r) => {
    pose(r.m, Math.max(-1, Math.min(1, (roadSlope(r.s + 25) - roadSlope(r.s)) * 6)));
    if (racing && r.down > 0 && !r.broke) fracture(r.m.position.x, r.m.position.z, r.v);
    r.broke = r.down > 0;
  });

  if (racing) {
    const slowing = (lastV - v) / dt;
    if (lastV > 10 && v < lastV * 0.75) fracture(x, -1.1, lastV);
    else if (hp < lastHp) burst(sparks, 18, x, 0.8, 0, 4, 4, -v * 0.15, 0.5);
    /* Hard braking smokes the rear tyre. */
    else if (slowing > 30 && v > 6) for (let i = 0; i < 2; i++) emit('tyre', x, 0.15, 0.95, 0.5);
    /* Off the tarmac the tyres dig up the dirt path. */
    if (Math.abs(x) > 7.2 && v > 4 && every(45, dt)) emit('dirt', x + rnd(-0.3, 0.3), 0.15, 1.1, 1);
    /* Grinding along the barrier or shoulder to shoulder with a rival. */
    if (Math.abs(x) > 9.85 && v > 6) burst(sparks, 2, x + Math.sign(x) * 0.35, 0.45, 0.2, 2.5, 3, -v * 0.2, 0.45);
    for (const r of rivals)
      if (r.down <= 0 && Math.abs(r.s - s) < 1.5 && Math.abs(r.x - x) < 0.95 && v > 8 && every(40, dt))
        burst(sparks, 5, (x + r.x) / 2, 0.6, -(r.s - s) / 2, 3, 3, -v * 0.2, 0.4);
  }
  lastV = racing ? v : 0;
  lastHp = hp;

  if (state !== 'menu') {
    if (every(v > 1 ? 26 : 7, dt)) emit('exhaust', x + 0.28, 0.72, 1.3, 0.15);
    for (const r of rivals)
      if (r.down <= 0 && Math.abs(r.s - s - 8) < 18 && every(9, dt)) emit('exhaust', r.m.position.x + 0.28, 0.72, r.m.position.z + 1.3, 0.15);
    for (const car of cars)
      if (car.s - s > 3 && car.s - s < 45 && every(5, dt)) emit('exhaust', car.m.position.x + 0.55, 0.35, car.m.position.z + 2.3, 0.2);
  }
  if (rain && racing && v > 8) {
    if (every(60, dt)) emit('spray', x, 0.25, 1.05, 0.6);
    for (const car of cars)
      if (car.s - s > 2 && car.s - s < 50 && every(22, dt)) emit('spray', car.m.position.x + rnd(-0.8, 0.8), 0.25, car.m.position.z + 2.3, 0.8);
  }

  for (let i = 0; i < PUFFS; i++) {
    const p = puffs[i];
    if (p.life <= 0) {
      puffData.alpha[i] = 0;
      continue;
    }
    p.life -= dt;
    const age = 1 - Math.max(0, p.life) / p.max;
    puffData.position[i * 3] += p.v.x * dt;
    puffData.position[i * 3 + 1] += p.v.y * dt;
    puffData.position[i * 3 + 2] += (p.v.z + scroll * 0.55) * dt;
    p.v.multiplyScalar(1 - dt * 1.4);
    puffData.size[i] = p.from + age * p.grow;
    puffData.alpha[i] = p.strength * Math.min(1, age * 8) * (1 - age);
  }
  for (const name of ['position', 'tint', 'size', 'alpha']) puffGeo.attributes[name].needsUpdate = true;
  puffMat.uniforms.scale.value = ren.domElement.height / 1.25;
  fly(dt, scroll);

  rainLines.visible = rain && state !== 'menu';
  if (rain) {
    for (let i = 0; i < DROPS; i++) {
      const y = i * 6 + 1, z = i * 6 + 2;
      drops[y] -= 24 * dt;
      drops[y + 3] -= 24 * dt;
      drops[z] += scroll * 0.35 * dt;
      drops[z + 3] += scroll * 0.35 * dt;
      if (drops[y] < 0 || drops[z] > 8) {
        const fresh = 8 - Math.random() * 48, height = 8 + Math.random() * 6;
        drops[y] = height;
        drops[y + 3] = height + 0.6;
        drops[z] = fresh;
        drops[z + 3] = fresh - 0.08 - scroll * 0.012;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  drawFx(sc, c);
};
$('dry').onclick = () => setRain(false);
$('wet').onclick = () => setRain(true);
setRain(false);

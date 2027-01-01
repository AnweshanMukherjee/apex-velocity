/**
 * @file Photographic look: atmospheric sky, reflections, sun and fill light, haze,
 * headlights, bloom and lens effects, plus the moving parts of the scenery.
 */

/* ------------------------------------------------------------------------- sky */

/** Physically based daylight sky, dimmed by a gain so it does not clip. */
const dayDome = new THREE.Sky();
dayDome.scale.setScalar(1000);
dayDome.material.uniforms.skyGain = { value: 1 };
dayDome.material.fragmentShader = 'uniform float skyGain;\n' + dayDome.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );', 'gl_FragColor = vec4( retColor * skyGain, 1.0 );');
scene.add(dayDome);

/** Soft broken cloud painted once on a canvas that wraps around the horizon. */
function cloudTexture(seed, cover) {
  const n = makeNoise(seed), w = 1024, h = 256, k = blank(w, h), q = k.getContext('2d'), img = q.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, big = n(u, v, 6, 5, 4), fine = n(u, v, 32, 3, 20);
      const density = Math.max(0, Math.min(1, (big + (fine - 0.5) * 0.35 - cover) * 4.2));
      const light = 255 - density * 55 + (fine - 0.5) * 40;
      img.data.set([light, light, light + 6, density * 235 * Math.min(1, (1 - v) * 7) * Math.min(1, v * 2.5 + 0.15)], (y * w + x) * 4);
    }
  q.putImageData(img, 0, 0);
  return canvasTexture(k);
}

/** A half sphere seen from inside, carrying the clouds. */
const cloudDome = (map) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(460, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }),
  );
  m.position.y = -12;
  m.renderOrder = -1;
  return m;
};
const clouds = cloudDome(cloudTexture(51, 0.5));
scene.add(clouds);

/** Stars and moon for night racing. */
const stars = (() => {
  const pos = new Float32Array(1500 * 3), v = new THREE.Vector3();
  for (let i = 0; i < 1500; i++) {
    v.set(rnd(-1, 1), rnd(0.03, 1), rnd(-1, 1)).normalize().multiplyScalar(440);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfcbe0, size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }));
})();
const moon = new THREE.Mesh(new THREE.CircleGeometry(6, 32), new THREE.MeshBasicMaterial({ color: 0xb9b8b0, fog: false, toneMapped: false }));
moon.position.set(130, 120, -400);
moon.lookAt(0, 0, 0);
scene.add(stars, moon);

/* ------------------------------------------------------------- times and weather */

/**
 * sun: [elevation, azimuth] in degrees (azimuth 0 = behind the camera).
 * haze is the colour distant things fade into.
 */
const MOODS = {
  day: { sun: [34, -38], turbidity: 2.4, rayleigh: 0.9, mie: 0.004, gain: 0.72, sunColor: 0xfffbf5, sunPower: 2.3, skyFill: 0xbdd3f5, groundFill: 0x8b867c, fill: 0.62, haze: 0xa9bccd, cloud: 0xffffff, cloudOpacity: 0.85, exposure: 0.85, bloom: 0.22 },
  dawn: { sun: [7, -148], turbidity: 6, rayleigh: 2.2, mie: 0.006, gain: 0.7, sunColor: 0xfff0e2, sunPower: 2.1, skyFill: 0xc4d0f2, groundFill: 0x8a7a70, fill: 0.95, haze: 0xb7a8ac, cloud: 0xffd0c0, cloudOpacity: 0.8, exposure: 1.05, bloom: 0.26},
  sunset: { sun: [4.5, 156], turbidity: 8, rayleigh: 2.8, mie: 0.007, gain: 0.72, sunColor: 0xffdcbc, sunPower: 2.3, skyFill: 0xb4bde6, groundFill: 0x8c7a6e, fill: 0.98, haze: 0xb3927e, cloud: 0xffad78, cloudOpacity: 0.85, exposure: 1.08, bloom: 0.28},
  night: { sun: [42, 145], turbidity: 2, rayleigh: 0.5, mie: 0.003, gain: 1, sunColor: 0xbdd0ff, sunPower: 1.35, skyFill: 0x9db4e6, groundFill: 0x4a4c55, fill: 1.25, haze: 0x18213a, cloud: 0x1b2436, cloudOpacity: 0.5, exposure: 1.4, bloom: 0.38},
  overcast: { sun: [55, -30], turbidity: 10, rayleigh: 1, mie: 0.004, gain: 1, sunColor: 0xf2f5fa, sunPower: 1.35, skyFill: 0xd4dfec, groundFill: 0x6a655c, fill: 0.78, haze: 0x7f8b96, cloud: 0x9aa2ab, cloudOpacity: 1, exposure: 0.88, bloom: 0.16},
};

/** Direction of the sun (or moon) for a mood. */
function sunDirection([elevation, azimuth]) {
  const e = THREE.MathUtils.degToRad(elevation), a = THREE.MathUtils.degToRad(azimuth);
  return new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
}

const overcastMap = cloudTexture(52, 0.18), clearMap = clouds.material.map;
const pmrem = new THREE.PMREMGenerator(ren);
const envCache = {};

/** Render the sky and a ground disc into a cube map so paint and glass mirror them. */
function environment(key, mood) {
  if (envCache[key]) return envCache[key];
  const room = new THREE.Scene(), domed = key === 'night' || key.startsWith('over');
  if (domed) room.background = lin(mood.haze).multiplyScalar(key === 'night' ? 1.6 : 1.15);
  else {
    const copy = new THREE.Mesh(dayDome.geometry, dayDome.material);
    copy.scale.setScalar(100);
    room.add(copy);
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin(mood.groundFill).multiplyScalar(key === 'night' ? 0.5 : 0.8), side: THREE.DoubleSide }));
  floor.position.y = -2;
  room.add(floor);
  /* After dark, bright windows around the road give chrome something to catch. */
  for (let i = 0; i < (key === 'night' ? 7 : 0); i++) {
    const panelLight = new THREE.Mesh(new THREE.PlaneGeometry(7, rnd(6, 20)), new THREE.MeshBasicMaterial({ color: lin(i % 2 ? 0xffd9a0 : 0x8fb0ff), side: THREE.DoubleSide }));
    panelLight.position.set(Math.cos(i) * 60, rnd(1, 7), Math.sin(i) * 60);
    panelLight.lookAt(0, 0, 0);
    room.add(panelLight);
  }
  const outer = ren.render;
  ren.render = rawRender;
  const target = pmrem.fromScene(room, 0.02, 0.1, 400);
  ren.render = outer;
  return (envCache[key] = target.texture);
}

/** Apply the chosen time of day and weather. */
let mood = MOODS.day;
function atmosphere() {
  const wet = rain || fogOn, time = night ? 'night' : MOODS[sky] ? sky : 'day';
  const key = wet && time !== 'night' ? 'overcast' : time;
  mood = MOODS[key];
  const direction = sunDirection(mood.sun), u = dayDome.material.uniforms;
  u.turbidity.value = mood.turbidity;
  u.rayleigh.value = mood.rayleigh;
  u.mieCoefficient.value = mood.mie;
  u.mieDirectionalG.value = 0.8;
  u.sunPosition.value.copy(direction);
  u.skyGain.value = mood.gain;
  const clear = key !== 'night' && key !== 'overcast';
  dayDome.visible = clear;
  stars.visible = moon.visible = key === 'night' && !wet;
  ren.toneMappingExposure = mood.exposure;
  const haze = lin(mood.haze);
  if (night && wet) haze.setHex(0x0d1219).convertSRGBToLinear();
  scene.background = clear ? null : haze;
  /* Exponential haze: thin on a clear day, thick in fog. */
  scene.fog = new THREE.FogExp2(0, fogOn ? 0.012 : rain ? 0.005 : night ? 0.0032 : 0.0042);
  scene.fog.color.copy(haze);
  clouds.material.map = key === 'overcast' ? overcastMap : clearMap;
  clouds.material.color.set(mood.cloud);
  clouds.material.opacity = mood.cloudOpacity;
  clouds.visible = !fogOn;
  sun.color.copy(lin(mood.sunColor));
  sun.intensity = mood.sunPower * (night && wet ? 0.6 : 1);
  sun.position.copy(sun.target.position).addScaledVector(direction.y < 0.2 ? direction.clone().setY(0.2).normalize() : direction, 90);
  hemi.color.copy(lin(mood.skyFill));
  hemi.groundColor.copy(lin(mood.groundFill));
  hemi.intensity = mood.fill;
  scene.environment = environment(key === 'overcast' && night ? 'night' : key, mood);
  bloom.strength = mood.bloom;

  /* Wet tarmac turns glossy and dark. */
  roadMat.roughness = rain ? 0.58 : 1;
  roadMat.metalness = 0;
  roadMat.envMapIntensity = rain ? 0.28 : night ? 0.35 : 0.9;
  roadMat.bumpScale = rain ? 0.004 : 0.009;
  const lowSun = key === 'dawn' || key === 'sunset';
  roadMat.color.setScalar(rain ? (night ? 1.1 : 0.72) : night ? 2.1 : lowSun ? 1.75 : 1.22);

  const dark = night ? 1 : fogOn || rain ? 0.35 : 0;
  headlight.intensity = 1.5 * dark;
  beamWash.material.opacity = 0.045 * dark;
  tailGlow.intensity = 0.1 * dark;
  litMat.emissiveIntensity = night ? 1.5 : 0;
  for (const m of Object.values(pools)) {
    m.opacity = 0.17 * dark;
    m.visible = dark > 0;
  }
  for (const cone of lampCones) cone.visible = dark > 0;
  coneMat.opacity = night ? 0.16 : 0.07;
  MAT.headlight.emissiveIntensity = night ? 3 : 1.6;

  /* Hazard sheeting is retro-reflective and stone is picked out when light is poor. */
  const poor = night ? 1 : wet ? 0.6 : lowSun ? 0.3 : 0;
  hazardMat.emissiveIntensity = 0.1 + poor * 0.55;
  for (const m of [rockMat, jerseyMat]) {
    m.emissive.setHex(0x8f969f).convertSRGBToLinear();
    m.emissiveMap = m.map;
    m.emissiveIntensity = poor * 0.3;
  }
}

/* ------------------------------------------------------------- player's lights */

/** The headlamp really lights the road; the tail lamp tints it red. */
const headlight = new THREE.SpotLight(0xfff1d6, 0, 60, 0.42, 0.85, 1.4);
const tailGlow = new THREE.PointLight(0xff2412, 0, 7, 2);
scene.add(headlight, headlight.target, tailGlow);
/** Soft light cones under the street lamps; cinema.js fills this list. */
const lampCones = [];
/** Faint wash of the headlamp far ahead, where the real beam grazes the road. */
const beamWash = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: softDot, color: lin(0xfff0d4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
beamWash.scale.set(3.2, 1, 12);
scene.add(beamWash);
const coneMat = new THREE.MeshBasicMaterial({
  map: tex(8, 128, (q, R) => {
    const g = q.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#000');
    R(g, 0, 0, 8, 128);
  }),
  color: lin(0xffe2a8), transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
});

/* ------------------------------------------------------------- post-processing */

/** Render into a high-range, multisampled buffer so bright things can bloom. */
const targetType = ren.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
const Target = ren.capabilities.isWebGL2 ? THREE.WebGLMultisampleRenderTarget : THREE.WebGLRenderTarget;
const composer = new THREE.EffectComposer(ren, new Target(innerWidth, innerHeight, { type: targetType, format: THREE.RGBAFormat }));
composer.addPass(new THREE.RenderPass(scene, cam));
const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.22, 0.45, 0.88);
const bloomSize = bloom.setSize.bind(bloom);
bloom.setSize = (w, h) => bloomSize(w * (phone ? 0.5 : 0.75), h * (phone ? 0.5 : 0.75));
composer.addPass(bloom);

/** Last pass: speed blur towards the edges, vignette, film grain and sRGB output. */
const lens = new THREE.ShaderPass({
  uniforms: { tDiffuse: { value: null }, speed: { value: 0 }, time: { value: 0 }, hurt: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float speed, time, hurt;
    varying vec2 vUv;
    void main() {
      vec2 away = vUv - vec2(0.5, 0.52);
      float edge = smoothstep(0.12, 0.62, length(away));
      vec3 colour = texture2D(tDiffuse, vUv).rgb;
      if (speed > 0.01) {
        for (int i = 1; i < 7; i++) colour += texture2D(tDiffuse, vUv - away * float(i) * 0.011 * speed * edge).rgb;
        colour /= 7.0;
      }
      float shade = 1.0 - 0.34 * smoothstep(0.3, 0.85, length(away));
      colour *= shade;
      colour = pow(max(colour, 0.0), vec3(1.0 / 2.2));
      float grey = dot(colour, vec3(0.299, 0.587, 0.114));
      colour = mix(vec3(grey), colour, 1.06);
      colour = mix(colour, vec3(0.5, 0.04, 0.05), clamp(hurt, 0.0, 0.6) * edge * 0.3);
      colour += (fract(sin(dot(vUv * (time + 1.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.028;
      gl_FragColor = vec4(colour, 1.0);
    }`,
});
composer.addPass(lens);
function fitComposer() {
  composer.setPixelRatio(ren.getPixelRatio());
  composer.setSize(innerWidth, innerHeight);
}
fitComposer();
resizers.push(fitComposer);

/** Draws the finished frame; quality.js replaces it to suit the device. */
let paintFrame = () => composer.render();

/* ------------------------------------------------------------- moving scenery */

const placer = new THREE.Object3D();
const place3d = (im, index, px, py, pz, turn, scale) => {
  placer.position.set(px, py, pz);
  placer.rotation.set(0, turn, 0);
  placer.scale.setScalar(scale);
  placer.updateMatrix();
  im.setMatrixAt(index, placer.matrix);
};
const bushes = Array.from({ length: 150 }, (_, i) => ({ s: (i / 150) * SCATTER_LOOP + rnd(0, 2), side: i % 2 ? 1 : -1, off: rnd(12, 24), size: rnd(0.6, 1.7), turn: rnd(0, 6.3) }));

/** Trees follow the prop positions that the game already moves. */
function plantTrees() {
  const used = {};
  for (const p of props) {
    const t = p.m.userData.tree;
    if (!t || !p.m.visible) continue;
    const n = used[t.kind] || 0;
    for (const im of TREES[t.kind]) place3d(im, n, p.m.position.x, 0, p.m.position.z, t.turn, t.scale);
    used[t.kind] = n + 1;
  }
  let b = 0;
  const base = cx(s);
  for (const item of bushes) {
    const d = ((((item.s - s) % SCATTER_LOOP) + SCATTER_LOOP) % SCATTER_LOOP) - 15;
    if (city === 'Mumbai' && item.side < 0) continue;
    for (const im of TREES.bush) place3d(im, b, cx(s + d) - base + item.side * item.off, 0, -d, item.turn, item.size * (city === 'Ladakh' ? 0.6 : 1));
    b++;
  }
  used.bush = b;
  for (const kind in TREES)
    for (const im of TREES[kind]) {
      im.count = used[kind] || 0;
      im.instanceMatrix.needsUpdate = true;
    }
}

/** Grass tufts and stones on the verge. */
function strew(layer, shrink) {
  const base = cx(s);
  layer.items.forEach((item, i) => {
    const d = ((((item.s - s) % SCATTER_LOOP) + SCATTER_LOOP) % SCATTER_LOOP) - 15;
    const drowned = city === 'Mumbai' && item.side < 0 && item.off > 11;
    place3d(layer.im, i, cx(s + d) - base + item.side * item.off, 0, -d, item.turn, drowned ? 0 : item.size * shrink);
  });
  layer.im.instanceMatrix.needsUpdate = true;
}

/** Bend the kerb faces and slide every road texture with distance. */
function scrollRoad() {
  const base = cx(s);
  for (const r of roads) {
    const uv = r.g.attributes.uv, pos = r.g.attributes.position, start = (((s % r.tile) + r.tile) % r.tile) / r.tile;
    for (let i = 0; i <= N; i++) {
      const v = start + (i * STEP - 15) / r.tile;
      uv.setY(i * 2, v);
      uv.setY(i * 2 + 1, v);
      if (r.upright) {
        const mid = cx(s + i * STEP - 15) - base + r.off;
        pos.setXYZ(i * 2, mid, 0, -(i * STEP - 15));
        pos.setXYZ(i * 2 + 1, mid, r.upright, -(i * STEP - 15));
      }
    }
    uv.needsUpdate = true;
    pos.needsUpdate = true;
  }
  const ground1 = groundMats[city] || groundMats.Bengaluru;
  ground1.map.offset.y = ground1.bumpMap.offset.y = ground1.roughnessMap.offset.y = (s / (GROUND_SIZE / GROUND_REPEAT)) % 1;
}

/** Spin wheels at a rate that matches each vehicle's speed. */
function spin(model, speed, dt) {
  const wheels = model.userData.wheels;
  if (wheels) for (const w of wheels) w.rotation.x -= (speed * dt) / (w.userData.radius || 0.43);
}

let lastDraw = performance.now(), fovNow = 65;

/** The chase camera eases after the bike, looks into bends and settles back under power. */
const rig = { x: 0, ahead: 0, roll: 0, back: 5.7, speed: 0, ready: false };
let lift = 0, liftCheck = 0;
function chase(now, dt) {
  const ease = (rate) => 1 - Math.exp(-dt * rate), pace = Math.min(1, v / 66);
  const bend = Math.max(-5, Math.min(5, cx(s + 34) - cx(s)));
  const surge = rig.ready && dt ? Math.max(-14, Math.min(20, (v - rig.speed) / dt)) : 0;
  rig.speed = v;
  if (!rig.ready || state === 'count') Object.assign(rig, { x, ahead: bend, roll: 0, back: 5.7, ready: true });
  rig.x += (x - rig.x) * ease(7);
  rig.ahead += (bend - rig.ahead) * ease(2.5);
  rig.roll += (me.rotation.z - rig.roll) * ease(5);
  rig.back += (5.7 + pace * 0.35 + surge * 0.035 - rig.back) * ease(2.5);
  /* Road buzz and crash jolts are smooth waves, never random jumps. */
  const buzz = pace * pace * 0.012, jolt = Math.max(0, shake) * 0.22;
  cam.position.set(
    rig.x * 0.88 + Math.sin(now / 31) * buzz + Math.sin(now / 27) * jolt,
    2.95 - pace * 0.3 + Math.sin(now / 43) * buzz + Math.sin(now / 19) * jolt,
    rig.back,
  );
  cam.lookAt(rig.x * 0.9 + rig.ahead * 0.42, 1.3, -11);
  cam.rotateZ(-rig.roll * 0.06);
  /* Where the dashboard sits at the bottom, raise the picture so the bike stays clear of it. */
  if (--liftCheck < 0) {
    liftCheck = 45;
    const box = $('dash').getBoundingClientRect();
    lift = box.height && box.top > innerHeight / 2 ? Math.min(0.14, (box.height / innerHeight) * 0.42) : 0;
  }
}
/** Per-frame finishing touches, then draw through the effects chain. */
present = () => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastDraw) / 1000);
  lastDraw = now;
  const riding = state === 'ride' || state === 'slow';
  scrollRoad();
  plantTrees();
  strew(tufts, city === 'Ladakh' ? 0.55 : city === 'Mumbai' ? 0.7 : 1);
  strew(pebbles, city === 'Ladakh' ? 1.4 : 1);
  waves.offset.set((now / 90000) % 1, (now / 60000 + s / 40) % 1);
  clouds.rotation.y = now / 400000;

  /* Traffic lost in the haze is not worth drawing. */
  for (const c of cars) if (c.s - s > 230) c.m.visible = false;

  if (riding) {
    spin(me, v, dt);
    rivals.forEach((r) => r.down <= 0 && spin(r.m, r.v, dt));
    cars.forEach((c) => {
      spin(c.m, c.v, dt);
      /* Drivers brake when the bike closes in behind them. */
      const near = c.s - s > 0 && c.s - s < 18 && Math.abs(c.x - x) < 2.5;
      c.m.userData.brake.emissiveIntensity = near ? 3.4 : night ? 1.5 : 0.7;
    });
    spin(cop, police.v || 0, dt);
  }
  beaconMat.emissiveIntensity = now % 900 < 420 ? 3.4 : 0.15;

  beamWash.position.set(x - me.rotation.z * 3, 0.08, -15);
  beamWash.visible = !garage && state !== 'menu' && beamWash.material.opacity > 0;
  headlight.position.set(x, 1.15, -0.95);
  headlight.target.position.set(x - me.rotation.z * 3, 0, -20);
  tailGlow.position.set(x, 1.0, 1.7);
  /* The player has a real headlamp, so the painted pool is not needed. */
  me.userData.headPool.visible = false;

  if ((state === 'ride' || state === 'count' || state === 'pause') && !garage) chase(now, dt);

  /* Lens widens with speed; a crash jolts the view. */
  const pace = riding && !garage ? Math.min(1, v / 66) : 0;
  if (state !== 'ride' && state !== 'count' && state !== 'pause') lift = liftCheck = 0;
  fovNow += (60 + Math.pow(pace, 1.35) * 18 - fovNow) * (1 - Math.exp(-dt * 4));
  cam.fov = garage ? 55 : fovNow;
  if (garage) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.23, 0, innerWidth, innerHeight);
  else if (lift) cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lift, innerWidth, innerHeight);
  else if (cam.view && cam.view.enabled) cam.clearViewOffset();
  cam.updateProjectionMatrix();
  if (riding && shake > 0) cam.rotateZ(Math.sin(now / 23) * shake * 0.025);
  clouds.position.x = stars.position.x = cam.position.x;

  lens.uniforms.speed.value = Math.max(0, (v - 20) / 46) * (riding ? 1 : 0);
  lens.uniforms.hurt.value = riding ? Math.max(0, shake) : 0;
  lens.uniforms.time.value = (now % 1000) / 1000;

  const outer = ren.render;
  ren.render = rawRender;
  paintFrame();
  ren.render = outer;
};

/* -------------------------------------------------------------- hand-held props */

/** The pick-up bat, the bat in hand and the punching limbs get real shapes. */
drop.m.geometry = club.geometry = batGeo;
drop.m.material = club.material = batMat;
drop.m.scale.set(1.9, 1.9, 1.9);
club.scale.set(1.25, 1.15, 1.25);
club.position.set(0.5, 1.5, -0.38);
arm.geometry = punchGeometry(false);
leg.geometry = punchGeometry(false);
/** Police light bar: a small lamp instead of a block. */
siren.geometry = rbox(1, 1, 1, 0.3);

const earlierBuild = build;
build = function () {
  earlierBuild();
  atmosphere();
};
pick(city);

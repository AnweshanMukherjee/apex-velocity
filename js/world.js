/**
 * @file 3D world: renderer, camera, winding road and verges, terrain, sea,
 * buildings, trees, mountains and landmarks.
 */

/**
 * Scenery per map: sky colour, ground colour, building colours, scenery type.
 */
const C = {
  Bengal: [0xf4a261, 0x6a7f4f, [0xc97b63, 0xe9c46a, 0x8d5b4c], 'bridge'],
  Ladakh: [0x5fa8ee, 0xb08968, [0x9c8570, 0x7f6a5a, 0xd9d9e8], 'mountain'],
  Bengaluru: [0xa9d6f5, 0x4f8a3c, [0x7aa6c2, 0x9b5de5, 0x2d6a4f], 'tree'],
  Mumbai: [0xef8f7a, 0x8a8580, [0xadb5bd, 0x6c8ead, 0xe0c9a6], 'sea'],
  Guwahati: [0xb5d8cc, 0x2f6b3a, [0x2d6a4f, 0x40916c, 0x8ab17d], 'hill'],
  Chennai: [0x8ecdf7, 0xd9b77e, [0x2a9d8f, 0xe76f51, 0xf4d35e], 'palm'],
};

/** Weather and time of day, chosen on the race screen. */
let night = false, rain = false, sky = 'day', fogOn = false;

const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(65, 1, 0.1, 1200),
  ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.5));
/* Skip the slow shader error read-back, which stalls loading on phones. */
ren.debug.checkShaderErrors = false;
ren.toneMapping = THREE.ACESFilmicToneMapping;
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(ren.domElement);

/**
 * Final drawing step. Every other module wraps ren.render to update the scene and
 * then calls down to here; realism.js replaces present() with the effects chain.
 */
const rawRender = ren.render.bind(ren);
let present = () => rawRender(scene, cam);
ren.render = () => present();

/** Fit the drawing surface to the window; the post-processing chain listens too. */
const resizers = [];
function size() {
  ren.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  resizers.forEach((f) => f());
}
onresize = size;
size();

/** Sky fill light and the sun; atmosphere code sets their colour and strength. */
const hemi = new THREE.HemisphereLight(0xbfd6ff, 0x6a5a48, 0.6);
const sun = new THREE.DirectionalLight(0xfff0d0, 2);
sun.position.set(30, 60, 20);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 48, bottom: -48, near: 1, far: 220 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.target.position.set(0, 0, -28);
scene.add(hemi, sun, sun.target);

const BEND = {
  // Property Bengal: [14, 6]
  Bengal: [14, 6],
  // Property Ladakh: [34, 22]
  Ladakh: [34, 22],
  // Property Bengaluru: [22, 12]
  Bengaluru: [22, 12],
  // Property Mumbai: [40, 5]
  Mumbai: [40, 5],
  // Property Guwahati: [28, 18]
  Guwahati: [28, 18],
  // Property Chennai: [18, 3]
  Chennai: [18, 3],
// End of BEND
};
/**
 * Real road traces as [longitude, latitude] pairs.
 */
// Create PATHS
const PATHS = {
  // Text value: 'Park Street': [
  'Park Street': [
    // Start a group of values: [88.3613646, 22.5467513]
    [88.3613646, 22.5467513],
    // Start a group of values: [88.3598438, 22.5473893]
    [88.3598438, 22.5473893],
    // Start a group of values: [88.3589914, 22.548298]
    [88.3589914, 22.548298],
    // Start a group of values: [88.3583581, 22.5487196]
    [88.3583581, 22.5487196],
    // Start a group of values: [88.3580121, 22.5488862]
    [88.3580121, 22.5488862],
    // Start a group of values: [88.3578243, 22.5489236]
    [88.3578243, 22.5489236],
    // Start a group of values: [88.3559871, 22.5495629]
    [88.3559871, 22.5495629],
    // Start a group of values: [88.3550226, 22.5501341]
    [88.3550226, 22.5501341],
    // Start a group of values: [88.3527878, 22.552708]
    [88.3527878, 22.552708],
    // Start a group of values: [88.3507048, 22.5547788]
    [88.3507048, 22.5547788],
    // Start a group of values: [88.3501525, 22.5551698]
    [88.3501525, 22.5551698],
  // End of this block
  ],
// End of PATHS
};
// Create REAL (real road data) from null
let REAL = null,
  // Set road heading to 0
  K = 0;
/**
 * Converts a real road trace into heading and offset tables.
 */
// Function trace: takes c
function trace(c) {
  // Create k from Math.cos((c[0][1] * Math.PI) / 180) * 111320
  const k = Math.cos((c[0][1] * Math.PI) / 180) * 111320,
    // Set seg to []
    seg = [];
  // Create L from 0
  let L = 0,
    // Set controller buttons last frame to null
    prev = null;
  // Loop: let i = 1; i is below c.length; i++
  for (let i = 1; i < c.length; i++) {
    // Create dx from (c[i][0] - c[i - 1][0]) * k
    const dx = (c[i][0] - c[i - 1][0]) * k,
      // Set dy to (c[i][1] - c[i - 1][1]) * 110750
      dy = (c[i][1] - c[i - 1][1]) * 110750;
    // Create h from Math.atan2(dy, dx)
    let h = Math.atan2(dy, dx);
    // Check whether controller buttons last frame ! equals null
    if (prev !== null) {
      // Value or argument: while (h - controller buttons last frame is above Math.PI) h -= 2...
      while (h - prev > Math.PI) h -= 2 * Math.PI;
      // Value or argument: while (h - controller buttons last frame is below -Math.PI) h += 2...
      while (h - prev < -Math.PI) h += 2 * Math.PI;
    // End of the if block
    }
    // Set controller buttons last frame to h
    prev = h;
    // Increase L by Math.hypot(dx, dy)
    L += Math.hypot(dx, dy);
    // Add to the list
    seg.push({ end: L, h });
  // End of the for block
  }
  // Create head from (q) => (seg.find((g) => q is at most g.end) or seg[seg.length - 1]).h
  const head = (q) => (seg.find((g) => q <= g.end) || seg[seg.length - 1]).h,
    // Set a to []
    a = [],
    // Set sideways position to [0]
    x = [0];
  // Loop: let q = 0; q is at most L + 5; q += 5
  for (let q = 0; q <= L + 5; q += 5) {
    // Create t from 0
    let t = 0;
    // Loop: let o = -30; o is at most 30; o += 5) t += head(q + o)
    for (let o = -30; o <= 30; o += 5) t += head(q + o);
    // Add to the list
    a.push(seg[0].h - t / 13);
  // End of the for block
  }
  // Loop: let i = 1; i is below a.length; i++) sideways...
  for (let i = 1; i < a.length; i++) x.push(x[i - 1] + (a[i - 1] + a[i]) * 2.5);
  // Return { a, sideways position }
  return { a, x };
// End of trace
}
/**
 * Road heading and offset at a distance.
 * @param {number} q Metres.
 */
// Function sample: takes q
function sample(q) {
  // Create n from real road data.a.length - 1
  const n = REAL.a.length - 1,
    // Set t to Math.max(0, Math.min(n, q / 5))
    t = Math.max(0, Math.min(n, q / 5)),
    // Set j to Math.min(n - 1, Math.floor(t))
    j = Math.min(n - 1, Math.floor(t)),
    // Set f to t - j
    f = t - j,
    // Set a to real road data.a[j] + (real road data.a[j + 1] - real road...
    a = REAL.a[j] + (REAL.a[j + 1] - REAL.a[j]) * f;
  // Return { a, sideways position: real road data.x[j] + (real road data.x[j...
  return { a, x: REAL.x[j] + (REAL.x[j + 1] - REAL.x[j]) * f + a * (q - t * 5) };
// End of sample
}
/**
 * Sideways position of the road centre.
 * @param {number} q Distance in metres.
 * @returns {number}
 */
// Create cx from (q) =>
const cx = (q) =>
  // Road centre from the real trace or the curve formula, straightened under the player
  (REAL
    ? sample(q).x
    : BEND[city][0] * Math.sin(q / 170) + BEND[city][1] * Math.sin(q / 71)) -
  K * (q - s);
// Number of road segments

const N = 60,
  STEP = 5;

/**
 * A flat strip that follows the road. The frame loop moves its vertices sideways
 * to draw the bends and slides its texture to show forward motion.
 * @param {number} w width
 * @param {number} off offset from the road centre
 * @param {number} color plain colour, used when no material is given
 * @param {number} y height
 * @param {THREE.Material} [material] PBR material
 * @param {number} [tile] metres covered by one texture repeat along the road
 * @param {number} [across] texture repeats across the width
 */
function ribbon(w, off, color, y, material, tile = 8, across = 1) {
  const g = new THREE.PlaneGeometry(1, 1, 1, N);
  const normals = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < normals.count; i++) {
    normals.setXYZ(i, 0, 1, 0);
    uv.setX(i, (i % 2) * across);
  }
  const m = new THREE.Mesh(g, material || S(color).clone());
  m.material.side = THREE.DoubleSide;
  m.frustumCulled = false;
  m.receiveShadow = true;
  scene.add(m);
  return { g, w, off, y, m, tile };
}

/** Carriageway first: other modules rely on roads[0]. */
const roadMat = surfaceMat(SURF.asphalt, { bumpScale: 0.009, envMapIntensity: 0.9 });
const roads = [ribbon(14, 0, 0x3a3a40, 0, roadMat, 40)];

/** Kerb paint: alternating red and white blocks in towns, bare stone in the hills. */
const kerbPaint = tex(32, 128, (q, R) => {
  R('#d8d4ca', 0, 0, 32, 128);
  R('#b3261e', 0, 0, 32, 64);
  for (let i = 0; i < 500; i++) R('rgba(40,32,28,0.3)', Math.random() * 32, Math.random() * 128, 2, 2);
  R('#333', 0, 0, 32, 2);
  R('#333', 0, 63, 32, 2);
});
const kerbMat = new THREE.MeshStandardMaterial({ map: kerbPaint, roughness: 0.6, bumpMap: SURF.concrete.bumpMap, bumpScale: 0.02 });
const gravelMat = surfaceMat(SURF.gravel, { bumpScale: 0.07 });
const dirtMat = surfaceMat(SURF.dirt, { bumpScale: 0.09 });

for (const k of [-1, 1]) {
  /* Vertical kerb face, then its top, the gravel shoulder and the rutted dirt path. */
  const face = ribbon(0, k * 7.0, 0, 0, kerbMat, 2.4);
  face.upright = 0.12;
  const top = ribbon(0.44, k * 7.22, 0, 0.12, kerbMat, 2.4);
  const shoulder = ribbon(1.4, k * 8.14, 0, 0.012, gravelMat, 2.6, 0.55);
  /* The dirt texture has its ruts along v, so one tile spans the path width. */
  const path = ribbon(2.1, k * 9.89, 0, 0.018, dirtMat, 2.2);
  roads.push(face, top, shoulder, path);
}

/** Terrain on both sides, one surface per map. */
const groundMats = {
  Ladakh: surfaceMat(groundSurface([138, 110, 82], [172, 146, 112], 21, 150), { bumpScale: 0.25 }),
  Bengaluru: surfaceMat(groundSurface([70, 104, 42], [128, 112, 66], 22, 2600), { bumpScale: 0.12 }),
  Mumbai: surfaceMat(groundSurface([178, 154, 112], [142, 132, 100], 23, 500), { bumpScale: 0.14 }),
};
const GROUND_SIZE = 900, GROUND_REPEAT = 112;
for (const m of Object.values(groundMats)) for (const t of [m.map, m.bumpMap, m.roughnessMap]) t.repeat.set(GROUND_REPEAT, GROUND_REPEAT);
const ground = mesh(scene, new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE).rotateX(-Math.PI / 2), groundMats.Bengaluru, 0, -0.03, -300);
ground.castShadow = false;

/** Rippled water that mirrors the sky. */
const waves = (() => {
  const n = makeNoise(31);
  return pbr(256, 256, (u, v, p) => {
    const h = n(u, v, 8, 4) * 0.7 + n(v, u, 24, 2) * 0.3;
    p.r = p.g = p.b = 128;
    p.h = h;
    p.o = 0.1;
  }).bumpMap;
})();
waves.repeat.set(40, 90);
const sea = mesh(scene, new THREE.PlaneGeometry(420, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: lin(0x0f4660), roughness: 0.14, metalness: 0.65, bumpMap: waves, bumpScale: 0.5, envMapIntensity: 1.3 }), -224, 0.02, -300);
sea.castShadow = false;

/** Lane markings are painted into the asphalt texture, so no separate dash meshes. */
const dashes = [];

/* ------------------------------------------------------------------ buildings */

/** Wall finishes used on towers. */
const wallMats = ['concrete', 'brick', 'plaster', 'tan', 'slate'].map((n) => surfaceMat(SURF[n], { bumpScale: 0.03 }));
const trimMat = surfaceMat(SURF.concrete, { bumpScale: 0.02 });
/** Recessed window glass; mirrors the sky. */
const paneMat = new THREE.MeshStandardMaterial({ color: lin(0x31465a), roughness: 0.05, metalness: 0.92, envMapIntensity: 1.25 });
/** Panes with the room lights on; they only glow after dark. */
const litMat = new THREE.MeshStandardMaterial({ color: lin(0x3a4a58), emissive: lin(0xffd28a), emissiveIntensity: 0, roughness: 0.08, metalness: 0.7 });

/** One storey stack of recessed windows: glass core, floor slabs and piers. */
function tier(g, wall, width, depth, base, floors) {
  const h = floors * 3.1;
  mesh(g, BOX, paneMat, 0, base + h / 2, 0, width - 0.5, h, depth - 0.5);
  for (let f = 0; f <= floors; f++) {
    const y = base + f * 3.1;
    mesh(g, BOX, wall, 0, y, 0, width, 0.85, depth);
    mesh(g, BOX, trimMat, 0, y + 0.45, 0, width + 0.16, 0.09, depth + 0.16);
  }
  const face = (span, at) => {
    const bays = Math.max(2, Math.round(span / 1.9)), step = span / bays;
    for (let i = 0; i <= bays; i++) at(-span / 2 + i * step, 0.62);
    for (let i = 0; i < bays; i++) {
      const mid = -span / 2 + (i + 0.5) * step;
      at(mid, 0.06);
      for (let f = 0; f < floors; f++) if (Math.random() < 0.28) at(mid, step - 0.66, base + f * 3.1 + 1.55);
    }
  };
  for (const k of [-1, 1]) {
    face(width, (x, w, y) => (y === undefined ? mesh(g, BOX, wall, x, base + h / 2, k * (depth / 2 - 0.13), w, h, 0.26) : mesh(g, BOX, litMat, x, y, k * (depth / 2 - 0.235), w, 2.1, 0.02)));
    face(depth, (z, w, y) => (y === undefined ? mesh(g, BOX, wall, k * (width / 2 - 0.13), base + h / 2, z, 0.26, h, w) : mesh(g, BOX, litMat, k * (width / 2 - 0.235), y, z, 0.02, 2.1, w)));
  }
  return base + h;
}

/** Parapet, guard rail, air-conditioning units, water tank and antenna. */
function rooftop(g, width, depth, top) {
  for (const k of [-1, 1]) {
    mesh(g, BOX, trimMat, 0, top + 0.55, k * (depth / 2), width + 0.3, 0.35, 0.22);
    mesh(g, BOX, trimMat, k * (width / 2), top + 0.55, 0, 0.22, 0.35, depth + 0.3);
    for (const y of [1.15, 1.5]) {
      mesh(g, BOX, MAT.galvanised, 0, top + y, k * (depth / 2), width, 0.05, 0.05);
      mesh(g, BOX, MAT.galvanised, k * (width / 2), top + y, 0, 0.05, 0.05, depth);
    }
    for (let x = -width / 2; x <= width / 2 + 0.01; x += width / 5) mesh(g, BOX, MAT.galvanised, x, top + 1.1, k * (depth / 2), 0.05, 0.85, 0.05);
    for (let z = -depth / 2; z <= depth / 2 + 0.01; z += depth / 5) mesh(g, BOX, MAT.galvanised, k * (width / 2), top + 1.1, z, 0.05, 0.85, 0.05);
  }
  mesh(g, BOX, trimMat, 0, top + 0.47, 0, width - 0.1, 0.14, depth - 0.1);
  for (const [x, z] of [[-width * 0.22, -depth * 0.2], [width * 0.05, -depth * 0.25]]) {
    mesh(g, rbox(1.1, 0.75, 0.9, 0.08), MAT.galvanised, x, top + 0.92, z);
    mesh(g, CYL, MAT.plastic, x, top + 1.31, z, 0.65, 0.05, 0.65);
    strut(g, MAT.galvanised, 0.09, [x, top + 0.7, z + 0.45], [x, top + 0.6, z + 1.2]);
  }
  mesh(g, CYL, MAT.plastic, width * 0.24, top + 1.5, depth * 0.2, 1.5, 1.4, 1.5);
  mesh(g, CONE, MAT.galvanised, width * 0.24, top + 2.35, depth * 0.2, 1.6, 0.32, 1.6);
  strut(g, MAT.galvanised, 0.04, [-width * 0.28, top + 0.5, depth * 0.24], [-width * 0.28, top + 3.8, depth * 0.24]);
  for (let i = 0; i < 3; i++) mesh(g, BOX, MAT.galvanised, -width * 0.28, top + 2.4 + i * 0.55, depth * 0.24, 0.9 - i * 0.22, 0.04, 0.04);
}

/** Multi-tiered block: shopfront podium, setbacks above, plant on the roof. */
function building(style) {
  const g = new THREE.Group(), wall = wallMats[style % wallMats.length];
  let width = 7 + (style % 3) * 0.6, depth = 7 + ((style + 1) % 3) * 0.7;
  /* Podium with glazed shopfronts and an awning. */
  mesh(g, BOX, paneMat, 0, 1.6, 0, width - 0.2, 3.2, depth - 0.2);
  mesh(g, BOX, wall, 0, 3.45, 0, width + 0.3, 0.6, depth + 0.3);
  mesh(g, BOX, trimMat, 0, 0.18, 0, width + 0.4, 0.36, depth + 0.4);
  for (const x of [-1, -0.34, 0.34, 1]) for (const z of [-1, 1]) {
    mesh(g, BOX, wall, x * (width / 2 - 0.12), 1.7, z * (depth / 2 - 0.05), 0.34, 3.1, 0.34);
    mesh(g, BOX, wall, z * (width / 2 - 0.05), 1.7, x * (depth / 2 - 0.12), 0.34, 3.1, 0.34);
  }
  const awning = S([0x6d2a24, 0x234a3a, 0x22364f, 0x7a5a24][style % 4]);
  for (const k of [-1, 1]) mesh(g, BOX, awning, k * (width / 2 + 0.55), 2.75, 0, 1.2, 0.08, depth * 0.7).rotation.z = -k * 0.24;
  let top = tier(g, wall, width, depth, 3.75, 1 + (style % 3));
  const setbacks = 1 + (style % 2);
  for (let i = 0; i < setbacks; i++) {
    mesh(g, BOX, trimMat, 0, top + 0.5, 0, width + 0.35, 0.28, depth + 0.35);
    width -= 1.3;
    depth -= 1.1;
    top = tier(g, i ? wall : wallMats[(style + 2) % wallMats.length], width, depth, top + 0.75, 1 + ((style + i) % 2));
  }
  rooftop(g, width, depth, top);
  return bake(g, 2.4);
}
const blockCache = [];
const buildingFor = (i) => (blockCache[i % 7] || (blockCache[i % 7] = building(i % 7))).clone();

/** Simple façade material used by the street-landmark blocks. */
const facades = {};
function facade(c, n) {
  const id = c + '_' + n;
  if (!facades[id]) {
    const map = tex(256, 128, (q, R) => {
      R(hex(c), 0, 0, 256, 128);
      for (let i = 0; i < 900; i++) R(i % 2 ? '#0002' : '#fff1', Math.random() * 256, Math.random() * 128, 3, 3);
      for (let x = 12; x < 256; x += 64) {
        R('#e9e4d8', x, 18, 40, 80);
        R('#22384a', x + 3, 21, 34, 74);
        R('#e9e4d8', x + 19, 21, 3, 74);
        R('#0004', x - 4, 98, 48, 8);
      }
    });
    map.repeat.set(1, n);
    facades[id] = new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
  }
  return facades[id];
}

/* --------------------------------------------------------------------- nature */

/** A cluster of leaves painted on a transparent card. */
function leafTexture(hue, light, long, vivid = 1) {
  return tex(256, 256, (q) => {
    for (let i = 0; i < 520; i++) {
      const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * 112;
      q.fillStyle = `hsl(${hue + rnd(-14, 14)},${rnd(34, 58) * vivid}%,${light + rnd(-9, 14)}%)`;
      q.beginPath();
      q.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, long ? 16 : 11, long ? 3 : 6, rnd(0, 3.2), 0, 6.3);
      q.fill();
    }
  });
}

/** Alpha-tested foliage material that also casts leaf-shaped shadows. */
function leafMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.82, envMapIntensity: 0.6 });
  m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.45 });
  return m;
}

/** Join a list of transformed geometries into one. */
function joinGeometry(list) {
  const total = list.reduce((n, g) => n + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const [name, per] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const data = new Float32Array(total * per);
    let at = 0;
    for (const g of list) {
      data.set(g.attributes[name].array, at);
      at += g.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(data, per));
  }
  return out;
}

/** Many leaf cards filling a few overlapping balls, with outward-facing normals. */
function crownGeometry(blobs, size, cards) {
  const list = [], dummy = new THREE.Object3D(), v = new THREE.Vector3();
  for (const [x, y, z, rx, ry] of blobs)
    for (let i = 0; i < cards; i++) {
      v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      const r = Math.sqrt(Math.random());
      dummy.position.set(x + v.x * rx * r, y + v.y * ry * r, z + v.z * rx * r);
      dummy.rotation.set(rnd(-0.8, 0.8), rnd(0, 6.3), rnd(-0.8, 0.8));
      dummy.updateMatrix();
      const card = new THREE.PlaneGeometry(size, size).toNonIndexed();
      card.applyMatrix4(dummy.matrix);
      const up = v.clone().add(new THREE.Vector3(0, 0.6, 0)).normalize();
      for (let k = 0; k < 6; k++) card.attributes.normal.setXYZ(k, up.x, up.y, up.z);
      list.push(card);
    }
  return joinGeometry(list);
}

/** Trunk with a few limbs reaching into the crown. */
function trunkGeometry(height, radius, limbs) {
  const list = [], add = (top, bottom, r0, r1) => {
    const d = new THREE.Vector3(...top).sub(new THREE.Vector3(...bottom));
    const geo = new THREE.CylinderGeometry(r0, r1, d.length(), 9, 1, true).toNonIndexed();
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())));
    geo.translate(bottom[0] + d.x / 2, bottom[1] + d.y / 2, bottom[2] + d.z / 2);
    list.push(geo);
  };
  add([0.08, height, 0], [0, 0, 0], radius * 0.62, radius);
  add([0, 0.35, 0], [0, -0.1, 0], radius, radius * 1.7);
  for (const [x, y, z] of limbs) add([x, y, z], [0.04, height * 0.72, 0], radius * 0.18, radius * 0.4);
  return joinGeometry(list);
}

/** Palm fronds: long drooping strips radiating from the top of the trunk. */
function palmGeometry() {
  const list = [], dummy = new THREE.Object3D();
  for (let i = 0; i < 11; i++) {
    const frond = new THREE.PlaneGeometry(0.9, 3.4, 1, 8).toNonIndexed(), p = frond.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = (p.getY(k) + 1.7) / 3.4;
      p.setXYZ(k, p.getX(k) * (1 - t * 0.75), t * 3.3, -t * t * 1.9 + Math.abs(p.getX(k)) * 0.35);
    }
    frond.computeVertexNormals();
    dummy.position.set(0, 6.4, 0);
    dummy.rotation.set(-0.95 - (i % 3) * 0.28, (i / 11) * 6.28, 0, 'YXZ');
    dummy.updateMatrix();
    frond.applyMatrix4(dummy.matrix);
    list.push(frond);
  }
  return joinGeometry(list);
}

const barkMat = surfaceMat(SURF.bark, { bumpScale: 0.06 });
const PLENTY = phone ? 26 : 38;

/** One instanced mesh per part of each species. */
function species(trunk, crown, material, count = 72) {
  const parts = [[trunk, barkMat], [crown, material]].filter((p) => p[0]).map(([geo, mat]) => {
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.castShadow = im.receiveShadow = true;
    if (mat.userData.depth) im.customDepthMaterial = mat.userData.depth;
    im.count = 0;
    scene.add(im);
    return im;
  });
  return parts;
}
const greenLeaves = leafMat(leafTexture(96, 27)), purpleLeaves = leafMat(leafTexture(276, 44, false, 0.68));
const needleLeaves = leafMat(leafTexture(140, 20, true)), frondLeaves = leafMat(leafTexture(92, 28, true));
const TREES = {
  broad: species(trunkGeometry(3.6, 0.28, [[-1.3, 4.6, 0.3], [1.3, 4.9, -0.4], [0.2, 5.6, 0.8]]),
    crownGeometry([[0, 5.2, 0, 1.8, 1.4], [-1.3, 4.4, 0.4, 1.2, 0.9], [1.4, 4.6, -0.4, 1.2, 1], [0.1, 6.3, 0, 1.2, 0.9]], 0.85, PLENTY * 2), greenLeaves),
  flower: species(trunkGeometry(3.4, 0.24, [[-1.5, 4.5, 0], [1.5, 4.6, 0.3], [0, 5.4, -0.6]]),
    crownGeometry([[0, 5.0, 0, 2.1, 0.9], [-1.5, 4.5, 0, 1.3, 0.8], [1.5, 4.6, 0.3, 1.3, 0.8]], 0.75, PLENTY * 2), purpleLeaves),
  pine: species(trunkGeometry(3.2, 0.22, []),
    crownGeometry([[0, 2.3, 0, 1.5, 0.35], [0, 3.3, 0, 1.15, 0.35], [0, 4.2, 0, 0.85, 0.35], [0, 5.0, 0, 0.5, 0.35], [0, 5.6, 0, 0.2, 0.25]], 0.85, PLENTY), needleLeaves),
  palm: species(trunkGeometry(6.4, 0.2, []), palmGeometry(), frondLeaves),
  bush: species(null, crownGeometry([[0, 0.35, 0, 0.6, 0.35]], 0.65, 14), greenLeaves, 160),
};

/** Tufts of grass and loose stones scattered along the verges. */
const tuftMat = leafMat(tex(128, 128, (q) => {
  for (let i = 0; i < 90; i++) {
    const x = rnd(24, 104);
    q.strokeStyle = `hsl(${rnd(60, 100)},${rnd(30, 55)}%,${rnd(32, 58)}%)`;
    q.lineWidth = rnd(1.5, 3);
    q.beginPath();
    q.moveTo(x, 128);
    q.quadraticCurveTo(x + rnd(-12, 12), 80, x + rnd(-30, 30), rnd(20, 80));
    q.stroke();
  }
}));
const tuftGeo = joinGeometry([0, 1.05, 2.1].map((a) => new THREE.PlaneGeometry(0.7, 0.55).toNonIndexed().translate(0, 0.27, 0).rotateY(a)));
for (let k = 0; k < tuftGeo.attributes.normal.count; k++) tuftGeo.attributes.normal.setXYZ(k, 0, 1, 0);

/** Fixed random layout that repeats every SCATTER_LOOP metres. */
const SCATTER_LOOP = 240;
function scatter(geo, material, count, place) {
  const im = new THREE.InstancedMesh(geo, material, count);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled = false;
  im.receiveShadow = true;
  scene.add(im);
  const items = Array.from({ length: count }, (_, i) => Object.assign({ s: (i / count) * SCATTER_LOOP + rnd(0, 2), side: i % 2 ? 1 : -1, turn: rnd(0, 6.3) }, place(i)));
  return { im, items };
}
const tufts = scatter(tuftGeo, tuftMat, phone ? 420 : 760, () => ({ off: rnd(11.1, 16), size: rnd(0.5, 1.15) }));
const pebbles = scatter(rockGeometry(5, 1), rockMat, phone ? 140 : 260, (i) => ({ off: i % 3 ? rnd(7.5, 8.9) : rnd(10.8, 13), size: i % 3 ? rnd(0.05, 0.16) : rnd(0.18, 0.6) }));

/** Mountain with snow above the tree line, coloured per vertex. */
function mountainGeometry(seed) {
  const geo = new THREE.ConeGeometry(0.5, 1, 56, 30, true), p = geo.attributes.position, n = makeNoise(40 + seed);
  const colours = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5, h = v.y + 0.5;
    const ridge = Math.abs(n(a, h, 7, 4) - 0.5) * 2, broad = n(a, h, 3, 3) - 0.5;
    const push = 1 + (broad * 1.1 + ridge * 0.6) * Math.min(1, (1 - h) * 3);
    v.x *= push;
    v.z *= push;
    v.y += (ridge - 0.35) * 0.07 * Math.min(1, (1 - h) * 5);
    p.setXYZ(i, v.x, v.y, v.z);
    const snow = h + (ridge - 0.4) * 0.35 > 0.68;
    c.setHex(snow ? 0xeef2f7 : h < 0.14 ? 0x7d6e52 : 0x85705c).offsetHSL(0, 0, broad * 0.16).convertSRGBToLinear();
    colours.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  return geo;
}
const peakMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, bumpMap: SURF.stone.bumpMap, bumpScale: 1.4, envMapIntensity: 0.5 });
const peaks = [0, 1, 2, 3].map(mountainGeometry);

/** Low sea wall with a steel railing, used along the coast. */
const seaWall = (() => {
  const g = new THREE.Group();
  mesh(g, rbox(0.9, 0.85, 5.9, 0.12), trimMat, 0, 0.4, 0);
  mesh(g, rbox(1.15, 0.16, 5.98, 0.05), trimMat, 0, 0.88, 0);
  for (let z = -2.7; z <= 2.8; z += 1.8) strut(g, MAT.galvanised, 0.035, [0, 0.9, z], [0, 1.6, z]);
  for (const y of [1.28, 1.58]) strut(g, MAT.galvanised, 0.028, [0, y, -3], [0, y, 3]);
  for (let i = 0; i < 7; i++) mesh(g, rockGeometry(i, 2), rockMat, -1.1 - rnd(0, 0.8), 0.1, -2.6 + i * 0.86, rnd(1, 1.7), rnd(0.7, 1.2), rnd(1, 1.7));
  return bake(g, 2);
})();

/** The player's bike; menu.js swaps in the chosen rider and paint. */
let me = bike(0xc1121f);
scene.add(me);
/** Traffic. */
const cars = [...Array(9)].map((_, i) => ({ m: vehicle(i % 3) }));
let props = [],
  city = 'Bengaluru';

/** Lay out the scenery for the chosen map. */
function build() {
  const [, , cols, kind] = C[city];
  ground.material = groundMats[city] || groundMats.Bengaluru;
  landmark();
  spotsBuild();
  sea.visible = kind == 'sea';
  props.forEach((p) => scene.remove(p.m));
  props = [];
  for (let i = 0; i < 70; i++) {
    let g = new THREE.Group();
    const side = i % 2 ? 1 : -1, c = cols[i % 3], h = 4 + Math.random() * 12;
    let off = 16 + Math.random() * 14;
    if (kind == 'mountain' || kind == 'hill') {
      /* Big peaks stand well back; pines and bushes fill the foreground. */
      if (i % 5 < 2) {
        const big = kind == 'mountain' ? 46 : 26, tall = h * (kind == 'mountain' ? 3 : 1.5);
        off = 30 + big / 2 + Math.random() * 40;
        const m = mesh(g, peaks[i % 4], peakMat, 0, tall * 0.47, 0, big, tall, big);
        m.castShadow = false;
        m.rotation.y = i;
      } else {
        g.userData.tree = { kind: 'pine', scale: rnd(0.8, 1.6), turn: rnd(0, 6.3) };
        off = 12.5 + Math.random() * 14;
      }
    } else if (kind == 'palm' && i % 5) {
      g.userData.tree = { kind: 'palm', scale: rnd(0.9, 1.2), turn: rnd(0, 6.3) };
    } else if (kind == 'palm') {
      for (let k = 0; k < 6; k++) P(g, BOX, cols[k % 3], 8 - k, 1.6, 6 - k * 0.7, 0, 1 + k * 1.6, 0);
    } else if (kind == 'tree' && i % 3) {
      g.userData.tree = { kind: i % 2 ? 'flower' : 'broad', scale: rnd(0.85, 1.25), turn: rnd(0, 6.3) };
      off = 12.5 + Math.random() * 7;
    } else {
      g = buildingFor(i);
      g.rotation.y = 0;
    }
    if (kind == 'sea' && side < 0) {
      g = seaWall.clone();
      off = 12.4;
    }
    if (kind == 'sea' && side > 0 && i % 4 == 1) {
      g = new THREE.Group();
      g.userData.tree = { kind: 'palm', scale: rnd(0.9, 1.15), turn: rnd(0, 6.3) };
      off = 13 + Math.random() * 3;
    }
    if (kind == 'bridge' && route == 'Howrah Bridge road' && i < 8) {
      g = new THREE.Group();
      P(g, BOX, 0x8d99ae, 1, 14, 1, 0, 7, 0);
      P(g, BOX, 0x8d99ae, 0.6, 0.6, 22, 0, 11, 0).rotation.x = i % 4 < 2 ? 0.45 : -0.45;
      off = 12;
    }
    scene.add(g);
    props.push({
      m: g,
      s: kind == 'bridge' && route == 'Howrah Bridge road' && i < 8 ? 150 + Math.floor(i / 2) * 20 : i * 5,
      off: off * side,
    });
  }
}

/** Classical column with base and capital. */
function column(g, material, x, y, z, height, radius) {
  mesh(g, CYL, material, x, y + height / 2, z, radius * 2, height, radius * 2);
  mesh(g, BOX, material, x, y + 0.15, z, radius * 2.8, 0.3, radius * 2.8);
  mesh(g, BOX, material, x, y + height - 0.15, z, radius * 2.8, 0.3, radius * 2.8);
}

/** Ribbed dome with a finial. */
function dome(g, material, x, y, z, r) {
  mesh(g, new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), material, x, y, z, 1, 1.15, 1);
  for (let i = 0; i < 12; i++) mesh(g, new THREE.TorusGeometry(r, r * 0.02, 5, 18, Math.PI / 2), material, x, y, z, 1, 1.15, 1).rotation.set(0, (i / 12) * Math.PI * 2, 0);
  mesh(g, SPH, material, x, y + r * 1.2, z, r * 0.2, r * 0.25, r * 0.2);
  mesh(g, CONE, material, x, y + r * 1.5, z, r * 0.1, r * 0.5, r * 0.1);
}

/** Landmarks already built, one per map. */
const landmarks = {};
/** A large building seen now and then beside the road. */
function landmark() {
  if (mark) scene.remove(mark);
  if (landmarks[city]) {
    mark = landmarks[city];
    mark.userData.s = 200;
    scene.add(mark);
    return;
  }
  let g = new THREE.Group();
  const stone = surfaceMat(SURF.plaster, { bumpScale: 0.04 }), sand = surfaceMat(SURF.tan, { bumpScale: 0.05 });
  const gilt = new THREE.MeshStandardMaterial({ color: lin(0xd8a52a), roughness: 0.25, metalness: 1 });
  if (city == 'Ladakh') {
    for (let k = 0; k < 4; k++) {
      const w = 14 - k * 3, y = k * 3.2;
      mesh(g, BOX, stone, 0, y + 1.6, 0, w, 3.2, w * 0.7);
      mesh(g, BOX, M(0x7a1f1c), 0, y + 3.05, 0, w + 0.3, 0.55, w * 0.7 + 0.3);
      for (let x = -w / 2 + 1.2; x < w / 2 - 0.8; x += 2) {
        mesh(g, BOX, MAT.plastic, x, y + 1.5, w * 0.35 + 0.02, 0.8, 1.4, 0.06);
        mesh(g, BOX, gilt, x, y + 2.3, w * 0.35 + 0.06, 1.1, 0.14, 0.14);
      }
    }
    for (let k = 0; k < 3; k++) mesh(g, new THREE.ConeGeometry(2.8 - k * 0.6, 1.1, 4), gilt, 0, 13.5 + k * 1.3, 0).rotation.y = Math.PI / 4;
    dome(g, gilt, 0, 16.6, 0, 0.6);
  } else if (city == 'Bengaluru') {
    for (let k = 0; k < 4; k++) mesh(g, BOX, stone, 0, 0.2 + k * 0.4, 0, 24 - k * 0.8, 0.4, 11 - k * 0.8);
    mesh(g, BOX, sand, 0, 5.1, -1.5, 21, 7, 5);
    for (let x = -9; x <= 9; x += 2) {
      column(g, stone, x, 1.6, 2.6, 6.4, 0.32);
      mesh(g, BOX, paneMat, x + 1, 4.6, 1.02, 0.9, 2.6, 0.05);
    }
    mesh(g, BOX, stone, 0, 8.5, 0, 22.4, 0.9, 8.6);
    mesh(g, BOX, stone, 0, 9.4, 0, 21.6, 0.4, 8);
    mesh(g, CYL, stone, 0, 11, 0, 6, 2.8, 6);
    for (let i = 0; i < 12; i++) column(g, stone, Math.cos(i * 0.524) * 3.25, 9.6, Math.sin(i * 0.524) * 3.25, 2.8, 0.16);
    dome(g, stone, 0, 12.4, 0, 3.1);
    for (const x of [-9, 9]) {
      mesh(g, CYL, stone, x, 10.2, 0, 3, 1.2, 3);
      dome(g, stone, x, 10.8, 0, 1.5);
    }
  } else if (city == 'Mumbai') {
    const front = new THREE.Shape();
    [[-8, 0], [-3.4, 0], [-3.4, 8]].forEach(([a, b], i) => (i ? front.lineTo(a, b) : front.moveTo(a, b)));
    front.absarc(0, 8, 3.4, Math.PI, 0, true);
    [[3.4, 0], [8, 0], [8, 14], [-8, 14]].forEach(([a, b]) => front.lineTo(a, b));
    mesh(g, new THREE.ExtrudeGeometry(front, { depth: 5, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }).translate(0, 0, -2.5), sand);
    mesh(g, new THREE.TorusGeometry(3.65, 0.22, 8, 32, Math.PI), stone, 0, 8, 2.65);
    for (const y of [11.9, 14.2]) mesh(g, BOX, stone, 0, y, 0, 16.8, 0.45, 5.8);
    for (let x = -7; x <= 7; x += 1.4) mesh(g, BOX, sand, x, 14.8, 2.4, 0.7, 0.8, 0.4);
    for (const x of [-7.3, 7.3]) for (const z of [-2.2, 2.2]) {
      mesh(g, CYL, sand, x, 8, z, 1.7, 16, 1.7);
      mesh(g, CYL, stone, x, 16.2, z, 2.1, 0.4, 2.1);
      dome(g, stone, x, 16.4, z, 0.95);
    }
  } else if (city == 'Bengal') {
    mesh(g, BOX, stone, 0, 3, 0, 18, 6, 6);
    dome(g, stone, 0, 6, 0, 4.4);
    for (const x of [-8, 8]) {
      column(g, stone, x, 0, 0, 9, 1.5);
      dome(g, stone, x, 9, 0, 1.75);
    }
  } else if (city == 'Guwahati') {
    mesh(g, BOX, sand, 0, 2, 0, 12, 4, 8);
    for (const x of [-4, 0, 4]) {
      mesh(g, CYL, sand, x, 5.5, 0, 4, 3, 4);
      dome(g, sand, x, 7, 0, 2);
    }
  } else {
    for (let k = 0; k < 7; k++) mesh(g, BOX, k % 2 ? stone : M(0xa2201c), 0, 1.5 + k * 3, 0, 9 - k, 3, 7 - k * 0.7);
    dome(g, gilt, 0, 21, 0, 1.2);
  }
  g = bake(g, 3);
  mark = landmarks[city] = g;
  scene.add(g);
  g.userData.s = 200;
}

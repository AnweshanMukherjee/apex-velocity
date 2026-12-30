/**
 * @file 3D scene: renderer, road, scenery, landmarks and the original models.
 */

/**
 * Scenery per map: sky colour, ground colour, building colours, scenery type.
 */
// Create C
const C = {
  // sky, ground, building colours, scenery
  Bengal: [0xf4a261, 0x6a7f4f, [0xc97b63, 0xe9c46a, 0x8d5b4c], 'bridge'],
  // Property Ladakh: [0x5fa8ee, 0xb08968, [0x9c8570, 0x7f6a5a, 0xd9d9e8], 'mountain']
  Ladakh: [0x5fa8ee, 0xb08968, [0x9c8570, 0x7f6a5a, 0xd9d9e8], 'mountain'],
  // Property Bengaluru: [0xa9d6f5, 0x4f8a3c, [0x7aa6c2, 0x9b5de5, 0x2d6a4f], 'tree']
  Bengaluru: [0xa9d6f5, 0x4f8a3c, [0x7aa6c2, 0x9b5de5, 0x2d6a4f], 'tree'],
  // Property Mumbai: [0xef8f7a, 0x8a8580, [0xadb5bd, 0x6c8ead, 0xe0c9a6], 'sea']
  Mumbai: [0xef8f7a, 0x8a8580, [0xadb5bd, 0x6c8ead, 0xe0c9a6], 'sea'],
  // Property Guwahati: [0xb5d8cc, 0x2f6b3a, [0x2d6a4f, 0x40916c, 0x8ab17d], 'hill']
  Guwahati: [0xb5d8cc, 0x2f6b3a, [0x2d6a4f, 0x40916c, 0x8ab17d], 'hill'],
  // Property Chennai: [0x8ecdf7, 0xd9b77e, [0x2a9d8f, 0xe76f51, 0xf4d35e], 'palm']
  Chennai: [0x8ecdf7, 0xd9b77e, [0x2a9d8f, 0xe76f51, 0xf4d35e], 'palm'],
// End of C
};
// Create scene (3D scene) from new THREE.Scene()
const scene = new THREE.Scene(),
  // Set camera to new THREE.PerspectiveCamera(65, 1, 0.1, 600)
  cam = new THREE.PerspectiveCamera(65, 1, 0.1, 600),
  // Set renderer to new THREE.WebGLRenderer({ antialias: true })
  ren = new THREE.WebGLRenderer({ antialias: true });
// Call ren.setPixelRatio
ren.setPixelRatio(Math.min(devicePixelRatio, 1.5));
// Call document.body.prepend
document.body.prepend(ren.domElement);
/**
 * Fits the canvas to the window.
 */
// Function size: takes no inputs
function size() {
  // Call ren.setSize
  ren.setSize(innerWidth, innerHeight);
  // Set camera.aspect to innerWidth / innerHeight
  cam.aspect = innerWidth / innerHeight;
  // Call cam.updateProjectionMatrix
  cam.updateProjectionMatrix();
// End of size
}
// Set onresize to size
onresize = size;
// Call size
size();
// Add an item
scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.9));
// Create sun from new THREE.DirectionalLight(0xfff0d0, 0.6)
const sun = new THREE.DirectionalLight(0xfff0d0, 0.6);
// Set the values
sun.position.set(30, 60, 20);
// Add an item
scene.add(sun);
// Create mats from {}
const mats = {},
  // Set M to (c) =>
  M = (c) =>
    // Value or argument: mats[c] or (mats[c] = new THREE.MeshLambertMaterial({ color: c,...
    mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
// Create BOX from new THREE.BoxGeometry(1, 1, 1)
const BOX = new THREE.BoxGeometry(1, 1, 1),
  // Set CONE to new THREE.ConeGeometry(0.5, 1, 6)
  CONE = new THREE.ConeGeometry(0.5, 1, 6),
  // Set CYL to new THREE.CylinderGeometry(0.5, 0.5, 1, 10)
  CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
/**
 * Adds a scaled, positioned mesh to a group.
 * @returns {THREE.Mesh}
 */
// Function P: takes g, geo, c, sx, sy, sz, x, y, z
function P(g, geo, c, sx, sy, sz, x, y, z) {
  // Create m from new THREE.Mesh(geo, M(c))
  const m = new THREE.Mesh(geo, M(c));
  // Set the values
  m.scale.set(sx, sy, sz);
  // Set the values
  m.position.set(x, y, z);
  // Add an item
  g.add(m);
  // Return m
  return m;
// End of P
}
/**
 * Strength of the two road curves for each map.
 */
// Create BEND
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
  // Length of each road segment in metres
  STEP = 5;
/**
 * Creates a strip of road surface that bends each frame.
 */
// Function ribbon: takes w, off, color, y
function ribbon(w, off, color, y) {
  // Create g from new THREE.PlaneGeometry(1, 1, 1, road segment count)
  const g = new THREE.PlaneGeometry(1, 1, 1, N),
    // Set m to new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: 2 }))
    m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: 2 }));
  // Set m.frustumCulled to false
  m.frustumCulled = false;
  // Add an item
  scene.add(m);
  // Return { g, w, off, y, m }
  return { g, w, off, y, m };
// End of ribbon
}
// Create roads (road strips) from [
const roads = [
  // Call ribbon
  ribbon(14, 0, 0x3a3a40, 0),
  // Call ribbon
  ribbon(0.3, -6.5, 0xffffff, 0.02),
  // Call ribbon
  ribbon(0.3, 6.5, 0xffc300, 0.02),
// End of roads
];
// Create ground from P(3D scene, BOX, 0x668844, 900, 1, 900, 0, -0.7, -300)
const ground = P(scene, BOX, 0x668844, 900, 1, 900, 0, -0.7, -300);
// Create sea from P(3D scene, BOX, 0x1d6fa5, 400, 1, 900, -214, -0.6, -300)
const sea = P(scene, BOX, 0x1d6fa5, 400, 1, 900, -214, -0.6, -300);
// Create dashes from [...Array(30)].map(() =>
const dashes = [...Array(30)].map(() =>
  // Add a shape
  P(scene, BOX, 0xffffff, 0.25, 0.02, 3, 0, 0.03, 0),
// End of dashes
);
// Create SPH from new THREE.SphereGeometry(0.5, 14, 10)
const SPH = new THREE.SphereGeometry(0.5, 14, 10),
  // Set TOR to new THREE.TorusGeometry(0.3, 0.11, 8, 18)
  TOR = new THREE.TorusGeometry(0.3, 0.11, 8, 18),
  // Set TAPER to new THREE.CylinderGeometry(0.5, 0.36, 1, 10)
  TAPER = new THREE.CylinderGeometry(0.5, 0.36, 1, 10),
  // Set smooth to {}
  smooth = {};
/**
 * Cached shiny material for a colour.
 */
// Create S from (c) =>
const S = (c) =>
  // Value or argument: smooth[c] or (smooth[c] = new THREE.MeshPhongMaterial({ color: c,...
  smooth[c] || (smooth[c] = new THREE.MeshPhongMaterial({ color: c, shininess: 60 }));
/**
 * Like P, with a shiny material.
 * @returns {THREE.Mesh}
 */
// Function Q: takes g, geo, c, sx, sy, sz, x, y, z
function Q(g, geo, c, sx, sy, sz, x, y, z) {
  // Create m from P(g, geo, c, sx, sy, sz, sideways position, y, z)
  const m = P(g, geo, c, sx, sy, sz, x, y, z);
  // Set m.material to S(c)
  m.material = S(c);
  // Return m
  return m;
// End of Q
}
/**
 * Draws a rounded limb or tube between two 3D points.
 */
// Function limb: takes g, c, r, a, b
function limb(g, c, r, a, b) {
  // Create A from new THREE.Vector3(...a)
  const A = new THREE.Vector3(...a),
    // Set d to new THREE.Vector3(...b).sub(A)
    d = new THREE.Vector3(...b).sub(A),
    // Set l to d.length()
    l = d.length(),
    // Set m to Q(g, CYL, c, r, l, r, 0, 0, 0)
    m = Q(g, CYL, c, r, l, r, 0, 0, 0);
  // Copy the value
  m.position.copy(A).addScaledVector(d, 0.5);
  // Call m.quaternion.setFromUnitVectors
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  // Add a glossy shape
  Q(g, SPH, c, r * 1.1, r * 1.1, r * 1.1, ...b);
// End of limb
}
/**
 * Builds a motorcycle with rider.
 * @param {number} body Paint colour.
 * @param {Object} [look] Rider outfit.
 * @returns {THREE.Group}
 */
// Function bike: takes body, look = {}
function bike(body, look = {}) {
  // Create g from new THREE.Group()
  const g = new THREE.Group(),
    // Set jacket to look.jacket or 0x22304a
    jacket = look.jacket || 0x22304a,
    // Set jeans to look.jeans or 0x2f4a6d
    jeans = look.jeans || 0x2f4a6d,
    // Set black to 0x151515
    black = 0x151515,
    // Set steel to 0xb8bec6
    steel = 0xb8bec6;
  // Loop: const z of [0.78, -0.78]
  for (const z of [0.78, -0.78]) {
    // Add a glossy shape
    Q(g, TOR, black, 1, 1, 1.3, 0, 0.41, z).rotation.y = Math.PI / 2;
    // Add a glossy shape
    Q(g, CYL, steel, 0.34, 0.16, 0.34, 0, 0.41, z).rotation.z = Math.PI / 2;
  // End of the for block
  }
  // Add a glossy shape
  Q(g, SPH, body, 0.48, 0.42, 0.8, 0, 0.96, -0.25);
  // Add a glossy shape
  Q(g, SPH, body, 0.4, 0.3, 0.7, 0, 0.9, 0.65);
  // Add a glossy shape
  Q(g, BOX, black, 0.32, 0.12, 0.7, 0, 0.98, 0.3);
  // Add a glossy shape
  Q(g, BOX, steel, 0.34, 0.32, 0.6, 0, 0.58, 0);
  // Loop: const k of [-1, 1]
  for (const k of [-1, 1]) {
    // Draw a limb or tube
    limb(g, steel, 0.07, [k * 0.14, 0.41, -0.78], [k * 0.14, 1.2, -0.5]);
    // Draw a limb or tube
    limb(g, black, 0.06, [0, 1.22, -0.5], [k * 0.45, 1.22, -0.45]);
    // Draw a limb or tube
    limb(g, jeans, 0.21, [k * 0.14, 1.05, 0.35], [k * 0.32, 0.95, -0.2]);
    // Draw a limb or tube
    limb(g, jeans, 0.17, [k * 0.32, 0.95, -0.2], [k * 0.3, 0.45, 0.1]);
    // Add a glossy shape
    Q(g, SPH, black, 0.18, 0.14, 0.34, k * 0.3, 0.42, 0.02);
    // Draw a limb or tube
    limb(g, jacket, 0.16, [k * 0.27, 1.62, 0], [k * 0.43, 1.38, -0.2]);
    // Draw a limb or tube
    limb(g, jacket, 0.13, [k * 0.43, 1.38, -0.2], [k * 0.4, 1.23, -0.45]);
  // End of the for block
  }
  // Add a glossy shape
  Q(g, TAPER, jacket, 0.62, 0.72, 0.4, 0, 1.38, 0.14).rotation.x = -0.45;
  // Add a glossy shape
  Q(g, SPH, jacket, 0.62, 0.3, 0.38, 0, 1.65, 0);
  // Add a glossy shape
  Q(g, SPH, look.helmet || body, 0.42, 0.42, 0.46, 0, 1.98, -0.1);
  // Add a glossy shape
  Q(g, SPH, black, 0.36, 0.18, 0.3, 0, 1.99, -0.22);
  // Add a glossy shape
  Q(g, SPH, 0xfff3b0, 0.24, 0.2, 0.16, 0, 1.05, -0.7);
  // Add a glossy shape
  Q(g, BOX, 0xff2020, 0.18, 0.09, 0.06, 0, 0.95, 1);
  // Draw a limb or tube
  limb(g, steel, 0.12, [0.24, 0.45, 0], [0.28, 0.6, 1]);
  // Create sh from new THREE.Mesh
  const sh = new THREE.Mesh(
    // Value or argument: new THREE.CircleGeometry(1, 20)
    new THREE.CircleGeometry(1, 20),
    // Value or argument: new THREE.MeshBasicMaterial({ color: 0, transparent: true,...
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35 }),
  // End of sh
  );
  // Set sh.rotation.x to -Math.PI / 2
  sh.rotation.x = -Math.PI / 2;
  // Set the values
  sh.scale.set(0.6, 1.4, 1);
  // Set sh.position.y to 0.04
  sh.position.y = 0.04;
  // Add an item
  g.add(sh);
  // Return g
  return g;
// End of bike
}
// Create facades from {}
const facades = {};
/**
 * Cached window materials for a building.
 * @param {number} c Wall colour.
 * @param {number} n Floors.
 */
// Function facade: takes c, n
function facade(c, n) {
  // Create id from c + '_' + n
  const id = c + '_' + n;
  // Check whether !facades[id]
  if (!facades[id]) {
    // Create k from document.createElement('canvas')
    const k = document.createElement('canvas');
    // Set k.width to 128
    k.width = 128;
    // Set k.height to 64
    k.height = 64;
    // Create q from k.getContext('2d')
    const q = k.getContext('2d'),
      // Set R to (f, sideways position, y, w, h) =>
      R = (f, x, y, w, h) => {
        // Set q.fillStyle to f
        q.fillStyle = f;
        // Paint a rectangle
        q.fillRect(x, y, w, h);
      // End of R
      };
    // Paint a rectangle
    R('#' + c.toString(16).padStart(6, '0'), 0, 0, 128, 64);
    // Paint a rectangle
    R('#0003', 0, 58, 128, 6);
    // Loop: let sideways position = 8; sideways position is below 128;...
    for (let x = 8; x < 128; x += 32) {
      // Paint a rectangle
      R('#f4f1ea', x, 12, 18, 38);
      // Paint a rectangle
      R('#27445c', x + 2, 14, 14, 34);
      // Paint a rectangle
      R('#8fc3dd', x + 2, 14, 6, 14);
      // Paint a rectangle
      R('#f4f1ea', x + 8, 14, 2, 34);
      // Paint a rectangle
      R('#0005', x - 3, 50, 24, 4);
    // End of the for block
    }
    // Create t from new THREE.CanvasTexture(k)
    const t = new THREE.CanvasTexture(k);
    // Set t.wrapS to t.wrapT = THREE.RepeatWrapping
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // Set the values
    t.repeat.set(1, n);
    // Create wall from new THREE.MeshLambertMaterial({ map: t })
    const wall = new THREE.MeshLambertMaterial({ map: t }),
      // Set roof to M(0x8a8078)
      roof = M(0x8a8078);
    // Set facades[id] to [wall, wall, roof, roof, wall, wall]
    facades[id] = [wall, wall, roof, roof, wall, wall];
  // End of the if block
  }
  // Return facades[id]
  return facades[id];
// End of facade
}
// Create me (player's bike) from bike(0xc1121f)
let me = bike(0xc1121f);
// Add an item
scene.add(me);
/**
 * Builds a traffic vehicle.
 * @param {number} type 0 truck, 1 auto, 2 taxi.
 * @returns {THREE.Group}
 */
// Function vehicle: takes type
function vehicle(type) {
  // Create g from new THREE.Group()
  const g = new THREE.Group();
  // Check whether type equals 0
  if (type == 0) {
    // Add a shape
    P(g, BOX, 0xe76f51, 2.6, 2.6, 5, 0, 1.8, 0);
    // Add a shape
    P(g, BOX, 0xffc300, 2.6, 2, 1.4, 0, 1.4, -3.2);
  // Otherwise, check whether type equals 1
  } else if (type == 1) {
    // Add a shape
    P(g, BOX, 0x2d6a4f, 1.6, 0.9, 2.2, 0, 0.8, 0);
    // Add a shape
    P(g, BOX, 0xffc300, 1.6, 0.7, 2, 0, 1.6, 0);
  // Otherwise, when the check above fails
  } else {
    // Add a shape
    P(g, BOX, 0xffc300, 1.9, 0.8, 3.6, 0, 0.8, 0);
    // Add a shape
    P(g, BOX, 0x24344d, 1.7, 0.7, 1.8, 0, 1.5, 0.2);
  // End of this block
  }
  // Loop: const sideways position of [-0.8, 0.8]
  for (const x of [-0.8, 0.8])
    // Loop: const z of [-1, 1.4]) P(g, BOX, 0x111111, 0.35, 0.7, 0.7, sideways...
    for (const z of [-1, 1.4]) P(g, BOX, 0x111111, 0.35, 0.7, 0.7, x, 0.35, z);
  // Add an item
  scene.add(g);
  // Return g
  return g;
// End of vehicle
}
// Create cars (traffic vehicles) from [...Array(9)].map((_, i) => ({ m: vehicle(i % 3) }))
const cars = [...Array(9)].map((_, i) => ({ m: vehicle(i % 3) }));
// Create props (roadside scenery) from []
let props = [],
  // Set current map to 'Bengaluru'
  city = 'Bengaluru';
/**
 * Rebuilds sky and scenery for the selected map.
 */
// Function build: takes no inputs
function build() {
  // Create [sky, gr, cols, kind] from C[current map]
  const [sky, gr, cols, kind] = C[city];
  // Set 3D scene.background to new THREE.Color(sky)
  scene.background = new THREE.Color(sky);
  // Set 3D scene.fog to new THREE.Fog(sky, 60, 280)
  scene.fog = new THREE.Fog(sky, 60, 280);
  // Set ground.material to M(gr)
  ground.material = M(gr);
  // Place the map landmark
  landmark();
  // Place named landmarks
  spotsBuild();
  // Set sea.visible to kind equals 'sea'
  sea.visible = kind == 'sea';
  // Repeat for every item
  props.forEach((p) => scene.remove(p.m));
  // Set roadside scenery to []
  props = [];
  // Loop: let i = 0; i is below 70; i++
  for (let i = 0; i < 70; i++) {
    // Create g from new THREE.Group()
    const g = new THREE.Group(),
      // Set side to i % 2 ? 1 : -1
      side = i % 2 ? 1 : -1,
      // Set c to cols[i % 3]
      c = cols[i % 3],
      // Set h to 4 + Math.random() * 12
      h = 4 + Math.random() * 12;
    // Create off from 12 + Math.random() * 14
    let off = 12 + Math.random() * 14;
    // Check whether kind equals 'mountain' or kind equals 'hill'
    if (kind == 'mountain' || kind == 'hill') {
      // Create big from kind equals 'mountain' ? 45 : 22
      const big = kind == 'mountain' ? 45 : 22;
      // Increase off by big / 2
      off += big / 2;
      // Add a shape
      P(
        // Value or argument: g
        g,
        // Value or argument: CONE
        CONE,
        // Value or argument: c
        c,
        // Value or argument: big
        big,
        // Value or argument: h * (kind equals 'mountain' ? 3 : 1.5)
        h * (kind == 'mountain' ? 3 : 1.5),
        // Value or argument: big
        big,
        // Value or argument: 0
        0,
        // Value or argument: h * (kind equals 'mountain' ? 1.5 : 0.75)
        h * (kind == 'mountain' ? 1.5 : 0.75),
        // Value or argument: 0
        0,
      // End of the P call
      );
      // Check whether kind equals 'mountain'
      if (kind == 'mountain')
        // Add a shape
        P(g, CONE, 0xffffff, big * 0.3, h * 0.9, big * 0.3, 0, h * 2.56, 0);
    // Otherwise, check whether kind equals 'palm' and i % 5
    } else if (kind == 'palm' && i % 5) {
      // Add a shape
      P(g, CYL, 0x8d6e53, 0.4, 7, 0.4, 0, 3.5, 0);
      // Loop: let k = 0; k is below 4; k++
      for (let k = 0; k < 4; k++) {
        // Create l from P(g, BOX, 0x2f8f4e, 4, 0.15, 0.8, 0, 7, 0)
        const l = P(g, BOX, 0x2f8f4e, 4, 0.15, 0.8, 0, 7, 0);
        // Set l.rotation.y to k * 0.8
        l.rotation.y = k * 0.8;
        // Set l.rotation.z to 0.2
        l.rotation.z = 0.2;
      // End of the for block
      }
    // Otherwise, check whether kind equals 'palm'
    } else if (kind == 'palm') {
      // Loop: let k = 0; k is below 6; k++
      for (let k = 0; k < 6; k++)
        // Add a shape
        P(g, BOX, cols[k % 3], 8 - k, 1.6, 6 - k * 0.7, 0, 1 + k * 1.6, 0);
    // Value or argument: } // gopuram
    } // gopuram
    // Otherwise, check whether kind equals 'tree' and i % 3
    else if (kind == 'tree' && i % 3) {
      // Create leaf from i % 2 ? 0x9b5de5 : 0x2d6a4f
      const leaf = i % 2 ? 0x9b5de5 : 0x2d6a4f;
      // Add a shape
      P(g, CYL, 0x6b4f3a, 0.5, 3.6, 0.5, 0, 1.8, 0);
      // Loop: const [a, b, d, r] of [
      for (const [a, b, d, r] of [
        // Start a group of values: [0, 5, 0, 4]
        [0, 5, 0, 4],
        // Start a group of values: [-1.5, 4.2, 0.5, 3]
        [-1.5, 4.2, 0.5, 3],
        // Start a group of values: [1.5, 4.4, -0.5, 3]
        [1.5, 4.4, -0.5, 3],
        // Start a group of values: [0, 6.4, 0, 2.6]
        [0, 6.4, 0, 2.6],
      // End of the for block
      ])
        // Add a shape
        P(g, SPH, leaf, r, r * 0.8, r, a, b, d);
    // Otherwise, when the check above fails
    } else {
      // Create n from Math.max(2, Math.round(h / 2.6))
      const n = Math.max(2, Math.round(h / 2.6)),
        // Set H to n * 2.6
        H = n * 2.6;
      // Add a shape
      P(g, BOX, c, 7, H, 7, 0, H / 2 + 2.4, 0).material = facade(c, n);
      // Add a shape
      P(g, BOX, 0x3b3430, 6.8, 2.4, 6.8, 0, 1.2, 0);
      // Add a shape
      P(g, BOX, cols[(i + 1) % 3], 8, 0.25, 8, 0, 2.5, 0);
      // Add a shape
      P(g, BOX, 0xe8e2d5, 7.4, 0.5, 7.4, 0, H + 2.6, 0);
      // Add a shape
      P(g, CYL, 0x333333, 1.8, 1.5, 1.8, 1.5, H + 3.6, 1);
    // End of this block
    }
    // Check whether kind equals 'sea' and side is below 0
    if (kind == 'sea' && side < 0) {
      // Call g.clear
      g.clear();
      // Add a shape
      P(g, BOX, 0xd9d4c7, 1.5, 1, 6, 0, 0.5, 0);
      // Set off to 9
      off = 9;
    // End of the if block
    }
    // Check whether kind equals 'bridge' and route equals 'Howrah Bridge road' and i...
    if (kind == 'bridge' && route == 'Howrah Bridge road' && i < 8) {
      // Call g.clear
      g.clear();
      // Add a shape
      P(g, BOX, 0x8d99ae, 1, 14, 1, 0, 7, 0);
      // Create a from P(g, BOX, 0x8d99ae, 0.6, 0.6, 22, 0, 11, 0)
      const a = P(g, BOX, 0x8d99ae, 0.6, 0.6, 22, 0, 11, 0);
      // Set a.rotation.x to i % 4 is below 2 ? 0.45 : -0.45
      a.rotation.x = i % 4 < 2 ? 0.45 : -0.45;
      // Set off to 8.5
      off = 8.5;
    // End of the if block
    }
    // Add an item
    scene.add(g);
    // Add to the list
    props.push({
      // Property m: g
      m: g,
      // Property s: defined below
      s:
        // Value or argument: kind equals 'bridge' and route equals 'Howrah Bridge road' and i...
        kind == 'bridge' && route == 'Howrah Bridge road' && i < 8
          // Continue the expression: ? 150 + Math.floor(i / 2) * 20
          ? 150 + Math.floor(i / 2) * 20
          // Continue the expression: : i * 5
          : i * 5,
      // Property off: off * side
      off: off * side,
    // End of the push call
    });
  // End of the for block
  }
// End of build
}

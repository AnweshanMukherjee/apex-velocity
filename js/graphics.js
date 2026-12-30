/**
 * @file Visual upgrade: detailed vehicles, riders, buildings, road texture and sky.
 */

// Visual upgrade: overrides the basic models before the race objects are created
/**
 * Creates a texture by drawing on a canvas.
 * @returns {THREE.CanvasTexture}
 */
// Function tex: takes w, h, draw
function tex(w, h, draw) {
  // Create k from document.createElement('canvas')
  const k = document.createElement('canvas');
  // Set k.width to w
  k.width = w;
  // Set k.height to h
  k.height = h;
  // Create q from k.getContext('2d')
  const q = k.getContext('2d');
  // Call draw
  draw(q, (f, x, y, a, b) => {
    // Set q.fillStyle to f
    q.fillStyle = f;
    // Paint a rectangle
    q.fillRect(x, y, a, b);
  // End of the draw call
  });
  // Create t from new THREE.CanvasTexture(k)
  const t = new THREE.CanvasTexture(k);
  // Set t.anisotropy to 4
  t.anisotropy = 4;
  // Return t
  return t;
// End of tex
}
// Create hex from (c) => '#' + c.toString(16).padStart(6, '0')
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// asphalt, kerbs and pavement
const asphalt = tex(256, 256, (q, R) => {
  // Paint a rectangle
  R('#45464c', 0, 0, 256, 256);
  // Loop: let i = 0; i is below 5000; i++
  for (let i = 0; i < 5000; i++)
    // Paint a rectangle
    R(
      // Start a group of values: ['#55565c', '#37383d', '#4b4c52', '#626268'][i % 4]
      ['#55565c', '#37383d', '#4b4c52', '#626268'][i % 4],
      // Call Math.random
      Math.random() * 256,
      // Call Math.random
      Math.random() * 256,
      // Value or argument: 2
      2,
      // Value or argument: 2
      2,
    // End of the R call
    );
  // Paint a rectangle
  R('#0002', 60, 0, 30, 256);
  // Paint a rectangle
  R('#0002', 166, 0, 30, 256);
// End of asphalt
});
// Set asphalt.wrapS to asphalt.wrapT = THREE.RepeatWrapping
asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
// Set the values
asphalt.repeat.set(1, N / 2);
// Set road strips[0].m.material.map to asphalt
roads[0].m.material.map = asphalt;
// Set the values
roads[0].m.material.color.set(0xffffff);
// Loop: const k of [-1, 1]
for (const k of [-1, 1])
  // Add to the list
  roads.push(ribbon(0.5, k * 7.25, 0xd8d4c8, 0.05), ribbon(3, k * 9, 0x8f887c, 0.01));
// sky with clouds
const oldBuild = build;
/**
 * Rebuilds sky and scenery for the selected map.
 */
// Set build to function ()
build = function () {
  // Call oldBuild
  oldBuild();
  // Create sky from C[current map][0]
  const sky = C[city][0];
  // Set 3D scene.background to tex(512, 512, (q, R) =>
  scene.background = tex(512, 512, (q, R) => {
    // Create g from q.createLinearGradient(0, 0, 0, 300)
    const g = q.createLinearGradient(0, 0, 0, 300);
    // Call g.addColorStop
    g.addColorStop(0, '#2f6fc4');
    // Call g.addColorStop
    g.addColorStop(1, hex(sky));
    // Paint a rectangle
    R(g, 0, 0, 512, 512);
    // Set q.fillStyle to '#fff5'
    q.fillStyle = '#fff5';
    // Loop: let i = 0; i is below 40; i++
    for (let i = 0; i < 40; i++) {
      // Create x (sideways position) from (i % 8) * 70 + Math.random() * 40
      const x = (i % 8) * 70 + Math.random() * 40,
        // Set y to 40 + (i % 3) * 45 + Math.random() * 20
        y = 40 + (i % 3) * 45 + Math.random() * 20;
      // Call q.beginPath
      q.beginPath();
      // Call q.ellipse
      q.ellipse(x, y, 30 + Math.random() * 30, 8 + Math.random() * 8, 0, 0, 7);
      // Fill the shape
      q.fill();
    // End of the for block
    }
  // End of scene.background
  });
// End of build
};
// smooth side-profile bodies
/**
 * Extrudes a side outline into a rounded body panel.
 */
// Function prof: takes g, c, pts, w, glass
function prof(g, c, pts, w, glass) {
  // Create sh from new THREE.Shape()
  const sh = new THREE.Shape();
  // Call sh.moveTo
  sh.moveTo(...pts[0]);
  // Loop: const p of pts.slice(1)) sh.lineTo(...p)
  for (const p of pts.slice(1)) sh.lineTo(...p);
  // Create b from Math.min(0.12, w / 4)
  const b = Math.min(0.12, w / 4),
    // Set geo to new THREE.ExtrudeGeometry(sh
    geo = new THREE.ExtrudeGeometry(sh, {
      // Property depth: w - b * 2
      depth: w - b * 2,
      // Property bevelSize: b
      bevelSize: b,
      // Property bevelThickness: b
      bevelThickness: b,
      // Property bevelSegments: 3
      bevelSegments: 3,
    // End of geo
    });
  // Call geo.translate
  geo.translate(0, 0, b - w / 2);
  // Call geo.rotateY
  geo.rotateY(-Math.PI / 2);
  // Create m from new THREE.Mesh
  const m = new THREE.Mesh(
    // Value or argument: geo
    geo,
    // Value or argument: glass
    glass
      // Continue the expression: ? new THREE.MeshPhongMaterial({ color: c, shininess: 120,...
      ? new THREE.MeshPhongMaterial({ color: c, shininess: 120, specular: 0x99bbdd })
      // Continue the expression: : S(c)
      : S(c),
  // End of m
  );
  // Add an item
  g.add(m);
  // Return m
  return m;
// End of prof
}
/**
 * Adds a soft shadow under a model.
 */
// Function shadow: takes g, w, l
function shadow(g, w, l) {
  // Create m from new THREE.Mesh
  const m = new THREE.Mesh(
    // Value or argument: new THREE.CircleGeometry(1, 20)
    new THREE.CircleGeometry(1, 20),
    // Value or argument: new THREE.MeshBasicMaterial({ color: 0, transparent: true,...
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35 }),
  // End of m
  );
  // Set m.rotation.x to -Math.PI / 2
  m.rotation.x = -Math.PI / 2;
  // Set the values
  m.scale.set(w, l, 1);
  // Set m.position.y to 0.05
  m.position.y = 0.05;
  // Add an item
  g.add(m);
// End of shadow
}
/**
 * Adds a tyre and hubcap.
 */
// Function wheel: takes g, x, y, z, r
function wheel(g, x, y, z, r) {
  // Add a glossy shape
  Q(g, CYL, 0x111111, r * 2, 0.34, r * 2, x, y, z).rotation.z = Math.PI / 2;
  // Add a glossy shape
  Q(g, CYL, 0xc7ccd1, r, 0.37, r, x, y, z).rotation.z = Math.PI / 2;
// End of wheel
}
/**
 * Builds a traffic vehicle.
 * @param {number} type 0 truck, 1 auto, 2 taxi.
 * @returns {THREE.Group}
 */
// Function vehicle: takes type
function vehicle(type) {
  // Create g from new THREE.Group()
  const g = new THREE.Group(),
    // Set col to [0xd9480f, 0x15803d, 0xfacc15][type]
    col = [0xd9480f, 0x15803d, 0xfacc15][type],
    // Set dark to 0x1b2a3a
    dark = 0x1b2a3a;
  // Add a soft shadow
  shadow(g, 1.7, type ? 2.4 : 4);
  // Check whether type equals 0
  if (type == 0) {
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: col
      col,
      // Start a group of values: [
      [
        // Start a group of values: [-0.9, 0.8]
        [-0.9, 0.8],
        // Start a group of values: [2.6, 0.8]
        [2.6, 0.8],
        // Start a group of values: [2.6, 3.2]
        [2.6, 3.2],
        // Start a group of values: [-0.9, 3.2]
        [-0.9, 3.2],
      // End of this block
      ],
      // Value or argument: 2.6
      2.6,
    // End of the prof call
    );
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: 0xfbbf24
      0xfbbf24,
      // Start a group of values: [
      [
        // Start a group of values: [-3.3, 0.7]
        [-3.3, 0.7],
        // Start a group of values: [-1.1, 0.7]
        [-1.1, 0.7],
        // Start a group of values: [-1.1, 2.8]
        [-1.1, 2.8],
        // Start a group of values: [-2.6, 2.8]
        [-2.6, 2.8],
        // Start a group of values: [-3.3, 1.8]
        [-3.3, 1.8],
      // End of this block
      ],
      // Value or argument: 2.4
      2.4,
    // End of the prof call
    );
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: dark
      dark,
      // Start a group of values: [
      [
        // Start a group of values: [-3.2, 1.85]
        [-3.2, 1.85],
        // Start a group of values: [-2.6, 2.6]
        [-2.6, 2.6],
        // Start a group of values: [-2, 2.6]
        [-2, 2.6],
        // Start a group of values: [-2, 1.85]
        [-2, 1.85],
      // End of this block
      ],
      // Value or argument: 2.45
      2.45,
      // Value or argument: 1
      1,
    // End of the prof call
    );
    // Loop: const sideways position of [-0.6, 0, 0.6]) Q(g, BOX, 0x7c2d12,...
    for (const x of [-0.6, 0, 0.6]) Q(g, BOX, 0x7c2d12, 0.06, 2.2, 0.05, x, 2, 2.75);
  // Otherwise, check whether type equals 1
  } else if (type == 1) {
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: col
      col,
      // Start a group of values: [
      [
        // Start a group of values: [-1.2, 0.45]
        [-1.2, 0.45],
        // Start a group of values: [1.1, 0.45]
        [1.1, 0.45],
        // Start a group of values: [1.2, 1.2]
        [1.2, 1.2],
        // Start a group of values: [-0.9, 1.2]
        [-0.9, 1.2],
        // Start a group of values: [-1.3, 0.8]
        [-1.3, 0.8],
      // End of this block
      ],
      // Value or argument: 1.55
      1.55,
    // End of the prof call
    );
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: 0xfacc15
      0xfacc15,
      // Start a group of values: [
      [
        // Start a group of values: [-0.8, 1.2]
        [-0.8, 1.2],
        // Start a group of values: [1.1, 1.2]
        [1.1, 1.2],
        // Start a group of values: [1.05, 1.95]
        [1.05, 1.95],
        // Start a group of values: [0.6, 2.15]
        [0.6, 2.15],
        // Start a group of values: [-0.5, 2.05]
        [-0.5, 2.05],
      // End of this block
      ],
      // Value or argument: 1.5
      1.5,
    // End of the prof call
    );
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: dark
      dark,
      // Start a group of values: [
      [
        // Start a group of values: [-0.45, 1.3]
        [-0.45, 1.3],
        // Start a group of values: [0.6, 1.3]
        [0.6, 1.3],
        // Start a group of values: [0.55, 1.8]
        [0.55, 1.8],
        // Start a group of values: [-0.35, 1.8]
        [-0.35, 1.8],
      // End of this block
      ],
      // Value or argument: 1.6
      1.6,
      // Value or argument: 1
      1,
    // End of the prof call
    );
  // Otherwise, when the check above fails
  } else {
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: col
      col,
      // Start a group of values: [
      [
        // Start a group of values: [-2, 0.45]
        [-2, 0.45],
        // Start a group of values: [1.9, 0.45]
        [1.9, 0.45],
        // Start a group of values: [1.95, 1]
        [1.95, 1],
        // Start a group of values: [1.2, 1.15]
        [1.2, 1.15],
        // Start a group of values: [-1, 1.1]
        [-1, 1.1],
        // Start a group of values: [-1.9, 0.85]
        [-1.9, 0.85],
      // End of this block
      ],
      // Value or argument: 1.9
      1.9,
    // End of the prof call
    );
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: dark
      dark,
      // Start a group of values: [
      [
        // Start a group of values: [-0.95, 1.1]
        [-0.95, 1.1],
        // Start a group of values: [1.15, 1.1]
        [1.15, 1.1],
        // Start a group of values: [0.7, 1.75]
        [0.7, 1.75],
        // Start a group of values: [-0.35, 1.75]
        [-0.35, 1.75],
      // End of this block
      ],
      // Value or argument: 1.7
      1.7,
      // Value or argument: 1
      1,
    // End of the prof call
    );
    // Add a shaped body panel
    prof(
      // Value or argument: g
      g,
      // Value or argument: col
      col,
      // Start a group of values: [
      [
        // Start a group of values: [-0.4, 1.72]
        [-0.4, 1.72],
        // Start a group of values: [0.75, 1.72]
        [0.75, 1.72],
        // Start a group of values: [0.6, 1.85]
        [0.6, 1.85],
        // Start a group of values: [-0.25, 1.85]
        [-0.25, 1.85],
      // End of this block
      ],
      // Value or argument: 1.65
      1.65,
    // End of the prof call
    );
  // End of this block
  }
  // Create back from type equals 0 ? 2.75 : type equals 1 ? 1.3 : 2.05
  const back = type == 0 ? 2.75 : type == 1 ? 1.3 : 2.05,
    // Set half to type equals 0 ? 1.15 : type equals 1 ? 0.75 : 0.85
    half = type == 0 ? 1.15 : type == 1 ? 0.75 : 0.85;
  // Loop: const k of [-1, 1]
  for (const k of [-1, 1]) {
    // Add a glossy shape
    Q(g, BOX, 0xff2222, 0.3, 0.16, 0.05, k * (half - 0.2), 0.85, back);
    // Loop: const z of type equals 0 ? [-2.4, 1.7] : type equals 1 ? [-0.8,...
    for (const z of type == 0 ? [-2.4, 1.7] : type == 1 ? [-0.8, 0.8] : [-1.3, 1.3])
      // Add a wheel
      wheel(g, k * half, 0.42, z, type == 1 ? 0.32 : 0.42);
  // End of the for block
  }
  // Add a glossy shape
  Q(g, BOX, 0xffffff, 0.6, 0.18, 0.04, 0, 0.6, back);
  // Add an item
  scene.add(g);
  // Return g
  return g;
// End of vehicle
}
// bike and rider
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
    // Set steel to 0xc7ccd1
    steel = 0xc7ccd1;
  // Add a soft shadow
  shadow(g, 0.6, 1.4);
  // Loop: const z of [0.8, -0.8]
  for (const z of [0.8, -0.8]) {
    // Add a glossy shape
    Q(g, TOR, black, 1.05, 1.05, 1.5, 0, 0.43, z).rotation.y = Math.PI / 2;
    // Loop: let i = 0; i is below 4; i++
    for (let i = 0; i < 4; i++)
      // Add a glossy shape
      Q(g, BOX, steel, 0.04, 0.6, 0.05, 0, 0.43, z).rotation.x = (i * Math.PI) / 4;
  // End of the for block
  }
  // Add a shaped body panel
  prof(
    // Value or argument: g
    g,
    // Value or argument: body
    body,
    // Start a group of values: [
    [
      // Start a group of values: [-0.75, 0.8]
      [-0.75, 0.8],
      // Start a group of values: [-0.6, 1.15]
      [-0.6, 1.15],
      // Start a group of values: [-0.15, 1.18]
      [-0.15, 1.18],
      // Start a group of values: [0.1, 0.95]
      [0.1, 0.95],
      // Start a group of values: [0.55, 0.95]
      [0.55, 0.95],
      // Start a group of values: [1.05, 1.15]
      [1.05, 1.15],
      // Start a group of values: [0.95, 0.85]
      [0.95, 0.85],
      // Start a group of values: [0.3, 0.7]
      [0.3, 0.7],
      // Start a group of values: [-0.45, 0.65]
      [-0.45, 0.65],
    // End of this block
    ],
    // Value or argument: 0.42
    0.42,
  // End of the prof call
  );
  // Add a shaped body panel
  prof(
    // Value or argument: g
    g,
    // Value or argument: black
    black,
    // Start a group of values: [
    [
      // Start a group of values: [0.02, 0.98]
      [0.02, 0.98],
      // Start a group of values: [0.6, 0.98]
      [0.6, 0.98],
      // Start a group of values: [0.7, 1.07]
      [0.7, 1.07],
      // Start a group of values: [0.05, 1.07]
      [0.05, 1.07],
    // End of this block
    ],
    // Value or argument: 0.34
    0.34,
  // End of the prof call
  );
  // Add a shaped body panel
  prof(
    // Value or argument: g
    g,
    // Value or argument: 0x555b63
    0x555b63,
    // Start a group of values: [
    [
      // Start a group of values: [-0.45, 0.35]
      [-0.45, 0.35],
      // Start a group of values: [0.35, 0.35]
      [0.35, 0.35],
      // Start a group of values: [0.3, 0.72]
      [0.3, 0.72],
      // Start a group of values: [-0.35, 0.72]
      [-0.35, 0.72],
    // End of this block
    ],
    // Value or argument: 0.36
    0.36,
  // End of the prof call
  );
  // Loop: const k of [-1, 1]
  for (const k of [-1, 1]) {
    // Draw a limb or tube
    limb(g, steel, 0.08, [k * 0.14, 0.43, -0.8], [k * 0.13, 1.2, -0.52]);
    // Draw a limb or tube
    limb(g, black, 0.06, [0, 1.22, -0.5], [k * 0.45, 1.22, -0.45]);
    // Add a glossy shape
    Q(g, SPH, black, 0.16, 0.12, 0.05, k * 0.5, 1.42, -0.5);
    // Draw a limb or tube
    limb(g, jeans, 0.21, [k * 0.13, 1.08, 0.35], [k * 0.31, 0.95, -0.2]);
    // Draw a limb or tube
    limb(g, jeans, 0.16, [k * 0.31, 0.95, -0.2], [k * 0.29, 0.46, 0.1]);
    // Add a glossy shape
    Q(g, SPH, black, 0.18, 0.16, 0.36, k * 0.29, 0.42, 0.02);
    // Draw a limb or tube
    limb(g, jacket, 0.17, [k * 0.27, 1.62, -0.02], [k * 0.43, 1.38, -0.2]);
    // Draw a limb or tube
    limb(g, jacket, 0.13, [k * 0.43, 1.38, -0.2], [k * 0.4, 1.25, -0.43]);
    // Add a glossy shape
    Q(g, SPH, black, 0.16, 0.14, 0.18, k * 0.4, 1.23, -0.46);
  // End of the for block
  }
  // Add a glossy shape
  Q(g, TAPER, jacket, 0.6, 0.68, 0.36, 0, 1.38, 0.13).rotation.x = -0.45;
  // Add a glossy shape
  Q(g, SPH, jacket, 0.64, 0.32, 0.4, 0, 1.63, 0);
  // Add a glossy shape
  Q(g, SPH, jeans, 0.44, 0.3, 0.4, 0, 1.08, 0.33);
  // Add a glossy shape
  Q(g, BOX, look.helmet || body, 0.08, 0.55, 0.05, 0, 1.42, 0.35).rotation.x = -0.45;
  // Add a glossy shape
  Q(g, CYL, 0xc68642, 0.14, 0.16, 0.14, 0, 1.8, -0.07);
  // Add a glossy shape
  Q(g, SPH, look.helmet || body, 0.44, 0.42, 0.48, 0, 1.99, -0.1);
  // Add a glossy shape
  Q(g, SPH, 0x0b1020, 0.38, 0.2, 0.3, 0, 1.98, -0.23);
  // Add a glossy shape
  Q(g, SPH, 0xfff3b0, 0.24, 0.2, 0.16, 0, 1.02, -0.78);
  // Add a glossy shape
  Q(g, BOX, 0xff2020, 0.2, 0.09, 0.06, 0, 1.1, 1.07);
  // Draw a limb or tube
  limb(g, steel, 0.12, [0.24, 0.45, 0], [0.28, 0.6, 1.05]);
  // Return g
  return g;
// End of bike
}
// detailed building fronts
const fcache = {};
/**
 * Cached window materials for a building.
 * @param {number} c Wall colour.
 * @param {number} n Floors.
 */
// Function facade: takes c, n
function facade(c, n) {
  // Create id from c + '_' + n
  const id = c + '_' + n;
  // Check whether !fcache[id]
  if (!fcache[id]) {
    // Create t from tex(256, 128, (q, R) =>
    const t = tex(256, 128, (q, R) => {
      // Paint a rectangle
      R(hex(c), 0, 0, 256, 128);
      // Loop: let i = 0; i is below 900; i++
      for (let i = 0; i < 900; i++)
        // Paint a rectangle
        R(i % 2 ? '#0001' : '#fff1', Math.random() * 256, Math.random() * 128, 3, 3);
      // Loop: let sideways position = 12; sideways position is below 256;...
      for (let x = 12; x < 256; x += 64) {
        // Paint a rectangle
        R('#e9e4d8', x, 18, 40, 80);
        // Create g from q.createLinearGradient(sideways position, 20, sideways position +...
        const g = q.createLinearGradient(x, 20, x + 36, 96);
        // Call g.addColorStop
        g.addColorStop(0, '#a9d3ea');
        // Call g.addColorStop
        g.addColorStop(0.5, '#35566f');
        // Call g.addColorStop
        g.addColorStop(1, '#1d3245');
        // Paint a rectangle
        R(g, x + 3, 21, 34, 74);
        // Paint a rectangle
        R('#e9e4d8', x + 19, 21, 3, 74);
        // Paint a rectangle
        R('#e9e4d8', x + 3, 45, 34, 3);
        // Paint a rectangle
        R('#0004', x - 4, 98, 48, 8);
        // Loop: let b = sideways position - 4; b is below sideways position + 44;...
        for (let b = x - 4; b < x + 44; b += 6) R('#222a', b, 80, 2, 20);
        // Paint a rectangle
        R('#222c', x - 4, 79, 48, 3);
      // End of the for block
      }
      // Paint a rectangle
      R('#fff5', 0, 114, 256, 5);
      // Paint a rectangle
      R('#0004', 0, 119, 256, 9);
    // End of t
    });
    // Set t.wrapS to t.wrapT = THREE.RepeatWrapping
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // Set the values
    t.repeat.set(1, n);
    // Create wall from new THREE.MeshLambertMaterial({ map: t })
    const wall = new THREE.MeshLambertMaterial({ map: t }),
      // Set roof to M(0x8a8078)
      roof = M(0x8a8078);
    // Set fcache[id] to [wall, wall, roof, roof, wall, wall]
    fcache[id] = [wall, wall, roof, roof, wall, wall];
  // End of the if block
  }
  // Return fcache[id]
  return fcache[id];
// End of facade
}
// road scrolling, and avatar shown to the right of the options
const draw = ren.render.bind(ren);
// Set renderer.render to (sc, c) =>
ren.render = (sc, c) => {
  // Set asphalt.offset.y to -(distance travelled / 10) % 1
  asphalt.offset.y = -(s / 10) % 1;
  // Check whether avatar page flag
  if (garage)
    // Call cam.setViewOffset
    cam.setViewOffset(
      // Value or argument: innerWidth
      innerWidth,
      // Value or argument: innerHeight
      innerHeight,
      // Continue the expression: -innerWidth * 0.23
      -innerWidth * 0.23,
      // Value or argument: 0
      0,
      // Value or argument: innerWidth
      innerWidth,
      // Value or argument: innerHeight
      innerHeight,
    // End of the setViewOffset call
    );
  // Otherwise, check whether camera.view and camera.view.enabled) camera.clearViewOffset()
  else if (cam.view && cam.view.enabled) cam.clearViewOffset();
  // Call draw
  draw(sc, c);
// End of ren.render
};

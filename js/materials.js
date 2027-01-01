/**
 * @file Procedural PBR textures, shared materials and geometry helpers.
 *
 * Every texture in the game is painted here (or with tex) on an off-screen canvas.
 * No image files are loaded.
 */

/** True on phones and tablets; used to lighten the most expensive effects. */
const phone = matchMedia('(pointer: coarse)').matches;

/** Random number between two limits. */
const rnd = (a, b) => a + Math.random() * (b - a);

/** Hex number to a CSS colour string. */
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/** Colour picked in sRGB, converted to the linear space that lighting works in. */
const lin = (c) => new THREE.Color(c).convertSRGBToLinear();

/**
 * Wrap a canvas in a repeating, anisotropically filtered texture.
 * @param {HTMLCanvasElement} canvas source pixels
 * @param {boolean} colour true for colour maps, false for bump and roughness data
 */
function canvasTexture(canvas, colour = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = phone ? 4 : 8;
  t.encoding = colour ? THREE.sRGBEncoding : THREE.LinearEncoding;
  return t;
}

/** Create a blank canvas of the given size. */
function blank(w, h) {
  const k = document.createElement('canvas');
  k.width = w;
  k.height = h;
  return k;
}

/**
 * Draw a colour texture with canvas commands.
 * @param {number} w width in pixels
 * @param {number} h height in pixels
 * @param {function} draw receives the 2D context and a fill-rectangle shortcut
 */
function tex(w, h, draw) {
  const k = blank(w, h), q = k.getContext('2d');
  draw(q, (f, x, y, a, b) => {
    q.fillStyle = f;
    q.fillRect(x, y, a, b);
  });
  return canvasTexture(k);
}

/**
 * Tileable value noise: a lattice of random numbers that wraps around.
 * @param {number} seed picks a different pattern
 * @returns {function} noise(u, v, cells) with u and v in 0..1
 */
function makeNoise(seed) {
  const table = new Float32Array(4096);
  let n = seed * 9301 + 49297;
  for (let i = 0; i < 4096; i++) {
    n = (n * 16807) % 2147483647;
    table[i] = n / 2147483647;
  }
  const at = (x, y) => table[(x * 131 + y * 977) & 4095];
  const one = (u, v, cx, cy) => {
    const x = u * cx, y = v * cy, i = Math.floor(x), j = Math.floor(y);
    const fx = x - i, fy = y - j, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    const i0 = ((i % cx) + cx) % cx, j0 = ((j % cy) + cy) % cy, i1 = (i0 + 1) % cx, j1 = (j0 + 1) % cy;
    const top = at(i0, j0) + (at(i1, j0) - at(i0, j0)) * a;
    const low = at(i0, j1) + (at(i1, j1) - at(i0, j1)) * a;
    return top + (low - top) * b;
  };
  /** Several octaves added together, still tileable. */
  return (u, v, cells, octaves = 4, rows = cells) => {
    let sum = 0, amp = 0.5, total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += one(u, v, cells << o, rows << o) * amp;
      total += amp;
      amp *= 0.5;
    }
    return sum / total;
  };
}

/**
 * Build a matching set of colour, bump and roughness maps.
 * @param {number} w width
 * @param {number} h height
 * @param {function} pixel (u, v, out) writes out.r/g/b (0..255), out.h and out.o (0..1)
 * @param {function} [overlay] extra canvas drawing: (colourCtx, bumpCtx, roughCtx)
 * @returns {{map: THREE.Texture, bumpMap: THREE.Texture, roughnessMap: THREE.Texture}}
 */
function pbr(w, h, pixel, overlay) {
  const maps = [blank(w, h), blank(w, h), blank(w, h)];
  const ctx = maps.map((k) => k.getContext('2d'));
  const img = ctx.map((q) => q.createImageData(w, h));
  const out = { r: 0, g: 0, b: 0, h: 0.5, o: 0.8 };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      pixel(x / w, y / h, out);
      const i = (y * w + x) * 4;
      img[0].data.set([out.r, out.g, out.b, 255], i);
      const bump = out.h * 255, rough = out.o * 255;
      img[1].data.set([bump, bump, bump, 255], i);
      img[2].data.set([rough, rough, rough, 255], i);
    }
  ctx.forEach((q, i) => q.putImageData(img[i], 0, 0));
  if (overlay) overlay(...ctx);
  return { map: canvasTexture(maps[0]), bumpMap: canvasTexture(maps[1], false), roughnessMap: canvasTexture(maps[2], false) };
}

/**
 * Speckled mineral surface: the base recipe for concrete, gravel, soil and stone.
 * @param {number[]} base RGB colour
 * @param {object} o grain, patch, rough and seed settings
 */
function mineral(base, { size = 256, seed = 1, patch = 34, grain = 46, rough = 0.9, cells = 6, stones = 0, overlay } = {}) {
  const n = makeNoise(seed);
  return pbr(size, size, (u, v, p) => {
    const big = n(u, v, cells, 4) - 0.5;
    const fine = n(u, v, 64, 2) - 0.5;
    const pebble = stones ? Math.max(0, n(u, v, stones, 2) - 0.52) * 4 : 0;
    const shade = big * patch * 2 + fine * grain * 2 + pebble * 40;
    p.r = base[0] + shade;
    p.g = base[1] + shade;
    p.b = base[2] + shade * 0.95;
    p.h = 0.45 + fine * 0.9 + big * 0.35 + pebble * 0.35;
    p.o = rough + fine * 0.25 - pebble * 0.08;
  }, overlay);
}

/** Random hairline cracks drawn on both colour and bump canvases. */
function cracks(q, bump, count, w, h, dark = 'rgba(8,8,9,0.75)') {
  for (let i = 0; i < count; i++) {
    let x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.3);
    const path = [[x, y]];
    for (let j = 0; j < 14; j++) {
      a += rnd(-0.7, 0.7);
      x += Math.cos(a) * rnd(3, 9);
      y += Math.sin(a) * rnd(3, 9);
      path.push([x, y]);
    }
    for (const [c, colour] of [[q, dark], [bump, '#111']]) {
      c.strokeStyle = colour;
      c.lineWidth = rnd(0.6, 1.4);
      c.beginPath();
      path.forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.stroke();
    }
  }
}

/**
 * The carriageway: 14 m wide and 40 m long per tile, with wheel tracks, patches,
 * cracks, skid marks, edge lines and dashed lane dividers painted in.
 */
function roadSurface() {
  const w = phone ? 384 : 512, h = phone ? 768 : 1024, n = makeNoise(7), px = w / 14, py = h / 40;
  return pbr(w, h, (u, v, p) => {
    const metres = u * 14 - 7;
    const track = Math.max(...[-5, -3, -1, 1, 3, 5].map((x) => 1 - Math.abs(metres - x) / 0.55), 0);
    const grit = n(u, v, 192, 2, 548) - 0.5;
    const patch = n(u, v, 5, 4, 14) - 0.5;
    const fleck = n(u, v, 160, 1, 456);
    const shade = 118 + patch * 20 + grit * 40 - track * 14 + (fleck > 0.8 ? 18 : 0);
    p.r = shade - 2;
    p.g = shade + 1;
    p.b = shade + 7;
    p.h = 0.5 + grit * 1.1 + (fleck > 0.78 ? 0.25 : 0);
    p.o = 0.88 - track * 0.2 + grit * 0.2;
  }, (q, bump, gloss) => {
    for (let i = 0; i < 5; i++) {
      q.fillStyle = 'rgba(22,22,26,0.26)';
      q.fillRect(rnd(0, w - 60), rnd(0, h - 90), rnd(20, 60), rnd(24, 90));
    }
    cracks(q, bump, 16, w, h);
    for (let i = 0; i < 7; i++) {
      const x = (rnd(-5, 5) + 7) * px, y = rnd(0, h * 0.7), length = rnd(70, 220), bend = rnd(-30, 30);
      for (const gap of [0, 0.42 * px]) {
        q.strokeStyle = 'rgba(6,6,7,' + rnd(0.18, 0.42) + ')';
        q.lineWidth = 0.17 * px;
        q.beginPath();
        q.moveTo(x + gap, y);
        q.quadraticCurveTo(x + gap + bend, y + length / 2, x + gap + bend * 0.4, y + length);
        q.stroke();
      }
    }
    const paint = (metres, width, colour, from, length) => {
      const x = (metres + 7 - width / 2) * px, ww = width * px;
      q.fillStyle = colour;
      q.fillRect(x, from * py, ww, length * py);
      gloss.fillStyle = '#4a4a4a';
      gloss.fillRect(x, from * py, ww, length * py);
      bump.fillStyle = '#b0b0b0';
      bump.fillRect(x, from * py, ww, length * py);
      for (let i = 0; i < length * 14; i++) {
        q.fillStyle = 'rgba(66,66,70,' + rnd(0.3, 0.8) + ')';
        q.fillRect(x + rnd(0, ww), (from + rnd(0, length)) * py, rnd(1, 3), rnd(1, 4));
      }
    };
    paint(-6.55, 0.18, '#d9d9d2', 0, 40);
    paint(6.55, 0.18, '#d8a825', 0, 40);
    for (let y = 0; y < 40; y += 10) for (const x of [-2.2, 2.2]) paint(x, 0.16, '#e2e2dc', y + 2, 3.2);
  });
}

/** Brickwork with mortar joints; one tile is about 2 m square. */
function brickSurface(base) {
  const n = makeNoise(base[0]);
  return pbr(256, 256, (u, v, p) => {
    const row = Math.floor(v * 16), offset = (row % 2) * 0.5;
    const bx = (u * 6 + offset) % 1, by = (v * 16) % 1;
    const mortar = bx < 0.05 || by < 0.14;
    const tone = n((Math.floor(u * 6 + offset) % 6) / 6 + 0.01, row / 16, 16, 1) - 0.5;
    const grain = n(u, v, 64, 2) - 0.5;
    p.r = (mortar ? 168 : base[0] + tone * 70) + grain * 40;
    p.g = (mortar ? 160 : base[1] + tone * 40) + grain * 35;
    p.b = (mortar ? 150 : base[2] + tone * 30) + grain * 35;
    p.h = (mortar ? 0.2 : 0.75) + grain * 0.4;
    p.o = mortar ? 0.97 : 0.82 + grain * 0.2;
  });
}

/** Cast concrete with form-work seams and rain streaks. */
function concreteSurface(base, seed) {
  return mineral(base, { seed, patch: 22, grain: 20, rough: 0.85, cells: 4, overlay: (q, bump) => {
    for (let i = 0; i < 26; i++) {
      const x = rnd(0, 256), g = q.createLinearGradient(0, 0, 0, 200);
      g.addColorStop(0, 'rgba(40,36,30,' + rnd(0.05, 0.16) + ')');
      g.addColorStop(1, 'rgba(40,36,30,0)');
      q.fillStyle = g;
      q.fillRect(x, rnd(0, 60), rnd(2, 10), rnd(60, 190));
    }
    for (const c of [q, bump]) {
      c.fillStyle = c === q ? 'rgba(30,30,30,0.35)' : '#222';
      c.fillRect(0, 0, 256, 2);
      c.fillRect(0, 128, 256, 2);
      c.fillRect(0, 0, 2, 256);
    }
  } });
}

/** All shared PBR texture sets. */
const SURF = {
  asphalt: roadSurface(),
  concrete: concreteSurface([158, 154, 146], 3),
  plaster: concreteSurface([196, 186, 168], 4),
  slate: concreteSurface([112, 124, 134], 5),
  brick: brickSurface([150, 76, 54]),
  tan: brickSurface([176, 136, 94]),
  gravel: mineral([128, 118, 104], { seed: 11, stones: 34, grain: 70, patch: 20, rough: 0.95 }),
  dirt: mineral([156, 124, 90], { seed: 12, stones: 22, grain: 34, patch: 36, rough: 0.97, overlay: (q, bump) => {
    for (const x of [58, 176])
      for (const [c, colour] of [[q, 'rgba(72,50,30,0.5)'], [bump, '#222']]) {
        c.fillStyle = colour;
        c.filter = 'blur(6px)';
        c.fillRect(x, -10, 30, 276);
        c.filter = 'none';
      }
    for (let y = 0; y < 256; y += 12)
      for (const x of [62, 180]) {
        bump.fillStyle = '#777';
        bump.fillRect(x, y, 22, 4);
      }
  } }),
  stone: mineral([122, 112, 100], { seed: 13, stones: 12, grain: 44, patch: 44, rough: 0.93, overlay: (q, bump) => cracks(q, bump, 10, 256, 256, 'rgba(40,32,26,0.6)') }),
  bark: (() => {
    const n = makeNoise(17);
    return pbr(128, 256, (u, v, p) => {
      const ridge = Math.abs(n(u, v, 14, 3, 5) - 0.5) * 2;
      p.r = 62 + ridge * 90;
      p.g = 46 + ridge * 70;
      p.b = 34 + ridge * 52;
      p.h = ridge;
      p.o = 0.95;
    });
  })(),
};

/**
 * Natural ground cover.
 * @param {number[]} a first colour
 * @param {number[]} b second colour, mixed in by large noise patches
 */
function groundSurface(a, b, seed, blades) {
  const n = makeNoise(seed);
  return pbr(512, 512, (u, v, p) => {
    const mix = Math.max(0, Math.min(1, (n(u, v, 4, 4) - 0.5) * 3.2 + 0.5));
    const fine = n(u, v, 128, 2) - 0.5, clump = n(u, v, 24, 3) - 0.5;
    const shade = fine * 70 + clump * 46;
    p.r = a[0] + (b[0] - a[0]) * mix + shade;
    p.g = a[1] + (b[1] - a[1]) * mix + shade;
    p.b = a[2] + (b[2] - a[2]) * mix + shade * 0.7;
    p.h = 0.5 + fine + clump * 0.5;
    p.o = 0.96;
  }, (q) => {
    for (let i = 0; i < blades; i++) {
      const x = rnd(0, 512), y = rnd(0, 512);
      q.strokeStyle = 'rgba(' + [rnd(90, 160), rnd(120, 180), rnd(40, 80)].join(',') + ',0.5)';
      q.beginPath();
      q.moveTo(x, y);
      q.lineTo(x + rnd(-3, 3), y - rnd(3, 8));
      q.stroke();
    }
  });
}

/* ------------------------------------------------------------------ materials */

/** Matte painted surfaces, cached by colour. */
const mats = {};
const M = (c) => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: lin(c), roughness: 0.78, metalness: 0.02 }));

/** Smooth, slightly reflective surfaces, cached by colour. */
const smooth = {};
const S = (c) => smooth[c] || (smooth[c] = new THREE.MeshStandardMaterial({ color: lin(c), roughness: 0.36, metalness: 0.3 }));

/** Metallic car and bike paint under a clear lacquer. */
const paintCache = {};
const gloss = (c) => paintCache[c] || (paintCache[c] = new THREE.MeshPhysicalMaterial({ color: lin(c), metalness: 0.55, roughness: 0.34, clearcoat: 1.0, clearcoatRoughness: 0.06 }));

/** Textured PBR material from one of the surface sets. */
function surfaceMat(set, extra = {}) {
  return new THREE.MeshStandardMaterial(Object.assign({ map: set.map, bumpMap: set.bumpMap, roughnessMap: set.roughnessMap, roughness: 1, metalness: 0, bumpScale: 0.05 }, extra));
}

/** Self-lit material for lamps and lenses. */
const glow = (c, strength = 1.6, base = c) => new THREE.MeshStandardMaterial({ color: lin(base), emissive: lin(c), emissiveIntensity: strength, roughness: 0.25 });

/** Tyre tread: grooves in a bump map. */
const treadMap = (() => {
  const t = tex(256, 64, (q, R) => {
    R('#bbb', 0, 0, 256, 64);
    q.strokeStyle = '#111';
    q.lineWidth = 5;
    for (let x = -32; x < 288; x += 16) {
      q.beginPath();
      q.moveTo(x, 0);
      q.lineTo(x + 14, 30);
      q.moveTo(x + 14, 34);
      q.lineTo(x, 64);
      q.stroke();
    }
    R('#222', 0, 30, 256, 4);
  });
  t.encoding = THREE.LinearEncoding;
  t.repeat.set(5, 1);
  return t;
})();

/** Materials used by vehicles, riders and street furniture. */
const MAT = {
  rubber: new THREE.MeshStandardMaterial({ color: lin(0x121214), roughness: 0.85, metalness: 0, bumpMap: treadMap, bumpScale: 0.025 }),
  chrome: new THREE.MeshStandardMaterial({ color: lin(0xd9dee3), roughness: 0.16, metalness: 1 }),
  alloy: new THREE.MeshStandardMaterial({ color: lin(0xaeb4ba), roughness: 0.34, metalness: 0.95 }),
  engine: new THREE.MeshStandardMaterial({ color: lin(0x45484e), roughness: 0.48, metalness: 0.8 }),
  plastic: new THREE.MeshStandardMaterial({ color: lin(0x15161a), roughness: 0.55, metalness: 0.15 }),
  glass: new THREE.MeshStandardMaterial({ color: lin(0x18222c), roughness: 0.05, metalness: 0.9, envMapIntensity: 1.4 }),
  visor: new THREE.MeshPhysicalMaterial({ color: lin(0x28364a), roughness: 0.04, metalness: 1, clearcoat: 1, envMapIntensity: 1.8 }),
  headlight: glow(0xfff2cf, 2.4),
  taillight: glow(0xff1a10, 1.6, 0x5a0400),
  indicator: glow(0xff8a10, 0.5, 0x6a3a00),
  galvanised: new THREE.MeshStandardMaterial({ color: lin(0x9aa1a8), roughness: 0.42, metalness: 0.85 }),
};

/* ------------------------------------------------------------------- geometry */

/** Unit primitives, stretched by P(). */
const BOX = new THREE.BoxGeometry(1, 1, 1),
  CONE = new THREE.ConeGeometry(0.5, 1, 20),
  CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 18),
  SPH = new THREE.SphereGeometry(0.5, 24, 16),
  TOR = new THREE.TorusGeometry(0.3, 0.11, 14, 32),
  TAPER = new THREE.CylinderGeometry(0.5, 0.36, 1, 14);

/** Add a mesh with a ready-made material to a group. */
function mesh(g, geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = !material.transparent;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/** Add a stretched primitive in a plain matte colour. */
function P(g, geo, c, sx, sy, sz, x, y, z) {
  return mesh(g, geo, M(c), x, y, z, sx, sy, sz);
}

/** Add a stretched primitive in a smooth, reflective colour. */
function Q(g, geo, c, sx, sy, sz, x, y, z) {
  return mesh(g, geo, S(c), x, y, z, sx, sy, sz);
}

/** Box with rounded edges, centred on the origin. */
const roundedCache = {};
function rbox(w, h, d, r = 0.08) {
  const key = [w, h, d, r].join();
  if (roundedCache[key]) return roundedCache[key];
  const b = Math.min(r, w / 2.2, h / 2.2, d / 2.2), a = w / 2 - b, c = h / 2 - b, shape = new THREE.Shape();
  shape.moveTo(-a, -c - b);
  shape.lineTo(a, -c - b);
  shape.quadraticCurveTo(a + b, -c - b, a + b, -c);
  shape.lineTo(a + b, c);
  shape.quadraticCurveTo(a + b, c + b, a, c + b);
  shape.lineTo(-a, c + b);
  shape.quadraticCurveTo(-a - b, c + b, -a - b, c);
  shape.lineTo(-a - b, -c);
  shape.quadraticCurveTo(-a - b, -c - b, -a, -c - b);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d - b * 2, bevelThickness: b, bevelSize: b * 0.6, bevelSegments: 3, curveSegments: 4 });
  geo.translate(0, 0, b - d / 2);
  return (roundedCache[key] = geo);
}

/** A tube running smoothly through a list of [x, y, z] points. */
function tube(points, radius, segments = 16, sides = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2);
  return new THREE.TubeGeometry(curve, segments, radius, sides, false);
}

/** A strut between two points. */
function strut(g, material, radius, a, b) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), length = d.length();
  const m = mesh(g, CYL, material, 0, 0, 0, radius * 2, length, radius * 2);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

/**
 * Merge every static mesh of a group into one mesh per material, so a detailed
 * model costs only a few draw calls.
 * @param {THREE.Group} group model built at the origin
 * @param {number} [texel] if set, re-map UVs from metres so textures keep one scale
 */
function bake(group, texel = 0) {
  group.updateMatrixWorld(true);
  const toLocal = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const parts = new Map(), done = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || Array.isArray(o.material)) return;
    for (let p = o.parent; p && p !== group; p = p.parent) if (p.userData.keep) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toLocal, o.matrixWorld));
    if (!parts.has(o.material)) parts.set(o.material, []);
    parts.get(o.material).push(geo);
    done.push(o);
  });
  done.forEach((o) => o.parent.remove(o));
  for (const [material, list] of parts) {
    const count = list.reduce((n, g) => n + g.attributes.position.count, 0);
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    let at = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, at * 3);
      nor.set(g.attributes.normal.array, at * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, at * 2);
      at += g.attributes.position.count;
      g.dispose();
    }
    if (texel && material.map)
      for (let i = 0; i < count; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
        const nx = Math.abs(nor[i * 3]), ny = Math.abs(nor[i * 3 + 1]), nz = Math.abs(nor[i * 3 + 2]);
        const side = nx > nz && nx > ny, top = ny >= nx && ny >= nz;
        uv[i * 2] = (side ? z : x) / texel;
        uv[i * 2 + 1] = (top ? z : y) / texel;
      }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const out = mesh(group, merged, material);
    /* Only sizeable, unlit parts are worth drawing again into the shadow map. */
    merged.computeBoundingSphere();
    /* Glossy panes show banded self-shadow artefacts, so they only reflect. */
    out.receiveShadow = !(material.metalness > 0.6 && material.roughness < 0.2);
    out.castShadow = !material.transparent && merged.boundingSphere.radius > 0.4 && !(material.emissiveIntensity > 0.5 && material.emissive.getHex() > 0) && material !== MAT.glass && material !== MAT.chrome;
  }
  return group;
}

/** Soft round dot used for contact shadows, light pools and particles. */
const softDot = tex(128, 128, (q, R) => {
  const g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  R(g, 0, 0, 128, 128);
});

/** Soft contact shadow under a vehicle or rock. */
const contactMat = new THREE.MeshBasicMaterial({ map: softDot, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false });
const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
function shadow(g, w, l) {
  const m = mesh(g, flat, contactMat, 0, 0.06, 0, w * 1.25, 1, l * 1.15);
  m.userData.keep = true;
  m.renderOrder = 1;
  return m;
}

/** Pool of light thrown on the road by a lamp; only visible after dark. */
function pool(g, colour, w, l, x, y, z) {
  const m = mesh(g, flat, poolMat(colour), x, y, z, w, 1, l);
  m.userData.keep = true;
  m.receiveShadow = false;
  m.renderOrder = 2;
  return m;
}
const pools = {};
function poolMat(colour) {
  return pools[colour] || (pools[colour] = new THREE.MeshBasicMaterial({ map: softDot, color: lin(colour).multiplyScalar(colour === 0xff2010 ? 0.4 : 0.85), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
}

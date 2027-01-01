/**
 * @file Road vehicles (from the .glb models), and rocks, road barriers and hand-held
 * props built from code. Front of every vehicle points to -z, the direction of travel.
 */

/** Paint colours used by successive cars of each type. */
const CAR_PAINT = [[0x8a1c1c, 0x1f3a5f, 0x9a6a10], [0x1c5c34], [0xe0a912, 0xd8dade, 0x14161a, 0x7b1e28, 0x27496d]];
let built = 0;

/** Traffic: 0 = lorry, 1 = auto rickshaw, 2 = saloon car. */
function vehicle(type) {
  const g = new THREE.Group(), colour = CAR_PAINT[type][Math.floor(built++ / 3) % CAR_PAINT[type].length];
  const model = ['lorry', 'auto', 'sedan'][type], paint = gloss(colour);
  /* Each vehicle owns its brake lamp so that it can brighten on its own. */
  const brake = glow(0xff1208, 1.1, 0x4a0300);
  g.userData.brake = brake;
  shadow(g, type ? (type == 1 ? 0.95 : 1.15) : 1.45, type == 1 ? 1.7 : type ? 2.3 : 3.6);

  g.add(modelPart(model, 'body', { paint, brake }));
  g.userData.wheels = Object.keys(readModel(model)).filter((n) => n.startsWith('wheel')).map((name) => {
    const w = vehicleWheel(model, name).clone();
    w.userData.keep = true;
    w.userData.radius = w.position.y;
    g.add(w);
    return w;
  });

  /* Rear lamp glow on the road after dark. */
  pool(g, 0xff2010, 2.2, 1.6, 0, 0.07, type ? 3 : 4);
  pool(g, 0xfff0d0, 2.6, 4.5, 0, 0.065, type ? -6 : -7);
  bake(g);
  scene.add(g);
  return g;
}

/** Each wheel is merged once and then shared by every vehicle of that model. */
const carWheels = {};
function vehicleWheel(model, name) {
  const key = model + name;
  return carWheels[key] || (carWheels[key] = bake(modelPart(model, name, wheelPaints)));
}

/* ---------------------------------------------------------------------- rocks */

/** Jagged boulder: a subdivided icosahedron pushed in and out by layered noise. */
const rockNoise = makeNoise(29);
function rockGeometry(seed, detail = 4) {
  const shape = new THREE.IcosahedronGeometry(0.5, detail);
  const points = shape.attributes.position, uv = shape.attributes.uv, p = new THREE.Vector3();
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i);
    const u = (p.x + p.y * 0.37) * 0.9 + seed * 0.173, v = (p.z + p.y * 0.61) * 0.9 + seed * 0.311;
    const broad = rockNoise(u, v, 3, 2) - 0.5, sharp = Math.abs(rockNoise(v, u, 7, 2) - 0.5);
    p.multiplyScalar(1 + broad * 0.75 - sharp * 0.55 + Math.sin(p.x * 9 + p.z * 7 + seed) * 0.05);
    if (p.y < -0.28) p.y = -0.28 + (p.y + 0.28) * 0.2;
    points.setXYZ(i, p.x, p.y, p.z);
    uv.setXY(i, (p.x + p.z) * 1.1, (p.y + p.x * 0.3) * 1.1);
  }
  shape.computeVertexNormals();
  return shape;
}

/** Rough, pitted stone. */
const rockMat = surfaceMat(SURF.stone, { bumpScale: 0.09 });

/* ------------------------------------------------------------------- barriers */

/** Red and white diagonal hazard stripes on reflective sheeting. */
const hazardMat = (() => {
  const map = tex(256, 64, (q, R) => {
    R('#eceae4', 0, 0, 256, 64);
    q.fillStyle = '#c8161d';
    for (let x = -64; x < 256; x += 64) {
      q.beginPath();
      q.moveTo(x, 64);
      q.lineTo(x + 32, 64);
      q.lineTo(x + 96, 0);
      q.lineTo(x + 64, 0);
      q.fill();
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.1 });
})();

/** Amber warning beacons share one material so they flash together. */
const beaconMat = glow(0xffa31a, 2.5, 0x7a4600);
const jerseyMat = surfaceMat(SURF.concrete, { bumpScale: 0.03, color: lin(0xb9b7b0) });

/** A small flashing lamp on its battery box. */
function beacon(g, x, y) {
  mesh(g, rbox(0.16, 0.09, 0.14, 0.02), MAT.plastic, x, y, 0);
  mesh(g, SPH, beaconMat, x, y + 0.11, 0, 0.16, 0.17, 0.16);
}

/** Concrete Jersey barrier with its sloped profile, or a metal sawhorse. */
function roadblock(jersey) {
  const g = new THREE.Group();
  if (jersey) {
    const shape = new THREE.Shape();
    [[-0.38, 0], [0.38, 0], [0.38, 0.14], [0.17, 0.38], [0.12, 0.95], [-0.12, 0.95], [-0.17, 0.38], [-0.38, 0.14]].forEach(([a, b], i) => (i ? shape.lineTo(a, b) : shape.moveTo(a, b)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
    geo.translate(0, 0, -1.1);
    geo.rotateY(Math.PI / 2);
    mesh(g, geo, jerseyMat);
    mesh(g, new THREE.PlaneGeometry(2.0, 0.2), hazardMat, 0, 0.72, 0.17).rotation.x = -0.085;
    beacon(g, -0.75, 1.01);
    beacon(g, 0.75, 1.01);
  } else {
    for (const y of [0.62, 1.05]) {
      mesh(g, rbox(2.25, 0.25, 0.07, 0.015), MAT.galvanised, 0, y, 0);
      mesh(g, new THREE.PlaneGeometry(2.2, 0.21), hazardMat, 0, y, 0.039);
    }
    for (const side of [-0.92, 0.92]) {
      for (const k of [-1, 1]) strut(g, MAT.galvanised, 0.035, [side, 0.03, k * 0.36], [side, 1.2, k * 0.04]);
      mesh(g, BOX, MAT.rubber, side, 0.03, 0, 0.16, 0.07, 0.86);
      beacon(g, side, 1.24);
    }
  }
  shadow(g, 1.25, 0.55);
  return bake(g);
}

/* ------------------------------------------------------------------- pick-ups */

/** Turned wooden baseball bat with a taped grip, one unit long. */
const batGeo = new THREE.LatheGeometry(
  [[0, -0.5], [0.05, -0.49], [0.05, -0.46], [0.027, -0.43], [0.027, -0.2], [0.036, 0.02], [0.062, 0.24], [0.07, 0.44], [0.055, 0.49], [0, 0.5]].map(([r, y]) => new THREE.Vector2(r, y)), 20);
const batMat = new THREE.MeshPhysicalMaterial({ color: lin(0xd9a520), roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2, bumpMap: SURF.bark.bumpMap, bumpScale: 0.004 });

/** Rider's arm and gloved fist, fitted into a unit box along x. */
function punchGeometry(bare) {
  const pts = [[0, -0.5], [0.26, -0.47], [0.3, -0.25], [0.24, 0], [0.22, 0.24], [0.3, 0.31], [0.47, 0.36], [0.5, 0.43], [0.4, 0.49], [0, 0.5]];
  const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * (bare ? 0.92 : 1), y)), 18);
  geo.rotateZ(-Math.PI / 2);
  return geo;
}

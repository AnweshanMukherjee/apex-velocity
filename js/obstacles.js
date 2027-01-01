/**
 * @file Road obstacles, extra traffic and the health potion pickup.
 */

// Traffic count and the metres between obstacles for each map; a bigger gap means fewer
const MIX = {
  // City: heavy traffic and many barricades, few boulders
  Bengaluru: { cars: 16, barricade: 90, boulder: 450 },
  // Mountains: many boulders, light traffic and few barricades
  Ladakh: { cars: 6, barricade: 450, boulder: 90 },
  // Coast: heavy traffic and plenty of boulders, few barricades
  Mumbai: { cars: 14, barricade: 450, boulder: 120 },
};
// Road positions used for obstacles and pickups: left, middle, right
const LANES = [-4, 0, 4];
// Distance travelled at the previous frame, used to detect what was passed
let lastS = 0;

/**
 * Picks one of the three lanes at random.
 * @returns {number} Sideways position.
 */
function randomLane() {
  // Random index from 0 to 2
  return LANES[Math.floor(Math.random() * 3)];
}

/**
 * A jagged boulder heap, a concrete barrier or a metal sawhorse.
 * Even indexes are road blocks and odd ones boulders, as the rules expect.
 */
function makeBarrier(index) {
  let model;
  if (index % 2) {
    model = new THREE.Group();
    for (const [width, height, depth, side, lift, back] of [
      [1.8, 1.5, 1.5, -0.1, 0.4, 0],
      [1.05, 0.85, 0.95, 0.75, 0.22, 0.35],
      [0.85, 0.7, 0.85, -0.85, 0.19, 0.4],
      [0.38, 0.28, 0.38, 0.3, 0.08, 0.9],
      [0.28, 0.22, 0.28, -0.45, 0.06, 1.0],
      [0.18, 0.13, 0.18, 0.95, 0.04, 0.8],
    ]) {
      const rock = mesh(model, rockGeometry(index + side, width > 0.6 ? 4 : 2), rockMat, side, lift, back, width, height, depth);
      rock.rotation.y = index + side * 4;
    }
    shadow(model, 1.4, 1.1);
    bake(model);
  } else {
    model = roadblock(index % 4 === 0);
    pool(model, 0xffa31a, 2, 1.6, 0, 0.07, 0.6);
  }
  scene.add(model);
  return { m: model, s: 0, x: 0, kind: index % 2 ? 'boulder' : 'barricade' };
}
// The barriers used over and over during a race
const barriers = Array.from({ length: 10 }, (_, i) => makeBarrier(i));
// Health potion: its position and a model group
const potion = { s: 250, x: 0, m: new THREE.Group() };
// A glass health bottle with a white cross
const bottleShape = [[0, -0.48], [0.34, -0.46], [0.4, -0.34], [0.4, 0.2], [0.3, 0.38], [0.13, 0.48], [0.13, 0.66], [0, 0.66]];
mesh(potion.m, new THREE.LatheGeometry(bottleShape.map(([r, y]) => new THREE.Vector2(r, y)), 28), new THREE.MeshPhysicalMaterial({ color: lin(0x2fd06a), emissive: lin(0x0f8a3a), emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.86 }));
mesh(potion.m, CYL, MAT.chrome, 0, 0.72, 0, 0.32, 0.14, 0.32);
for (const face of [-0.41, 0.41]) {
  mesh(potion.m, BOX, glow(0xffffff, 0.4), 0, -0.06, face, 0.12, 0.38, 0.02);
  mesh(potion.m, BOX, glow(0xffffff, 0.4), 0, -0.06, face, 0.38, 0.12, 0.02);
}
potion.m.scale.setScalar(0.72);
scene.add(potion.m);

// Seven extra vehicles, so there are sixteen to choose from
for (let i = 0; i < 7; i++) {
  // The race logic moves and recycles every entry in this list
  cars.push({ m: vehicle(i % 3), s: 400 + i * 45, x: randomLane(), v: 16 });
}

// Every vehicle, including those a map does not use
const allCars = [...cars];
// Set once a race has run, so the track is laid out again afterwards
let used = true;
// Map that the current layout was made for
let layout = '';

/**
 * Lays out traffic, obstacles and the potion for a new race on the current map.
 */
function resetObstacles() {
  // Settings for this map
  const mix = MIX[city];
  // Hide all traffic first
  allCars.forEach((car) => (car.m.visible = false));
  // Keep only as many vehicles as this map needs
  cars.length = 0;
  // Put that many back into the race
  cars.push(...allCars.slice(0, mix.cars));
  // Spread the traffic over the road ahead
  cars.forEach((car, i) => {
    // Visible again
    car.m.visible = true;
    // Evenly spaced over 450 metres
    car.s = 60 + (i * 450) / mix.cars;
    // Random lane
    car.x = randomLane();
    // Traffic speed
    car.v = 14 + Math.random() * 12;
  });
  // Barricades and boulders each have their own spacing
  barriers.forEach((barrier, i) => {
    // Position within its own kind
    const order = Math.floor(i / 2);
    // Barricades and boulders are offset so they do not line up
    barrier.s = (barrier.kind === 'boulder' ? 165 : 120) + order * mix[barrier.kind] * difficulty().gap;
    // Random lane
    barrier.x = randomLane();
  });
  // First potion position
  potion.s = 250;
  // Random lane
  potion.x = randomLane();
  // Nothing has been passed yet
  lastS = 0;
  // Remember what this layout is for
  layout = city + difficulty().name;
  // Fresh until a race runs
  used = false;
}

/**
 * Plays a rising chime that lasts about one second.
 */
function potionSound() {
  // Four notes of a major chord
  [523, 659, 784, 1047].forEach((note, i) => {
    // One note every 0.2 seconds, the last ringing to the one second mark
    setTimeout(() => tone(note, 0.4, 0.15), i * 200);
  });
}

/**
 * Checks for collisions and pickups, and recycles what has been passed.
 */
function updateObstacles() {
  // Each barrier in turn
  for (const barrier of barriers) {
    // True if the bike crossed it since the last frame, in the same lane
    const crashed =
      barrier.s > lastS && barrier.s <= s + 1 && Math.abs(barrier.x - x) < 1.4;
    // Hitting it costs speed and health
    if (crashed) {
      // Lose most of the speed
      v *= 0.35;
      // Lose 8 health
      hp -= hurt(DAMAGE.barrier);
      // Shake the camera
      shake = 0.5;
      // Low thud
      tone(70, 0.25, 0.2);
    }
    // Move a hit or passed barrier far ahead
    if (crashed || barrier.s < s - 15) {
      // Ahead of the others of the same kind, keeping this map's spacing
      const ahead = barriers.filter((b) => b.kind === barrier.kind).map((b) => b.s);
      // A little randomness so the pattern is not obvious
      barrier.s = Math.max(...ahead) + MIX[city][barrier.kind] * difficulty().gap * (0.8 + Math.random() * 0.4);
      // New random lane
      barrier.x = randomLane();
    }
  }
  // Collected when close enough, the same rule as the bat
  if (Math.abs(potion.s - s) < 2.5 && Math.abs(potion.x - x) < 1.8) {
    // Add 5 health, up to 100
    hp = Math.min(100, hp + 5);
    // Play the chime
    potionSound();
    // Next potion 500 metres on
    potion.s = s + 500;
    // New random lane
    potion.x = randomLane();
  } else if (potion.s < s - 10) {
    // A missed potion returns 400 metres ahead
    potion.s = s + 400;
    // New random lane
    potion.x = randomLane();
  }
  // Remember where the bike is now
  lastS = s;
}

// Keep the existing drawing function
const drawRoad = ren.render.bind(ren);
// Update obstacles just before each frame is drawn
ren.render = (sceneToDraw, camera) => {
  // Collisions only count while racing
  if (state === 'ride') {
    // The layout will need replacing after this race
    used = true;
    // Check for hits and pickups
    updateObstacles();
  }
  // Start afresh whenever the track is back at the start line
  else if (s === 0 && (used || layout !== city + difficulty().name)) resetObstacles();
  // Put every obstacle and the potion at its place on the road
  for (const item of [...barriers, potion]) {
    // Potion floats, barriers stand on the road
    item.m.position.set(cx(item.s) - cx(s) + item.x, item === potion ? 1 : 0, s - item.s);
    // Hide in menus and far away
    item.m.visible = state !== 'menu' && item.s - s < 290;
  }
  // Spin the potion like the bat
  potion.m.rotation.y = performance.now() / 250;
  // Draw the frame
  drawRoad(sceneToDraw, camera);
};
// Lay out the first race
resetObstacles();

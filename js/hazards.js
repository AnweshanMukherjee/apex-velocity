/** @file Off-road damage and the Legendary police helicopter. */
// Beyond this sideways distance the wheels have left the tarmac
const ROAD_EDGE = 7;
// heliSeen counts how long the helicopter has been announced
let heliSeen = 0, offTimer = 0, heliTimer = 0, lastHaz = performance.now();
const heli = new THREE.Group(), rotor = new THREE.Group();
Q(heli, SPH, 0x1b2430, 2.2, 1.6, 3.4, 0, 0, 0);
Q(heli, SPH, 0x6f93b5, 1.6, 1, 1.2, 0, 0.15, -1.3);
Q(heli, BOX, 0x1b2430, 0.35, 0.35, 3.4, 0, 0.2, 2.8);
Q(heli, BOX, 0xe8e8e8, 0.1, 1.2, 0.6, 0, 0.6, 4.4);
for (const k of [-0.9, 0.9]) Q(heli, BOX, 0x333333, 0.12, 0.12, 2.6, k, -1.1, 0);
Q(rotor, BOX, 0x222222, 8, 0.05, 0.3, 0, 0, 0);
Q(rotor, BOX, 0x222222, 0.3, 0.05, 8, 0, 0, 0);
rotor.position.y = 1;
heli.add(rotor);
// The searchlight circle on the road is the danger zone
const spot = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.35, depthWrite: false }));
spot.rotation.x = -Math.PI / 2;
scene.add(heli, spot);
// Red on one side blending into blue on the other, fading out at the rim
spot.material.map = tex(256, 256, (q, R) => {
  const across = q.createLinearGradient(0, 0, 256, 0);
  across.addColorStop(0, '#ff1a1a');
  across.addColorStop(0.5, '#a23be0');
  across.addColorStop(1, '#1a4bff');
  R(across, 0, 0, 256, 256);
  const fade = q.createRadialGradient(128, 128, 60, 128, 128, 128);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, '#0000');
  q.globalCompositeOperation = 'destination-in';
  R(fade, 0, 0, 256, 256);
});
spot.material.color.set(0xffffff);
spot.material.opacity = 0.75;
const warning = document.body.appendChild(document.createElement('div'));
warning.id = 'warn';
const drawHazards = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastHaz) / 1000);
  lastHaz = now;
  const racing = state === 'ride';
  let message = '';
  // Off the road: damage at once, then once more for every second spent there
  if (racing && Math.abs(x) > ROAD_EDGE && v > 2) {
    message = 'OFF ROAD';
    offTimer -= dt;
    if (offTimer <= 0) {
      hp -= hurt(DAMAGE.offRoad);
      offTimer = 1;
    }
  } else offTimer = 0;
  // Helicopter: Legendary only, after the first 400 metres
  const hunting = save.level === 'legendary' && s > 400 && (racing || state === 'pause');
  heli.visible = spot.visible = hunting;
  if (hunting && racing) {
    // The light chases the rider slowly, so changing lane shakes it off
    const step = Math.max(-3.2 * dt, Math.min(3.2 * dt, x - spot.position.x));
    spot.position.x += step;
    // It also sweeps ahead and back along the road
    spot.position.z = -6 + Math.sin(now / 900) * 7;
    const caught = Math.abs(spot.position.x - x) < 1.8 && Math.abs(spot.position.z) < 1.8;
    if (caught) heliTimer += dt;
    else heliTimer = 0;
    if (heliTimer > 0.35) {
      hp -= hurt(DAMAGE.helicopter);
      heliTimer = -0.8;
      tone(200, 0.2, 0.15);
    }
    heliSeen += dt;
    // Announce it for four seconds only
    if (heliSeen < 4) message = message || 'HELICOPTER: stay out of the searchlight';
    // Turn the red and blue beam slowly
    spot.rotation.z = now / 500;
    heli.position.set(spot.position.x * 0.6, 7.5 + Math.sin(now / 400) * 0.3, -22);
    rotor.rotation.y = now / 25;
  } else if (!hunting) spot.position.set(0, 0.09, -6);
  if (racing && hp <= 0) {
    // Same penalty as being knocked out by a rival
    hp = 100;
    v = 0;
    time -= 4;
  }
  if (!hunting) heliSeen = 0;
  warning.textContent = racing ? message : '';
  warning.className = message.startsWith('HELICOPTER') ? 'heli' : '';
  drawHazards(sc, c);
};

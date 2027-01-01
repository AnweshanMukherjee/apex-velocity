/**
 * @file Off-road damage and the Legendary police helicopter.
 */

// Beyond this sideways distance the wheels have left the tarmac
const ROAD_EDGE = 7;
// heliSeen counts how long the helicopter has been announced
let heliSeen = 0, offTimer = 0, heliTimer = 0, lastHaz = performance.now();

/* ------------------------------------------------------------------ the model */

const heli = new THREE.Group(), rotor = new THREE.Group(), tailRotor = new THREE.Group();

/** Fuselage, glazing, tail boom, fins, skids and searchlight housing from the model. */
const airframe = modelPart('heli', 'body', { hull: gloss(0x16202e), brake: glow(0xff1208, 1.2, 0x4a0300) });
airframe.userData.keep = true;
heli.add(airframe);

/** Spinning blades drawn as a soft blur disc with two faint blade shapes. */
const discMap = tex(256, 256, (q) => {
  q.translate(128, 128);
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * Math.PI * 2, strength = Math.pow(Math.abs(Math.cos(a)), 12) * 0.55 + 0.08;
    q.fillStyle = `rgba(30,34,40,${strength})`;
    q.beginPath();
    q.moveTo(0, 0);
    q.arc(0, 0, 124, a, a + 0.05);
    q.fill();
  }
});
const discMat = new THREE.MeshBasicMaterial({ map: discMap, transparent: true, depthWrite: false, side: THREE.DoubleSide });
mesh(rotor, new THREE.CircleGeometry(4.2, 48).rotateX(-Math.PI / 2), discMat);
for (const k of [-1, 1]) mesh(rotor, BOX, MAT.plastic, k * 2.1, 0.02, 0, 4.1, 0.03, 0.2);
rotor.position.y = 1.48;
mesh(tailRotor, new THREE.CircleGeometry(0.68, 32).rotateY(Math.PI / 2), discMat);
tailRotor.position.set(0.2, 0.45, 4.75);
heli.add(rotor, tailRotor);

/** Navigation lamps: red on the left, green on the right, white strobe on the tail. */
const navRed = glow(0xff2010, 2.5), navGreen = glow(0x18ff60, 2.2), strobe = glow(0xffffff, 3);
mesh(heli, SPH, navRed, -1.0, -0.15, 0, 0.14, 0.14, 0.14);
mesh(heli, SPH, navGreen, 1.0, -0.15, 0, 0.14, 0.14, 0.14);
const tailStrobe = mesh(heli, SPH, strobe, 0, 1.42, 4.95, 0.16, 0.16, 0.16);

/* ------------------------------------------------------------- the searchlight */

// Soft red-to-blue circle on the road that turns as it hunts
const spot = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
spot.rotation.x = -Math.PI / 2;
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
/** Beam of light in the air between the helicopter and the road. */
const shaft = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 1.75, 1, 32, 1, true).translate(0, -0.5, 0),
  new THREE.MeshBasicMaterial({ map: coneMat.map, color: lin(0xcdd9ff), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
);
scene.add(heli, spot, shaft);

const warning = document.body.appendChild(document.createElement('div'));
warning.id = 'warn';

/** Where the searchlight leaves the airframe. */
const lampAt = new THREE.Vector3(), toGround = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);

const drawHazards = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastHaz) / 1000);
  lastHaz = now;
  const racing = state === 'ride';
  let message = '';
  if (racing && Math.abs(x) > ROAD_EDGE && v > 2) {
    message = 'OFF ROAD';
    offTimer -= dt;
    if (offTimer <= 0) {
      hp -= hurt(DAMAGE.offRoad);
      offTimer = 1;
    }
  } else offTimer = 0;
  const hunting = save.level === 'legendary' && s > 400 && (racing || state === 'pause');
  heli.visible = spot.visible = shaft.visible = hunting;
  if (hunting && racing) {
    const step = Math.max(-3.2 * dt, Math.min(3.2 * dt, x - spot.position.x));
    spot.position.x += step;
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
    if (heliSeen < 4) message = message || 'HELICOPTER: stay out of the searchlight';
    spot.rotation.z = now / 500;
    heli.position.set(spot.position.x * 0.6, 7.5 + Math.sin(now / 400) * 0.3, -22);
    heli.rotation.set(-0.08, 0.75 + Math.sin(now / 1300) * 0.2, (spot.position.x - heli.position.x) * -0.03);
    rotor.rotation.y = now / 25;
    tailRotor.rotation.x = now / 18;
    tailStrobe.visible = now % 900 < 90;
    // Aim the shaft of light from the chin lamp to the circle on the road
    lampAt.set(0, -1.05, -1).applyEuler(heli.rotation).add(heli.position);
    toGround.copy(spot.position).sub(lampAt);
    shaft.position.copy(lampAt);
    shaft.scale.set(1, toGround.length(), 1);
    shaft.quaternion.setFromUnitVectors(down, toGround.normalize());
  } else if (!hunting) spot.position.set(0, 0.09, -6);
  if (racing && hp <= 0) {
    hp = 100;
    v = 0;
    time -= 4;
  }
  if (!hunting) heliSeen = 0;
  warning.textContent = racing ? message : '';
  warning.className = message.startsWith('HELICOPTER') ? 'heli' : '';
  drawHazards(sc, c);
};

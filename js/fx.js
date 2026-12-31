/** @file Rain and wet road, crash sparks and smoke and speed blur. */
let rain = false, lastV = 0, lastFx = performance.now();
$('go').insertAdjacentHTML('beforebegin', '<div>Weather <button id="dry">Dry</button><button id="wet">Rain</button></div>');
const setRain = (r) => { rain = r; $('wet').className = r ? 'on' : ''; $('dry').className = r ? '' : 'on'; pick(city); };
// Road: give it upward normals so lights can glint on it
const road = roads[0].m, dryMat = new THREE.MeshLambertMaterial({ map: asphalt, side: 2 }), wetMat = new THREE.MeshPhongMaterial({ map: asphalt, color: 0x555a66, specular: 0x9fb4d8, shininess: 90, side: 2 });
const normals = road.geometry.attributes.normal;
for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
// Falling rain
const drops = new Float32Array(1800);
for (let i = 0; i < 300; i++) { const x0 = Math.random() * 40 - 20, y = Math.random() * 14, z = 8 - Math.random() * 45; drops.set([x0, y, z, x0, y + 0.7, z], i * 6); }
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(drops, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaac4ee, transparent: true, opacity: 0.45 }));
scene.add(rainLines);
// Soft round sprite used for sparks and smoke
const puff = tex(64, 64, (q, R) => {
  const g = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(1, '#fff0');
  R(g, 0, 0, 64, 64);
});
// A pool of particles: the first 60 are sparks, the rest are dust and smoke
const bits = Array.from({ length: 90 }, (_, i) => {
  const spark = i < 60;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: spark ? 0xffc36b : 0x8d8780, transparent: true, depthWrite: false, blending: spark ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.visible = false;
  scene.add(m);
  return { m, spark, v: new THREE.Vector3(), life: 0 };
});
/** Throws sparks and dust from the point of a collision. */
function fracture(px, pz, speed) {
  for (const p of bits) {
    p.m.position.set(px, p.spark ? 0.6 : 0.4, pz);
    const spread = p.spark ? 9 : 2.5;
    p.v.set((Math.random() - 0.5) * spread, Math.random() * (p.spark ? 5 : 1.8), -speed * 0.3 + (Math.random() - 0.5) * spread);
    p.life = p.spark ? 0.3 + Math.random() * 0.4 : 0.8 + Math.random() * 0.8;
  }
}
// Speed blur around the edges of the screen
const blur = document.body.appendChild(document.createElement('div'));
blur.id = 'blur';
const drawFx = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastFx) / 1000); lastFx = now;
  const racing = state === 'ride', base = cx(s);
  // Rider poses
  pose(me, me.rotation.z * -2.2);
  rivals.forEach((r) => { pose(r.m, Math.max(-1, Math.min(1, (roadSlope(r.s + 25) - roadSlope(r.s)) * 6))); if (racing && r.down > 0 && !r.broke) fracture(r.m.position.x, r.m.position.z, r.v); r.broke = r.down > 0; });
  // A sudden loss of speed means a collision
  if (racing && lastV > 10 && v < lastV * 0.65) fracture(x, -1.5, lastV);
  lastV = racing ? v : 0;
  for (const p of bits) {
    p.life -= dt;
    p.m.visible = p.life > 0;
    if (p.life <= 0) continue;
    p.v.y -= (p.spark ? 16 : -0.6) * dt;
    p.m.position.addScaledVector(p.v, dt);
    p.m.position.z += (racing ? v : 0) * dt;
    const size = p.spark ? 0.14 : 2.2 - p.life;
    p.m.scale.set(size, size, 1);
    p.m.material.opacity = Math.min(1, p.life * (p.spark ? 3 : 0.45));
  }
  road.material = rain ? wetMat : dryMat;
  if (rain) wetMat.color.setScalar(night ? 0.28 : 0.55);
  rainLines.visible = rain && state !== 'menu';
  if (rain) for (let i = 1; i < 1800; i += 3) { drops[i] -= 22 * dt; if (drops[i] < (i % 6 === 1 ? 0 : 0.7)) drops[i] += 14; }
  rainGeo.attributes.position.needsUpdate = true;
  const speed = racing ? Math.max(0, (v - 18) / 45) : 0;
  blur.style.backdropFilter = blur.style.webkitBackdropFilter = speed > 0.02 ? 'blur(' + (speed * 6).toFixed(1) + 'px)' : 'none';
  blur.style.opacity = Math.min(1, speed * 1.5);
  drawFx(sc, c);
};
$('dry').onclick = () => setRain(false);
$('wet').onclick = () => setRain(true);
setRain(false);

/** @file Filmic exposure, sun shadows, sky reflections, natural clouds and surface grain. */
const phone = matchMedia('(pointer: coarse)').matches;
ren.toneMapping = THREE.ACESFilmicToneMapping;
ren.toneMappingExposure = 1.15;
const sunLight = scene.children.find((o) => o.isDirectionalLight);
// Real cast shadows on every device; phones use a smaller shadow map to stay smooth
if (ren.shadowMap) {
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(sunLight.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 160 });
  sunLight.shadow.bias = -0.001;
  sunLight.target.position.set(0, 0, -25);
  scene.add(sunLight.target);
}
// Fine speckle that breaks up flat colours on rock, concrete and paving
const grain = tex(256, 256, (q, R) => {
  R('#e6e6e6', 0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) R(['#fff', '#c4c4c4', '#a8a8a8', '#f2f2f2'][i % 4], Math.random() * 256, Math.random() * 256, 1 + (i % 3), 1 + (i % 2));
});
grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
const groundGrain = grain.clone();
groundGrain.needsUpdate = true;
groundGrain.repeat.set(160, 160);
/** Paints a sky or ground face for the reflection cube. */
const face = (top, bottom) => tex(64, 64, (q, R) => {
  const g = q.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  R(g, 0, 0, 64, 64);
}).image;
const side = face('#6d9fd6', '#4a4a48');
const env = new THREE.CubeTexture([side, side, face('#bcd8f5', '#4f86c6'), face('#3b3b39', '#2a2a28'), side, side]);
env.needsUpdate = true;
/** Cloud layers made from many faint, overlapping puffs. */
const naturalSky = (horizon) => tex(1024, 512, (q, R) => {
  const g = q.createLinearGradient(0, 0, 0, 290);
  g.addColorStop(0, '#3f6fa8');
  g.addColorStop(1, horizon);
  R(g, 0, 0, 1024, 512);
  for (let c = 0; c < 26; c++) {
    const cx0 = Math.random() * 1024, cy = 30 + Math.random() * 180;
    for (let i = 0; i < 45; i++) {
      const x0 = cx0 + (Math.random() - 0.5) * 170, y = cy + (Math.random() - 0.5) * 28, r = 8 + Math.random() * 24;
      const f = q.createRadialGradient(x0, y, 0, x0, y, r);
      f.addColorStop(0, '#ffffff1c');
      f.addColorStop(1, '#fff0');
      R(f, x0 - r, y - r, r * 2, r * 2);
    }
  }
});
let groundMat;
const earlierBuild = build;
build = function () {
  earlierBuild();
  if (!night) {
    scene.background = naturalSky('#c9d6df');
    scene.fog.color.set(0xc3cdd4);
  }
  scene.fog.near = 45;
  groundMat = ground.material.clone();
  groundMat.map = groundGrain;
  ground.material = groundMat;
};
/** Applies grain, reflections and shadows to anything created since the last call. */
function polish() {
  for (const m of Object.values(mats)) if (!m.map) { m.map = grain; m.needsUpdate = true; }
  for (const m of [...Object.values(paintCache), ...Object.values(smooth)]) if (!m.envMap) {
    Object.assign(m, { envMap: env, combine: THREE.MixOperation, reflectivity: 0.22 });
    m.needsUpdate = true;
  }
  scene.traverse((o) => {
    if (!o.isMesh || o === ground) return;
    o.receiveShadow = true;
    o.castShadow = !o.material.transparent && !roads.some((r) => r.m === o);
  });
}
setInterval(polish, 700);
const drawReal = ren.render.bind(ren);
ren.render = (sc, c) => {
  groundGrain.offset.y = (s / (900 / 160)) % 1;
  drawReal(sc, c);
};
pick(city);
polish();

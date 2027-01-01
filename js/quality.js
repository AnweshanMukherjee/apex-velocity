/**
 * @file Keeps the game smooth on every device. Three graphics levels, plus a
 * resolution scale that follows the measured frame rate. Also lifts the loading
 * screen once the first frames are on screen.
 */

(() => {
/** What each level draws. `sharp` caps the pixel ratio; `reach` is how far objects are drawn (m). */
const GFX_LEVELS = [
  { name: 'Low', sharp: 1, effects: false, bloom: false, shadows: 0, reach: 130 },
  { name: 'Medium', sharp: 1.15, effects: true, bloom: false, shadows: 1024, reach: 180 },
  { name: 'High', sharp: 1.5, effects: true, bloom: true, shadows: 2048, reach: 260 },
];
/** Menu choices: -1 lets the game decide. */
let choice = -1, level = phone ? 1 : 2, scale = 1, slow = 0, quick = 0, frames = 0, spent = 0, last = 0;
try {
  const saved = JSON.parse(localStorage.getItem('apexGraphics'));
  if (saved) ({ choice = -1, level = level } = saved);
} catch (e) {}
if (choice >= 0) level = choice;

const store = () => {
  try {
    localStorage.setItem('apexGraphics', JSON.stringify({ choice, level }));
  } catch (e) {}
};

/** Apply the resolution for the current level and scale. */
function resolution() {
  ren.setPixelRatio(Math.min(devicePixelRatio, GFX_LEVELS[level].sharp) * scale);
  size();
}

/** Switch shadows and bloom, and set the resolution. */
function applyLevel() {
  const L = GFX_LEVELS[level];
  bloom.enabled = L.bloom;
  sun.castShadow = L.shadows > 0;
  if (L.shadows && sun.shadow.mapSize.x !== L.shadows) {
    sun.shadow.mapSize.setScalar(L.shadows);
    if (sun.shadow.map) sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  $('gfx').textContent = 'Graphics: ' + (choice < 0 ? 'Auto (' + L.name + ')' : L.name);
  resolution();
}

/** Every two seconds of racing or menu: trade sharpness first, then effects. */
function judge(ms) {
  if (ms > 24) {
    slow++;
    quick = 0;
  } else if (ms < 17.5) {
    quick++;
    slow = 0;
  } else slow = quick = 0;
  if (slow) {
    slow = 0;
    if (scale > 0.75) scale -= 0.12;
    else if (choice < 0 && level > 0) {
      level--;
      scale = 1;
      store();
      return applyLevel();
    } else if (scale > 0.6) scale -= 0.08;
    else return;
    resolution();
  } else if (quick > 2 && scale < 1) {
    /* Only sharpen again; moving up a level mid-race would stutter. */
    quick = 0;
    scale = Math.min(1, scale + 0.08);
    resolution();
  }
}

const fullEffects = paintFrame;
paintFrame = () => {
  const now = performance.now(), gap = now - last;
  last = now;
  /* Long gaps are pauses or tab switches, not slow drawing. */
  if (gap < 200) {
    spent += gap;
    if (++frames === 60) {
      judge(spent / frames);
      frames = spent = 0;
    }
  }
  const L = GFX_LEVELS[level];
  if (L.reach < 260) {
    for (const list of [cars, props]) for (const o of list) if (o.m.position.z < -L.reach) o.m.visible = false;
  }
  if (L.effects) return fullEffects();
  /* Low level: straight to the screen, with no post-processing. */
  const encoding = ren.outputEncoding;
  ren.outputEncoding = THREE.sRGBEncoding;
  ren.render(scene, cam);
  ren.outputEncoding = encoding;
};

$('gfx').onclick = () => {
  choice = choice >= 2 ? -1 : choice + 1;
  level = choice < 0 ? (phone ? 1 : 2) : choice;
  scale = 1;
  store();
  applyLevel();
};
applyLevel();
/* Lets a player (or a test) pick a level from the console: -1 is automatic, 0 to 2 Low to High. */
window.setGraphics = (pick) => {
  choice = pick - 1 < -1 ? -1 : pick - 1;
  $('gfx').onclick();
};

/* Two frames later the menu is drawn: remove the loading screen. */
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    document.body.classList.remove('loading');
    $('boot').remove();
  }),
);
})();

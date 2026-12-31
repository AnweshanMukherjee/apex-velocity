/** @file Amateur, Pro and Legendary levels, and collision vibration. */

$('go').insertAdjacentHTML('beforebegin', '<div id="levels">Level </div>');

/** Highlights the chosen level. */
function showLevel() {
  for (const b of $('levels').querySelectorAll('button')) b.className = b.dataset.level === (save.level || 'pro') ? 'on' : '';
}
// One button per level; choosing one lays the track out again
for (const [key, settings] of Object.entries(LEVELS)) {
  const button = document.createElement('button');
  button.textContent = settings.name;
  button.dataset.level = key;
  button.onclick = () => {
    save.level = key;
    keep();
    showLevel();
    pick(city);
  };
  $('levels').append(button);
}
showLevel();

/**
 * Shakes the phone or tablet, and any connected controller.
 * @param {number} ms Length of the vibration.
 * @param {number} strength Controller motor strength, 0 to 1.
 */
function rumble(ms, strength) {
  // Android phones and tablets (iPhone and iPad browsers do not support this)
  if (navigator.vibrate) navigator.vibrate(ms);
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  for (const pad of pads)
    if (pad && pad.vibrationActuator)
      pad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {});
}

// Speed and health on the previous frame
let feltV = 0, feltHp = 100;
const drawShake = ren.render.bind(ren);
ren.render = (sc, c) => {
  if (state === 'ride') {
    // A sudden loss of speed is a crash; a drop in health alone is a hit
    if (feltV > 8 && v < feltV * 0.65) rumble(350, 1);
    else if (hp < feltHp) rumble(150, 0.6);
  }
  feltV = v;
  feltHp = hp;
  drawShake(sc, c);
};

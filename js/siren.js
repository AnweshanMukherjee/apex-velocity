/**
 * @file Police siren that gets louder as the police close in.
 */

// Distance in metres at which the siren becomes audible
const SIREN_RANGE = 40;
// Volume control for the siren, created on first use
let sirenVolume = null;

/**
 * Builds a wailing tone that stays silent until its volume is raised.
 */
function createSiren() {
  // Main tone of the siren
  const wail = ac.createOscillator();
  // Slow oscillator that sweeps the pitch up and down
  const sweep = ac.createOscillator();
  // How far the pitch moves during each sweep
  const depth = ac.createGain();
  // Overall loudness of the siren
  sirenVolume = ac.createGain();
  // A sawtooth wave sounds harsh, like a horn speaker
  wail.type = 'sawtooth';
  // Centre pitch in hertz
  wail.frequency.value = 850;
  // Sweep up and down about once every two seconds
  sweep.frequency.value = 0.55;
  // Move 300 hertz above and below the centre pitch
  depth.gain.value = 300;
  // Start silent
  sirenVolume.gain.value = 0;
  // Feed the sweep into its depth control
  sweep.connect(depth);
  // Let the sweep change the siren pitch
  depth.connect(wail.frequency);
  // Send the tone through the volume control
  wail.connect(sirenVolume);
  // Send the result to the speakers
  sirenVolume.connect(ac.destination);
  // Begin the main tone
  wail.start();
  // Begin the sweep
  sweep.start();
}

/**
 * Sets the siren volume from the current distance to the police.
 */
function updateSiren() {
  // Sound is not available until the player has interacted with the page
  if (!ac) return;
  // Create the siren the first time sound is available
  if (!sirenVolume) createSiren();
  // Metres between the player and the police bike behind
  const gap = s - police.s;
  // Police only chase during a race, after the first 500 metres
  const near = state === 'ride' && s > 500 && !save.mute && gap < SIREN_RANGE;
  // Louder when closer, silent when out of range
  const level = near ? 0.02 + 0.08 * (1 - Math.max(0, gap) / SIREN_RANGE) : 0;
  // Change smoothly to avoid clicks
  sirenVolume.gain.setTargetAtTime(level, ac.currentTime, 0.1);
}

// Check ten times a second, even when the race has ended, so the siren stops
setInterval(updateSiren, 100);

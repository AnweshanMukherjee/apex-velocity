/** @file Darker, heavier sound: deeper effects, a muffled engine growl and moodier music. */
// Effects: a low filtered thump in place of bright electronic beeps
tone = function (f, d, g = 0.15) {
  if (!ac || save.mute) return;
  const t = ac.currentTime, filter = ac.createBiquadFilter(), gain = ac.createGain();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  gain.gain.setValueAtTime(g * 1.4, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + d + 0.15);
  filter.connect(gain);
  gain.connect(ac.destination);
  // Two slightly detuned voices an octave down sound weightier than one
  for (const detune of [-8, 8]) {
    const o = ac.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f / 2, t);
    o.frequency.exponentialRampToValueAtTime(f / 2.6, t + d);
    o.detune.value = detune;
    o.connect(filter);
    o.start(t);
    o.stop(t + d + 0.15);
  }
};
// Engine: remove the harsh top end once the audio engine exists
let muffled = false;
setInterval(() => {
  if (muffled || !osc) return;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 6;
  osc.disconnect();
  osc.connect(filter);
  filter.connect(vol);
  muffled = true;
}, 200);
// Music: minor keys, slower pulses and heavier drums
Object.assign(SONGS[0], { bpm: 92, lw: 'triangle', hat: '....x.......x...' });
Object.assign(SONGS[1], { name: 'Night Run', bpm: 104, chords: [[45, 57, 60, 64], [43, 55, 58, 62], [41, 53, 56, 60], [40, 52, 56, 59]], bw: 'sawtooth', lw: 'sine', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' });
Object.assign(SONGS[2], { bpm: 66 });
// Show the renamed track straight away
musicUI();

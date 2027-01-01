/**
 * @file Synthesised background music.
 */

// Three tracks, each with its own tempo, instruments, drums and 4-bar progression (notes are MIDI numbers)
/**
 * The three tracks: tempo, chords and instrument patterns.
 */
// Create SONGS from [
const SONGS = [
  // Start a group of values: 
  {
    // Property name: 'Midnight Drive'
    name: 'Midnight Drive',
    // Property bpm: 100
    bpm: 100,
    // Property chords: [
    chords: [
      // Start a group of values: [45, 57, 60, 64]
      [45, 57, 60, 64],
      // Start a group of values: [41, 53, 57, 60]
      [41, 53, 57, 60],
      // Start a group of values: [48, 55, 60, 64]
      [48, 55, 60, 64],
      // Start a group of values: [43, 55, 59, 62]
      [43, 55, 59, 62],
    // End of this block
    ],
    // Property bass: 'x.x.x.x.x.x.x.x.'
    bass: 'x.x.x.x.x.x.x.x.',
    // Property bw: 'sawtooth'
    bw: 'sawtooth',
    // Property lead: [76, 0, 0, 0, 0, 0, 74, 0, 72, 0, 0, 0, 69, 0, 0, 0]
    lead: [76, 0, 0, 0, 0, 0, 74, 0, 72, 0, 0, 0, 69, 0, 0, 0],
    // Property lw: 'square'
    lw: 'square',
    // Property kick: 'x.......x.......'
    kick: 'x.......x.......',
    // Property snare: '....x.......x...'
    snare: '....x.......x...',
    // Property hat: '..x...x...x...x.'
    hat: '..x...x...x...x.',
  // End of this block
  },
  // Start a group of values: 
  {
    // Property name: 'Coast Breeze'
    name: 'Coast Breeze',
    // Property bpm: 118
    bpm: 118,
    // Property chords: [
    chords: [
      // Start a group of values: [48, 64, 67, 72]
      [48, 64, 67, 72],
      // Start a group of values: [53, 65, 69, 72]
      [53, 65, 69, 72],
      // Start a group of values: [55, 62, 67, 71]
      [55, 62, 67, 71],
      // Start a group of values: [53, 65, 69, 74]
      [53, 65, 69, 74],
    // End of this block
    ],
    // Property bass: 'x.....x...x.....'
    bass: 'x.....x...x.....',
    // Property bw: 'sine'
    bw: 'sine',
    // Property arp: [1, 0, 2, 3, 0, 2, 1, 0, 3, 0, 2, 1, 0, 2, 3, 0]
    arp: [1, 0, 2, 3, 0, 2, 1, 0, 3, 0, 2, 1, 0, 2, 3, 0],
    // Property lw: 'triangle'
    lw: 'triangle',
    // Property kick: 'x.....x.x.......'
    kick: 'x.....x.x.......',
    // Property snare: '....x.......x..x'
    snare: '....x.......x..x',
    // Property hat: 'xxxxxxxxxxxxxxxx'
    hat: 'xxxxxxxxxxxxxxxx',
  // End of this block
  },
  // Start a group of values: 
  {
    // Property name: 'Summit'
    name: 'Summit',
    // Property bpm: 72
    bpm: 72,
    // Property chords: [
    chords: [
      // Start a group of values: [38, 50, 57, 65]
      [38, 50, 57, 65],
      // Start a group of values: [34, 46, 58, 62]
      [34, 46, 58, 62],
      // Start a group of values: [41, 53, 60, 69]
      [41, 53, 60, 69],
      // Start a group of values: [36, 48, 55, 64]
      [36, 48, 55, 64],
    // End of this block
    ],
    // Property bass: 'x...............'
    bass: 'x...............',
    // Property bw: 'triangle'
    bw: 'triangle',
    // Property pad: true
    pad: true,
    // Property lead: [74, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0, 0, 81, 0, 0, 0]
    lead: [74, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0, 0, 81, 0, 0, 0],
    // Property lw: 'sine'
    lw: 'sine',
    // Property kick: 'x.....x...x..x..'
    kick: 'x.....x...x..x..',
    // Property snare: '............x.xx'
    snare: '............x.xx',
    // Property hat: '................'
    hat: '................',
  // End of this block
  },
// End of SONGS
];
/**
 * MIDI note number to frequency.
 */
// Create hz from (n) => 440 * Math.pow(2, (n - 69) / 12)
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// Create step (music beat counter) from 0
let step = 0,
  // Set next to 0
  next = 0,
  // Value or argument: noise
  noise;
/** All music runs through one volume control, so a race can silence it at once. */
let musicBus = null;
function musicOut() {
  if (!musicBus) {
    musicBus = ac.createGain();
    musicBus.connect(ac.destination);
  }
  return musicBus;
}
/**
 * Plays one synthesised note.
 */
// Function voice: takes n, t, d, type, vol, att = 0.01, cut = 2400
function voice(n, t, d, type, vol, att = 0.01, cut = 2400) {
  // Create o from audio engine.createOscillator()
  const o = ac.createOscillator(),
    // Set g to audio engine.createGain()
    g = ac.createGain(),
    // Set f to audio engine.createBiquadFilter()
    f = ac.createBiquadFilter();
  // Set o.type to type
  o.type = type;
  // Set o.frequency.value to hz(n)
  o.frequency.value = hz(n);
  // Set f.frequency.value to cut
  f.frequency.value = cut;
  // Set the sound level at a set moment
  g.gain.setValueAtTime(0.0001, t);
  // Raise the sound steadily
  g.gain.linearRampToValueAtTime(vol, t + att);
  // Fade the sound smoothly
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  // Route the sound onward
  o.connect(f);
  // Route the sound onward
  f.connect(g);
  // Route the sound onward
  g.connect(musicOut());
  // Begin a race
  o.start(t);
  // Call o.stop
  o.stop(t + d);
// End of voice
}
/**
 * Plays a noise-based drum sound.
 */
// Function hit: takes t, d, vol, freq, type
function hit(t, d, vol, freq, type) {
  // Check whether !noise
  if (!noise) {
    // Set noise to audio engine.createBuffer(1, audio engine.sampleRate / 2, audio...
    noise = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
    // Create a from noise.getChannelData(0)
    const a = noise.getChannelData(0);
    // Loop: let i = 0; i is below a.length; i++) a[i] = Math.random() * 2 - 1
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  // End of the if block
  }
  // Create o from audio engine.createBufferSource()
  const o = ac.createBufferSource(),
    // Set f to audio engine.createBiquadFilter()
    f = ac.createBiquadFilter(),
    // Set g to audio engine.createGain()
    g = ac.createGain();
  // Set o.buffer to noise
  o.buffer = noise;
  // Set f.type to type
  f.type = type;
  // Set f.frequency.value to freq
  f.frequency.value = freq;
  // Set the sound level at a set moment
  g.gain.setValueAtTime(vol, t);
  // Fade the sound smoothly
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  // Route the sound onward
  o.connect(f);
  // Route the sound onward
  f.connect(g);
  // Route the sound onward
  g.connect(musicOut());
  // Begin a race
  o.start(t);
  // Call o.stop
  o.stop(t + d);
// End of hit
}
/**
 * Plays a bass drum.
 */
// Function kick: takes t, vol
function kick(t, vol) {
  // Create o from audio engine.createOscillator()
  const o = ac.createOscillator(),
    // Set g to audio engine.createGain()
    g = ac.createGain();
  // Set the sound level at a set moment
  o.frequency.setValueAtTime(140, t);
  // Fade the sound smoothly
  o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
  // Set the sound level at a set moment
  g.gain.setValueAtTime(vol, t);
  // Fade the sound smoothly
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  // Route the sound onward
  o.connect(g);
  // Route the sound onward
  g.connect(musicOut());
  // Begin a race
  o.start(t);
  // Call o.stop
  o.stop(t + 0.26);
// End of kick
}
// Run code repeatedly
setInterval(() => {
  // Check whether !audio engine or saved progress.mute or audio engine.state differs...
  if (!ac || save.mute || ac.state != 'running' || state != 'menu') {
    // Set next to 0
    next = 0;
    // Stop here and leave the function
    return;
  // End of the if block
  }
  // Create s (distance travelled) from SONGS[saved progress.track]
  const s = SONGS[save.track],
    // Set race length to 60 / distance travelled.bpm / 4
    len = 60 / s.bpm / 4,
    // Set speed to game state equals 'ride' ? 0.6 : 1
    v = state == 'ride' ? 0.6 : 1;
  // Check whether next is below audio engine.currentTime
  if (next < ac.currentTime) next = ac.currentTime + 0.05;
  // Value or argument: while (next is below audio engine.currentTime + 0.15)
  while (next < ac.currentTime + 0.15) {
    // Create i from music beat counter % 16
    const i = step % 16,
      // Set c to distance travelled.chords[(music beat counter >> 4) % 4]
      c = s.chords[(step >> 4) % 4],
      // Set t to next
      t = next;
    // Check whether distance travelled.bass[i] equals 'x'
    if (s.bass[i] == 'x')
      // Play a musical note
      voice(c[0], t, s.pad ? len * 14 : len * 1.8, s.bw, 0.12 * v, 0.01, 700);
    // Check whether distance travelled.pad and i equals 0
    if (s.pad && i == 0)
      // Loop: const n of c.slice(1)
      for (const n of c.slice(1))
        // Play a musical note
        voice(n, t, len * 16, 'sawtooth', 0.025 * v, len * 5, 1100);
    // Check whether distance travelled.arp and distance travelled.arp[i]
    if (s.arp && s.arp[i])
      // Play a musical note
      voice(c[s.arp[i]] + 12, t, len * 2, s.lw, 0.09 * v, 0.005, 5000);
    // Check whether distance travelled.lead and distance travelled.lead[i]
    if (s.lead && s.lead[i])
      // Play a musical note
      voice(
        // Value or argument: distance travelled.lead[i] + ((music beat counter >> 4) % 4 equals...
        s.lead[i] + ((step >> 4) % 4 == 3 ? -2 : 0),
        // Value or argument: t
        t,
        // Value or argument: race length * (distance travelled.pad ? 8 : 5)
        len * (s.pad ? 8 : 5),
        // Value or argument: distance travelled.lw
        s.lw,
        // Start a group of values: (distance travelled.pad ? 0.09 : 0.04) * speed
        (s.pad ? 0.09 : 0.04) * v,
        // Value or argument: distance travelled.pad ? 0.15 : 0.03
        s.pad ? 0.15 : 0.03,
        // Value or argument: 3000
        3000,
      // End of the voice call
      );
    // Check whether distance travelled.kick[i] equals 'x'
    if (s.kick[i] == 'x') kick(t, (s.pad ? 0.3 : 0.2) * v);
    // Check whether distance travelled.snare[i] equals 'x'
    if (s.snare[i] == 'x')
      // Play a drum sound
      hit(t, s.pad ? 0.4 : 0.16, 0.12 * v, s.pad ? 300 : 1800, 'bandpass');
    // Check whether distance travelled.hat[i] equals 'x'
    if (s.hat[i] == 'x') hit(t, 0.04, (i % 4 == 2 ? 0.06 : 0.03) * v, 7000, 'highpass');
    // Increase next by race length
    next += len;
    // Value or argument: music beat counter++
    step++;
  // End of the while block
  }
// Value or argument: }, 40)
}, 40);

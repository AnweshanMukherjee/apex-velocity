/**
 * @file Game settings: version, riders, bikes, engines and shared race state.
 */

/**
 * Release number shown on the About page.
 */
// Version string of this release
const VERSION = '1.0.0';
// need = total points required to unlock
/**
 * Rider outfits; `need` is the points required to unlock.
 */
// List of rider outfits
// `damage` scales every hit a rider takes: lower means tougher
const RIDERS = [
  // Free starter outfit: blue jacket, red helmet
  { name: 'Rookie', damage: 1, need: 0, jacket: 0x22304a, jeans: 0x2f4a6d, helmet: 0xc1121f },
  // Unlocks at 1000 points: maroon jacket, black helmet
  { name: 'Street Ace', damage: 0.85, need: 1000, jacket: 0x7f1d1d, jeans: 0x222222, helmet: 0x111111 },
  // Unlocks at 3000 points: black jacket, cyan helmet
  { name: 'Night Hawk', damage: 0.7, need: 3000, jacket: 0x111111, jeans: 0x1f2937, helmet: 0x22d3ee },
  // Unlocks at 6000 points: white jacket, gold helmet
  { name: 'Legend', damage: 0.55, need: 6000, jacket: 0xf8fafc, jeans: 0x111111, helmet: 0xd4af37 },
// End of the rider list
];
/**
 * Bikes: `ctl` steering speed, `drift` push in bends and damage taken (lower is steadier), `keep` speed after a crash.
 */
// List of bikes
const BIKES = [
  // Start of the Roadster entry
  {
    // Name shown in the avatar page
    name: 'Roadster',
    // Available from the start
    need: 0,
    // Red paint
    color: 0xc1121f,
    // Steering speed: 10
    ctl: 10,
    // Push in bends and damage taken: full
    drift: 1,
    // Speed kept after a crash: 4 m/s
    keep: 4,
    // Rating text shown to the player
    info: 'Control 2/4, stability 2/4',
  // End of the Roadster entry
  },
  // Start of the Falcon entry
  {
    // Name shown in the avatar page
    name: 'Falcon',
    // Unlocks at 1500 points
    need: 1500,
    // Blue paint
    color: 0x1d4ed8,
    // Steering speed: 13
    ctl: 13,
    // Push in bends and damage taken: slightly reduced
    drift: 0.95,
    // Speed kept after a crash: 5 m/s
    keep: 5,
    // Rating text shown to the player
    info: 'Control 3/4, stability 2/4',
  // End of the Falcon entry
  },
  // Start of the Bastion entry
  {
    // Name shown in the avatar page
    name: 'Bastion',
    // Unlocks at 3500 points
    need: 3500,
    // Green paint
    color: 0x14532d,
    // Steering speed: 11
    ctl: 11,
    // Push in bends and damage taken: lowest (most stable)
    drift: 0.6,
    // Speed kept after a crash: 9 m/s
    keep: 9,
    // Rating text shown to the player
    info: 'Control 2/4, stability 4/4',
  // End of the Bastion entry
  },
  // Start of the Phantom entry
  {
    // Name shown in the avatar page
    name: 'Phantom',
    // Unlocks at 7000 points
    need: 7000,
    // Black paint
    color: 0x111111,
    // Steering speed: 15
    ctl: 15,
    // Push in bends and damage taken: low
    drift: 0.65,
    // Speed kept after a crash: 8 m/s
    keep: 8,
    // Rating text shown to the player
    info: 'Control 4/4, stability 3/4',
  // End of the Phantom entry
  },
// End of the bike list
];
/**
 * Engines: `acc` acceleration in m/s², `top` top speed in m/s.
 */
// List of engines
const ENGINES = [
  // Starter engine
  { name: '125 cc', need: 0, acc: 18, top: 46 },
  // Unlocks at 2000 points
  { name: '250 cc', need: 2000, acc: 21, top: 52 },
  // Unlocks at 4500 points
  { name: '600 cc', need: 4500, acc: 25, top: 58 },
  // Unlocks at 9000 points, the fastest
  { name: '1000 cc', need: 9000, acc: 30, top: 66 },
// End of the engine list
];
// Selected game mode: chrono or podium
let mode = 'chrono',
  // Total racers chosen for Podium Rush
  field = 6,
  // Time allowed for the current race, in seconds
  limit = 1,
  // True while the avatar page is open
  garage = false;
/**
 * Number of rivals in the selected mode.
 * @returns {number}
 */
// Five rivals in Chrono Sprint, otherwise everyone except you
const riders = () => (mode == 'chrono' ? 5 : field - 1);
// Distance chosen by the player, in kilometres
let raceKm = 3;
// Difficulty: rival and police speed multipliers; `gap` spaces out boulders and barricades
const LEVELS = {
  // Amateur settings with the police switched off
  kids: { name: 'Kids', rival: 0.8, police: 0.7, gap: 2, hurt: 0.6, noPolice: true },
  amateur: { name: 'Amateur', rival: 0.8, police: 0.7, gap: 2, hurt: 0.6 },
  pro: { name: 'Pro', rival: 1.08, police: 0.86, gap: 1, hurt: 1 },
  legendary: { name: 'Legendary', rival: 1.22, police: 0.96, gap: 0.55, hurt: 1.4 },
};
// Health points lost by a Rookie on Pro for each kind of harm
const DAMAGE = { rival: 11, barrier: 8, offRoad: 5, helicopter: 7 };
/** Health points actually lost, after rider toughness and level. */
const hurt = (base) => Math.max(1, Math.round(base * RIDERS[save.r].damage * difficulty().hurt));
/** Settings of the chosen level. */
const difficulty = () => LEVELS[save.level] || LEVELS.pro;

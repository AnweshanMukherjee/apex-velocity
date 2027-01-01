/** @file Rivals punch and kick back; how often depends on the level. */
// chance: attacks per second while in reach; wait: pause between them; warn: wind-up time
const AGGRO = {
  kids: null,
  amateur: { chance: 0.5, wait: 4, warn: 0.6, close: 0.3 },
  pro: { chance: 1.4, wait: 2.5, warn: 0.45, close: 0.9 },
  legendary: { chance: 3, wait: 1.4, warn: 0.3, close: 1.8 },
};
// Health points before rider toughness and level are applied
DAMAGE.punch = 6;
DAMAGE.kick = 9;
// Each rival gets an arm and a leg that only show while swinging
const fighters = rivals.map((r) => {
  const arm = P(r.m, BOX, 0xd9a47a, 1.3, 0.18, 0.18, 0, 1.5, -0.1);
  const leg = P(r.m, BOX, 0x1c2230, 1.3, 0.22, 0.22, 0, 0.75, 0.2);
  arm.visible = leg.visible = false;
  return { r, arm, leg, wait: 3, windup: 0, swing: 0, kick: false, hp: 3 };
});
let lastBlow = performance.now();
const drawRivals = ren.render.bind(ren);
ren.render = (sc, c) => {
  const now = performance.now(), dt = Math.min(0.05, (now - lastBlow) / 1000);
  lastBlow = now;
  const style = AGGRO[save.level || 'pro'];
  for (const f of fighters) {
    const r = f.r, ahead = r.s - s, gap = r.x - x;
    if (state !== 'ride') {
      f.wait = 3;
      f.windup = f.swing = 0;
    } else {
      f.wait -= dt;
      f.swing -= dt;
      const alive = style && r.down <= 0;
      // Aggressive rivals edge towards the player when nearby
      if (alive && Math.abs(ahead) < 8) r.x += Math.sign(x + Math.sign(gap || 1) * 1.8 - r.x) * style.close * dt;
      // Only rivals alongside or just ahead may attack, so nothing hits from out of sight
      const inReach = alive && ahead > -0.8 && ahead < 2.8 && Math.abs(gap) < 2.7;
      // Being hit cancels the rival's wind-up
      if (r.hp < f.hp || !alive) f.windup = 0;
      f.hp = r.hp;
      const side = Math.sign(-gap) || 1;
      if (f.windup > 0) {
        f.windup -= dt;
        if (f.windup <= 0) {
          f.swing = 0.25;
          if (inReach) {
            hp -= hurt(f.kick ? DAMAGE.kick : DAMAGE.punch);
            // The blow shoves the player away
            x += side * (f.kick ? 1.4 : 0.6);
            shake = 0.35;
            tone(f.kick ? 90 : 120, 0.18, 0.2);
          }
        }
      } else if (inReach && f.wait <= 0 && Math.random() < style.chance * dt) {
        f.kick = Math.random() < 0.4;
        f.windup = style.warn;
        f.wait = style.wait;
      }
      // A half-raised limb warns the player; a full one is the strike
      const limbNow = f.kick ? f.leg : f.arm, reach = f.swing > 0 ? 1 : f.windup > 0 ? 0.45 : 0;
      f.arm.visible = f.leg.visible = false;
      limbNow.visible = reach > 0;
      limbNow.scale.x = 1.5 * reach;
      limbNow.position.x = side * 0.8 * reach;
    }
    if (state !== 'ride') f.arm.visible = f.leg.visible = false;
  }
  drawRivals(sc, c);
};

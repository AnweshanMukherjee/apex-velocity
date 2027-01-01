/**
 * @file Punches, kicks and flinches acted out by the riders' own arms and legs.
 * Only the animation lives here: timing of hits and damage stays in game.js and rivals.js.
 */
(() => {
  /* The old floating limbs stay for the game logic but are never drawn. */
  arm.layers.disable(0);
  leg.layers.disable(0);

  /** Smooth 0..1 ramp between two moments. */
  const ramp = (t, from, to) => {
    const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return u * u * (3 - 2 * u);
  };
  /** Wind-up, strike and recovery, in seconds. */
  const SHAPE = {
    punch: { load: 0.06, hit: 0.13, hold: 0.22, end: 0.42 },
    kick: { load: 0.1, hit: 0.19, hold: 0.32, end: 0.62 },
  };
  /** How far the limb is cocked (w) and how far it is thrust out (e). */
  const phases = (kind, t) => {
    const p = SHAPE[kind];
    const e = ramp(t, p.load * 0.8, p.hit) * (1 - ramp(t, p.hold, p.end));
    return { w: ramp(t, 0, p.load) * (1 - ramp(t, p.load, p.hit)), e };
  };

  const moves = new Map(), blows = new Map();
  let lastSwing = 0, lastBat = 0, before = performance.now();
  const health = rivals.map((r) => r.hp);

  const draw = ren.render.bind(ren);
  ren.render = (sc, c) => {
    const now = performance.now(), dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    const live = state === 'ride' || state === 'slow';
    me.userData.armed = true;

    /* A fresh press by the player. */
    if (state === 'ride' && swing > lastSwing + 0.05) {
      const near = rivals.filter((r) => Math.abs(r.s - s) < 5).sort((a, b) => Math.hypot(a.s - s, a.x - x) - Math.hypot(b.s - s, b.x - x))[0];
      const kind = leg.visible ? 'kick' : 'punch';
      moves.set(me, { kind, k: near ? Math.sign(near.x - x) || 1 : 1, t: 0, bat: kind === 'punch' && (bat > 0 || lastBat > 0) });
    }
    lastSwing = swing;
    lastBat = bat;

    /* Rivals: cock the limb while warning, then strike when the blow lands. */
    fighters.forEach((f, i) => {
      const model = f.r.m, kind = f.kick ? 'kick' : 'punch', move = moves.get(model);
      if (f.swing > (f.seen || 0) + 0.05) moves.set(model, { kind, k: f.side || 1, t: SHAPE[kind].load });
      else if (f.windup > 0) moves.set(model, { kind, k: f.side || 1, t: 0, wind: ramp(1 - f.windup / (f.warn || 0.5), 0, 0.8) });
      else if (move && move.wind !== undefined) moves.delete(model);
      f.seen = f.swing;
      if (state === 'ride' && f.r.hp < health[i]) blows.set(model, { dir: Math.sign(f.r.x - x) || 1, t: -0.1 });
      health[i] = f.r.hp;
    });

    for (const model of [me, ...rivals.map((r) => r.m)]) {
      const move = moves.get(model), blow = blows.get(model);
      let strike = null, flinch = null;
      if (move && live) {
        if (move.wind === undefined) move.t += dt;
        strike = move.wind === undefined ? { ...move, ...phases(move.kind, move.t) } : { ...move, w: move.wind, e: 0 };
        if (move.t >= SHAPE[move.kind].end) moves.delete(model);
      } else moves.delete(model);
      if (blow && live) {
        blow.t += dt;
        flinch = { dir: blow.dir, f: ramp(blow.t, 0, 0.07) * (1 - ramp(blow.t, 0.15, 0.55)) };
        if (blow.t > 0.55) blows.delete(model);
      } else blows.delete(model);
      model.userData.strike = strike;
      model.userData.flinch = flinch;
    }
    draw(sc, c);
  };

  /** Shows a friend's punch or kick, sent over the network. */
  window.act = (model, kind, k) => moves.set(model, { kind, k, t: 0 });
  /** Used by net.js when a blow lands on a rider over the network. */
  window.flinch = (model, dir) => blows.set(model, { dir, t: 0 });
  /** Called by rivals.js when one of their blows reaches the player. */
  window.takeBlow = (dir) => blows.set(me, { dir, t: 0 });
})();

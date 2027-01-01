/**
 * @file Race sound, all synthesised: your engine and gears, wind and road,
 * nearby traffic and riders, horns, punches, kicks, crashes and the helicopter.
 * Music plays only on the menus.
 */
(() => {
  /** Top of each gear as a share of the engine's top speed. */
  const GEARS = [0.16, 0.3, 0.46, 0.62, 0.8, 1.02];
  let kit = null, gear = 0, shiftUntil = 0, load = 0, lastV = 0, lastSwing = 0, lastTime = 0, hornAt = 0;

  /* ------------------------------------------------------------ raw material */

  /** One second or so of sound, filled by fn(time) and reused as a loop. */
  function sample(seconds, fn) {
    const buffer = ac.createBuffer(1, Math.round(ac.sampleRate * seconds), ac.sampleRate), data = buffer.getChannelData(0);
    let peak = 0.001;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs((data[i] = fn(i / ac.sampleRate))));
    for (let i = 0; i < data.length; i++) data[i] /= peak;
    return buffer;
  }

  /**
   * Exhaust note: a train of pressure pulses, each ringing in the pipe.
   * `rate` is pulses per second, `ring` the pipe pitch, `uneven` the lope.
   */
  function exhaust(rate, ring, decay, uneven) {
    const count = Math.round(rate), period = 1 / count;
    const strength = Array.from({ length: count }, (_, i) => 1 - uneven * (i % 2 ? 1 : 0) - Math.random() * 0.18);
    return sample(1, (t) => {
      const i = Math.floor(t / period) % count, since = t % period;
      const body = Math.sin(since * ring * 6.283) + 0.5 * Math.sin(since * ring * 2.4 * 6.283);
      return strength[i] * Math.exp(-since * decay) * (body + (Math.random() - 0.5) * 0.7);
    });
  }

  /** A looping source feeding a filter, a volume control and a left-right position. */
  function voice(buffer, type = 'lowpass', frequency = 2000, q = 0.7) {
    const source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
    const pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(pan);
    pan.connect(kit.bus);
    source.start(0, Math.random() * buffer.duration);
    return { source, filter, gain, pan };
  }

  /** Move a setting smoothly towards a value, without clicks. */
  const glide = (param, value, time = 0.05) => param.setTargetAtTime(value, ac.currentTime, time);
  const place = (v, side) => v.pan.pan && glide(v.pan.pan, Math.max(-1, Math.min(1, side)));

  function build() {
    const out = ac.createDynamicsCompressor(), bus = ac.createGain();
    /* The compressor lets everything be loud without crackling. */
    out.threshold.value = -16;
    out.knee.value = 10;
    out.ratio.value = 5;
    out.attack.value = 0.004;
    out.release.value = 0.18;
    bus.gain.value = 0;
    bus.connect(out);
    /* A little headroom, so the loudest crashes do not clip. */
    const trim = ac.createGain();
    trim.gain.value = 0.82;
    out.connect(trim);
    trim.connect(ac.destination);
    kit = { bus, out };
    const noise = sample(2, () => Math.random() * 2 - 1);
    kit.noise = noise;
    kit.thumper = exhaust(30, 95, 85, 0.22);
    kit.four = exhaust(110, 240, 260, 0.08);
    kit.twin = exhaust(55, 150, 140, 0.3);
    kit.diesel = exhaust(34, 60, 70, 0.35);
    kit.putter = exhaust(42, 210, 150, 0.4);
    kit.own = { classic: voice(kit.thumper), sport: voice(kit.four), growl: voice(kit.twin, 'lowpass', 600) };
    kit.intake = voice(noise, 'bandpass', 900, 1.2);
    kit.wind = voice(noise, 'bandpass', 500, 0.5);
    kit.road = voice(noise, 'lowpass', 160);
    kit.gravel = voice(sample(1.5, () => (Math.random() < 0.012 ? Math.random() * 2 - 1 : (Math.random() - 0.5) * 0.15)), 'bandpass', 1800, 0.6);
    kit.squeal = voice(sample(1, (t) => Math.sin(t * 2350 * 6.283 + Math.sin(t * 31 * 6.283) * 5) + (Math.random() - 0.5) * 0.4), 'bandpass', 2350, 5);
    /* Rotor thump: noise chopped eleven times a second. */
    kit.rotor = voice(sample(2, (t) => (Math.random() - 0.5) * Math.pow(0.5 + 0.5 * Math.cos(t * 11 * 6.283), 6) * 2 + Math.sin(t * 58 * 6.283) * 0.18), 'lowpass', 520);
    kit.near = [0, 1, 2, 3].map(() => voice(kit.twin, 'lowpass', 900));
  }

  /* ------------------------------------------------------------- one-off hits */

  /** A short burst of filtered noise. */
  function burst(length, type, frequency, loud, to = frequency, delay = 0) {
    const t = ac.currentTime + delay, source = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
    source.buffer = kit.noise;
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(loud, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(kit.bus);
    source.start(t, Math.random());
    source.stop(t + length);
  }

  /** A falling note: the weight of a blow, or a ringing panel. */
  function thud(from, to, length, loud, type = 'sine', delay = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), gain = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(loud, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(gain);
    gain.connect(kit.bus);
    o.start(t);
    o.stop(t + length);
  }

  const punch = () => {
    thud(190, 55, 0.14, 1);
    burst(0.09, 'bandpass', 1400, 1.1, 500);
  };
  const kick = () => {
    thud(130, 40, 0.24, 1.2);
    burst(0.16, 'lowpass', 900, 1.1, 200);
    burst(0.06, 'highpass', 2500, 0.4, 2500, 0.02);
  };
  /** Bike against bike: a dull knock and scraping metal. */
  const bump = () => {
    thud(110, 45, 0.2, 0.9);
    for (const f of [640, 1170, 1830]) thud(f, f * 0.93, 0.25, 0.14, 'triangle');
    burst(0.3, 'bandpass', 3200, 0.5, 1500);
  };
  /** Crash: heavy impact, tearing metal, then glass and plastic coming down. */
  const crash = (force) => {
    const loud = Math.max(0.5, Math.min(1.3, force / 35));
    thud(110, 28, 0.55, 1.4 * loud);
    burst(0.5, 'lowpass', 2600, 1.3 * loud, 150);
    for (const f of [310, 523, 877, 1490]) thud(f, f * 0.8, 0.5, 0.18 * loud, 'square');
    for (let i = 0; i < 9; i++) burst(0.06, 'highpass', 3500 + Math.random() * 3500, 0.35 * loud, 4000, 0.08 + Math.random() * 0.55);
  };
  /** Two-note horn of a lorry, auto or car. */
  const horn = (kind, loud, side) => {
    const notes = [[185, 233], [620, 622], [415, 523]][kind], t = ac.currentTime;
    const gain = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (pan.pan) pan.pan.value = side;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(loud, t + 0.03);
    gain.gain.setValueAtTime(loud, t + (kind === 1 ? 0.16 : 0.5));
    gain.gain.linearRampToValueAtTime(0.0001, t + (kind === 1 ? 0.22 : 0.62));
    gain.connect(pan);
    pan.connect(kit.bus);
    for (const f of notes) {
      const o = ac.createOscillator();
      o.type = 'square';
      o.frequency.value = f;
      o.connect(gain);
      o.start(t);
      o.stop(t + 0.65);
    }
  };

  /* The game announces hits as low beeps; give each one its real sound instead. */
  const beep = tone;
  tone = (f, d, g) => {
    if (!kit || save.mute || state === 'menu') return beep(f, d, g);
    if (f === 110) return leg.visible ? kick() : punch();
    if (f === 90) return kick();
    if (f === 120) return punch();
    if (f === 80) return bump();
    if (f === 70) return crash(30);
    return beep(f, d, g);
  };
  const shatter = fracture;
  fracture = (px, pz, speed) => {
    if (kit && !save.mute) crash(speed / (1 + Math.hypot(px - x, pz) / 12));
    return shatter(px, pz, speed);
  };

  /* ------------------------------------------------------------- every moment */

  /** Traffic, rival riders and police within earshot, nearest first. */
  function neighbours() {
    const found = [];
    cars.forEach((c, i) => found.push({ kind: ['diesel', 'putter', 'four'][i % 3], type: i % 3, o: c, rate: [0.8, 1, 0.55][i % 3], size: [1.2, 0.7, 0.7][i % 3] }));
    rivals.forEach((r, i) => r.down <= 0 && found.push({ kind: i % 2 ? 'twin' : 'thumper', o: r, rate: 1 + r.v / 45 + i * 0.04, size: 0.8 }));
    if (s > 500) found.push({ kind: 'twin', o: police, rate: 1.2 + (police.v || 0) / 50, size: 0.9 });
    for (const n of found) {
      n.ahead = n.o.s - s;
      n.gap = (n.o.x || 0) - x;
      n.distance = Math.hypot(n.ahead, n.gap);
    }
    return found.filter((n) => n.distance < 45).sort((a, b) => a.distance - b.distance);
  }

  function silence() {
    if (kit) glide(kit.bus.gain, 0, 0.08);
  }

  function update() {
    if (!ac) return;
    const racing = state !== 'menu';
    if (musicBus) musicBus.gain.value = racing ? 0 : 1;
    /* The old single-tone engine is replaced by this one. */
    if (vol && !vol.replaced) {
      vol.disconnect();
      vol.replaced = true;
    }
    if (!kit) build();
    const now = performance.now(), dt = Math.max(0.01, Math.min(0.2, (now - lastTime) / 1000));
    lastTime = now;
    if (!racing || state === 'pause' || save.mute || document.hidden) return silence();
    glide(kit.bus.gain, 1, 0.08);

    /* Gearbox and revs. */
    const waiting = state === 'count', speed = waiting ? 0 : v, top = ENGINES[save.e].top;
    const share = Math.min(1, speed / top), classic = save.b % 2 === 0;
    const stick = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean);
    const gas = keys.ArrowUp || (stick && Math.max(stick.buttons[7]?.value || 0, stick.buttons[0]?.value || 0)) || 0;
    const change = (speed - lastV) / dt;
    lastV = speed;
    load += ((waiting ? gas : change > -3 && speed > 2 ? 1 : 0) - load) * Math.min(1, dt * 6);
    let next = GEARS.findIndex((edge) => share < edge);
    if (next < 0) next = GEARS.length - 1;
    if (next > gear) shiftUntil = now + 110;
    else if (next < gear) burst(0.1, 'lowpass', 500, 0.5, 200);
    gear = next;
    const low = gear ? GEARS[gear - 1] : 0, within = Math.min(1, (share - low) / (GEARS[gear] - low));
    const revs = waiting ? 0.2 + gas * 0.65 + Math.sin(now / 45) * 0.02 : gear ? 0.52 + within * 0.48 : 0.18 + within * 0.82;
    const pull = now < shiftUntil ? 0.25 : 0.55 + load * 0.45;
    const pitch = 1 + (save.e - 1) * 0.04;
    const main = classic ? kit.own.classic : kit.own.sport;
    glide((classic ? kit.own.sport : kit.own.classic).gain.gain, 0);
    glide(main.source.playbackRate, (classic ? 0.55 + revs * 2.1 : 0.35 + revs * 1.5) * pitch, 0.04);
    glide(main.filter.frequency, 500 + revs * (classic ? 2200 : 4200) + load * 1600);
    glide(main.gain.gain, pull * (0.5 + revs * 0.35), 0.03);
    glide(kit.own.growl.source.playbackRate, (0.5 + revs * 1.3) * pitch, 0.04);
    glide(kit.own.growl.filter.frequency, 250 + revs * 700);
    glide(kit.own.growl.gain.gain, pull * 0.45, 0.03);
    glide(kit.intake.filter.frequency, 600 + revs * 2400);
    glide(kit.intake.gain.gain, load * revs * 0.16);

    /* Air, tyres, gravel and brakes. */
    glide(kit.wind.filter.frequency, 300 + share * 1300);
    glide(kit.wind.gain.gain, share * share * 0.55);
    glide(kit.road.gain.gain, share * 0.5);
    glide(kit.gravel.gain.gain, Math.abs(x) > ROAD_EDGE ? Math.min(0.9, speed / 20) : 0);
    glide(kit.squeal.gain.gain, change < -12 && speed > 14 ? 0.12 : 0, 0.04);

    /* Blows thrown: a swish through the air, hit or miss. */
    if (swing > lastSwing) burst(0.16, 'bandpass', 500, 0.35, 1900);
    lastSwing = swing;

    /* Everyone close by, panned to their side and shifted in pitch as they pass. */
    const close = neighbours();
    kit.near.forEach((voiceSlot, i) => {
      const n = close[i];
      if (!n) return glide(voiceSlot.gain.gain, 0);
      if (voiceSlot.kind !== n.kind) {
        voiceSlot.source.stop();
        voiceSlot.pan.disconnect();
        kit.near[i] = voiceSlot = voice(kit[n.kind], 'lowpass', 900);
        voiceSlot.kind = n.kind;
      }
      const closing = (n.ahead > 0 ? 1 : -1) * (speed - (n.o.v || 0));
      const doppler = 1 + Math.max(-0.12, Math.min(0.12, closing / 340));
      glide(voiceSlot.source.playbackRate, n.rate * doppler, 0.06);
      glide(voiceSlot.filter.frequency, Math.max(350, 2800 - n.distance * 60));
      glide(voiceSlot.gain.gain, n.size * Math.min(1, 4.5 / (2 + n.distance)), 0.08);
      place(voiceSlot, n.gap / 6);
    });
    /* Traffic honks now and then as you close in on it. */
    const blocker = close.find((n) => n.type !== undefined && n.ahead > 3 && n.ahead < 18 && Math.abs(n.gap) < 2.5);
    if (blocker && state === 'ride' && now > hornAt) {
      horn(blocker.type, 0.16, Math.max(-1, Math.min(1, blocker.gap / 4)));
      hornAt = now + 3500 + Math.random() * 4000;
    }

    const overhead = heli.visible;
    glide(kit.rotor.gain.gain, overhead ? Math.max(0.3, 1 - Math.hypot(spot.position.x - x, spot.position.z) / 25) : 0, 0.3);
    if (overhead) place(kit.rotor, (spot.position.x - x) / 10);
  }

  setInterval(update, 40);
  document.addEventListener('visibilitychange', () => document.hidden && silence());
})();

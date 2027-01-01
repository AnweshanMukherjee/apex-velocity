/**
 * @file Online races for up to four friends, joined by a room code.
 *
 * The phones talk to each other directly (WebRTC) when their network allows it; the free PeerJS
 * service introduces them. When it does not, messages travel through a free public MQTT server.
 * The player who creates the room is the host: it relays everyone's position and runs the
 * computer riders. Each player still runs their own physics, health, police and pick-ups.
 * Traffic, barricades and boulders come from a shared random seed so everyone sees the same road.
 */
(() => {
  const PREFIX = 'apexvelocity1-', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MAX = 4;
  const GRID = [-1.5, 1.5, -4.5, 4.5], RATE = 66;

  /* ------------------------------------------------------------- the lobby */

  document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="css/multiplayer.css">');
  $('go2').insertAdjacentHTML('afterend', '<button id="mpbtn">Play with friends</button>');
  $('home').insertAdjacentHTML('afterend', `<div class="panel" id="mp" hidden>
    <h3>Play with friends</h3>
    <p><input id="mpname" maxlength="12" placeholder="Your name" autocomplete="off"></p>
    <div id="mpjoin">
      <div class="row"><button id="mpcreate">Create a room</button></div>
      <p>or join one</p>
      <div class="row"><input id="mpcode" maxlength="5" placeholder="CODE" autocomplete="off"><button id="mpenter">Join</button></div>
      <div class="row"><button id="mptest">Test connection</button></div>
    </div>
    <div id="mproom" hidden>
      <p>Room code</p><p class="code" id="mpshow"></p>
      <ol id="mplist"></ol>
      <p id="mpwait"></p>
      <div class="row"><button id="mpsetup">Choose race</button><button id="mpcopy">Copy code</button><button id="mpleave">Leave room</button></div>
    </div>
    <p id="mpmsg"></p>
    <div class="row"><button id="mpback">Home</button></div>
  </div>`);

  let peer = null, hostLink = null, hosting = false, myId = 0, room = '', ownLevel = null, timer = 0;
  let players = [], links = new Map(), race = null, relays = [], session = 0;
  const BROKERS = window.APEX_RELAY || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const ROOT = 'apexvelocity1/';
  const inRoom = () => !!room;
  /** True when anyone is connected through a message server rather than directly. */
  const relayed = () => (hosting ? [...links.values()].some((l) => l.relayed) : !!(hostLink && hostLink.relayed));
  const note = (text) => ($('mpmsg').textContent = text);
  const clean = (name) => String(name || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 12) || 'Rider';
  const num = (n, low, high) => (Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : 0);
  const look = () => ({ r: save.r, b: save.b });
  const myName = () => {
    save.name = clean($('mpname').value);
    keep();
    return save.name;
  };
  $('mpname').value = save.name || '';

  function paint() {
    $('mpjoin').hidden = inRoom();
    $('mproom').hidden = !inRoom();
    $('mpname').disabled = inRoom();
    $('mpshow').textContent = room;
    $('mplist').replaceChildren(...players.map((p) => Object.assign(document.createElement('li'), { textContent: p.name + (p.id === 0 ? ' (host)' : ''), className: p.id === myId ? 'me' : '' })));
    $('mpsetup').hidden = !hosting;
    $('mpwait').textContent = (!hosting ? 'Waiting for the host to start the race.' : players.length < 2 ? 'Share the code with up to three friends.' : players.length + ' riders ready.') + (relayed() ? ' Using the backup server.' : '');
  }

  /* ------------------------------------------------------- the keyboard */

  /**
   * Phones often refuse to open their own keyboard over a full-screen game,
   * so touch screens type the name and room code on this one instead.
   */
  const pad = Object.assign(document.createElement('div'), { id: 'keys', hidden: true });
  const shown = document.createElement('output');
  let field = null;
  const closeKeys = () => {
    pad.hidden = true;
    if (field) field.classList.remove('typing');
    field = null;
  };
  function type(key) {
    if (!field) return;
    if (key === 'Done') {
      /* The keyboard covers the Join button, so finishing a full code joins straight away. */
      const ready = field.id === 'mpcode' && field.value.length === 5;
      closeKeys();
      return ready ? join() : undefined;
    }
    if (key === 'Delete') field.value = field.value.slice(0, -1);
    else if (field.value.length < field.maxLength) field.value += key === 'Space' ? ' ' : key;
    /* Names start with a capital and continue in small letters. */
    if (field.id === 'mpname') field.value = field.value.toLowerCase().replace(/(^| )\S/g, (c) => c.toUpperCase());
    shown.textContent = field.value || field.placeholder;
  }
  pad.append(shown);
  for (const line of ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']) {
    const row = document.createElement('div'), list = [...line];
    if (line[0] === 'Z') list.push('Space', 'Delete', 'Done');
    row.append(...list.map((key) => Object.assign(document.createElement('button'), { textContent: key, className: key.length > 1 ? 'wide' : '', onclick: () => type(key) })));
    pad.append(row);
  }
  document.body.append(pad);
  if (matchMedia('(pointer: coarse)').matches) {
    for (const input of [$('mpname'), $('mpcode')]) {
      input.readOnly = true;
      input.inputMode = 'none';
      input.addEventListener('click', () => {
        if (input.disabled) return;
        closeKeys();
        field = input;
        field.classList.add('typing');
        shown.textContent = field.value || field.placeholder;
        pad.hidden = false;
      });
      /* A keyboard plugged into a tablet still works. */
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace') type('Delete');
        else if (/^[a-z0-9 ]$/i.test(e.key)) type(e.key === ' ' ? 'Space' : e.key.toUpperCase());
      });
    }
    /* Tapping anywhere else puts the keyboard away. */
    addEventListener('pointerdown', (e) => field && !pad.contains(e.target) && e.target !== field && closeKeys(), true);
  }

  /** The library is only downloaded when someone opens the lobby. */
  function library() {
    if (window.Peer) return Promise.resolve();
    return new Promise((ok, fail) => {
      const script = Object.assign(document.createElement('script'), { src: 'js/vendor/peerjs.min.js', onload: ok, onerror: fail });
      document.body.append(script);
    });
  }

  function leave(message = '') {
    clearTimeout(timer);
    const old = peer, wires = [hostLink, ...links.values()], servers = relays;
    session++;
    peer = hostLink = null;
    hosting = false;
    room = '';
    players = [];
    links = new Map();
    relays = [];
    endRace();
    /* Say goodbye on the backup route before closing it. */
    for (const wire of wires) if (wire && wire.relayed) wire.close();
    servers.forEach((server) => server.close());
    if (old) old.destroy();
    if (ownLevel !== null) {
      save.level = ownLevel;
      ownLevel = null;
      keep();
    }
    paint();
    note(message);
  }

  /* ------------------------------------------------------- finding what is wrong */

  /** Can the introduction service be reached at all? */
  function testService() {
    return new Promise((done) => {
      const started = performance.now(), probe = new Peer(window.APEX_PEER || {});
      const finish = (text) => {
        clearTimeout(limit_);
        probe.destroy();
        done(text);
      };
      const limit_ = setTimeout(() => finish('no answer in 20 s'), 20000);
      probe.on('open', () => finish('OK (' + ((performance.now() - started) / 1000).toFixed(1) + ' s)'));
      probe.on('error', (error) => finish('failed (' + error.type + ')'));
    });
  }

  /** Which routes to another phone does this network allow? */
  async function testRoutes() {
    /* Ask the library which STUN and relay servers it would really use. */
    const sample = new Peer(window.APEX_PEER || {}), config = sample.options.config;
    sample.destroy();
    const found = new Set();
    try {
      const probe = new RTCPeerConnection(config);
      probe.createDataChannel('test');
      await new Promise((done) => {
        setTimeout(done, 8000);
        probe.onicecandidate = (e) => {
          if (!e.candidate) return done();
          const type = / typ (\w+)/.exec(e.candidate.candidate);
          if (type) found.add(type[1]);
        };
        probe.createOffer().then((offer) => probe.setLocalDescription(offer));
      });
      probe.close();
    } catch (e) {
      return 'This browser blocks peer-to-peer connections.';
    }
    return `Direct route: ${found.has('srflx') ? 'yes' : 'no'}. Backup relay: ${found.has('relay') ? 'yes' : 'no'}.`;
  }

  /** Is any of the backup message servers reachable? */
  function testRelay() {
    return new Promise((done) => {
      const probes = [], finish = (ok) => {
        probes.forEach((p) => p.close());
        done(ok);
      };
      BROKERS.forEach((url) => probes.push(mqttClient(url, { topic: ROOT + 'test', up: () => finish(true), message: () => {} })));
      setTimeout(() => finish(false), 8000);
    });
  }

  /* ------------------------------------------------------- the backup route */

  /** Looks like a direct link, but carries messages through a message server. */
  function wire(post) {
    const heard = { data: null, close: null };
    let last = performance.now();
    const link = {
      open: true,
      relayed: true,
      on: (event, fn) => (heard[event] = fn),
      send: (m) => link.open && post({ m }),
      receive(packet) {
        if (!link.open) return;
        last = performance.now();
        if (packet.bye) end();
        else if (packet.m && heard.data) heard.data(packet.m);
      },
      close() {
        if (!link.open) return;
        post({ bye: 1 });
        end();
      },
      /** Stop quietly, without telling the other side. */
      forget() {
        link.open = false;
        clearInterval(beat);
      },
    };
    const end = () => {
      link.forget();
      if (heard.close) heard.close();
    };
    const beat = setInterval(() => (performance.now() - last > 25000 ? end() : post({ ping: 1 })), 2000);
    return link;
  }

  const parse = (text) => {
    try {
      return JSON.parse(text) || {};
    } catch (e) {
      return {};
    }
  };

  async function report() {
    note('Testing, about 20 seconds…');
    try {
      await library();
    } catch (e) {
      return note('Could not load the multiplayer files.');
    }
    const [service, routes, servers] = await Promise.all([testService(), testRoutes(), testRelay()]);
    if (!inRoom()) note(`Connection service: ${service}. ${routes} Backup server: ${servers ? 'yes' : 'no'}.`);
  }

  /** Sign in to the introduction service; returns null if that cannot even start. */
  async function open(id, mine, failed) {
    try {
      await library();
    } catch (e) {
      return null;
    }
    if (mine !== session) return null;
    const made = new Peer(id, window.APEX_PEER || {});
    peer = made;
    made.on('error', (error) => peer === made && failed(error));
    /* Losing the introduction service does not break races already connected. */
    made.on('disconnected', () => peer === made && !made.destroyed && made.reconnect());
    return made;
  }

  /** Forget any earlier attempt and start a new one. */
  function fresh() {
    leave();
    note('Connecting…');
    return session;
  }

  /** Host: the room is ready as soon as either route answers. */
  function ready(code) {
    if (room) return;
    clearTimeout(timer);
    hosting = true;
    room = code;
    myId = 0;
    players = [{ id: 0, name: myName(), ...look() }];
    note('');
    paint();
  }

  function listenRelay(code, mine) {
    const guests = new Map();
    for (const url of BROKERS) {
      const server = mqttClient(url, {
        topic: `${ROOT}${code}/host`,
        up: () => mine === session && ready(code),
        message(text) {
          const packet = parse(text), from = String(packet.f);
          if (mine !== session || !/^[a-z0-9]{6,12}$/.test(from)) return;
          let link = guests.get(from);
          if (!link && packet.m && packet.m.t === 'hello') {
            link = wire((p) => server.publish(`${ROOT}${code}/${from}`, JSON.stringify(p)));
            guests.set(from, link);
            admit(link);
          }
          if (link) link.receive(packet);
        },
      });
      relays.push(server);
    }
  }

  async function create() {
    const mine = fresh();
    const code = Array.from({ length: 5 }, () => LETTERS[(Math.random() * LETTERS.length) | 0]).join('');
    timer = setTimeout(() => mine === session && !room && leave('Could not create a room. Tap Test connection.'), 30000);
    listenRelay(code, mine);
    const made = await open(PREFIX + code, mine, (error) => error.type === 'unavailable-id' && create());
    if (!made) return;
    made.on('open', () => peer === made && ready(code));
    made.on('connection', admit);
  }

  /* Host: someone knocks. */
  function admit(link) {
    let id = -1;
    link.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hello' && id < 0) {
        const why = ['count', 'ride', 'slow'].includes(state) ? 'That room is in a race. Try again when it ends.' : players.length >= MAX ? 'That room is full.' : '';
        if (why) {
          link.send({ t: 'no', why });
          return setTimeout(() => link.close(), 500);
        }
        id = [1, 2, 3].find((n) => !links.has(n));
        links.set(id, link);
        players.push({ id, name: clean(m.name), r: num(m.r, 0, RIDERS.length - 1) | 0, b: num(m.b, 0, BIKES.length - 1) | 0 });
        link.send({ t: 'welcome', id });
        roster();
      } else if (id > 0 && links.get(id) === link) receive({ ...m, id });
    });
    const gone = () => {
      if (id < 0 || links.get(id) !== link) return;
      links.delete(id);
      players = players.filter((p) => p.id !== id);
      drop(id);
      relay({ t: 'gone', id });
      roster();
    };
    link.on('close', gone);
    link.on('error', gone);
  }

  function roster() {
    relay({ t: 'room', players });
    paint();
  }

  async function join() {
    const code = $('mpcode').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 5) return note('Type the 5-letter room code.');
    const name = myName(), mine = fresh(), hello = { t: 'hello', name, ...look() };
    let backup = false;

    /* Whatever the host says, over either route. */
    const heard = (m) => {
      if (mine !== session || !m || typeof m !== 'object') return;
      if (m.t === 'no') return leave(String(m.why).slice(0, 80));
      if (m.t === 'welcome' && !room) {
        clearTimeout(timer);
        myId = m.id;
        room = code;
        note('');
        paint();
      } else receive(m);
    };
    const hostGone = () => mine === session && leave('The host left the room.');
    const useBackup = () => {
      if (backup || room || mine !== session) return;
      backup = true;
      clearTimeout(timer);
      const direct = peer;
      peer = hostLink = null;
      if (direct) direct.destroy();
      joinRelay(code, hello, mine, heard, hostGone);
    };

    /* Try the direct route first; many networks do not allow it. */
    timer = setTimeout(useBackup, 9000);
    const made = await open(undefined, mine, () => !room && useBackup());
    if (!made) return useBackup();
    made.on('open', () => {
      if (peer !== made || hostLink) return;
      note('Finding the host…');
      const direct = made.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      hostLink = direct;
      direct.on('open', () => hostLink === direct && direct.send(hello));
      direct.on('data', (m) => hostLink === direct && heard(m));
      direct.on('close', () => hostLink === direct && room && hostGone());
    });
  }

  /** Knock on each message server in turn until the host answers. */
  async function joinRelay(code, hello, mine, heard, hostGone) {
    note('Trying the backup server…');
    const me_ = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
    const until = performance.now() + 30000;
    for (let turn = 0; performance.now() < until; turn++) {
      let link = null;
      const server = mqttClient(BROKERS[turn % BROKERS.length], {
        topic: `${ROOT}${code}/${me_}`,
        up: () => mine === session && !room && link.send(hello),
        message: (text) => mine === session && link.receive(parse(text)),
      });
      link = wire((p) => server.publish(`${ROOT}${code}/host`, JSON.stringify({ f: me_, ...p })));
      link.on('data', heard);
      link.on('close', hostGone);
      relays = [server];
      hostLink = link;
      await new Promise((done) => setTimeout(done, 5000));
      if (mine !== session || room) return;
      link.forget();
      server.close();
    }
    leave("Could not reach the host. Check the code and keep the host's game open on screen.");
  }

  const relay = (message, except) => links.forEach((link, id) => id !== except && link.open && link.send(message));
  /** Host sends to everyone; a guest sends to the host. */
  const tell = (message) => (hosting ? relay(message) : hostLink && hostLink.open && hostLink.send(message));

  $('mpbtn').onclick = () => {
    show('mp');
    paint();
  };
  $('mpcreate').onclick = create;
  $('mpenter').onclick = join;
  $('mpleave').onclick = () => leave();
  $('mptest').onclick = report;
  /* A phone drops the service while the host is in another app sharing the code: sign in again. */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect();
  });
  $('mpback').onclick = () => show('home');
  $('mpsetup').onclick = () => show('race');
  $('mpcopy').onclick = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(room).then(() => note('Code copied.'), () => note('Code: ' + room));
  };

  /* ------------------------------------------------------- starting a race */

  const soloGo = $('go').onclick;
  $('go').onclick = (e) => (inRoom() && hosting ? startAll() : inRoom() ? show('mp') : soloGo.call($('go'), e));
  const soloAgain = $('again').onclick;
  $('again').onclick = (e) => {
    if (!inRoom()) return soloAgain.call($('again'), e);
    showHome();
    show('mp');
    paint();
  };

  function startAll() {
    if (players.length < 2) {
      show('mp');
      return note('Wait for at least one friend to join.');
    }
    const settings = { mode, field, level: save.level || 'pro', city, km: raceKm, time: night ? 'night' : sky, weather: fogOn ? 'fog' : rain ? 'rain' : 'dry' };
    const message = { t: 'start', settings, players, seed: (Math.random() * 1e9) | 0 };
    relay(message);
    begin(message);
  }

  /** Repeatable random numbers, so every phone builds the same road. */
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const LANES = [-4, 0, 4];

  function layTrack(seed) {
    const mix = MIX[city], gap = difficulty().gap, track = {};
    for (const kind of ['barricade', 'boulder']) {
      const rand = seeded(seed + kind.length), list = [];
      let at = kind === 'boulder' ? 165 : 120;
      while (at < len + 700) {
        list.push({ s: at, x: LANES[(rand() * 3) | 0], hit: false });
        at += mix[kind] * gap * (list.length < 2 ? 1 : 0.8 + rand() * 0.4);
      }
      track[kind] = list;
    }
    const rand = seeded(seed ^ 0x5eed);
    track.cars = cars.map((car, i) => ({ s: 60 + (i * 450) / cars.length, v: 14 + rand() * 12, off: 0, sent: null }));
    return track;
  }

  function tag(name) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 64 }), q = canvas.getContext('2d');
    q.font = '700 34px system-ui, sans-serif';
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.fillStyle = '#000a';
    const wide = Math.min(252, q.measureText(name).width + 34);
    q.fillRect(128 - wide / 2, 8, wide, 48);
    q.fillStyle = '#fff';
    q.fillText(name, 128, 34, 240);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthWrite: false }));
    sprite.scale.set(1.5, 0.375, 1);
    sprite.position.y = 2.65;
    return sprite;
  }

  function begin({ settings: set, players: list, seed }) {
    endRace();
    showHome();
    if (!hosting) {
      if (ownLevel === null) ownLevel = save.level || 'pro';
      if (LEVELS[set.level]) save.level = set.level;
    }
    setMode(set.mode === 'podium' ? 'podium' : 'chrono');
    field = num(set.field, 4, 10) | 0;
    raceKm = [2, 3, 5, 8, 10].includes(set.km) ? set.km : 3;
    for (const b of $('levels').querySelectorAll('button')) b.className = b.dataset.level === save.level ? 'on' : '';
    pick(MIX[set.city] ? set.city : 'Bengaluru');
    pickTime(['dawn', 'day', 'sunset', 'night'].includes(set.time) ? set.time : 'day');
    pickWeather(['dry', 'rain', 'fog'].includes(set.weather) ? set.weather : 'dry');
    pick(city);
    countdown();

    const others = list.filter((p) => p.id !== myId).slice(0, MAX - 1);
    const me_ = list.findIndex((p) => p.id === myId);
    x = GRID[me_] || 0;
    race = { others: new Map(), ai: [], aiAt: 0, go: 0, sent: false, over: false, last: 0, bots: [], botTimes: [], smooth: [], downUntil: 0, lastSwing: 0, names: new Map(list.map((p) => [p.id, clean(p.name)])), times: new Map() };
    others.forEach((p, slot) => {
      const rival = rivals[slot], R = RIDERS[num(p.r, 0, RIDERS.length - 1) | 0], kind = num(p.b, 0, BIKES.length - 1) | 0;
      rival.human = true;
      const model = bike(BIKES[kind].color, { ...R, kind, lite: true });
      model.add(tag(clean(p.name)));
      scene.add(model);
      scene.remove(rival.m);
      const at = GRID[list.findIndex((q) => q.id === p.id)] || 0;
      race.others.set(p.id, { slot, original: rival.m, got: { s: 0, x: at, v: 0, down: 0 }, s: 0, x: at, at: performance.now(), hp: 3, left: false });
      rival.m = model;
      Object.assign(rival, { s: 0, x: at, v: 0, hp: 3, down: 0 });
    });
    for (let i = others.length; i < rivals.length; i++) {
      if (i >= riders()) continue;
      const a = i - others.length;
      Object.assign(rivals[i], { s: 8 + a * 4, x: a % 2 ? 3 : -3, lane: a % 2 ? 3 : -3 });
    }
    resetObstacles();
    race.track = layTrack(seed);
  }

  /** Give the borrowed rider slots back to the computer. */
  function endRace() {
    if (!race) return;
    for (const o of race.others.values()) {
      const rival = rivals[o.slot];
      scene.remove(rival.m);
      rival.m = o.original;
      rival.human = false;
      scene.add(o.original);
    }
    race = null;
  }

  function drop(id) {
    const o = race && race.others.get(id);
    if (o) o.left = true;
  }

  /* ------------------------------------------------------------- messages */

  function receive(m) {
    if (m.t === 'room' && !hosting && Array.isArray(m.players)) {
      players = m.players.slice(0, MAX).map((p) => ({ ...p, name: clean(p.name) }));
      return paint();
    }
    if (m.t === 'start' && !hosting) {
      players = m.players;
      return begin(m);
    }
    if (m.t === 'gone') return drop(m.id);
    if (!race) return;
    if (m.t === 'p') {
      const o = race.others.get(m.id);
      if (!o) return;
      o.got = { s: num(m.s, -20, 20000), x: num(m.x, -10, 10), v: num(m.v, 0, 120), down: num(m.down, 0, 1) };
      o.at = performance.now();
      if (hosting) relay(m, m.id);
    } else if (m.t === 'ai' && !hosting && Array.isArray(m.list)) {
      race.ai = m.list;
      race.aiAt = performance.now();
      m.list.forEach((r, a) => r[5] && (race.botTimes[a] = Number(r[5])));
    } else if (m.t === 'move') {
      const o = race.others.get(m.id);
      if (o) act(rivals[o.slot].m, m.kind === 'kick' ? 'kick' : 'punch', m.k < 0 ? -1 : 1);
      if (hosting) relay(m, m.id);
    } else if (m.t === 'blow') {
      if (m.to === myId) struck(m);
      else if (hosting) {
        const link = links.get(m.to);
        if (link && link.open) link.send(m);
      }
    } else if (m.t === 'aihit' && hosting) {
      const rival = rivals[race.others.size + (num(m.a, 0, 9) | 0)];
      if (!rival || rival.down > 0) return;
      rival.hp -= num(m.dmg, 0, 3);
      rival.x = Math.max(-10, Math.min(10, rival.x + num(m.push, -2, 2)));
      flinch(rival.m, Math.sign(m.push) || 1);
      if (rival.hp <= 0) rival.down = 4;
    } else if (m.t === 'done') {
      race.times.set(m.id, Number.isFinite(m.time) ? m.time : null);
      if (hosting) relay(m, m.id);
    }
  }

  /** A friend's punch, kick or bat reached me. */
  function struck(m) {
    if (state !== 'ride') return;
    const side = m.side < 0 ? -1 : 1, base = m.kind === 'kick' ? DAMAGE.kick : m.kind === 'bat' ? DAMAGE.kick * 2 : DAMAGE.punch;
    hp -= hurt(base);
    x = Math.max(-10, Math.min(10, x + side * (m.kind === 'punch' ? 0.6 : 1.4)));
    shake = 0.35;
    takeBlow(side);
    tone(m.kind === 'kick' ? 90 : 120, 0.18, 0.2);
    if (m.kind === 'bat') race.downUntil = performance.now() + 1500;
  }

  /* ------------------------------------------------------------- every frame */

  /** Where a remote rider should be now, carried forward from the last message. */
  const ahead = (got, at, now) => got.s + got.v * Math.min(0.6, (now - at) / 1000);

  function place(rival, dt) {
    const d = rival.s - s;
    rival.m.position.set(cx(rival.s) - cx(s) + rival.x, rival.down > 0 ? 0.2 : 0, -d);
    rival.m.rotation.z = rival.down > 0 ? 1.4 : 0;
    rival.m.visible = d < 290 && d > -12;
  }

  function friends(now, dt) {
    for (const [id, o] of race.others) {
      const rival = rivals[o.slot], ease = 1 - Math.exp(-dt * 10);
      /* Did my own punch, kick or bat just land on this friend? */
      const dmg = o.hp - rival.hp;
      if (state === 'ride' && dmg > 0 && swing > 0) {
        const kind = dmg >= 3 ? 'bat' : dmg === 2 ? 'kick' : 'punch', side = Math.sign(rival.x - x) || 1;
        tell({ t: 'blow', to: id, id: myId, kind, side });
        flinch(rival.m, side);
      }
      rival.hp = o.hp = 3;
      const finished = race.times.get(id);
      if (finished !== undefined) {
        rival.s = finished === null ? -1e9 : len + 2000 - finished;
        rival.v = 0;
        rival.down = 0;
        rival.ft = finished || 0;
      } else if (o.left) {
        rival.s = -1e9;
      } else {
        const want = ahead(o.got, o.at, now);
        o.s = Math.abs(want - o.s) > 12 ? want : o.s + o.got.v * dt + (want - o.s - o.got.v * dt) * ease;
        o.x += (o.got.x - o.x) * ease;
        rival.s = o.s;
        rival.x = o.x;
        rival.v = o.got.v;
        rival.down = o.got.down;
      }
      place(rival, dt);
    }
  }

  function computerRiders(now, dt) {
    const first = race.others.size, count = riders() - first;
    for (let a = 0; a < count; a++) {
      const rival = rivals[first + a];
      if (hosting) continue;
      const data = race.ai[a], fresh = data && now - race.aiAt < 2000;
      /* If the host goes quiet, this phone carries the computer riders on by itself. */
      if (!fresh) continue;
      const dmg = (rival.seenHp ?? 3) - rival.hp;
      if (state === 'ride' && dmg > 0 && swing > 0) {
        tell({ t: 'aihit', id: myId, a, dmg, push: (Math.sign(rival.x - x) || 1) * (dmg === 2 ? 1.8 : 0.6) });
        rival.hold = now + 350;
      }
      const [at, side, speed, health, down] = data.map(Number);
      const want = ahead({ s: at, v: speed }, race.aiAt, now);
      const soft = 1 - Math.exp(-dt * 10), last = race.smooth[a] || (race.smooth[a] = { s: want, x: side });
      last.s = Math.abs(want - last.s) > 12 ? want : last.s + speed * dt + (want - last.s - speed * dt) * soft;
      last.x += (side - last.x) * soft;
      rival.s = last.s;
      rival.x = last.x;
      rival.v = speed;
      if (!(now < rival.hold)) {
        rival.hp = health;
        rival.down = down;
      }
      rival.seenHp = rival.hp;
      place(rival, dt);
    }
  }

  function road(now) {
    const track = race.track, t = state === 'count' ? 0 : (now - race.go) / 1000;
    cars.forEach((car, i) => {
      const plan = track.cars[i];
      if (!plan) return;
      /* The game shunts a car forward when it is hit; keep that shunt. */
      if (plan.sent !== null && car.s - plan.sent > 5 && car.s - s < 14) plan.off += car.s - plan.sent;
      const base = plan.s + plan.v * t + plan.off, wraps = Math.max(0, Math.ceil((s - 15 - base) / 450)); // never pull a car back onto the start line
      const roll = seeded(i * 7919 + wraps * 104729 + track.cars.length)();
      car.s = plan.sent = base + wraps * 450;
      car.x = LANES[(roll * 3) | 0];
      car.v = plan.v;
      car.m.position.set(cx(car.s) - cx(s) + car.x, 0, s - car.s);
      car.m.visible = car.s - s < 230;
    });
    for (const kind of ['barricade', 'boulder']) {
      const slots = barriers.filter((b) => b.kind === kind), list = track[kind];
      /* A slot that jumped far forward was hit: drop that obstacle from my road. */
      for (const slot of slots) if (slot.plan && slot.s !== slot.plan.s && slot.plan.s <= s + 1.5 && slot.plan.s > s - 14) slot.plan.hit = true;
      const next = list.filter((p) => !p.hit && p.s >= s - 14);
      slots.forEach((slot, n) => {
        const plan = next[n];
        slot.plan = plan || null;
        slot.s = plan ? plan.s : len + 5000;
        if (plan) slot.x = plan.x;
      });
    }
  }

  function scoreboard() {
    const rows = [...race.names].map(([id, name]) => ({ id, name, t: id === myId ? race.mine : race.times.get(id), left: id !== myId && race.others.get(id)?.left }));
    if (mode === 'podium') for (let a = 0; a < riders() - race.others.size; a++) rows.push({ id: -1 - a, name: 'Rival ' + (a + 1), t: race.botTimes[a] });
    const order = (r) => (Number.isFinite(r.t) ? r.t : 1e9);
    rows.sort((a, b) => order(a) - order(b));
    const table = '<tr><th>Rank</th><th>Rider</th><th>Time</th></tr>' + rows.map((r, i) =>
      `<tr class="${r.id === myId ? 'me' : ''}"><td>${Number.isFinite(r.t) ? i + 1 : '-'}</td><td>${r.name}</td><td>${Number.isFinite(r.t) ? finishTime(r.t) : r.t === null || r.left ? 'DNF' : 'riding…'}</td></tr>`).join('');
    if (table !== race.table) $('tb').innerHTML = race.table = table;
  }

  let before = performance.now();
  const draw = ren.render.bind(ren);
  ren.render = (sc, c) => {
    const now = performance.now(), dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    const label = inRoom() && !hosting ? 'Back to room' : inRoom() ? 'Start for everyone' : null;
    if (label && !$('race').hidden && $('go').textContent !== label) $('go').textContent = label;
    else if (!label && $('go').textContent === 'Start for everyone') $('go').textContent = 'Start race';

    if (race) {
      if (state === 'ride' && !race.go) race.go = now;
      const live = state === 'ride' || state === 'slow' || state === 'count';
      if (live && now < race.downUntil && state === 'ride') {
        v = Math.min(v, 2);
        me.rotation.z = 1.2;
      }
      if (live) {
        road(now);
        friends(now, dt);
        computerRiders(now, dt);
        /* The host keeps its own copy of the computer riders, which survives leaving the race screen. */
        if (hosting) race.bots = rivals.slice(race.others.size, riders()).map((r, a) => {
          if (r.s >= len && !race.botTimes[a]) race.botTimes[a] = (now - race.go) / 1000;
          return [r.s, r.x, r.v, r.hp, r.down, race.botTimes[a] || 0];
        });
        if (now - race.last > (relayed() ? 100 : RATE)) {
          race.last = now;
          if (!race.sent) tell({ t: 'p', id: myId, s, x, v, down: now < race.downUntil ? 1 : 0 });
          if (hosting) relay({ t: 'ai', list: race.bots });
        }
      } else if (hosting && race.go && now - race.last > (relayed() ? 100 : RATE)) {
        /* The host has finished: keep the computer riders moving for those still racing. */
        const step = Math.min(0.2, (now - race.last) / 1000);
        race.last = now;
        race.bots.forEach((bot, a) => {
          bot[0] += bot[2] * step;
          bot[4] = 0;
          if (bot[0] >= len && !race.botTimes[a]) race.botTimes[a] = bot[5] = (now - race.go) / 1000;
        });
        relay({ t: 'ai', list: race.bots });
      }
      /* Report my finish, or that I dropped out. */
      const finished = s >= len && (state === 'slow' || state === 'ride' || state === 'menu');
      if (!race.sent && (finished || (state === 'menu' && race.go) || (state === 'menu' && now - race.born > 500))) {
        race.sent = true;
        race.mine = finished ? limit - time : null;
        tell({ t: 'done', id: myId, time: race.mine });
      }
      race.born = race.born || now;
      if (race.sent && state === 'menu' && !$('result').hidden) scoreboard();
    }
    /* Tell friends when I throw a punch or kick, so they see it. */
    const threw = race && state === 'ride' && swing > race.lastSwing + 0.05 ? (leg.visible ? 'kick' : 'punch') : null;
    if (race) race.lastSwing = swing;
    draw(sc, c);
    if (threw) tell({ t: 'move', id: myId, kind: threw, k: me.userData.strike ? me.userData.strike.k : 1 });
  };
  $('mpcode').onkeydown = (e) => e.key === 'Enter' && join();
})();

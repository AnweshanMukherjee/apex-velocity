/**
 * @file A very small MQTT client over a secure WebSocket: connect, subscribe, publish.
 * It is the backup route for online races when two phones cannot reach each other directly.
 * It reconnects by itself, for example after the phone has been in another app.
 */
window.mqttClient = (url, { topic, up, message }) => {
  const encoder = new TextEncoder(), decoder = new TextDecoder();
  let socket = null, ready = false, closed = false, beat = 0, retry = 0, seen = 0, buffer = new Uint8Array(0);

  /** A length-prefixed string, as MQTT writes them. */
  const text = (value) => {
    const bytes = encoder.encode(value);
    return [bytes.length >> 8, bytes.length & 255, ...bytes];
  };
  function send(type, body) {
    if (!socket || socket.readyState !== 1) return;
    const head = [type];
    let left = body.length;
    do {
      head.push((left % 128) | (left > 127 ? 128 : 0));
      left = Math.floor(left / 128);
    } while (left);
    socket.send(new Uint8Array([...head, ...body]));
  }

  function handle(type, body) {
    /* Connected: subscribe. Subscribed: ready to use. */
    if (type === 2 && body[1] === 0) send(0x82, [0, 1, ...text(topic), 0]);
    else if (type === 9) {
      ready = true;
      if (up) up();
    } else if (type === 3) {
      const skip = 2 + ((body[0] << 8) | body[1]);
      message(decoder.decode(body.subarray(skip)));
    }
  }

  /** Messages may arrive split or joined, so collect bytes until a whole packet is there. */
  function collect(chunk) {
    const joined = new Uint8Array(buffer.length + chunk.length);
    joined.set(buffer);
    joined.set(chunk, buffer.length);
    buffer = joined;
    for (;;) {
      let length = 0, at = 1, factor = 1, byte = 128;
      while (byte & 128) {
        if (at >= buffer.length || at > 4) return;
        byte = buffer[at++];
        length += (byte & 127) * factor;
        factor *= 128;
      }
      if (buffer.length < at + length) return;
      const type = buffer[0] >> 4, body = buffer.subarray(at, at + length);
      buffer = buffer.slice(at + length);
      handle(type, body);
    }
  }

  function connect() {
    if (closed) return;
    buffer = new Uint8Array(0);
    try {
      socket = new WebSocket(url, 'mqtt');
    } catch (e) {
      return;
    }
    socket.binaryType = 'arraybuffer';
    const id = 'apex' + Math.random().toString(36).slice(2, 12);
    socket.onopen = () => {
      send(0x10, [...text('MQTT'), 4, 2, 0, 60, ...text(id)]);
      seen = Date.now();
      beat = setInterval(() => {
        /* Every ping is answered, so a long silence means the line is dead although it looks open. */
        if (Date.now() - seen > 70000) wake();
        else send(0xc0, []);
      }, 25000);
    };
    socket.onmessage = (e) => {
      seen = Date.now();
      collect(new Uint8Array(e.data));
    };
    socket.onclose = () => {
      ready = false;
      clearInterval(beat);
      if (!closed) retry = setTimeout(connect, 1500);
    };
  }
  /** Replace the connection at once, for example after the phone has slept or changed network. */
  function wake() {
    if (closed) return;
    clearTimeout(retry);
    clearInterval(beat);
    ready = false;
    if (socket) {
      socket.onopen = socket.onmessage = socket.onclose = null;
      socket.close();
    }
    connect();
  }
  connect();

  return {
    wake,
    get ready() {
      return ready;
    },
    publish(to, value) {
      if (ready) send(0x30, [...text(to), ...encoder.encode(value)]);
    },
    close() {
      closed = true;
      clearTimeout(retry);
      clearInterval(beat);
      if (socket) socket.close();
    },
  };
};

// The Train page: a real neural network learns the line through my life, live in your browser.
// My portrait depends on how good that line is. The network itself is in brain.js, the words are in content.js.
window.TRAIN = (() => {
  'use strict';
  const {
    CONTENT, $, calm, touch, clamp, random, waves, RIGHT, END, TOP, story, visitors, points, SHADES, colours, view, box, paper,
    X, Y, dotScale, radius, textWidth, write, disc, ring, drawAxes, drawLegend, drawHint, drawVisitors, drawLabel, placeLabels,
    openCard, closeCard, walk, tell, clock
  } = window.SHARED;
  const { Brain, DOTS, GRAPH, SOUND } = window;
  const canvas = $('train'), sheet = paper(canvas), q = sheet.q;

  // ---------- the five stops of the slider
  // wiggle: how wild the first line may be. rounds: how long it learns. seed: which random weights it starts with.
  const STOPS = [
    { layers: [1], wiggle: 0.6, rounds: 80, seed: 138, music: 'line' },
    { layers: [3], wiggle: 0.8, rounds: 300, seed: 138, music: 'line' },
    { layers: [6, 6], wiggle: 0.8, rounds: 300, seed: 21, music: 'net' },
    { layers: [8, 8, 8], wiggle: 2.5, rounds: 700, seed: 704, music: 'over' },
    { layers: [14, 14, 14], wiggle: 6, rounds: 1500, seed: 1555, music: 'over' }
  ];
  const GOOD = 2; // the stop with the good fit
  const FILM = 2 * SOUND.BAR * 1000; // training in the intro takes two bars, so the music drops when my face is clear

  // ---------- my story. The hollow moments ("hidden" in content.js) are never shown to the network: they are the test.
  const moments = story.map(m => ({ ...m, px: 0, py: 0, shown: 0, label: null })).sort((a, b) => a.x - b.x);
  const next = { ...window.SHARED.next, px: 0, py: 0, shown: 0 };
  const all = [...moments, next];
  // the network always sees the same timeline, even though the right end of the graph moves along with the calendar
  const toNetwork = x => (x <= 0.49 ? x : 0.49 + ((x - 0.49) * (END - 2024)) / 3.2);
  const forNetwork = m => ({ x: toNetwork(m.x), y: m.y });
  const hidden = moments.filter(m => m.hidden).map(forNetwork);
  const seen = () => [...moments.filter(m => !m.hidden), ...visitors].map(forNetwork);

  // ---------- the line
  const SAMPLES = 340, sampleX = Array.from({ length: SAMPLES }, (_, i) => (RIGHT * i) / (SAMPLES - 1));
  const numbers = () => new Float64Array(SAMPLES);
  const line = numbers().fill(6), speed = numbers(), target = numbers(), best = numbers(); // now, how it moves, where it goes, a good fit
  const wrong = numbers(); // how far the line is from a good fit, at every moment in time
  const height = x => {
    const u = Math.min(SAMPLES - 1.001, (x / RIGHT) * (SAMPLES - 1)), i = u | 0;
    return line[i] + (line[i + 1] - line[i]) * (u - i);
  };

  // ---------- training
  const rate = (round, rounds) => 0.02 * (1 - (0.9 * round) / rounds); // big steps first, small steps later
  const fresh = stop => new Brain(STOPS[stop].layers, STOPS[stop].seed, STOPS[stop].wiggle);
  let brain = null, stop = GOOD, job = null;
  let trainedWithout = ''; // the neurons that were off during the last training
  let errorSeen = 0, errorHidden = 0, barSeen = 0, barHidden = 0; // the errors, and the bars that slowly follow them
  let explored = false, tipAt = 0; // a tip for visitors who haven't tried anything yet

  function learnBest() {
    const good = fresh(GOOD), data = seen(), { rounds } = STOPS[GOOD];
    for (let round = 0; round < rounds; round++) good.train(data, rate(round, rounds));
    sampleX.forEach((x, i) => (best[i] = good.run(toNetwork(x))));
  }
  const switchedOff = () => [...brain.off].sort().join();
  function start(to, time, words, { off = [], music = false } = {}) {
    stop = to;
    brain = fresh(to);
    off.forEach(id => brain.off.add(id));
    trainedWithout = switchedOff();
    job = { round: 0, rounds: STOPS[to].rounds, data: seen(), began: clock.now, time: calm ? 0 : time, music, bar: null };
    tipAt = 0;
    remind(false);
    pick(null);
    $('size').value = to;
    $('size').setAttribute('aria-valuetext', CONTENT.fits[to].name);
    if (words) tell(words);
    else describe();
    SOUND.change(time > 3000 ? 'curve' : STOPS[to].music);
  }
  function progress() {
    if (!job.time) return 1;
    if (job.music && SOUND.playing()) {
      // in the intro, count along with the music instead of the clock
      const bars = SOUND.position() / SOUND.BAR;
      if (job.bar === null) job.bar = Math.max(0, Math.round(bars));
      return clamp((bars - job.bar) / 2, 0, 1);
    }
    return Math.min(1, (clock.now - job.began) / job.time);
  }
  function learn() {
    const done = progress(), until = Math.round(job.rounds * done ** 1.8); // the first rounds change the most, so they get more time
    for (; job.round < until; job.round++) brain.train(job.data, rate(job.round, job.rounds));
    measure();
    if ((1 - done) * job.time < 220) SOUND.change(STOPS[stop].music); // a moment early, so that it starts on the beat
    if (done < 1) return;
    job = null;
    describe();
    if (!explored && stop === GOOD) tipAt = clock.now + 5200;
  }
  function measure() {
    sampleX.forEach((x, i) => (target[i] = clamp(brain.run(toNetwork(x)), -2, 13)));
    errorSeen = brain.error(job ? job.data : seen());
    errorHidden = brain.error(hidden);
  }
  function describe() {
    const { layers } = STOPS[stop], count = layers.reduce((a, b) => a + b), { name, text } = CONTENT.fits[stop];
    const size = count + (count === 1 ? ' neuron' : ' neurons') + (layers.length > 1 ? ` in ${layers.length} layers` : '');
    tell({ name, text: text.replace('{n}', size) });
  }
  const remind = on => $('again').classList.toggle('due', on);

  // ---------- layout
  let plot = null, frame = null, photo = null, netBox = null, slim = false, cloud = 1;
  const { count, order, layer, shade, size, fine, grid } = points;
  const homeX = new Float32Array(count), homeY = new Float32Array(count); // where each dot of my portrait belongs
  const band = new Uint16Array(count), inside = new Uint8Array(count); // which part of the line it depends on, and if it is in the frame
  const awayX = new Float32Array(count), awayY = new Float32Array(count), phase = new Float32Array(count), delay = new Float32Array(count);
  const chance = random(7);
  for (let d = 0; d < count; d++) {
    const angle = chance() * 6.283, far = chance() ** 0.6;
    awayX[d] = Math.cos(angle) * far * 0.62;
    awayY[d] = Math.sin(angle) * far;
    phase[d] = chance() * 6.283;
    delay[d] = chance() * 650;
  }

  function resize() {
    sheet.resize();
    const area = box('plot'), phone = view.phone, below = area.top > box('stage').top + 20; // is the portrait above the graph?
    plot = phone
      ? { left: 20, right: area.right - 26, top: area.top + 27, bottom: area.bottom - 38 }
      : { left: 46, right: area.right - 18, top: area.top + (below ? 46 : 64), bottom: area.bottom - 66 };
    slim = !phone && plot.right - plot.left < 600;
    cloud = dotScale(plot);
    frame = box('portrait');
    netBox = box('network');
    const h = Math.max(frame.h * 1.16, frame.w / 0.62 / points.shape), w = h * points.shape;
    photo = { w, h, x: frame.left + frame.w / 2 - w * 0.494, y: frame.top - h * 0.085 };
    for (let d = 0; d < count; d++) {
      const x = photo.x + points.x[d] * w, y = photo.y + points.y[d] * h;
      homeX[d] = x;
      homeY[d] = y;
      inside[d] = x > frame.left && x < frame.right && y > frame.top && y < frame.bottom ? 1 : 0;
      band[d] = clamp(Math.round((((x - frame.left) / frame.w) * 0.92 + 0.04) * (SAMPLES - 1)), 0, SAMPLES - 1);
    }

    const busy = [{ x: X(plot, RIGHT) - 24, y: Y(plot, best[SAMPLES - 1]) - 46, w: 56, h: 96, weight: 2 }]; // the end of the line
    if (!phone && !slim) busy.push({ x: plot.right - 420, y: plot.top - 46, w: 440, h: 28, weight: 3 });
    best.forEach((y, i) => i % 5 || busy.push({ x: X(plot, sampleX[i]) - 9, y: Y(plot, y) - 6, w: 18, h: 12, weight: 4 }));
    placeLabels(q, plot, moments, busy, { small: slim, right: plot.right + 24 });
  }

  // ---------- time
  let entered = 0, flight = null; // when the page opened, and where the dots come from
  let playhead = 0, beat = 0, picked = null, near = null, neuron = null, mouseX = -999, mouseY = -999;
  const glide = u => (u < 0.5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2);
  const over = (area, x, y) => x > area.left - 10 && x < area.right + 10 && y > area.top - 30 && y < area.bottom + 10;

  function step(now) {
    const age = now - entered;
    beat *= 0.9;
    if (job) learn();
    if (tipAt && now > tipAt) {
      tipAt = 0;
      if (!job && !explored) tell(CONTENT.says.tip);
    }
    for (let i = 0; i < SAMPLES; i++) {
      speed[i] = calm ? 0 : (speed[i] + (target[i] - line[i]) * 0.1) * 0.72;
      line[i] = calm ? target[i] : line[i] + speed[i];
      const far = Math.abs(line[i] - best[i]);
      wrong[i] = far < 0.025 ? 0 : far;
    }
    barSeen += (errorSeen - barSeen) * (calm ? 1 : 0.12);
    barHidden += (errorHidden - barHidden) * (calm ? 1 : 0.12);
    next.y = clamp(line[SAMPLES - 1], 0.4, 10.2);
    for (const m of all) {
      const x = X(plot, m.x), y = Y(plot, m.y), unseen = m.shown < 0.02 || calm || age > 2500;
      m.px = unseen ? x : m.px + (x - m.px) * 0.09;
      m.py = unseen ? y : m.py + (y - m.py) * 0.09;
      if (calm || age > m.x * 1300) m.shown += (1 - m.shown) * (calm ? 1 : 0.14);
    }
    if (over(plot, mouseX, mouseY)) playhead += ((mouseX - plot.left) / (plot.right - plot.left) - playhead) * 0.25;
    else if (!calm) playhead = playhead + 0.0016 > RIGHT ? 0 : playhead + 0.0016;
    playhead = clamp(playhead, 0, RIGHT);
    if (age > 2000) flight = null;
  }

  // ---------- the dots
  // The cloud behind the line is the same landscape as on the graph page, only paler.
  function drawCloud(age) {
    const { x, y, size: r } = GRAPH.data, pale = view.phone ? 0.4 : 0.46, alpha = flight ? Math.max(pale, 0.88 - age / 2600) : pale;
    const wide = plot.right - plot.left, high = (plot.bottom - plot.top) / TOP;
    for (let k = 0, last = 0; k < count; k++) {
      const d = order[k];
      if (!layer[d]) break; // my own dots come last
      if (shade[d] !== last) DOTS.colour(SHADES[(last = shade[d])], alpha);
      let a = plot.left + x[d] * wide, b = plot.bottom - y[d] * high, c = r[d] * cloud;
      if (flight) {
        const u = glide(clamp((age - delay[d]) / 1250, 0, 1));
        a = flight.x[d] + (a - flight.x[d]) * u;
        b = flight.y[d] + (b - flight.y[d]) * u;
        c = flight.r[d] + (c - flight.r[d]) * u;
      }
      DOTS.dot(a, b, c);
    }
  }

  // Every dot of my portrait sits still where the line is right, and drifts away where it is wrong.
  const push = numbers();
  function drawPortrait(now, age) {
    const c = colours(), reach = frame.h * 0.19;
    const mySize = (photo.w / grid.body) * 0.56, faceSize = (photo.w / grid.face) * 0.56, landSize = (photo.w / grid.land) * 0.52;
    for (let i = 0; i < SAMPLES; i++) push[i] = wrong[i] > 0.004 ? reach * Math.min(2.2, wrong[i] ** 0.8) : 0;
    for (let k = 0, last = -1; k < count; k++) {
      const d = order[k], l = layer[d];
      if (shade[d] !== last) DOTS.colour((last = shade[d]) ? SHADES[last] : c.ink, 1);
      if (!inside[d]) {
        // the rest of me doesn't fit in the frame and fades out
        if (flight && !l && age < 400) DOTS.dot(flight.x[d], flight.y[d], flight.r[d] * (1 - age / 400));
        continue;
      }
      let r;
      if (l) {
        r = size[d] * landSize;
        if (!calm && l < 3) r *= 1 + 0.26 * Math.sin(now / 620 + points.x[d] * 46 + points.y[d] * 120);
        else if (!calm && l > 5) r *= 1 + 0.34 * waves(points.x[d] * 7 - now / 5200, points.y[d] * 6);
      } else {
        const v = c.dark ? Math.max(0, 1.12 - size[d] * 1.05) : size[d];
        if (v < 0.12) continue;
        r = v * (d < fine ? mySize : faceSize);
      }
      const far = push[band[d]];
      let x = homeX[d] + awayX[d] * far, y = homeY[d] + awayY[d] * far;
      if (flight) {
        const u = glide(clamp((age - delay[d]) / 1250, 0, 1));
        x = flight.x[d] + (x - flight.x[d]) * u;
        y = flight.y[d] + (y - flight.y[d]) * u;
        r = flight.r[d] + (r - flight.r[d]) * u;
      } else if (far) {
        if (!calm) y += Math.sin(now / 900 + phase[d]) * Math.min(2, far * 0.06);
        if (x < frame.left || x > frame.right || y < frame.top || y > frame.bottom) continue;
      }
      DOTS.dot(x, y, r);
    }
  }

  // ---------- drawing
  function draw(now) {
    const c = colours(), age = now - entered, ink = flight ? clamp((age - 250) / 1000, 0, 1) : 1;
    DOTS.begin();
    drawCloud(age);
    drawPortrait(now, age);
    DOTS.end();

    q.clearRect(0, 0, view.w, view.h);
    q.globalAlpha = ink;
    drawAxes(q, plot, moments, slim);
    if (!view.phone) drawLegend(q, plot, CONTENT.hidden);
    if (!visitors.length && !job) drawHint(q, plot);
    drawLine(c, ink);
    drawBrain(c, ink);
    q.globalAlpha = 1;
    for (const m of all) drawMoment(c, m);
    for (const m of all) drawName(c, m, ink);
    q.globalAlpha = 1;
    drawVisitors(q, plot);
  }

  function drawLine(c, ink) {
    const phone = view.phone;
    q.save();
    q.beginPath();
    q.rect(0, plot.top - 24, plot.right + 30, plot.bottom - plot.top + 24);
    q.clip();
    // the distance from every dot to the line: these lengths are the error
    q.lineCap = 'butt';
    q.lineWidth = 1.2;
    q.globalAlpha = ink * 0.42;
    for (const m of [...moments, ...visitors]) {
      const x = X(plot, m.x), y = Y(plot, m.y), length = (Y(plot, height(m.x)) - y) * (m.shown ?? 1);
      q.strokeStyle = m.colour ? c[m.colour] : c.ink;
      q.beginPath();
      q.moveTo(x, y);
      q.lineTo(x, y + length);
      q.stroke();
    }
    // the moment that the network is looking at right now
    const at = X(plot, playhead), top = Y(plot, height(playhead));
    q.globalAlpha = ink * 0.5;
    q.strokeStyle = c.ink;
    q.beginPath();
    q.moveTo(at, plot.bottom);
    q.lineTo(at, top);
    q.stroke();
    q.globalAlpha = ink;
    q.beginPath();
    for (let i = 0; i < SAMPLES; i++) q.lineTo(X(plot, sampleX[i]), Y(plot, line[i]));
    q.lineJoin = 'round';
    q.strokeStyle = c.ground;
    q.lineWidth = phone ? 6 : 8;
    q.stroke();
    q.strokeStyle = c.ink;
    q.lineWidth = (phone ? 2.4 : 3.4) + beat * 1.4;
    q.stroke();
    disc(q, at, top, phone ? 6 : 7.5, c.ground);
    disc(q, at, top, phone ? 4 : 5, c.ink);
    q.restore();
  }

  function drawMoment(c, m) {
    if (m.shown < 0.02) return;
    const active = m === near || m === picked, small = m.size === 'small';
    const r = radius(m, plot) * m.shown * (active ? (small ? 1.6 : 1.12) : 1);
    if (m === next) {
      disc(q, m.px, m.py, r, c.ground);
      ring(q, m.px, m.py, r, c.blue, 2.5);
      return;
    }
    disc(q, m.px, m.py, r + (small ? 1.5 : 3) * m.shown, c.ground);
    if (m.hidden) ring(q, m.px, m.py, Math.max(0.5, r - 1), c[m.colour], 2);
    else disc(q, m.px, m.py, r, c[m.colour]);
  }

  function drawName(c, m, ink) {
    if (m === picked || m.shown < 0.5) return;
    q.globalAlpha = ink * (m.shown * 2 - 1);
    if (m.label) return drawLabel(q, plot, m);
    if (m !== near && (m !== next || view.phone)) return;
    const half = textWidth(q, m.name, 14, 500) / 2 + 4, y = m === next ? m.py + radius(m, plot) + 20 : m.py - radius(m, plot) - 12;
    write(q, m.name, clamp(m.px, half, plot.right + 24 - half), y, { weight: 500, colour: c.ink, align: 'center', halo: true });
  }

  // The network, drawn from its real weights: blue pushes the line up, pink pulls it down, and thick means strong.
  let circles = null, circleSize = 10;
  function drawBrain(c, ink) {
    const { sizes, weights, says, off } = brain, phone = view.phone, last = sizes.length - 1, widest = Math.max(...sizes);
    const top = netBox.top + (phone ? 4 : 6), bottom = netBox.bottom - (phone ? 50 : 62);
    circleSize = clamp(((bottom - top) / widest) * 0.4, phone ? 2.6 : 4, phone ? 9 : 15);
    const edge = circleSize * 0.8, left = netBox.left + edge, right = netBox.right - edge;
    circles = sizes.map((n, k) => {
      const gap = Math.min((bottom - top) / n, circleSize * 3.4), first = (top + bottom) / 2 - (gap * (n - 1)) / 2;
      return Array.from({ length: n }, (_, j) => ({ x: left + ((right - left) * k) / last, y: first + gap * j, id: `${k}_${j}` }));
    });
    brain.run(toNetwork(playhead)); // now "says" holds what every neuron says about this moment
    const paint = v => (v > 0 ? c.blue : c.pink);

    q.lineCap = 'round';
    weights.forEach(({ from, to, w }, k) => {
      const many = w.length > 70, most = w.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
      for (let j = 0; j < to; j++) {
        for (let a = 0; a < from; a++) {
          const start = circles[k][a], finish = circles[k + 1][j], v = w[j * from + a], strength = Math.abs(v) / most;
          if (off.has(start.id) || off.has(finish.id) || (many && strength < 0.12)) continue;
          const signal = k ? Math.min(1, Math.abs(says[k][a])) : 0.7;
          q.globalAlpha = ink * (0.1 + 0.8 * strength * signal) * (many ? 0.75 : 1);
          q.strokeStyle = paint(v);
          q.lineWidth = (phone ? 0.4 : 0.6) + strength * (many ? 1.6 : phone ? 2.2 : 3.6);
          q.beginPath();
          q.moveTo(start.x, start.y);
          q.lineTo(finish.x, finish.y);
          q.stroke();
        }
      }
    });
    circles.forEach((column, k) => {
      column.forEach(({ x, y, id }, j) => {
        const end = k === 0 || k === last, v = end ? 1 : says[k][j], r = end ? edge : circleSize * (id === neuron ? 1.18 : 1);
        q.globalAlpha = ink;
        disc(q, x, y, r + 1.6, c.ground);
        if (off.has(id)) {
          q.setLineDash([3, 3]);
          ring(q, x, y, r, c.grey, 1.4);
          q.setLineDash([]);
        } else if (end) disc(q, x, y, r, c.ink);
        else {
          q.globalAlpha = ink * (0.12 + 0.88 * Math.abs(v));
          disc(q, x, y, r, paint(v));
          q.globalAlpha = ink;
          ring(q, x, y, r, paint(v), 1.3);
        }
      });
    });
    q.globalAlpha = ink;
    q.lineCap = 'butt';
    const small = phone ? 12 : 14, below = (top + bottom) / 2 + edge + (phone ? 14 : 19);
    write(q, CONTENT.ends[0], netBox.left, below, { size: small, halo: true });
    write(q, CONTENT.ends[1], netBox.right, below, { size: small, align: 'right', halo: true });

    // how wrong the network is: filled for the points it saw, hollow for the hidden ones
    const names = netBox.w < 250 ? CONTENT.errors.short : CONTENT.errors.long;
    const labels = Math.max(...names.map(n => textWidth(q, n, small))) + (phone ? 8 : 12);
    [barSeen, barHidden].forEach((error, i) => {
      const y = netBox.bottom - (phone ? 36 : 42) + i * (phone ? 19 : 24), x = netBox.left + labels, high = phone ? 8 : 11;
      const wide = Math.max(2, Math.min(1, error / 3) * (netBox.w - labels - 34));
      write(q, names[i], netBox.left, y + small * 0.7, { size: small });
      if (i) {
        q.strokeStyle = c.ink;
        q.lineWidth = 2;
        q.strokeRect(x + 1, y + 1, wide - 2 > 0 ? wide - 2 : 0.1, high - 2);
      } else {
        q.fillStyle = c.ink;
        q.fillRect(x, y, wide, high);
      }
      write(q, error.toFixed(1), x + wide + 7, y + small * 0.7, { size: small, weight: 600, colour: c.ink });
    });
  }

  // ---------- mouse, touch and keyboard
  function pick(m) {
    picked = m && m.id ? null : m; // neurons have no card
    neuron = m && m.id ? m.id : null;
    if (picked) openCard(m, X(plot, m.x), Y(plot, m.y), radius(m, plot), plot.right + 20);
    else closeCard();
  }
  function momentAt(x, y) {
    let found = null, reach = touch ? 20 : 13;
    for (const m of all) {
      const far = Math.hypot(m.px - x, m.py - y) - radius(m, plot);
      if (far < reach) {
        reach = far;
        found = m;
      }
    }
    return found;
  }
  function neuronAt(x, y) {
    let found = null, reach = circleSize + (touch ? 10 : 5);
    for (const { x: a, y: b, id } of circles.slice(1, -1).flat()) {
      const far = Math.hypot(a - x, b - y);
      if (far < reach) {
        reach = far;
        found = id;
      }
    }
    return found;
  }
  function spot(x, y) {
    const at = (x - plot.left) / (plot.right - plot.left), up = ((plot.bottom - y) / (plot.bottom - plot.top)) * TOP;
    return at >= 0 && at <= 0.98 && up >= 0 && up <= TOP + 0.1 ? { x: at, y: up } : null;
  }
  function flip(id) {
    if (job) return;
    explored = true;
    if (!brain.off.delete(id)) brain.off.add(id);
    measure();
    SOUND.ping(8 - Number(id.split('_')[1]));
    const changed = switchedOff() !== trainedWithout;
    remind(changed);
    if (changed) tell(CONTENT.says.off);
    else describe();
  }
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    mouseX = e.clientX / view.zoom;
    mouseY = e.clientY / view.zoom;
    near = momentAt(mouseX, mouseY);
    neuron = neuronAt(mouseX, mouseY);
    canvas.style.cursor = near || neuron ? 'pointer' : spot(mouseX, mouseY) ? 'crosshair' : 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    mouseX = mouseY = -999;
    near = neuron = null;
  });
  canvas.addEventListener('click', e => {
    const x = e.clientX / view.zoom, y = e.clientY / view.zoom, id = neuronAt(x, y), m = momentAt(x, y), point = spot(x, y);
    if (id) return flip(id);
    if (m) {
      SOUND.ping(m.y);
      return pick(picked === m ? null : m);
    }
    if (picked) return pick(null);
    if (!point) return;
    visitors.push(point);
    SOUND.ping(point.y);
    learnBest();
    explored = true;
    if (job) return start(stop, 1800, CONTENT.says.again);
    measure();
    remind(true);
    tell(CONTENT.says.added);
  });
  const neurons = () =>
    circles.slice(1, -1).flat().map(({ id }) => {
      const [k, j] = id.split('_').map(Number);
      return { id, name: `Neuron ${j + 1} in layer ${k}`, detail: brain.off.has(id) ? 'off' : 'on', text: 'Press Enter to switch it' };
    });
  let walked = [];
  const list = () => (walked = [...all, ...neurons()]);
  walk(canvas, list, () => picked || (neuron && walked.find(m => m.id === neuron)), m => {
    if (m && !m.id) SOUND.ping(m.y);
    pick(m);
  });
  canvas.addEventListener('keydown', e => {
    if (!neuron || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    flip(neuron);
    $('say').textContent = `Neuron ${brain.off.has(neuron) ? 'off' : 'on'}`;
  });
  $('size').addEventListener('input', e => {
    if (Number(e.target.value) !== stop) start(Number(e.target.value), 2000);
  });
  $('again').addEventListener('click', () => {
    const changed = visitors.length || brain.off.size;
    start(stop, 3200, changed ? CONTENT.says.again : CONTENT.says.training, { off: [...brain.off] });
  });

  return {
    step, draw, resize,
    // The page opens: the dots fly in, and the network starts to learn. "music": in the intro, training follows the music.
    arrive(from, music) {
      learnBest();
      entered = clock.now;
      flight = from && !calm && !Number.isNaN(from.x[0]) ? from : null;
      for (const m of all) Object.assign(m, from ? from.moments[m.name] : { shown: 0 });
      playhead = 0;
      speed.fill(0);
      start(GOOD, music ? FILM : 3000, CONTENT.says.training, { music });
      measure();
      line.set(target);
    },
    retrain: () => start(GOOD, FILM, CONTENT.says.training, { music: true }),
    close: () => pick(null),
    leave() {
      pick(null);
      mouseX = mouseY = -999;
      near = null;
    },
    // where every dot is now, for the flight back to the graph
    places() {
      const { x: gx, y: gy, size: r } = GRAPH.data, at = { x: new Float32Array(count), y: new Float32Array(count), r: new Float32Array(count) };
      for (let d = 0; d < count; d++) {
        at.x[d] = inside[d] ? homeX[d] : layer[d] ? X(plot, gx[d]) : NaN;
        at.y[d] = inside[d] ? homeY[d] : Y(plot, gy[d]);
        at.r[d] = inside[d] ? 0.8 : r[d] * cloud;
      }
      return { ...at, moments: Object.fromEntries(all.map(m => [m.name, { px: m.px, py: m.py, shown: m.shown }])) };
    },
    beat(strength) {
      if (!calm) beat = Math.max(beat, strength);
    }
  };
})();

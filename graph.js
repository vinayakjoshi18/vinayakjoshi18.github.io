// The portrait, the line, the curve, the overfit and the network: five pictures made of the same dots.
// The words and dates are in content.js.
window.GRAPH = (() => {
  'use strict';
  const {
    CONTENT, $, calm, clamp, random, bell, waves, RIGHT, TOP, story, visitors, points, SHADES, colours, view, box, paper,
    X, Y, tight, dotScale, radius, textWidth, write, disc, ring, drawAxes, drawLegend, drawHint, drawVisitors, drawLabel, placeLabels,
    openCard, closeCard, walk, tell, mark, clock
  } = window.SHARED;
  const { DOTS, SOUND } = window;
  const canvas = $('graph'), sheet = paper(canvas), q = sheet.q;

  // ---------- my story: every moment has a place on the graph and a place in the network
  const COLUMN = { study: 1, life: 1, work: 2, stage: 2, built: 3 };
  const moments = story.map(m => ({ ...m, px: 0, py: 0, shown: 0, label: null }));
  const next = { ...window.SHARED.next, px: 0, py: 0, shown: 0 };
  const all = [...moments, next];
  const columns = [1, 2, 3].map(c => moments.filter(m => (m.column || COLUMN[m.kind]) === c)).concat([[next]]);
  const links = [];
  for (let c = 0; c < 3; c++) for (const from of columns[c]) for (const to of columns[c + 1]) links.push([from, to]);

  // ---------- every dot has a place in all five pictures
  const { count, order, layer, shade, size } = points;
  const numbers = () => new Float32Array(count);
  const px = numbers().fill(NaN), py = numbers(), vx = numbers(), vy = numbers(), pr = numbers(); // where it is, how it moves, how big it is
  const gx = numbers(), gy = numbers(), gr = numbers(); // its place and size on the graph; for my dots, gy is how far it strays from the line
  const home = new Uint16Array(count); // in the network: the connection it travels on, or for my dots, the circle it belongs to
  const phase = numbers(), pace = numbers(); // how far along that connection and how fast, or for my dots, the angle and the distance
  const pull = numbers(), wait = numbers(), bloom = numbers(), depth = numbers(), until = new Float64Array(count);

  const chance = random(7);
  const DROPS = [[0.16, 0.3, 0], [0.8, 0.34, 0.12], [0.3, 0.82, 0.2], [0.7, 0.8, 0.05], [0.5, 0.05, 0.3]]; // the picture blooms from here
  const wide = innerWidth < 700 ? 3.4 : 2.1;
  let from = null; // after the start screen, it blooms from the button instead
  function bloomTime(x, y) {
    if (from) return 0.1 + 0.8 * Math.sqrt(((x - from.x) * wide) ** 2 + (y - from.y) ** 2);
    let first = 9;
    for (const [a, b, late] of DROPS) first = Math.min(first, late + Math.sqrt(((x - a) * wide) ** 2 + (y - b) ** 2));
    return first;
  }
  const circles = columns.flat();
  const land = [];
  for (let d = 0, mine = 0; d < count; d++) {
    const x = points.x[d], y = points.y[d], l = layer[d];
    pull[d] = 0.022 + chance() * 0.03;
    wait[d] = chance();
    if (l) {
      land.push(d);
      phase[d] = chance();
      pace[d] = 0.05 + chance() * 0.07;
      depth[d] = l > 5 ? -13 : l === 5 ? -7 : l > 2 ? -5 : -3 - 5 * (y - 0.5);
    } else {
      let along = x * 2.6 - 0.8 + bell(chance) * 0.16;
      if (along <= 0 || along >= 1) along = chance();
      gx[d] = along * RIGHT;
      gy[d] = bell(chance) * (chance() < 0.25 ? 9 : 3.2);
      home[d] = mine++ % circles.length;
      phase[d] = chance() * 6.283;
      pace[d] = Math.sqrt(chance());
    }
  }

  function setBloom(point) {
    from = point;
    for (let d = 0; d < count; d++) {
      const x = points.x[d], y = points.y[d];
      if (layer[d]) bloom[d] = bloomTime(x, y) + waves(x * 9, y * 5) * 0.13;
      else bloom[d] = (from ? bloomTime(x, y) * 0.8 : 0.42 + (1 - y) * 0.42) + waves(x * 9, y * 5) * 0.08;
    }
  }

  // The landscape becomes the data. It follows the trend of my story: the sky lands above it and the water below.
  const trends = Array.from({ length: 1001 }, (_, i) => {
    let sum = 0, weight = 1e-9;
    for (const m of moments) {
      const w = Math.exp(-(((i / 1000 - m.x) / 0.075) ** 2) / 2);
      sum += w * m.y;
      weight += w;
    }
    return sum / weight;
  });
  const trend = x => {
    const i = Math.floor(x * 1000);
    return trends[i] + (trends[i + 1] - trends[i]) * (x * 1000 - i);
  };
  const sample = []; // every 16th of these dots helps to fit the lines
  {
    const luck = random(1980), rank = new Float64Array(count); // from left to right
    for (let i = 0; i < 20; i++) luck();
    for (const d of land) rank[d] = points.x[d] + points.y[d] * 0.02;
    land.sort((a, b) => rank[a] - rank[b]);
    for (let i = 0; i < land.length; i += 70) {
      const group = land.slice(i, i + 70);
      const heights = group.map(() => bell(luck) * 1.32).sort((a, b) => b - a);
      for (const d of group) rank[d] = points.y[d] + (luck() - 0.5) * 0.3; // and now from top to bottom
      group.sort((a, b) => rank[a] - rank[b]).forEach((d, j) => {
        const x = 0.004 + 0.965 * Math.min(1, (i + luck() * 70) / land.length);
        let y = trend(x) + heights[j];
        if (y < 0) y = -y;
        if (y > TOP) y = 2 * TOP - y;
        gx[d] = x;
        gy[d] = y;
        gr[d] = 0.8 + 1.7 * luck() ** 5;
        home[d] = (i + j) % links.length;
        if ((i + j) % 16 === 0) sample.push({ x, y, w: 1 });
      });
    }
  }

  // ---------- the lines: straight, a good fit and an overfit
  const SAMPLES = 520, sampleX = Array.from({ length: SAMPLES }, (_, i) => (RIGHT * i) / (SAMPLES - 1));
  const line = new Float64Array(SAMPLES).fill(4), speed = new Float64Array(SAMPLES);
  let target = line, fitted = {};

  function straight(data) {
    let w = 0, mx = 0, my = 0, up = 0, along = 1e-6;
    for (const p of data) {
      w += p.w;
      mx += p.w * p.x;
      my += p.w * p.y;
    }
    mx /= w;
    my /= w;
    for (const p of data) {
      up += p.w * (p.x - mx) * (p.y - my);
      along += p.w * (p.x - mx) ** 2;
    }
    return x => my + (up / along) * (x - mx);
  }
  // Kernel regression: a smooth curve through noisy points. "reach" is how far a point can pull the curve sideways,
  // "noise" is how much it may ignore a point. A short reach and no noise give an overfit.
  function smooth(data, reach, swing, noise) {
    const n = data.length, base = straight(data), near = (a, b) => swing * swing * Math.exp(-(((a - b) / reach) ** 2) / 2);
    const L = data.map(() => new Float64Array(n));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let v = near(data[i].x, data[j].x) + (i === j ? noise / data[i].w : 0);
        for (let k = 0; k < j; k++) v -= L[i][k] * L[j][k];
        L[i][j] = i === j ? Math.sqrt(Math.max(v, 1e-9)) : v / L[j][j];
      }
    }
    const z = data.map(p => p.y - base(p.x));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < i; k++) z[i] -= L[i][k] * z[k];
      z[i] /= L[i][i];
    }
    for (let i = n - 1; i >= 0; i--) {
      for (let k = i + 1; k < n; k++) z[i] -= L[k][i] * z[k];
      z[i] /= L[i][i];
    }
    return x => data.reduce((sum, p, i) => sum + z[i] * near(x, p.x), base(x));
  }
  // points close together in time are averaged first: the same line, but hundreds of times faster
  const averages = Array.from({ length: 60 }, (_, b) => sample.filter(p => Math.min(59, Math.floor((p.x / RIGHT) * 60)) === b))
    .filter(b => b.length)
    .map(b => ({ x: b.reduce((s, p) => s + p.x, 0) / b.length, y: b.reduce((s, p) => s + p.y, 0) / b.length, w: b.length }));

  function fitLine(kind) {
    if (fitted[kind]) return fitted[kind];
    const mine = moments.map(m => ({ x: m.x, y: m.y, w: 1.4 })), theirs = visitors.map(v => ({ x: v.x, y: v.y, w: 14 }));
    let f;
    if (kind === 'line') f = straight([...mine, ...theirs, ...averages]);
    else if (kind === 'curve') f = smooth([...mine, ...theirs, ...averages], 0.07, 2.2, 2);
    else {
      const chosen = [];
      for (const p of [...mine.filter((_, i) => moments[i].size === 'big'), ...theirs, ...mine, ...sample]) {
        if (chosen.length < 64 && chosen.every(o => Math.abs(o.x - p.x) > 0.0112)) chosen.push(p);
      }
      f = smooth(chosen, 0.0125, 2.4, 0.004);
    }
    return (fitted[kind] = Float64Array.from(sampleX, x => clamp(f(x), -0.3, 10.6)));
  }

  // ---------- layout
  let plot = null, photo = null, cloud = 1, squeeze = 1;
  function resize() {
    sheet.resize();
    const stage = box('stage'), phone = view.phone;
    plot = phone
      ? { left: 20, right: view.w - 26, top: stage.top + 58, bottom: stage.bottom - 52 }
      : { left: 46, right: view.w - 50, top: stage.top + 64, bottom: stage.bottom - 66 };
    cloud = dotScale(plot);

    const top = phone ? stage.top : 0, w = Math.max(view.w, (stage.bottom - top) * points.shape), h = w / points.shape;
    photo = {
      w, h,
      x: Math.min(0, Math.max(view.w - w, view.w / 2 - w * 0.497)),
      y: Math.max(stage.bottom - h, (phone ? top + 14 : 86) - 0.165 * h),
      bottom: stage.bottom,
      clear: phone ? stage.top + 26 : stage.top + 25 // the landscape fades out below the words at the top
    };
    layoutNetwork();
    $('start').style.top = Math.min(photo.y + photo.h * 0.7, stage.bottom - 70) * view.zoom + 'px'; // the start screen sits where my shirt will be

    const busy = [{ x: X(plot, RIGHT) - 24, y: Y(plot, trend(0.97)) - 46, w: 56, h: 96, weight: 2 }]; // the end of the line
    if (!phone) busy.push({ x: plot.right - 300, y: plot.top - 46, w: 320, h: 28, weight: 3 });
    for (const [kind, weight] of [['curve', 4], ['line', 1]]) {
      fitLine(kind).forEach((y, i) => i % 8 || busy.push({ x: X(plot, sampleX[i]) - 9, y: Y(plot, y) - 6, w: 18, h: 12, weight }));
    }
    placeLabels(q, plot, moments, busy);
  }

  // The network: three columns and what comes next. The circles shrink together until every name fits.
  function layoutNetwork() {
    const phone = view.phone, low = tight(plot), top = plot.top + (phone ? 18 : 12), bottom = plot.bottom + (phone ? 34 : 30);
    const left = plot.left + (phone ? 34 : view.w * 0.08), right = plot.right - (phone ? 16 : view.w * 0.08);
    const room = m => (m.size === 'big' ? (phone || low ? 20 : 28) : m.size === 'medium' && !phone && !low ? 24 : 3);
    const need = (column, s) => column.reduce((sum, m) => sum + 2 * radius(m, plot) * s + room(m), 0) + 3 * (column.length - 1);
    squeeze = 1;
    while (squeeze > 0.4 && columns.slice(0, 3).some(c => need(c, squeeze) > bottom - top)) squeeze -= 0.04;
    columns.forEach((column, c) => {
      const gap = (bottom - top - need(column, squeeze)) / Math.max(1, column.length - 1) + 3;
      let y = top;
      for (const m of column) {
        const r = radius(m, plot) * squeeze;
        m.nx = left + ((right - left) * c) / 3;
        m.ny = m === next ? (top + bottom) / 2 : y + r;
        y += 2 * r + room(m) + gap;
      }
    });
  }

  setBloom(null);

  // ---------- time
  let mode = 'face', changed = 0, born = 0; // the picture we are in, when it began, and when the portrait began to bloom
  let face = 1, net = 0, drawn = 0; // from 0 to 1: how much we are in the portrait and the network, and how much of the line is drawn
  let tour = null, arrived = -9e9, beat = 0, drift = 0, picked = null, near = null, mouseX = -999, mouseY = -999;
  let waiting = null, asleep = 0; // the start screen, and how big the dots of the landscape already are while it is open
  const ripples = [];
  let nextRipple = 0, rippleX = 0, rippleY = 0;

  function show(kind) {
    mode = kind;
    changed = clock.now;
    pick(null);
    SOUND.change(kind);
    mark(kind);
    const { name, text } = CONTENT.captions[kind];
    tell({ name, text: text.replace('{points}', count.toLocaleString('en')) });
    if (kind !== 'net' && kind !== 'face') target = fitLine(kind);
    for (let d = 0; d < count; d++) until[d] = changed + (calm ? 0 : wait[d] * 420 + (kind === 'face' ? 0 : gx[d] * 260));
  }

  // The tour goes through all the pictures. With music it counts in bars, so that every change lands on the beat.
  const SCENES = ['face', 'line', 'curve', 'over', 'net'], SECONDS = [0, 3.6, 6, 8.6, 11, 14.4], BARS = [0, 2, 4, 6, 8, 12];
  function guide(now) {
    if (tour.music && SOUND.playing()) tour.start = now - SOUND.position() * 1000;
    const at = (now - tour.start) / 1000 / (tour.music ? SOUND.BAR : 1), marks = tour.music ? BARS : SECONDS;
    const scene = t => Math.max(0, marks.filter(m => t >= m).length - 1);
    if (scene(at) === SCENES.length) {
      const { done } = tour;
      tour = null;
      done();
      return;
    }
    if (SCENES[scene(at)] !== mode) show(SCENES[scene(at)]);
    if (tour.music) SOUND.change(SCENES[scene(at + 0.12)] || 'curve'); // the music needs a moment to get ready
  }

  // The start screen: the landscape sleeps and leaves a hole in the shape of me. After a few seconds the intro starts by itself.
  function countDown(now) {
    asleep += (0.46 - asleep) * 0.05;
    if (waiting.held()) waiting.end = Math.min(waiting.latest, waiting.end + 1000 / 60); // someone is about to press a button
    const left = Math.max(0, Math.ceil((waiting.end - now) / 1000));
    if (!left) waiting.begin(null);
    else if (left !== waiting.left) waiting.tell((waiting.left = left));
  }

  function step(now) {
    beat *= 0.88;
    if (waiting) countDown(now);
    if (tour) guide(now);
    if (clock.page !== api) return;
    const inFace = mode === 'face', inNet = mode === 'net', since = now - changed;
    const ease = (from, to, by) => (calm || Math.abs(to - from) < 0.002 ? to : from + (to - from) * by);
    net = ease(net, inNet ? 1 : 0, 0.06);
    face = ease(face, inFace ? 1 : 0, 0.07);
    drawn = ease(drawn, !inFace && (since > 850 || drawn > 0.02 || calm) ? 1 : 0, inFace ? 0.2 : 0.045);
    for (let i = 0; i < SAMPLES; i++) {
      speed[i] = calm ? 0 : (speed[i] + (target[i] - line[i]) * 0.07) * 0.8;
      line[i] = calm ? target[i] : line[i] + speed[i];
    }
    next.y = line[SAMPLES - 1];
    for (const m of all) {
      const x = inNet ? m.nx : X(plot, m.x), y = inNet ? m.ny : Y(plot, m.y), unseen = m.shown < 0.02 || calm;
      if (unseen || !inFace) {
        m.px = unseen ? x : m.px + (x - m.px) * 0.09;
        m.py = unseen ? y : m.py + (y - m.py) * 0.09;
      }
      m.shown = ease(m.shown, !inFace && (m.shown > 0.5 || since > 420 + m.x * 600 || calm) ? 1 : 0, 0.12);
    }
    if (inFace) portrait(now);
    else if (inNet) network(now);
    else graph(now);
  }

  // every dot is on a soft spring that pulls it to its place, with a little swirl at the start
  function move(d, x, y, r, now, grow, push) {
    if (calm || Number.isNaN(px[d])) {
      px[d] = x;
      py[d] = y;
      vx[d] = vy[d] = 0;
      pr[d] = calm ? r : 0;
    }
    if (now < until[d]) return;
    const dx = x - px[d], dy = y - py[d], k = pull[d], swirl = k * 0.22 * Math.max(0, 1 - (now - until[d]) / 900);
    let fx = dx * k - dy * swirl, fy = dy * k + dx * swirl;
    if (push) {
      const a = px[d] - mouseX, b = py[d] - mouseY, s = a * a + b * b;
      if (s < 5600) {
        const far = Math.sqrt(s) + 0.1, force = ((75 - far) / 75 / far) * push;
        fx += a * force;
        fy += b * force;
      }
    }
    vx[d] = (vx[d] + fx) * 0.8;
    vy[d] = (vy[d] + fy) * 0.8;
    px[d] += vx[d];
    py[d] += vy[d];
    pr[d] += (r - pr[d]) * grow;
  }

  function portrait(now) {
    const grow = waiting ? 0 : Math.min(1, (now - born) / 2000), { dark } = colours(), { grid, fine } = points;
    const mySize = (photo.w / grid.body) * 0.56, faceSize = (photo.w / grid.face) * 0.56, landSize = (photo.w / grid.land) * 0.52;
    const mouse = mouseX > -900, push = mouse ? 1.5 : 0, soft = grow < 1 ? 0.4 : 0.08, sway = view.phone ? 0.5 : 1;
    drift += ((mouse ? (mouseX / view.w - 0.5) * 2 : Math.sin(now / 2600) * 0.6) - drift) * 0.05;
    if (!calm) rain(now, mouse);
    for (let d = 0; d < count; d++) {
      const l = layer[d], x = photo.x + points.x[d] * photo.w + depth[d] * drift * sway, y = photo.y + points.y[d] * photo.h;
      if (x < -12 || x > view.w + 12) {
        px[d] = x; // off the screen, as on a phone: no need to work on it
        py[d] = y;
        pr[d] = vx[d] = vy[d] = 0;
        continue;
      }
      let r = 0;
      if (y < photo.bottom - 1) {
        let open = clamp((grow * 1.75 - bloom[d]) * 3.2, 0, 1);
        open *= 1 + 0.55 * Math.sin(3.1416 * open);
        if (!l) {
          const v = dark ? Math.max(0, 1.12 - size[d] * 1.05) : size[d];
          if (v >= 0.12) r = v * (d < fine ? mySize : faceSize) * open;
        } else {
          const swell = open < 1 ? 1 + (1 - open) * 0.5 * waves(points.x[d] * 9 - now / 1100, points.y[d] * 6) : 1; // it breathes while it sleeps
          const least = points.y[d] > 0.985 ? 0 : asleep; // the lowest row would leave loose dots in the empty shape
          open = least * swell + (1 - least) * open;
          r = size[d] * landSize * open;
          if (!calm && l < 3) r = water(d, x, y, r, now, landSize * 1.02 * Math.min(1, open));
          else if (!calm && l > 5) r *= 1 + 0.42 * waves(points.x[d] * 7 - now / 5200, points.y[d] * 6);
          if (beat > 0.05) r *= 1 + beat * 0.3;
          r *= clamp((y - photo.clear) / 56, 0, 1);
        }
      }
      move(d, x, y, r, now, soft, push);
    }
  }
  // rings on the lake: now and then by themselves, and wherever the mouse goes
  function rain(now, mouse) {
    if (now > nextRipple) {
      nextRipple = now + 1300;
      ripples.push([view.w * (0.06 + Math.random() * 0.88), photo.y + photo.h * (0.62 + Math.random() * 0.34), now, 0.7]);
    }
    if (mouse && Math.hypot(mouseX - rippleX, mouseY - rippleY) > 34) {
      rippleX = mouseX;
      rippleY = mouseY;
      ripples.push([mouseX, mouseY, now, 1]);
    }
    while (ripples.length > 9 || (ripples[0] && now - ripples[0][2] > 2200)) ripples.shift();
  }
  function water(d, x, y, r, now, most) {
    r *= 1 + 0.3 * Math.sin(now / 620 + points.x[d] * 46 + points.y[d] * 120);
    for (const [rx, ry, since, strength] of ripples) {
      const age = (now - since) / 1000, a = x - rx, b = (y - ry) * 2.3, e = (Math.sqrt(a * a + b * b) - age * 150 - 8) / 15;
      if (e > -2.4 && e < 2.4) r *= 1 + strength * 1.15 * Math.exp(-e * e) * Math.max(0, 1 - age / 2.2);
    }
    return Math.min(r, most);
  }

  function graph(now) {
    const push = mouseX > -900 ? 1.1 : 0, wide = plot.right - plot.left, high = (plot.bottom - plot.top) / TOP;
    const small = view.phone ? 0.5 : 0.52 * cloud, stray = (1 + beat * 1.6) * (view.phone ? 1 : cloud / 1.4);
    for (let d = 0; d < count; d++) {
      const x = plot.left + gx[d] * wide;
      if (layer[d]) move(d, x, plot.bottom - gy[d] * high, gr[d] * cloud, now, 0.08, push);
      else {
        const u = (gx[d] / RIGHT) * (SAMPLES - 1), i = Math.min(SAMPLES - 2, u | 0), y = line[i] + (line[i + 1] - line[i]) * (u - i);
        move(d, x, plot.bottom - y * high + gy[d] * stray, small, now, 0.08, push);
      }
    }
  }

  function network(now) {
    const small = view.phone ? 1.05 : 1.25 * cloud, hurry = (1 + beat * 2) / 54;
    for (let d = 0; d < count; d++) {
      if (!layer[d]) {
        const m = circles[home[d]], far = Math.max(0, radius(m, plot) * squeeze - 1.4) * pace[d], angle = phase[d] + now / 2600;
        move(d, m.nx + Math.cos(angle) * far, m.ny + Math.sin(angle) * far, 0.7, now, 0.08, 0);
        continue;
      }
      const [from, to] = links[home[d]];
      if (!calm) phase[d] += pace[d] * hurry;
      if (phase[d] > 1) {
        phase[d] = 0;
        if (net > 0.98) {
          px[d] = from.nx;
          py[d] = from.ny;
          vx[d] = vy[d] = 0;
        }
      }
      move(d, from.nx + (to.nx - from.nx) * phase[d], from.ny + (to.ny - from.ny) * phase[d], small, now, 0.08, 0);
    }
  }

  // ---------- drawing
  function draw(now) {
    const c = colours(), phone = view.phone;
    const ink = Math.max(0, 1 - face * 2.2), graphInk = ink * Math.max(0, 1 - net * 1.8), netInk = ink * Math.max(0, net * 1.8 - 0.8);
    DOTS.begin();
    for (let k = 0, last = -1; k < count; k++) {
      const d = order[k];
      if (shade[d] !== last) {
        last = shade[d];
        if (last) DOTS.colour(SHADES[last], 1 - (1 - face) * (0.12 - net * 0.1));
        else DOTS.colour(c.ink, 1 - (1 - face) * (1 - net) * 0.45);
      }
      if (pr[d] > 0.12) DOTS.dot(px[d], py[d], pr[d]);
    }
    DOTS.end();

    q.clearRect(0, 0, view.w, view.h);
    if (graphInk > 0.01) {
      q.globalAlpha = graphInk;
      q.strokeStyle = c.hair;
      q.lineWidth = 1;
      q.beginPath();
      for (const m of moments) {
        if (m.size !== 'big') continue;
        q.moveTo(Math.round(m.px) + 0.5, m.py + radius(m, plot) * m.shown);
        q.lineTo(Math.round(m.px) + 0.5, plot.bottom);
      }
      q.stroke();
      drawAxes(q, plot, moments);
      if (!phone) drawLegend(q, plot);
      if (!visitors.length && !tour) {
        q.globalAlpha = graphInk * clamp((now - changed - 1600) / 600, calm ? 1 : 0, 1);
        drawHint(q, plot);
      }
      if (drawn > 0.01) {
        q.globalAlpha = graphInk;
        drawLine(c, Math.max(2, Math.ceil(SAMPLES * Math.min(1, drawn * 1.03))));
      }
    }
    if (netInk > 0.01) drawNetwork(c, netInk);
    q.globalAlpha = 1;
    for (const m of all) drawMoment(c, m, now);
    for (const m of all) drawName(c, m, calm ? 1 : clamp((now - arrived - 450) / 400, 0, 1));
    if (face < 0.4 && net < 0.4) drawVisitors(q, plot);
    q.globalAlpha = 1;
  }

  function drawLine(c, length) {
    const over = mode === 'over', phone = view.phone;
    q.beginPath();
    for (let i = 0; i < length; i++) q.lineTo(X(plot, sampleX[i]), Y(plot, line[i]));
    q.lineCap = 'butt';
    q.lineJoin = 'round';
    q.strokeStyle = c.ground;
    q.lineWidth = over ? 5 : phone ? 6 : 8;
    q.stroke();
    q.strokeStyle = c.ink;
    q.lineWidth = (over ? 1.8 : phone ? 2.4 : 3.4) + beat * 1.6;
    q.stroke();
  }

  function drawNetwork(c, ink) {
    q.globalAlpha = ink * 0.75;
    q.strokeStyle = c.hair;
    q.lineWidth = 1;
    q.beginPath();
    for (const [from, to] of links) {
      q.moveTo(from.nx, from.ny);
      q.lineTo(to.nx, to.ny);
    }
    q.stroke();
    q.globalAlpha = ink;
    if (picked) {
      q.strokeStyle = c.blue;
      q.lineWidth = 1.4;
      q.beginPath();
      for (const [from, to] of links) {
        if (from !== picked && to !== picked) continue;
        q.moveTo(from.nx, from.ny);
        q.lineTo(to.nx, to.ny);
      }
      q.stroke();
    }
    const phone = view.phone, top = plot.top + (phone ? 18 : 12) - (phone ? 13 : 23);
    CONTENT.columns.forEach((name, i) => {
      write(q, name, columns[i][0].nx, i === 3 ? next.ny - 30 : top, { size: phone ? 12.5 : 15, align: 'center' });
    });
  }

  function drawMoment(c, m, now) {
    if (m.shown < 0.02) return;
    const active = m === near || m === picked, small = m.size === 'small', shrink = 1 + (squeeze - 1) * net;
    let r = radius(m, plot) * shrink * m.shown * (active ? (small ? 1.6 : 1.12) : 1);
    if (m.size === 'big') r *= 1 + beat * 0.14;
    if (m === next) {
      if (!calm) {
        const wave = (now / 2400) % 1;
        q.globalAlpha = (1 - wave) * m.shown;
        ring(q, m.px, m.py, r + wave * 20, c.blue, 2);
        q.globalAlpha = 1;
      }
      disc(q, m.px, m.py, r, c.ground);
      ring(q, m.px, m.py, r, c.blue, 2.5);
      return;
    }
    disc(q, m.px, m.py, r + (small ? 1.5 : 3) * m.shown, c.ground);
    disc(q, m.px, m.py, r, c[m.colour]);
  }

  function drawName(c, m, ink) {
    if (m === picked || m.shown < 0.5) return;
    const phone = view.phone, inNet = net >= 0.5, big = m.size === 'big', low = tight(plot);
    q.globalAlpha = ink * Math.abs(2 * net - 1) * (m.shown * 2 - 1);
    if (!inNet && m.label) return drawLabel(q, plot, m);
    if (m === next ? inNet || phone : m !== near && !(inNet && (big || (m.size === 'medium' && !phone && !low)))) return;
    const r = radius(m, plot) * (1 + (squeeze - 1) * net);
    const size = inNet ? (phone ? 12.5 : big && !low ? 17 : 14) : 14, weight = big || (phone && inNet) ? 600 : 500;
    const half = textWidth(q, m.name, size, weight) / 2 + (phone ? 12 : 4);
    const y = inNet ? m.py + r + (phone ? 14 : low ? 15 : 19) : m === next ? m.py + r + 20 : m.py - r - 12;
    write(q, m.name, clamp(m.px, half, view.w - half), y, { size, weight, colour: c.ink, align: 'center', halo: true });
  }

  // ---------- mouse, touch and keyboard
  function pick(m) {
    picked = m;
    if (!m) return closeCard();
    const x = mode === 'net' ? m.nx : X(plot, m.x), y = mode === 'net' ? m.ny : Y(plot, m === next ? target[SAMPLES - 1] : m.y);
    openCard(m, x, y, radius(m, plot), view.w - 14);
  }
  function under(x, y) {
    if (mode === 'face') return null;
    let best = null, reach = view.phone ? 20 : 14;
    for (const m of all) {
      const far = Math.hypot(m.px - x, m.py - y) - radius(m, plot);
      if (far < reach) {
        reach = far;
        best = m;
      }
    }
    return best;
  }
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    mouseX = e.clientX / view.zoom;
    mouseY = e.clientY / view.zoom;
    near = under(mouseX, mouseY);
    canvas.style.cursor = near || mode === 'face' ? 'pointer' : mode === 'net' ? 'default' : 'crosshair';
  });
  canvas.addEventListener('pointerleave', () => {
    mouseX = mouseY = -999;
    near = null;
  });
  // a click or a tap. A swipe is neither, so nobody adds a point by trying to scroll.
  canvas.addEventListener('click', e => {
    const x = e.clientX / view.zoom, y = e.clientY / view.zoom, m = under(x, y);
    if (waiting) return waiting.begin({ x: e.clientX, y: e.clientY });
    takeOver();
    if (m) {
      SOUND.ping(m.y);
      pick(picked === m ? null : m);
    } else if (picked) pick(null);
    else if (mode === 'face') show('curve');
    else if (mode !== 'net') {
      const at = (x - plot.left) / (plot.right - plot.left), height = ((plot.bottom - y) / (plot.bottom - plot.top)) * TOP;
      if (at < 0 || at > 0.98 || height < 0 || height > TOP + 0.2) return;
      visitors.push({ x: at, y: height });
      fitted = {};
      target = fitLine(mode);
      SOUND.ping(height);
      tell(CONTENT.captions.added);
    }
  });
  const inOrder = [...all].sort((a, b) => a.x - b.x);
  walk(canvas, () => inOrder, () => picked, m => {
    if (m) {
      takeOver();
      if (mode === 'face') show('curve');
      SOUND.ping(m.y);
    }
    pick(m);
  });
  function takeOver() {
    tour = waiting = null;
    api.onTakeOver();
  }

  const api = {
    step, draw, resize,
    onTakeOver() {}, // main.js wants to know when a visitor takes over from the tour
    show(kind) {
      tour = waiting = null;
      show(kind);
    },
    // show the start screen until someone chooses or the time is over
    wait({ seconds, held, tell: count, begin }) {
      const end = clock.now + seconds * 1000;
      waiting = { end, latest: end + 5000, left: null, held, tell: count, begin };
      asleep = 0;
      show('face');
    },
    // go through all the pictures, then call "done". "point": where on the screen the portrait starts to bloom
    tour(done, music, point) {
      setBloom(point ? { x: (point.x / view.zoom - photo.x) / photo.w, y: (point.y / view.zoom - photo.y) / photo.h } : null);
      if (!point) asleep = 0;
      waiting = null;
      tour = { start: clock.now, music, done };
      born = clock.now;
      fitted = {};
      show('face');
    },
    // the dots come flying in from the Train page
    arrive(from) {
      born = clock.now - 9000; // the portrait is already open
      arrived = clock.now;
      face = net = drawn = 0;
      px.set(from.x);
      py.set(from.y);
      pr.set(from.r);
      vx.fill(0);
      vy.fill(0);
      fitted = {};
      for (const m of all) Object.assign(m, from.moments[m.name]);
    },
    close: () => pick(null),
    leave() {
      tour = waiting = null;
      pick(null);
      mouseX = -999;
      near = null;
    },
    data: { x: gx, y: gy, size: gr }, // where the landscape dots sit on the graph
    places: () => ({ x: px, y: py, r: pr, moments: Object.fromEntries(all.map(m => [m.name, { px: m.px, py: m.py, shown: m.shown }])) }),
    beat(v) {
      if (!calm) beat = Math.max(beat, v);
    }
  };
  return api;
})();

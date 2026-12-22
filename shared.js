// What the graph (graph.js) and the Train page (train.js) share:
// my story, the colours, the timeline, the labels, the cards and the clock.
window.SHARED = (() => {
  'use strict';
  const { CONTENT, DOTS } = window;
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // this visitor asked for less motion
  const touch = matchMedia('(pointer: coarse)').matches;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // ---------- chance: the same "random" numbers on every visit and in every browser
  const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bell = rnd => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
  // slow, smooth waves for the shimmer of the landscape
  const waves = (a, b) =>
    (Math.sin(a * 1.3 + b * 2.1) + Math.sin(a * 2.7 - b * 1.7 + 1.3) * 0.7 + Math.sin(a * 0.8 + b * 4.3 + 4) * 0.6) / 2.3;

  // ---------- time: busy years get more room, and the right end moves along with the calendar
  const date = new Date();
  const today = date.getFullYear() + (date.getMonth() + date.getDate() / 31) / 12;
  const RIGHT = 0.985; // where the line ends, if the left side is 0 and the right side is 1
  const END = Math.max(2027.2, today + 0.25);
  const STOPS = [[2001, 0], [2017, 0.065], [2019, 0.105], [2022, 0.31], [2024, 0.49], [END, RIGHT]];
  function timeToX(t) {
    for (let i = 1; i < STOPS.length; i++) {
      const [t0, x0] = STOPS[i - 1], [t1, x1] = STOPS[i];
      if (t <= t1) return x0 + ((x1 - x0) * (t - t0)) / (t1 - t0);
    }
    return 1;
  }
  function year(text, end) {
    if (text === 'now') return today;
    const [y, m] = text.split('-').map(Number);
    return y + (m - (end ? 0 : 1)) / 12;
  }
  const years = [];
  for (let y = 2019; y <= END; y++) years.push({ x: timeToX(y), name: y + 0.35 <= END ? String(y) : '' });

  // ---------- my story, read from content.js
  const COLOUR = { study: 'ink', life: 'ink', work: 'blue', stage: 'pink', built: 'green' };
  const RADIUS = { big: 16, medium: 7, small: 4.4 };
  const story = CONTENT.story.map(e => ({
    ...e,
    colour: COLOUR[e.kind],
    radius: e.radius || RADIUS[e.size],
    x: timeToX(year(e.dot || e.start)),
    y: e.comfort,
    bar: e.end && [timeToX(year(e.start)), timeToX(year(e.end, true))]
  }));
  const next = { ...CONTENT.next, size: 'next', colour: 'blue', radius: 12, x: RIGHT, y: 8 };
  const visitors = []; // points that a visitor added

  // ---------- the dots of the portrait, unpacked from points.js
  const SHADES = [
    '', '', '#19B3BF', '#62D0CF', '#2D62F0', '#4C93FF', '#17976A', '#0F7F7A', '#6CCB8E', '#A6D96C', '#7E8DF2', '#A79AF6',
    '#FF8DB4', '#FFB59E', '#8DB6FF', '#B7A9FF'
  ];
  const points = (() => {
    const { shape, landscape, body, face } = window.POINTS;
    const count = landscape.size.length + body.size.length + face.size.length;
    const p = {
      count, shape,
      x: new Float32Array(count), y: new Float32Array(count), size: new Float32Array(count),
      layer: new Uint8Array(count), // 1 to 7 for the landscape, 0 for me
      shade: new Uint8Array(count), // which of the SHADES, 0 for me
      fine: landscape.size.length + body.size.length, // from here on, the dots of my face and hair, which are smaller
      grid: { land: landscape.columns, body: body.columns, face: face.columns }
    };
    let i = 0;
    for (const { columns, rows, where, size, colour } of [landscape, body, face]) {
      const first = i;
      for (let w = 0, place = 0; w < where.length; w += 2) {
        place += where[w];
        for (let k = where[w + 1]; k > 0; k--, i++, place++) {
          p.x[i] = ((place % columns) + 0.5) / columns;
          p.y[i] = (Math.floor(place / columns) + 0.5) / rows;
          p.size[i] = parseInt(size[i - first], 32) / 31;
        }
      }
      if (colour) for (let c = 0, at = first; c < colour.length; c += 2) p.layer.fill(colour[c], at, (at += colour[c + 1]));
    }
    for (let d = 0; d < count; d++) {
      const c = p.layer[d];
      if (c) p.shade[d] = c * 2 + (waves(p.x[d] * 13 + c * 3, p.y[d] * 11) > 0.16 ? 1 : 0);
    }
    // colour by colour, and me on top
    p.order = Array.from({ length: count }, (_, d) => d).sort((a, b) => (p.shade[a] || 99) - (p.shade[b] || 99) || a - b);
    return p;
  })();

  // ---------- colours, read from style.css
  let palette, theme;
  function colours() {
    if (theme !== root.className) {
      theme = root.className;
      const css = getComputedStyle(root);
      palette = { dark: root.classList.contains('dark') };
      for (const name of ['ground', 'ink', 'grey', 'hair', 'blue', 'pink', 'green']) palette[name] = css.getPropertyValue('--' + name).trim();
    }
    return palette;
  }

  // ---------- sizes: everything is drawn for a laptop. On a big screen the text grows (see style.css) and the drawing follows.
  const view = { w: 0, h: 0, zoom: 1, phone: false };
  const narrow = matchMedia('(max-width: 34.99em), (max-width: 43.74em) and (min-height: 32.51em)'); // a phone, as in style.css
  function fit() {
    view.zoom = parseFloat(getComputedStyle(root).fontSize) / 16;
    view.w = innerWidth / view.zoom;
    view.h = innerHeight / view.zoom;
    view.phone = narrow.matches;
    DOTS.size(view.w, view.h, view.zoom);
  }
  function box(id) {
    const r = $(id).getBoundingClientRect(), z = view.zoom;
    return { left: r.left / z, right: r.right / z, top: r.top / z, bottom: r.bottom / z, w: r.width / z, h: r.height / z };
  }
  function paper(canvas) {
    const q = canvas.getContext('2d');
    const resize = () => {
      const sharp = Math.min(devicePixelRatio || 1, view.phone ? 3 : 2) * view.zoom;
      canvas.width = Math.round(view.w * sharp);
      canvas.height = Math.round(view.h * sharp);
      q.setTransform(sharp, 0, 0, sharp, 0, 0);
    };
    return { q, resize };
  }

  // ---------- drawing that both pages need
  const TOP = 10.4; // the highest value that fits on the graph
  const X = (plot, x) => plot.left + x * (plot.right - plot.left);
  const Y = (plot, y) => plot.bottom - (y / TOP) * (plot.bottom - plot.top);
  const tight = plot => !view.phone && plot.bottom - plot.top < 270; // not enough height for the grey lines
  // a bigger graph gets bigger dots, so it looks equally full on every screen
  function dotScale(plot) {
    const area = (plot.right - plot.left) * (plot.bottom - plot.top);
    return view.phone ? 0.95 : 1.4 * clamp(Math.sqrt(area / 480000), 0.85, 1.6);
  }

  function radius(m, plot) {
    const high = plot.bottom - plot.top, big = m.size === 'big';
    if (view.phone) return m.radius * (big ? 0.62 * clamp(high / 190, 0.75, 1) : 0.85);
    return m.radius * (big ? clamp(high / 460, 0.72, 1) : 1);
  }
  // the names on the graph: big ones are bigger, and on a small phone everything is a little smaller
  const nameSize = (m, plot) => (view.phone ? (plot.bottom - plot.top < 200 ? 12.5 : 14) : m.size !== 'big' ? 14 : tight(plot) ? 16 : 20);
  function textWidth(q, text, size = 14, weight = 400) {
    q.font = `${weight} ${size}px Host, sans-serif`;
    return q.measureText(text).width;
  }
  function write(q, text, x, y, { size = 14, weight = 400, colour = colours().grey, align = 'left', halo = false } = {}) {
    q.font = `${weight} ${size}px Host, sans-serif`;
    q.textAlign = align;
    if (halo) {
      q.lineWidth = 5;
      q.lineJoin = 'round';
      q.strokeStyle = colours().ground;
      q.strokeText(text, x, y);
    }
    q.fillStyle = colour;
    q.fillText(text, x, y);
  }
  function disc(q, x, y, r, fill) {
    q.beginPath();
    q.arc(x, y, r, 0, 7);
    q.fillStyle = fill;
    q.fill();
  }
  function ring(q, x, y, r, stroke, width) {
    q.beginPath();
    q.arc(x, y, r, 0, 7);
    q.lineWidth = width;
    q.strokeStyle = stroke;
    q.stroke();
  }

  // the years, a bar for everything that lasted, and the name of the vertical axis
  function drawAxes(q, plot, moments, shortYears) {
    const c = colours(), phone = view.phone, left = plot.left - (phone ? 2 : 14) + 0.5, right = plot.right + (phone ? 8 : 18);
    const lane = { ink: phone ? 4 : 5, blue: phone ? 9 : 11, pink: phone ? 14 : 17 };
    q.lineWidth = 1;
    q.lineCap = 'butt';
    q.strokeStyle = c.hair;
    q.beginPath();
    q.moveTo(left, plot.bottom + 0.5);
    q.lineTo(right, plot.bottom + 0.5);
    for (const { x } of years) {
      const at = Math.round(X(plot, x)) + 0.5;
      q.moveTo(at, plot.bottom);
      q.lineTo(at, plot.bottom + (phone ? 19 : 24));
    }
    q.stroke();
    for (const m of moments) {
      if (!m.bar) continue;
      const from = X(plot, m.bar[0]), to = X(plot, m.bar[1]);
      q.fillStyle = c[m.colour];
      q.fillRect(from, plot.bottom + lane[m.colour], Math.max(0, (to - from) * m.shown - 1.5), phone ? 3 : 4);
    }
    let free = 0; // a year without enough room is left out
    for (const { x, name } of years) {
      const text = phone || shortYears ? '’' + name.slice(2) : name, at = X(plot, x) + (phone ? 1 : 0), size = phone ? 12.5 : 14;
      if (!name || at < free) continue;
      write(q, text, at, plot.bottom + (phone ? 32 : 43), { size });
      free = at + textWidth(q, text, size) + 3;
    }
    const tip = plot.top - (phone ? 8 : 16);
    q.lineWidth = 1;
    q.strokeStyle = c.grey;
    q.beginPath();
    q.moveTo(left, plot.bottom);
    q.lineTo(left, tip);
    q.moveTo(left - 4, tip + 6);
    q.lineTo(left, tip);
    q.lineTo(left + 4, tip + 6);
    q.stroke();
    write(q, CONTENT.axis, left + 10, tip + 6, { size: phone ? 12.5 : 14, weight: 500, colour: c.ink, halo: true });
  }
  const LEGEND = [['Studied', 'ink'], ['Worked', 'blue'], ['On stage', 'pink'], ['Built', 'green']];
  function drawLegend(q, plot, hollow) {
    const c = colours(), wide = name => textWidth(q, name) + 32;
    const room = plot.right - plot.left - textWidth(q, CONTENT.axis, 14, 500) - 40;
    let names = hollow ? [...LEGEND, [hollow, 'ink']] : LEGEND;
    if (names.reduce((sum, [name]) => sum + wide(name), 0) > room) names = hollow && wide(hollow) < room ? names.slice(-1) : [];
    let x = plot.right + 18;
    for (const [name, colour] of [...names].reverse()) {
      write(q, name, x, plot.top - 22, { align: 'right' });
      x -= textWidth(q, name) + 11;
      if (name === hollow) ring(q, x, plot.top - 27, 4, c[colour], 2);
      else disc(q, x, plot.top - 27, 4.8, c[colour]);
      x -= 21;
    }
  }
  const HINT = (touch ? 'Tap ' : 'Click ') + CONTENT.hint;
  function drawHint(q, plot) {
    if (view.phone && plot.bottom - plot.top < 150) return;
    write(q, HINT, plot.right + (view.phone ? 8 : 18), plot.bottom - 11, { size: view.phone ? 12.5 : 14, align: 'right' });
  }
  function drawVisitors(q, plot) {
    const c = colours();
    for (const v of visitors) {
      disc(q, X(plot, v.x), Y(plot, v.y), 6, c.ink);
      ring(q, X(plot, v.x), Y(plot, v.y), 6, c.blue, 2.5);
    }
  }
  function drawLabel(q, plot, m) {
    const { align, detail } = m.label, x = m.px + m.label.x, y = m.py + m.label.y;
    write(q, m.name, x, y, { size: nameSize(m, plot), weight: m.size === 'big' ? 600 : 500, colour: colours().ink, align, halo: true });
    if (detail) write(q, m.detail, x, y + 19, { align, halo: true });
  }

  // ---------- labels: each one tries many places around its dot and takes the best one.
  // It costs a lot to cover something. It also costs to be closer to another dot, because then it looks like the name of that dot.
  const overlap = (a, b) =>
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const around = (r, w, h) => [
    [r, -h / 2, 'left'], [r, -h / 2 - 9, 'left'], [r, -h / 2 + 9, 'left'],
    [-r - w, -h / 2, 'right'], [-r - w, -h / 2 - 9, 'right'], [-r - w, -h / 2 + 9, 'right'],
    [-w / 2, -r - h, 'center'], [-w / 2, r, 'center'], [r - 6, r - 10, 'left'], [6 - r - w, r - 10, 'right'],
    [r - 6, -r - h + 8, 'left'], [6 - r - w, -r - h + 8, 'right'],
    [-w * 0.8, r, 'right'], [-w * 0.2, r, 'left'], [-w * 0.8, -r - h, 'right'], [-w * 0.2, -r - h, 'left'],
    [-w * 0.8, r + 16, 'right'], [-w / 2, r + 16, 'center'], [-w * 0.2, r + 16, 'left'],
    [-w * 0.8, -r - h - 14, 'right'], [-w * 0.2, -r - h - 14, 'left']
  ];
  function placeLabels(q, plot, moments, busy, { small = false, right = view.w - 6 } = {}) {
    const phone = view.phone, taken = [...busy], first = m => (m.size === 'big' ? -m.x : m.x + 1);
    const words = textWidth(q, CONTENT.axis, 14, 500) + 40, hint = textWidth(q, HINT) + 10;
    taken.push({ x: plot.left - 16, y: plot.top - 30, w: words, h: 36, weight: 3 });
    taken.push({ x: plot.right + 18 - hint, y: plot.bottom - 25, w: hint, h: 18, weight: 1.5 });
    const dots = moments.map(m => ({ m, x: X(plot, m.x), y: Y(plot, m.y), r: radius(m, plot) }));
    for (const { x, y, r } of dots) taken.push({ x: x - r - 1, y: y - r - 1, w: 2 * r + 2, h: 2 * r + 2, weight: 2.5 });
    const gap = (box, dot) =>
      Math.hypot(Math.max(box.x - dot.x, 0, dot.x - box.x - box.w), Math.max(box.y - dot.y, 0, dot.y - box.y - box.h)) - dot.r;
    const confusing = (box, m) => {
      const own = gap(box, dots.find(d => d.m === m));
      return dots.reduce((sum, d) => sum + (d.m !== m && gap(box, d) < own + 3 ? (d.m.size === 'small' ? 30 : 220) : 0), 0);
    };
    for (const m of [...moments].sort((a, b) => first(a) - first(b))) {
      const big = m.size === 'big';
      if (!big && (m.size !== 'medium' || phone || small)) {
        m.label = null;
        continue;
      }
      const x = X(plot, m.x), y = Y(plot, m.y), r = radius(m, plot) + (big ? 8 : 6);
      const nameWidth = textWidth(q, m.name, nameSize(m, plot), big ? 600 : 500);
      let best = null;
      for (const detail of big && !phone && !small && !tight(plot) ? [true, false] : [false]) {
        const w = Math.max(nameWidth, detail ? textWidth(q, m.detail) : 0) + 6, h = detail ? 42 : big && !phone ? 22 : 18;
        let here = null;
        around(r, w, h).forEach(([dx, dy, align], i) => {
          const spot = { x: x + dx, y: y + dy, w, h, detail, align };
          if (spot.x < 4 || spot.x + w > right || spot.y < plot.top - (phone ? 16 : 22) || spot.y + h > plot.bottom + 4) return;
          spot.cost = taken.reduce((sum, t) => sum + overlap(spot, t) * t.weight, i * 0.4) + confusing(spot, m);
          if (!here || spot.cost < here.cost) here = spot;
        });
        if (here && (!best || here.cost < best.cost)) best = here;
        if (best && best.cost < 30) break;
      }
      if (!best) best = { x: x + r, y: y - 11, w: nameWidth, h: 22, detail: false, align: 'left', cost: 0 };
      // a label with no good place stays away until someone points at its dot
      const { align, detail } = best, anchor = { left: 3, center: best.w / 2, right: best.w - 3 }[align];
      const label = { x: best.x - x + anchor, y: best.y - y + (phone || !big ? 14 : 18), detail, align };
      m.label = best.cost > (big ? 900 : 160) ? null : label;
      if (m.label) taken.push({ x: best.x - 7, y: best.y - 3, w: best.w + 14, h: best.h + 6, weight: 6 });
    }
  }

  // ---------- the card that opens when someone picks a dot
  const card = $('card');
  function closeCard() {
    card.className = '';
  }
  function openCard(m, x, y, r, right) {
    const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
    const words = document.createElement('div');
    card.replaceChildren();
    if (m.photo) card.append(Object.assign(new Image(560, 418), { src: m.photo, alt: m.photoText || '' }));
    words.append(make('b', m.name));
    if (m.detail) words.append(make('span', m.detail));
    if (m.text) words.append(make('p', m.text));
    if (m.size === 'next') words.append(Object.assign(make('a', 'Email me'), { href: 'mailto:' + CONTENT.email }));
    card.append(words);
    card.className = 'open';
    const z = view.zoom, w = card.offsetWidth / z, h = card.offsetHeight / z, stage = box('stage');
    let left = x + r + 12, top = y - h / 2;
    if (left + w > right) left = x - r - 12 - w;
    if (view.phone) {
      left = x - w / 2;
      top = y + r + 12;
      if (top + h > stage.bottom) top = y - r - 12 - h;
      top = clamp(top, stage.top + 8, Math.max(stage.top + 8, view.h - h - 12));
    }
    card.style.left = clamp(left, 12, view.w - w - 12) * z + 'px';
    card.style.top = clamp(top, 12, Math.max(12, view.h - h - 12)) * z + 'px';
  }
  // the arrow keys walk from moment to moment, and a screen reader says what is there
  function walk(canvas, list, picked, pick) {
    canvas.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const all = list(), now = all.indexOf(picked());
      const m = all[(now < 0 ? (step > 0 ? 0 : all.length - 1) : now + step + all.length) % all.length];
      pick(m);
      $('say').textContent = [m.name, m.detail, m.text].filter(Boolean).join('. ');
    });
    canvas.addEventListener('blur', () => {
      if (!card.contains(document.activeElement) && !card.matches(':hover')) pick(null);
    });
  }

  // ---------- the tabs, and the line of text under them
  function mark(view) {
    for (const tab of document.querySelectorAll('[data-view]')) tab.setAttribute('aria-pressed', tab.dataset.view === view);
  }
  function tell({ name = '', text }) {
    const [lead, rest] = $('log').children;
    lead.textContent = name;
    rest.textContent = text;
    if (!calm && $('log').animate) $('log').animate([{ opacity: 0 }, { opacity: 1 }], 450);
  }

  // ---------- one clock for both pages
  // It moves in steps of 1/60 second, whatever the screen does. It stands still while the page is paused or the
  // tab is hidden, so nobody misses the intro because they opened the link in a background tab.
  const STEP = 1000 / 60;
  const clock = { now: 0, held: false, page: null };
  let last = 0, due = 0, slow = 0;
  function tick(time) {
    requestAnimationFrame(tick);
    const gap = Math.min(50, time - last);
    last = time;
    if (!clock.page) return;
    due = clock.held ? 0 : due + gap;
    while (due > STEP - 1) {
      due -= STEP;
      clock.now += STEP;
      clock.page.step(clock.now);
    }
    clock.page.draw(clock.now);
    // on a slow device the dots get a little less sharp, instead of the whole page getting slow
    slow = gap > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 50) {
      slow = 0;
      if (DOTS.coarser()) DOTS.size(view.w, view.h, view.zoom);
    }
  }
  function resize() {
    fit();
    if (!clock.page) return;
    clock.page.close();
    clock.page.resize();
    clock.page.draw(clock.now);
  }

  return {
    CONTENT, $, calm, touch, clamp, random, bell, waves, RIGHT, END, TOP, story, next, visitors, points, SHADES, colours, view, box, paper,
    X, Y, tight, dotScale, radius, textWidth, write, disc, ring, drawAxes, drawLegend, drawHint, drawVisitors, drawLabel, placeLabels,
    openCard, closeCard, walk, mark, tell, clock, resize, start: () => requestAnimationFrame(tick)
  };
})();

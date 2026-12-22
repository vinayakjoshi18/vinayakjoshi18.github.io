// The music: trance at 132 beats per minute, made live in the browser. There is no audio file.
// Every view has its own arrangement (MIX). It stays silent until someone presses "Play sound".
window.SOUND = (() => {
  'use strict';
  const NOTE = 60 / 132 / 4; // one sixteenth note, in seconds
  const BAR = 16 * NOTE;
  const MIX = {
    face: { pad: 1.25, arp: 0.62, cut: 1500, kick: 0, bass: 0, hat: 0, clap: 0, lead: 0 },
    line: { pad: 0.45, arp: 0.5, cut: 2000, kick: 1, bass: 0.7, hat: 0.25, clap: 0, lead: 0 },
    curve: { pad: 0.7, arp: 0.9, cut: 4200, kick: 1, bass: 1, hat: 0.8, clap: 0.7, lead: 0 },
    over: { pad: 0.3, arp: 1, cut: 7500, kick: 0, bass: 0.5, hat: 1, clap: 0, lead: 0 },
    net: { pad: 0.9, arp: 0.9, cut: 9500, kick: 1, bass: 1, hat: 1, clap: 1, lead: 0.9 }
  };
  // notes are numbers, as on a keyboard: 69 is the A of a tuning fork
  const CHORDS = [[54, 57, 61, 66], [50, 57, 62, 66], [57, 61, 64, 69], [52, 59, 64, 68]];
  const ROOTS = [30, 26, 33, 28];
  const PATTERN = [0, 2, 1, 3, 2, 0, 3, 1, 0, 3, 2, 1, 3, 2, 0, 3];
  const MELODY = [
    73, 0, 0, 71, 0, 0, 69, 0, 71, 0, 0, 73, 0, 0, 76, 0, 74, 0, 0, 73, 0, 0, 69, 0, 66, 0, 0, 69, 0, 0, 71, 0,
    73, 0, 0, 76, 0, 0, 81, 0, 80, 0, 0, 76, 0, 0, 73, 0, 71, 0, 0, 73, 0, 0, 71, 0, 68, 0, 0, 71, 0, 0, 76, 0
  ];

  // ---------- the band: all the instruments, connected to "out"
  function makeBand(ctx, out) {
    const pitch = n => 440 * 2 ** ((n - 69) / 12);
    const random = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(11);

    // building blocks
    function volume(value, to) {
      const node = ctx.createGain();
      node.gain.value = value;
      if (to) node.connect(to);
      return node;
    }
    function filter(type, frequency, sharpness, to) {
      const node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = frequency;
      node.Q.value = sharpness;
      node.connect(to);
      return node;
    }
    function side(value, to) {
      if (!ctx.createStereoPanner) return volume(1, to);
      const node = ctx.createStereoPanner();
      node.pan.value = value;
      node.connect(to);
      return node;
    }
    function wave(type, note, time, length, to, detune = 0) {
      const node = ctx.createOscillator();
      node.type = type;
      node.frequency.value = pitch(note);
      node.detune.value = detune;
      node.connect(to);
      node.start(time);
      node.stop(time + length);
      return node;
    }
    function hit(to, time, attack, loud, decay) {
      const node = volume(0, to);
      node.gain.setValueAtTime(0, time);
      node.gain.linearRampToValueAtTime(loud, time + attack);
      node.gain.exponentialRampToValueAtTime(0.0006, time + attack + decay);
      return node;
    }
    function hiss(time, length, to) {
      const node = ctx.createBufferSource();
      node.buffer = noise;
      node.start(time, random() * 1.5, length);
      node.connect(to);
    }

    // the mixing desk: a limiter at the end, an echo, a big room, and "pump", which gets quiet on every kick
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    limiter.knee.value = 6;
    limiter.connect(volume(1.12, out));
    const desk = volume(0.8, limiter);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
    const echoes = ctx.createBuffer(2, (ctx.sampleRate * 1.7) | 0, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = echoes.getChannelData(c);
      for (let i = 0; i < data.length; i++) data[i] = (random() * 2 - 1) * (1 - i / data.length) ** 3.2;
    }
    const room = ctx.createConvolver();
    room.buffer = echoes;
    room.connect(filter('highpass', 260, 0.5, volume(0.5, desk)));
    const pump = volume(1, desk);
    const echo = ctx.createDelay(1), again = volume(0.42, echo);
    echo.delayTime.value = NOTE * 3;
    echo.connect(again);
    echo.connect(side(0.45, pump));
    echo.connect(volume(0.5, room));
    const synth = filter('lowpass', 900, 1.6, pump), synthLeft = side(-0.65, synth), synthRight = side(0.65, synth);
    synth.connect(volume(0.45, room));
    synth.connect(volume(0.32, echo));
    const strings = filter('lowpass', 1500, 0.6, pump), stringsLeft = side(-0.9, strings), stringsRight = side(0.9, strings);
    strings.connect(volume(0.6, room));
    const hats = side(0.25, desk);

    // the instruments
    function kick(t) {
      const node = wave('sine', 30, t, 0.36, hit(desk, t, 0.002, 0.88, 0.3));
      node.frequency.setValueAtTime(210, t);
      node.frequency.exponentialRampToValueAtTime(52, t + 0.075);
      node.frequency.exponentialRampToValueAtTime(43, t + 0.3);
      hiss(t, 0.012, filter('highpass', 2500, 0.5, hit(desk, t, 0.001, 0.22, 0.012)));
      pump.gain.cancelScheduledValues(t);
      pump.gain.setValueAtTime(0.22, t);
      pump.gain.linearRampToValueAtTime(1, t + NOTE * 3.2);
    }
    function bass(t, note, loud) {
      const body = hit(pump, t, 0.006, 0.26 * loud, NOTE * 1.25), low = filter('lowpass', 420, 5, body);
      low.frequency.setValueAtTime(1100, t);
      low.frequency.exponentialRampToValueAtTime(190, t + 0.13);
      wave('sawtooth', note + 12, t, 0.24, low, -5);
      wave('square', note + 12, t, 0.24, low, 6);
      wave('sine', note, t, 0.24, body);
    }
    let left = false;
    function pluck(t, note, loud, length = 0.2) {
      left = !left;
      wave('sawtooth', note, t, length + 0.02, hit(left ? synthLeft : synthRight, t, 0.003, 0.4 * loud, length), -9);
      wave('sawtooth', note + 12, t, length + 0.02, hit(left ? synthRight : synthLeft, t, 0.003, 0.24 * loud, length), 8);
    }
    function hat(t, loud, length) {
      hiss(t, length + 0.02, filter('highpass', 8200, 0.7, hit(hats, t, 0.001, 0.62 * loud, length)));
    }
    function clap(t, loud) {
      for (const late of [0, 0.011, 0.022]) {
        const lastOne = late > 0.02;
        hiss(t + late, 0.2, filter('bandpass', 1700, 1.1, hit(desk, t + late, 0.001, 0.62 * loud, lastOne ? 0.16 : 0.012)));
        if (lastOne) hiss(t + late, 0.15, filter('bandpass', 1700, 1.1, hit(room, t + late, 0.001, 0.22 * loud, 0.12)));
      }
    }
    function pad(t, chord, loud, length) {
      chord.forEach((note, i) => {
        for (const [sign, to] of [[-1, stringsLeft], [1, stringsRight]]) {
          const node = volume(0, to);
          node.gain.setValueAtTime(0, t);
          node.gain.linearRampToValueAtTime(0.075 * loud, t + 0.25);
          node.gain.setValueAtTime(0.075 * loud, t + length - 0.12);
          node.gain.linearRampToValueAtTime(0, t + length + 0.25);
          wave('sawtooth', note, t, length + 0.3, node, sign * (i % 2 ? -12 : 9));
        }
      });
    }
    function riser(t, length) {
      const node = volume(0, pump), sweep = filter('bandpass', 400, 1.4, node), source = ctx.createBufferSource();
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(0.26, t + length);
      node.gain.linearRampToValueAtTime(0, t + length + 0.03);
      sweep.frequency.setValueAtTime(350, t);
      sweep.frequency.exponentialRampToValueAtTime(7500, t + length);
      source.buffer = noise;
      source.loop = true;
      source.connect(sweep);
      source.start(t);
      source.stop(t + length + 0.05);
    }
    function boom(t) {
      const node = wave('sine', 30, t, 1.6, hit(desk, t, 0.004, 0.55, 1.5));
      node.frequency.setValueAtTime(95, t);
      node.frequency.exponentialRampToValueAtTime(30, t + 1);
      hiss(t, 1.8, filter('highpass', 3800, 0.5, hit(room, t, 0.002, 0.3, 1.6)));
    }

    let kind = 'face', mix = MIX.face;
    return {
      change(to, t) {
        if (to === kind) return;
        if (to === 'net' || (to === 'curve' && kind === 'line')) boom(t);
        kind = to;
        mix = MIX[to];
        synth.frequency.cancelScheduledValues(t);
        synth.frequency.setTargetAtTime(mix.cut, t, 0.35);
        strings.frequency.setTargetAtTime(900 + mix.cut * 0.45, t, 0.4);
        if (!mix.kick) {
          pump.gain.cancelScheduledValues(t);
          pump.gain.setTargetAtTime(1, t, 0.05);
        }
      },
      // plays one sixteenth note. "i" counts from the start, "since" from the last change of view
      play(i, t, since) {
        const step = i % 16, bar = (i >> 4) % 4, chord = CHORDS[bar], root = ROOTS[bar], wild = kind === 'over';
        if (i % 8 === 0 && !wild) synth.frequency.setTargetAtTime(mix.cut * (0.62 + 0.62 * Math.sin((Math.PI * (i % 64)) / 64) ** 2), t, 0.25);
        if (step === 0) pad(t, chord, mix.pad, BAR);
        if (mix.kick && step % 4 === 0) kick(t);
        if (wild) {
          if (step % 2 === 0) bass(t, root + ((since >> 3) % 5), mix.bass);
          pluck(t, chord[(i * 7 + (i >> 2) * 3) % 4] + 12 + ((i * 5) % 3 === 0 ? 12 : 0), 0.8 + 0.4 * random(), 0.09);
          pluck(t + NOTE / 2, chord[(i * 3) % 4] + 24 + (random() < 0.3 ? 1 : 0), 0.5, 0.05);
          if (since === 0) riser(t, NOTE * 31);
        } else {
          if (mix.bass && step % 4 !== 0) bass(t, root, mix.bass * (step % 4 === 2 ? 1 : 0.8));
          if (kind !== 'line' || step % 2 === 0) pluck(t, chord[PATTERN[step]] + 12, mix.arp * (step % 4 === 2 ? 1 : 0.78));
        }
        const note = mix.lead && MELODY[i % 64];
        if (note) {
          pluck(t, note + 12, mix.lead * 1.5, 0.42);
          pluck(t, note, mix.lead * 1.1, 0.42);
        }
        if (mix.hat && step % 4 === 2) hat(t, mix.hat, 0.09);
        else if (mix.hat > 0.5) hat(t, mix.hat * 0.4, 0.025);
        if (mix.clap && (step === 4 || step === 12)) clap(t, mix.clap);
      },
      // the note of a dot that someone clicked: the higher the dot, the higher the note
      ping(height, t) {
        const k = Math.max(0, Math.min(14, Math.round(height * 1.4)));
        pluck(t, 69 + 12 * Math.floor(k / 5) + [0, 2, 4, 7, 9][k % 5], 1.6, 0.5);
      }
    };
  }

  // ---------- the player
  let ctx, master, meter, levels, band, timer;
  let on = false, held = false; // did the visitor ask for sound, and is the page paused?
  let wanted = 'face', kind = null; // the arrangement we want, and the one that is playing
  let note = 0, since = 0, at = 0; // the next note: its number, notes since the last change, and its time

  const late = () => ctx.outputLatency || ctx.baseLatency || 0; // Bluetooth headphones are a little behind
  const refresh = () => ctx && (on && !held && !document.hidden ? ctx.resume() : ctx.suspend());

  function schedule() {
    if (ctx.state !== 'running') return;
    if (at < ctx.currentTime - 0.3) at = ctx.currentTime + 0.05;
    for (; at < ctx.currentTime + 0.13; at += NOTE, note++, since++) {
      const onBeat = note % 4 === 0;
      if (wanted !== kind && onBeat) {
        kind = wanted;
        band.change(kind, at);
        since = 0;
      }
      band.play(note, at, since);
      const strength = MIX[kind].kick ? 1 : kind === 'over' ? 0.5 : 0;
      if (onBeat && strength) setTimeout(() => api.onBeat(strength), Math.max(0, (at + late() - ctx.currentTime) * 1000));
    }
  }

  const api = {
    BAR,
    onBeat() {}, // main.js passes the beat on to the page that is open
    toggle() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      on = !on;
      if (!ctx) {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhones play it in silent mode too
        ctx = new Context();
        master = ctx.createGain();
        master.gain.value = 0;
        meter = ctx.createAnalyser();
        meter.fftSize = 1024;
        levels = new Uint8Array(512);
        master.connect(meter);
        meter.connect(ctx.destination);
        band = makeBand(ctx, master);
      }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, on ? 0.05 : 0.08);
      clearInterval(timer);
      if (on) {
        refresh();
        note = since = 0;
        kind = null;
        at = ctx.currentTime + 0.09;
        timer = setInterval(schedule, 25);
      } else setTimeout(refresh, 600);
      return on;
    },
    change(to) {
      wanted = to;
    },
    ping(height) {
      if (on) band.ping(height, ctx.currentTime + 0.01);
    },
    hold(pause) {
      held = pause;
      refresh();
    },
    playing: () => on && ctx.state === 'running',
    position: () => note * NOTE - (at - ctx.currentTime) - late(), // seconds of music that the visitor has heard
    // how loud the low, middle and high notes are, from 0 to 1
    levels() {
      meter.getByteFrequencyData(levels);
      return [[1, 4], [8, 30], [60, 200]].map(([from, to]) => levels.slice(from, to).reduce((a, b) => a + b) / (to - from) / 210);
    }
  };
  document.addEventListener('visibilitychange', refresh);
  return api;
})();

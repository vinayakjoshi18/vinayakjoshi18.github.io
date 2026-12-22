// The buttons, the words on the page, and the way from the graph (graph.js) to the Train page (train.js) and back.
// Tip: a link that ends in #site skips the intro, for example in a job application.
(() => {
  'use strict';
  const { CONTENT, $, calm, clock, mark, resize, start } = window.SHARED;
  const { SOUND, GRAPH, TRAIN } = window;

  // ---------- which page is open, and is the intro running?
  function show(page, intro) {
    document.body.className = (page === GRAPH ? 'graph' : 'train') + (intro ? ' intro' : '');
    if (clock.page === page) return;
    if (clock.page) clock.page.leave();
    clock.page = page;
  }
  function openGraph(view) {
    hold(false);
    const from = clock.page === TRAIN && TRAIN.places();
    show(GRAPH);
    if (from) {
      resize();
      GRAPH.arrive(from);
    }
    GRAPH.show(view);
  }
  function openTrain(music) {
    if (clock.page === TRAIN) return;
    hold(false);
    const from = clock.page && GRAPH.places(), skipped = [$('skip'), $('straight')].includes(document.activeElement);
    show(TRAIN);
    TRAIN.arrive(from, music);
    resize();
    mark('train');
    if (skipped) document.querySelector('[data-view=train]').focus(); // the Skip button is gone, so the keyboard needs a new place
  }
  function intro(music, point) {
    hold(false);
    show(GRAPH, true);
    resize();
    GRAPH.tour(() => openTrain(music), music, point);
  }
  // The start screen: with sound, straight to the site, or wait a moment for the intro without sound.
  function ask() {
    show(GRAPH, true);
    document.body.classList.add('asking');
    resize();
    GRAPH.wait({
      seconds: CONTENT.start.seconds,
      held: () => $('start').querySelector('button:hover, button:focus-visible'),
      tell: left => ($('count').textContent = CONTENT.start.wait.replace('{n}', left)),
      begin: point => intro(false, point || middle($('enter')))
    });
  }
  function middle(element) {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  }
  GRAPH.onTakeOver = () => show(GRAPH);

  // ---------- buttons
  function hold(pause) {
    clock.held = pause;
    SOUND.hold(pause);
    $('pause').classList.toggle('held', pause);
    $('pause').setAttribute('aria-label', pause ? 'Continue' : 'Pause');
  }
  for (const tab of document.querySelectorAll('[data-view]')) {
    tab.addEventListener('click', () => (tab.dataset.view === 'train' ? openTrain() : openGraph(tab.dataset.view)));
  }
  $('pause').hidden = calm;
  $('pause').addEventListener('click', () => hold(!clock.held));
  $('skip').addEventListener('click', () => openTrain());
  $('theme').addEventListener('click', window.flipTheme);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') clock.page.close();
  });
  addEventListener('resize', resize);

  let meter;
  $('sound').addEventListener('click', () => switchSound());
  $('enter').addEventListener('click', () => switchSound(middle($('enter'))));
  $('straight').addEventListener('click', () => openTrain());
  function switchSound(point) {
    const on = SOUND.toggle(), bars = $('sound').querySelectorAll('i b');
    $('sound').classList.toggle('on', on);
    clearInterval(meter);
    bars.forEach(bar => (bar.style.transform = ''));
    if (!on) return;
    hold(false);
    if (calm) return;
    meter = setInterval(() => {
      SOUND.levels().forEach((v, i) => (bars[i].style.transform = `scaleY(${Math.max(0.15, Math.min(1, v))})`));
    }, 70);
    if (clock.page === TRAIN) TRAIN.retrain();
    else intro(true, point); // with music, the intro starts again and every picture changes on the beat
  }
  SOUND.onBeat = strength => clock.page && !clock.held && clock.page.beat(strength);

  // ---------- words: everything comes from content.js. index.html holds a copy for search engines.
  $('name').textContent = CONTENT.name;
  $('intro').textContent = CONTENT.intro;
  $('enter').lastChild.textContent = CONTENT.start.play;
  $('straight').textContent = CONTENT.start.skip;
  for (const id of ['resume', 'linkedin', 'github', 'x']) $(id).href = CONTENT.links[id];
  $('email').href = $('contact').href = 'mailto:' + CONTENT.email;
  if (CONTENT.links.blog) $('blog').replaceWith(Object.assign(document.createElement('a'), { href: CONTENT.links.blog, textContent: 'Blog' }));

  // my story as plain text, for screen readers
  const make = (tag, text = '') => Object.assign(document.createElement(tag), { textContent: text });
  const sentence = e => [e.name, e.detail, e.text].filter(Boolean).map(t => t.replace(/\.$/, '')).join('. ') + '.';
  $('text').replaceChildren(
    ...Object.entries({ Studies: 'study', Work: 'work', 'On stage': 'stage', Projects: 'built', More: 'life' }).flatMap(([title, kind]) => {
      const list = make('ul'), entries = CONTENT.story.filter(e => e.kind === kind).sort((a, b) => b.start.localeCompare(a.start));
      list.append(...entries.map(e => make('li', sentence(e))));
      return [make('h2', title), list];
    }),
    make('p', CONTENT.next.text)
  );

  // ---------- go: the drawing needs the font, so wait for that first
  Promise.all([document.fonts.load('600 20px Host'), document.fonts.load('400 14px Host')]).finally(() => {
    if (calm || location.hash === '#site') openTrain();
    else if (CONTENT.start.seconds) ask();
    else intro();
    start();
  });
})();

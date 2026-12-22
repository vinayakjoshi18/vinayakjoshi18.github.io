// Everything on the site that is about you lives in this file. Edit the text between the quotes.
//
// Dates look like '2024-10' (year-month). Use 'now' as an end date for something that is still running.
//
// Each dot in "story" has:
//   name        the label
//   detail      the grey line under the label
//   text        what the card says when someone opens the dot
//   kind        'study' (dark), 'work' (blue), 'stage' (pink), 'built' (green) or 'life' (dark)
//   size        'big' (dot and label), 'medium' (small dot and label) or 'small' (label only when you point at it)
//   comfort     0 to 10: how far outside your comfort zone it was. This is the height on the graph.
//   start, end  the dates. "end" draws a bar on the timeline. Leave it out for a single moment.
//   dot         optional: where the dot sits, if not at the start
//   radius      optional: the dot's size
//   column      optional: 1, 2 or 3, the column in the Network view
//   photo       optional: a picture for the card
//   hidden      optional: true hides the dot from the neural network on the Train page. It is the test: can the network guess it?
//
// The order of this list is the order from top to bottom in the Network view.
window.CONTENT = {
  name: 'Vinayak Joshi',
  intro:
    'I’m doing my master’s in computer science at TU Darmstadt. I’ve led a data science team at Deloitte and tried building my own startup. Now I’d like to build with a team, as a Werkstudent or an intern in AI, software or product.',
  email: 'vinayakjoshi2001@gmail.com',
  links: {
    resume: 'Vinayak_Joshi_Resume.pdf',
    linkedin: 'https://linkedin.com/in/vinayakjoshi18',
    github: 'https://github.com/vinayakjoshi18',
    x: 'https://x.com/vinayak1892',
    blog: '' // add the address here when the blog is live, and the "(soon)" goes away
  },

  // The short start screen. Browsers only allow music after a click, so this lets people hear the opening from the first second.
  // Whoever doesn't choose gets the intro without sound. Set "seconds" to 0 to switch the start screen off.
  start: { seconds: 4, play: 'Play with sound', skip: 'Skip to the site', wait: 'Starts without sound in {n}' },

  axis: 'Further from my comfort zone',
  hint: 'to add your own point', // shown as "Click to add..." or "Tap to add..."
  columns: ['Studied', 'Worked, on stage', 'Built', 'Next'], // the Network view
  next: { name: 'Next', text: 'Open to a Werkstudent job or an internship.' },

  // The line of text under the tabs. "name" is bold.
  captions: {
    face: { name: 'Lake Geneva,', text: 'drawn in {points} points. Every view uses the same ones.' },
    line: { name: 'Straight line.', text: 'Too simple to describe the data.' },
    curve: { name: 'Curve.', text: 'A good fit follows the shape, not every point.' },
    over: { name: 'Overfit.', text: 'It chases every point and learns nothing.' },
    net: { name: 'Neural network.', text: 'The same points, connected.' },
    added: { name: 'Your point is in,', text: 'and the line moved to fit it.' }
  },

  // The Train page: the five stops of the slider. {n} is the size of the network.
  fits: [
    { name: 'Underfit.', text: '{n}. Too simple to follow my life.' },
    { name: 'Nearly there.', text: '{n}. Already close. Small can be enough.' },
    { name: 'Good fit.', text: '{n}. It follows the shape, not every point.' },
    { name: 'Overfit.', text: '{n}. It starts chasing single points.' },
    { name: 'Badly overfit.', text: '{n}. It memorised the points and lost the picture.' }
  ],
  says: {
    training: { name: 'Training.', text: 'A real neural network learns my life. It never sees the hollow points.' },
    tip: { name: 'Your turn.', text: 'Switch off a neuron in the network and see what it did.' },
    off: { name: 'Neuron off.', text: 'The line lost its share. Train again.' },
    added: { name: 'Your point is in,', text: 'but the line doesn’t know it yet. Train again.' },
    again: { name: 'Training again,', text: 'this time with your change.' }
  },
  hidden: 'Hidden from the network',
  ends: ['Time', 'Line'], // what goes into the network, and what comes out
  errors: { long: ['Error on points it saw', 'Error on hidden points'], short: ['Error, seen', 'Error, hidden'] },

  story: [
    { name: 'Born in Nangal, India', detail: '2001', kind: 'life', size: 'small', start: '2001-10', comfort: 1.2, hidden: true },
    { name: 'Bennett University', detail: 'Bachelor of Engineering, Computer Science', text: 'Near New Delhi, 2019 to 2023.', kind: 'study', size: 'big', radius: 11, start: '2019-07', end: '2023-07', comfort: 3 },
    { name: 'Grew up in Greater Noida', kind: 'life', size: 'small', start: '2007-01', comfort: 1.9 },
    { name: 'TU Darmstadt', detail: 'Master’s in Computer Science, now', text: 'I moved to Germany for it in October 2024.', kind: 'study', size: 'big', radius: 25, start: '2024-10', end: 'now', comfort: 9 },
    { name: 'Ryan International School', kind: 'life', size: 'small', start: '2013-01', comfort: 2.2 },
    { name: 'EPFL', detail: 'Exchange semester', text: 'Lausanne, Switzerland, spring 2026, on an Erasmus+ merit scholarship.', kind: 'study', size: 'big', radius: 18, start: '2026-02', end: '2026-07', comfort: 7.3, photo: 'img/lake-geneva.jpg', photoText: 'Vinayak Joshi by Lake Geneva' },
    { name: 'EPFL Entrepreneur Club', detail: '2026', text: 'Chief of Staff.', kind: 'life', size: 'small', start: '2026-04', comfort: 7.4 },

    { name: 'First open mic', detail: 'age 16', kind: 'stage', size: 'small', start: '2017-12', comfort: 6.2 },
    { name: 'LG Electronics', detail: '2021', text: 'Data science intern.', kind: 'work', size: 'medium', start: '2021-06', end: '2021-08', comfort: 4.7, hidden: true },
    { name: 'Comedy and improv', detail: '2019 to 2024', text: 'Stand-up from 2019, improv from 2020. I performed all across India, was a judge, and taught it too.', kind: 'stage', size: 'medium', start: '2019-01', end: '2024-12', dot: '2021-10', comfort: 8.2 },
    { name: 'Deloitte', detail: 'Data science, 2022 to 2024', text: 'Audit Innovation Centre, New Delhi. Joined as an intern, left as Senior Executive in data science. Led a team of 7.', kind: 'work', size: 'big', radius: 27, start: '2022-06', end: '2024-10', comfort: 5.3 },
    { name: 'Wadhwani Foundation', detail: '2023', text: 'Taught entrepreneurship.', kind: 'life', column: 2, size: 'small', start: '2023-03', comfort: 6.3 },
    { name: 'Leading a team at Deloitte', detail: '2023', kind: 'life', column: 2, size: 'small', start: '2023-09', comfort: 7.6 },
    { name: 'Graduate researcher', detail: 'TU Darmstadt, 2025 to 2026', text: 'Applied LLM systems, Chair of Technology and Innovation Management.', kind: 'work', size: 'medium', start: '2025-05', end: '2026-02', comfort: 5 },
    { name: 'Teaching assistant', detail: 'UKP Lab, TU Darmstadt, 2025 to 2026', text: 'Introduction to Large Language Models, for 800+ students.', kind: 'work', size: 'medium', start: '2025-10', end: '2026-03', comfort: 6.2, hidden: true },
    { name: 'Taught improv in Kanpur', detail: '2023', kind: 'stage', size: 'small', start: '2023-06', comfort: 8.1, hidden: true },

    { name: 'RAG tool at Deloitte', text: 'Search over confidential audit files, used by 1,000+ colleagues.', kind: 'built', size: 'small', start: '2023-12', comfort: 5.9 },
    { name: 'smds', detail: '2026', text: 'Python package for studying how language models represent concepts.', kind: 'built', size: 'small', start: '2026-03', comfort: 8 },
    { name: 'Multilingual LLM post-training', detail: '2026', text: 'EPFL course project.', kind: 'built', size: 'small', start: '2026-06', comfort: 7.9 },
    { name: 'Küchentakt', detail: 'My startup, 2026', text: 'Co-founder, August to November 2026. We forecast demand for large kitchens, to cut food waste and costs.', kind: 'work', column: 3, size: 'big', radius: 14, start: '2026-08', end: '2026-11', comfort: 9.9 },
    { name: 'DPIA Assistant', detail: '2026', text: 'AI agents that draft GDPR impact assessments for a lawyer to review.', kind: 'built', size: 'small', start: '2026-04', comfort: 5.4, hidden: true },
    { name: 'Mandala42', detail: '2026', text: 'Private, local memory for AI apps.', kind: 'built', size: 'small', start: '2026-10', comfort: 7 },
    { name: 'Document digitisation', detail: '2025', text: 'Turned handwritten research documents into structured data at TU Darmstadt.', kind: 'built', size: 'small', start: '2025-08', comfort: 6.4, hidden: true }
  ]
};

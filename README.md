# vinayakjoshi18.github.io

My personal site: my life as a graph, and a small neural network that learns it live in your browser.
One screen, no libraries, no build step. Everything together is about 80 KB, the photo in the card and the resume not counted.

## Change the words, dates or dots

Open `content.js`. Everything about me is in that file, with notes at the top that explain each field.

Search engines and apps that preview links don't run the code. They read a copy of the text in `index.html`. So after a change:

1. Change the title and the description at the top of `index.html`, if they no longer fit.
2. Open the site, open the browser's console and run `copy(document.getElementById('text').innerHTML)`. Paste the result into `<section id="text">` in `index.html`.

## Look at it on your computer

Double-click `index.html`, or run this in the folder and open http://localhost:8000

    python3 -m http.server

## What each file does

| File | What it is |
|---|---|
| `content.js` | My story: names, dates, texts, links |
| `index.html`, `style.css` | The page, its colours, type and layout |
| `main.js` | The buttons, the words, and the way from one page to the other |
| `shared.js` | What both pages use: timeline, colours, labels, cards and the clock |
| `graph.js` | The portrait, the line, the curve, the overfit and the network of my story |
| `train.js` | The Train page: the live line, my portrait and the drawing of the network |
| `brain.js` | The neural network itself: forward pass, backpropagation and Adam |
| `dots.js` | Draws the dots on the graphics chip |
| `sound.js` | The music, made live in the browser. There is no audio file |
| `points.js` | The dots of the portrait and the landscape |
| `404.html` | The page for wrong addresses |
| `img/share.jpg` | The picture people see when the link is shared |
| `host-grotesk.woff2`, `OFL.txt` | The font and its licence |

## How the Train page works

- The network gets a moment in time and answers with a height on the graph. It learns from the filled dots. The hollow dots are hidden from it. They are the test.
- Too small a network can't follow my life. Too big a network hits every filled dot and misses the hollow ones. That is overfitting.
- My portrait is cut into strips from left to right, one for each moment. A strip falls apart when the line is wrong at that moment.
- The training is real and starts from fixed random weights, so everyone sees the same result.
- To choose which dots are hidden, use `hidden: true` in `content.js`.

## The start screen

Browsers only allow music after a click. So the site first asks: play with sound, or skip to the site. Whoever doesn't choose gets the intro without sound after a few seconds. The name, the text and the links are there from the start.

To change the words or the seconds, use `start` in `content.js`. `seconds: 0` switches the start screen off.

## Good to know

- A link that ends in `#site` skips the intro: https://vinayakjoshi18.github.io/#site. Use it in job applications.
- Dark and light follow the visitor's device until they press the button.
- Dots that visitors add stay in their own browser and disappear when they reload.
- The music starts only after someone presses the button.
- Browsers keep old files for ten minutes. After a big change, raise the number in `?v=5` in `index.html`, so that nobody mixes old and new files.
- People who ask their device for less motion get the finished graph without the intro.

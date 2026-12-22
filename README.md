# vinayakjoshi18.github.io

My personal site: one screen, one graph. No build step and no libraries.

## Change the words, dates or dots

Open `content.js`. Everything about me is in that file, with notes at the top that explain each field.

When you change the story, also check these places in `index.html`, because apps that preview links do not run the page's code:

- the title and description at the top
- the plain-text list inside `<section id="text">`

## Look at it on your computer

Double-click `index.html`, or run this in the folder and open http://localhost:8000

    python3 -m http.server

## What each file does

| File | What it is |
|---|---|
| `content.js` | My story: names, dates, texts, links |
| `index.html` | The page |
| `style.css` | Colours, type and layout |
| `app.js` | The portrait, the graph, the line fitting and the network |
| `sound.js` | The music, made live in the browser |
| `points.js` | The dots of the portrait and the landscape |
| `img/share.jpg` | The picture people see when the link is shared |
| `host-grotesk.woff2`, `OFL.txt` | The font and its licence |

## Good to know

- Points that visitors add stay in their own browser and disappear on reload.
- The music starts only after someone presses the button.
- People who ask their device for less motion get the graph without the animation.

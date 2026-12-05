# Mycelium Lab

Grow mycelium through type. A simple tool for designers, students and anyone curious about how fungi grow.
Plain HTML + JavaScript, no build step. p5.js 1.9.4 (instance mode) runs the canvas.

An intro, **The Hidden Network**, explains what mycelium does in the forest. It opens on the first visit, and **About** in the top bar brings it back.

## How it works

Pick a **look** at the top, type your word (or, in Colony, a paragraph), choose a font, and shape it with **three sliders**.
**Grow again** gives a new growth with the same settings. **Export** saves an image, a vector or a 15-second video.

| Look | What happens | Sliders |
|---|---|---|
| **Hair** | Letters woven from fine hyphae; the web keeps growing out over the page, breathing and swaying, and messages light the threads. Hover or click to send a message. | Density · Spread over the page · Life |
| **Decay** | A full life cycle: hyphae digest the solid letters into mycelium structures, strands spread over the page, then retreat back to where they began, and what is left decomposes into the page. | Spores · Appetite · Spread over the page |
| **Material** | The letters grow like mycelium bricks: from a few points the fungus fills each letter as white felt, with a fuzzy skin, then compacts into a solid object. | Density · Growth speed · Fuzz |
| **Network** | No type: spores germinate on a blank page and the mycelium spreads, branches and fuses into one network, then stays alive as messages ripple through the threads. Hover or click to send one. | Spores · Branching · Messages |
| **Fruiting** | No type: the network beneath a mushroom. Thick cords fan out and sink from one point under the soil, feathery tufts burst out along them, and fine threads search down the page. Then a mushroom forms above, and food flows up the threads to feed it. Click a thread to send some. Best on 9:16. | Cords · Feathering · Reach |
| **Neural** | How an AI makes connections, as a stylised diagram (not a real AI running): your sentence becomes tokens, attention arcs join words that matter to each other, a signal rises through layers of connected units, and over many passes useful connections strengthen while the rest fade (training). Click to send a pass. | Layers · Attention · Training speed |
| **Colony** | Your paragraph grown by the rules of mycelium: threads of text germinate from one spore, grow only at their tips, branch (each branch carries on with the next word, also further back along a thread), avoid each other, fuse when they meet, and spread outward. Click to drop a new spore. | Branching · Spread · Word size |


The panel has collapsible sections (click a heading to open or close it; your choice is remembered): your text and the look's three sliders · **Typography** (font, weight, letter spacing; line spacing and alignment for multi-line words) · **Theme** (Light on dark / Dark on light) · **Canvas size** (16:9, A4 portrait, Square, 9:16 vertical) · **Export** (SVG, PNG, video of 10–30 s in HD or 4K, Loop mode that fades in, grows and fades out so clips repeat seamlessly, a Frame sequence of 6, 9 or 12 stills as a strip or grid, and the Close-up film). Under the canvas: the **Microscope**: it magnifies the artwork; still threads stay hair-fine, and only what is growing or carrying a message changes, in the chosen lens style.


**Lens style** (next to the Microscope button, while it is open): how living threads look under the lens: Tubes (default: cell walls, cross-walls, streaming granules), Fibres (the thread opens into a bundle of finer hairs that part as a message passes), Glow (a luminous line with a band of light sliding along), Ink (a stroke that swells where the message is), or Plain (just magnified). Close-up films use the chosen style.
**Close-up film** (Export): click a letter and the site films itself for 30 s, in slow motion: the whole word, then the camera zooms into that letter as it forms, then follows a message travelling along a hypha. Under the lens, living hyphae show granules of food streaming inside them toward the tip, and a message passes as a ripple of flashing cross-walls.
Keys: Space pause · H hide the panel. Upload your own font with "or upload your own font" under the font menu.

## Files

| File | What it does |
|---|---|
| `index.html` | Page layout and styles |
| `js/app.js` | The five looks (the `LOOKS` object: description, sliders, defaults), canvas loop, microscope, export |
| `js/geometry.js` | Turns the word and font into the shape the mycelium grows in |
| `js/hair.js` | Hair |
| `js/materials.js` | Decay and Material |
| `js/network.js` | Network |
| `js/fruiting.js` | Fruiting |
| `js/neural.js` | Neural |
| `js/textcolony.js` | Colony |
| `js/hypha.js` | How a tip turns (smooth arcs) |
| `js/microscope.js` | Microscope lens |
| `js/svg.js` | Records the drawing as SVG |
| `lib/p5.min.js` | p5.js 1.9.4 |

## Run locally

`python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Website

Deployed on Vercel from the `main` branch of this repository: every push updates the site.

## Outputs

`outputs/` holds finished images.

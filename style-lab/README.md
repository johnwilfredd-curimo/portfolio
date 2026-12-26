# Style lab

The site with a bar of options at the bottom, to try other looks for the opening and the light page. The published site does not have the bar.

## Try things

1. `npm run lab` builds the lab from the site as it is now and opens it. Later, a double-click on `index.html` in the folder `portfolio-style-lab` (next to `portfolio-site`) opens it again.
2. Click through the options. The tag "live" marks what the site has now, and **Reset** goes back to it.
3. Under "Your own" you can add a color, a light background or any Google font. They stay in this browser only.
4. **Copy my picks** copies your choice as text.

## Add a variation for good

One more line in [`src/looks.ts`](../src/looks.ts), then `npm run lab`:

```ts
// colors: one color is enough, the pale and dark shades are made from it
ocean: ['Ocean', '#0077b6'],
// or five shades from pale to dark
ocean: ['Ocean', '#caf0f8 #90e0ef #00b4d8 #0077b6 #03045e'],

// pages: the light background, one color or a deep and a bright one
peach: ['Peach', '#f3d2bd #fff4ec'],

// names: a Google font and its weight
bebas: ['Bebas', { family: 'Bebas Neue', weight: 400 }],
```

## Make it the look of the site

1. In `index.html`, change the words on the `<html …>` line. The picks show each word in brackets:

   | In the picks | On `<html>` |
   | --- | --- |
   | JC color: Violet (violet) | `data-first="violet"` |
   | Light background: Pure white (pure) | `data-page="pure"` |
   | Places: Photo, words, chip (ptc) | `data-place="ptc"` |
   | Name style: Narrow (narrow) | `data-name="narrow"` |
   | Name height: Taller (1) | `data-tall="1"` |
   | Photo height: Over the whole name (2) | `data-photo="2"` |

   Something from "Your own" needs its line in `src/looks.ts` first.
2. `npm run look` opens the site as it will be published, without the bar. It also brings the font line in `index.html` and `src/styles/pages.css` in step, so run it before you commit.

Four pictures show the look too and do not change by themselves: `favicon.svg`, `chip.webp`, `chip-light.webp` and `og.jpg` in `public`. Draw them again after a new name style, new places or a new JC color.

## Add a new kind of option

It takes a `data-` word on `<html>` that the styles or scripts of the site read, its choices in `src/looks.ts`, and one entry in `groups` in `bar.js`.

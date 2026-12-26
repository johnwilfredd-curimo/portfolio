/* Every look that the opening and the light page can have.
   The site shows the one whose names stand on <html> in index.html. The style lab shows them all, to choose from (npm run lab, see style-lab/README.md).
   A new variation is one more line here: a short name of its own, then its name in the lab and what it is made of. */

type Groups<T> = Record<string, Record<string, T>>

/** The animation behind the opening (data-first): five shades from pale to dark. One colour is enough too, the shades are then made from it. */
export const colors: Groups<[name: string, shades: string]> = {
  'White and violet': {
    white: ['White', '#ffffff #e6eaf2 #c3cad7 #98a1b1 #6c7585'],
    violet: ['Violet', '#efe7ff #c9b1ff #9a78ff #6a3fe0 #3b1693'],
  },
  Reds: {
    // the first one is John's own sample, the next three are other columns of it
    sample: ['Your sample', '#ffffff #ded3d3 #e39291 #9e2c2c #530c04'],
    bright: ['Bright red', '#f9998f #f65c4a #ee220b #aa1808 #660e04'],
    soft: ['Soft red', '#f5d3d2 #e7a2a1 #d86968 #aa2d2b #551615'],
    dusty: ['Dusty red', '#e8dede #ccbbbb #ae9393 #7a5b5b #513d3d'],
    ruby: ['Ruby', '#ffd6dd #ff8da1 #e5163e #9d0b2c #500618'],
    rose: ['Rose', '#ffe1eb #ffa9c1 #f6568a #c2225a #690e30'],
    coral: ['Coral', '#ffe5d5 #ffb189 #ff7843 #df3b13 #7a1a06'],
    wine: ['Wine', '#eddade #c98b9a #9b3a52 #701a35 #3e0b1c'],
    redsilver: ['Red and silver', '#ffffff #c4c4c4 #8e8e8e #ee220b #7c0f05'],
  },
  Greens: {
    leaf: ['Sample in green', '#ffffff #d3ded6 #91e3aa #2c9e50 #04531f'],
    brightgreen: ['Bright green', '#8ff9b3 #4af683 #0bee57 #08aa3e #046626'],
    softgreen: ['Soft green', '#d2f5dc #a1e7b5 #68d888 #2baa4f #155527'],
    sage: ['Sage', '#dee8de #bbccbe #93ae98 #5b7a61 #3d5141'],
    emerald: ['Emerald', '#d6ffe9 #7df5bb #14d98a #069a5e #034a2d'],
    teal: ['Teal', '#dcfff9 #8ff2e2 #2bd4c0 #0b9387 #054641'],
    lime: ['Lime', '#f5ffd1 #dcf77a #b2e61f #76a80c #3a5405'],
    forest: ['Forest', '#dbebda #8bb98c #3f8a49 #1d5a2a #0b2e13'],
    greensilver: ['Green and silver', '#ffffff #c4c4c4 #8e8e8e #12d65c #067034'],
  },
}

/** The page of the light look (data-page): where it is deep and where it is bright. Here too, one colour is enough. */
export const pages: Groups<[name: string, sky: string]> = {
  Whites: {
    pure: ['Pure white', '#ebedef #ffffff'],
    cool: ['Cool white', '#d7e1ed #fbfdff'],
    warm: ['Warm white', '#ece3d1 #fffdf8'],
    pearl: ['Pearl gray', '#d1d4d8 #f3f4f5'],
  },
  Colors: {
    sky: ['Sky blue', '#99b1d7 #e2ebf7'],
    lavender: ['Lavender', '#beb8df #f1effb'],
    mint: ['Mint', '#a6d1c0 #eaf7f1'],
    blush: ['Blush pink', '#e4bcc0 #fdf0f1'],
    sand: ['Sand', '#dac5a4 #f9f3e9'],
  },
}

/** A font of Google's library, all of them open source. axes: what else it can do. The rest has one value for each of the three heights: wide, how wide its letters are set, and tall, how much they are stretched. */
export type Face = { family: string; weight: number; axes?: string; wide?: string[]; tall?: number[] }
/** The letters of the name (data-name). The first one is the site's own drawing, in lib/letters.ts. */
export const names: Groups<[name: string, face?: Face]> = {
  Technical: {
    block: ['Block'],
    poster: ['Poster', { family: 'Anton', weight: 400, tall: [1, 1.15, 1.3] }],
    narrow: ['Narrow', { family: 'Saira', weight: 900, axes: 'wdth,wght@50..125,900', wide: ['extra-condensed', 'ultra-condensed', 'ultra-condensed'], tall: [1, 1, 1.18] }],
    stencil: ['Stencil', { family: 'Big Shoulders Stencil', weight: 900, axes: 'wght@900' }],
    circuit: ['Circuit', { family: 'Chakra Petch', weight: 700, axes: 'wght@700', tall: [1, 1.35, 1.7] }],
    wide: ['Wide', { family: 'Unbounded', weight: 800, axes: 'wght@800', tall: [1, 1.42, 1.85] }],
    pixel: ['Pixel', { family: 'Handjet', weight: 800, axes: 'wght@800', tall: [0.8, 1, 1.2] }],
  },
  Classic: {
    film: ['Film title', { family: 'Cinzel', weight: 800, axes: 'wght@800', tall: [1, 1.22, 1.45] }],
    serif: ['Thin serif', { family: 'Instrument Serif', weight: 400, tall: [0.86, 1, 1.15] }],
    published: ['Old site', { family: 'Playfair Display', weight: 800, axes: 'wght@800' }],
  },
}

/** Where a font comes from: with no more than the letters of the name, which makes it small and quick. */
export const fontAt = (family: string, axes?: string) => `https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}${axes ? ':' + axes : ''}&text=JOHN%20WILFREDD%20CURIMO&display=block`

/** What stands where in the opening, from left to right (data-place): t the words, c the chip, p the photo. */
export const places = ['tcp', 'tpc', 'ctp', 'cpt', 'pct', 'ptc']
/** The height of the name (data-tall), and how high the photo stands before it (data-photo). In the last one the letters make room for the head. */
export const heights = ['Normal', 'Taller', 'Tallest']
export const photos = ['Below the name', 'Over half the name', 'Over the whole name', 'Between the names (photo left)']

/** What a short name stands for, in whichever group it is. */
export const find = <T>(groups: Groups<T>, key = '') => Object.values(groups).find((g) => key in g)?.[key]

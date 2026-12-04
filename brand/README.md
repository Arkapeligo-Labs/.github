# The Arkapeligo-Labs mark

The mark is the letter A built from five layers. Every layer shows, and none sits behind another.

<img src="arkapeligo-labs-avatar-dark.png" alt="The mark, pale on near-black" width="160"> <img src="arkapeligo-labs-avatar-light.png" alt="The mark, near-black on a light ground" width="160">

## Files

| File | What it is |
| --- | --- |
| `arkapeligo-labs-mark.svg` | The mark alone. It takes the colour of the text around it. |
| `arkapeligo-labs-avatar-dark.svg`, `.png` | The mark in a square, pale on near-black. |
| `arkapeligo-labs-avatar-light.svg`, `.png` | The mark in a square, near-black on a light ground. |

The PNGs are 512 pixels square.

## Proportions and colours

Each layer is a bar with round ends, 14 units tall, with 8 units between layers. Each layer reaches 11 units further out on both sides than the one above it, so the two sides of the A are straight. The lower two layers are split into legs 26 units wide. The mark is 120 units wide and 102 tall.

In a square, the mark takes 64% of the width and sits 2% above the middle, because a shape that is widest at its base looks low when it is centred exactly.

| | Ground | Mark |
| --- | --- | --- |
| Dark | `#0a0a0b` | `#b9cfd2` |
| Light | `#ecebe7` | `#141414` |

## Building the files

Every file here is written by one script from one list of bars, so the vectors and the PNGs cannot drift apart. It needs Node and nothing else.

```sh
node build.mjs .
```

To change the mark, change the numbers at the top of `build.mjs` and run it again.

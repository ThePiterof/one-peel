# One Peel

Peel a clementine in one piece, lay the peel flat, and ask everyone what it looks like.

**Play:** https://thepiterof.github.io/one-peel/

The post contains the peel itself, drawn in braille characters, so people can answer without opening anything. The link shows the full peel and hides what you said it was.

## Controls

Press the fruit and pull towards where you want to go, or use the arrow keys. If you steer back over bare fruit the strip gets thinner, and then it snaps.

## The maths

The fruit rolls under your thumb without slipping. That means the direction you steer on screen is exactly the direction the peel runs once it is flat: your finger is drawing the final shape. A steady spiral from top to bottom comes out as an S with a curl at each end.

- `js/peel.js`: the fruit, the strip, the flat shape, the link format and the braille. No graphics, so it runs in Node.
- `js/fruit.js`: the 3D fruit and the hanging strip (Three.js, bundled in `vendor/`)
- `js/main.js`: the game itself. `js/share.js`: links and posting.

## Run it yourself

There is nothing to build. The page needs a web server because it uses modules:

```bash
npm start
```

Then open http://localhost:8080. To run the tests:

```bash
npm test
```

There are no accounts and no server. Scores stay in your browser, and everything a shared link needs is in the link.

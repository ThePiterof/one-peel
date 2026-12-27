# One Peel

Peel a clementine in one piece, lay the peel flat, and ask everyone what it looks like.

**Play:** https://thepiterof.github.io/one-peel/

It speaks English and Italian. Italian browsers get Italian, and the button in the corner switches. To send someone straight to the Italian version, use https://thepiterof.github.io/one-peel/?lang=it

The post on X contains the peel itself, drawn in braille characters, so people can answer without opening anything. The link shows the full peel and hides what you said it was.

For Instagram, the game draws a 1080×1920 picture, copies your link, and opens the phone's share sheet, where you pick Instagram. Websites cannot add the link for you, so paste it with the Link sticker. On a computer, or in a browser without a share sheet, you save the picture instead.

## Controls

Press the fruit and pull towards where you want to go, or use the arrow keys. If you steer back over bare fruit the strip gets thinner, and then it snaps.

## The maths

The fruit rolls under your thumb without slipping. That means the direction you steer on screen is exactly the direction the peel runs once it is flat: your finger is drawing the final shape. A steady spiral from top to bottom comes out as an S with a curl at each end.

- `js/peel.js`: the fruit, the strip, the flat shape, the link format and the braille. No graphics, so it runs in Node.
- `js/fruit.js`: the 3D fruit and the hanging strip (Three.js, bundled in `vendor/`)
- `js/main.js`: the game itself. `js/share.js`: links and posting. `js/lang.js`: every word, in both languages.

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

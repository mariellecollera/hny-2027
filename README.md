# Happy New Year 2027

An interactive New Year greeting. It opens on a flat paper package, and a tap folds it into a 3D triangular box that visitors can turn, zoom and read. The packaging and doodles are hand-drawn, inspired by the One Wish Willow from *Obsession*.

## Controls

| Action | Result |
| --- | --- |
| Tap anywhere | Folds the flat package into a box |
| Drag, or arrow keys | Turns the box |
| Pinch, scroll, or `+` / `-` | Zooms |
| Shift + drag, or two-finger drag | Moves the box |
| Tap the folded box | Sets off a burst of doodles |
| Tap the "from: marielle" stamp | Opens the QR code card |

The buttons jump to the front, the message or the QR code, and unfold the box. Once you move or zoom the package, flat or folded, a reset button appears in the top right corner and puts it back.

## Set the QR link

Set `QR_LINK` in `js/config.js` to a full address, and replace `assets/images/qr-code.png` with a QR code for the same address. The card then shows the code and an "Open link" button. While `QR_LINK` is empty, the card says the code isn't ready yet.

## Files

```
index.html          page markup
css/style.css       all styles
js/loader.js        the loading screen and its sparkler progress bar
js/main.js          starts the page and runs the animation loop
js/box.js           builds, folds, shades and draws the package
js/controls.js      taps, drags, zooming, keys and buttons
js/doodles.js       the burst of falling doodles
js/qr-card.js       the QR code card
js/state.js         what changes while the page runs, and the sizes and poses
js/math.js          number and rotation helpers
js/config.js        the QR link
assets/images/      packaging.webp (2972 × 1608), paper.png, sparkler.png, sparkler-handle.png, favicon.svg, qr-code.png, doodles/ (one SVG per drawing)
```

The fold lines are set at the top of `js/box.js`, in half-pixels of the artwork. If the packaging layout changes, update them there.

## Font

All text uses [Fraunces](https://fonts.google.com/specimen/Fraunces), loaded from Google Fonts under the SIL Open Font License.

## Known limitations

- The QR code on the card is a fixed picture, so it doesn't follow changes to `QR_LINK`.
- Small text on the package looks soft when zoomed in, because the artwork is 2972 px wide.

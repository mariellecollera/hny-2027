// Builds the package from packaging.webp, then folds, shades and draws it.
import { clamp, ease, mix, stageOf, toMatrix } from './math.js';
import { currentRotation, fitScale, lift, state } from './state.js';

// The net, in half-pixels of packaging.webp (it is drawn at half size to stay sharp). Change these if the layout changes.
const NET_X = 245;      // left edge of the three long panels
const NET_Y = 0;        // top edge of the first panel
const PANEL_W = 996;
const PANEL_H = 268;
const FLAP_W = 232;     // width of the triangular ends

const SHADE_STEP = 0.04;    // smaller is smoother but repaints more often
const SHADOW_BLUR = 6;      // how soft the shadow's edge is, in screen pixels
const PERSPECTIVE = 2800;   // same as #zoom in css/style.css
const LIGHT = [-0.29, -0.52, 0.8];

// Triangles as fractions of a flap's width and height.
const LEFT_FLAP = [[1, 0], [1, 1], [0, 0.5]];
const RIGHT_FLAP = [[0, 0], [1, 0.5], [0, 1]];
const RECTANGLE = [[0, 0], [1, 0], [1, 1], [0, 1]];

const zoomEl = document.getElementById('zoom');
const boxEl = document.getElementById('box');
const shadow = document.getElementById('shadow').getContext('2d');
const leaves = [];
const written = new WeakMap();

// Touching a style makes the browser do work, even when the value is the same.
function setStyle(element, property, value) {
  let values = written.get(element);
  if (!values) written.set(element, values = {});
  if (values[property] === value) return;
  values[property] = value;
  element.style[property] = value;
}

// One flat piece of the package, hinged to its parent.
// `hinge` is the fold line as fractions of the piece's width and height.
// `when` is the part of the fold, from 0 to 1, in which this piece moves.
function addLeaf({ parent = null, x, y, w, h = PANEL_H, artX, artY, hinge, axis, angle, when, shape = RECTANGLE }) {
  const el = document.createElement('div');
  el.className = 'leaf';
  el.innerHTML = '<div class="back"><div class="shade"></div></div><div class="front"><div class="shade"></div></div>';
  Object.assign(el.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${w}px`,
    height: `${h}px`,
    transformOrigin: `${hinge[0] * 100}% ${hinge[1] * 100}%`,
  });
  const corners = shape.map(([cx, cy]) => `${cx * 100}% ${cy * 100}%`);
  el.style.setProperty('--clip', `polygon(${corners.join(',')})`);
  el.querySelector('.front').style.backgroundPosition = `${-artX}px ${-artY}px`;
  (parent ? parent.el : boxEl).append(el);

  const leaf = {
    el, parent, x, y, axis, angle, when,
    hingeX: hinge[0] * w,
    hingeY: hinge[1] * h,
    points: shape.map(([cx, cy]) => [cx * w, cy * h]),
    frontShade: el.querySelector('.front .shade'),
    backShade: el.querySelector('.back .shade'),
  };
  leaves.push(leaf);
  return leaf;
}

const front = addLeaf({
  x: -PANEL_W / 2, y: -PANEL_H / 2, w: PANEL_W,
  artX: NET_X, artY: NET_Y + PANEL_H,
  hinge: [0.5, 0.5], axis: 'X', angle: 0, when: [0, 1],
});
const message = addLeaf({
  parent: front, x: 0, y: -PANEL_H, w: PANEL_W,
  artX: NET_X, artY: NET_Y,
  hinge: [0.5, 1], axis: 'X', angle: 120, when: [0.58, 1],
});
const bottom = addLeaf({
  parent: front, x: 0, y: PANEL_H, w: PANEL_W,
  artX: NET_X, artY: NET_Y + 2 * PANEL_H,
  hinge: [0.5, 0], axis: 'X', angle: -120, when: [0.3, 0.72],
});

// The message panel's flaps turn one degree further, so they tuck inside.
const flaps = [
  { parent: front, artY: NET_Y + PANEL_H, angle: 90, when: [0.08, 0.42] },
  { parent: message, artY: NET_Y, angle: 91, when: [0, 0.34] },
];
for (const { parent, artY, angle, when } of flaps) {
  // The 0.8px overlap hides the seam between a flap and its panel.
  addLeaf({
    parent, x: -FLAP_W + 0.8, y: 0, w: FLAP_W, artX: NET_X - FLAP_W, artY,
    hinge: [1, 0.5], axis: 'Y', angle: -angle, when, shape: LEFT_FLAP,
  });
  addLeaf({
    parent, x: PANEL_W - 0.8, y: 0, w: FLAP_W, artX: NET_X + PANEL_W, artY,
    hinge: [0, 0.5], axis: 'Y', angle, when, shape: RIGHT_FLAP,
  });
}

// An invisible button over the "from: marielle" stamp.
export const sticker = document.createElement('button');
sticker.id = 'sticker';
sticker.setAttribute('aria-label', 'Open the QR code');
bottom.el.append(sticker);

function setShade(element, opacity) {
  setStyle(element, 'opacity', (Math.round(opacity / SHADE_STEP) * SHADE_STEP).toFixed(2));
}

export function drawBox(now) {
  const { fold, zoom, panX, panY } = state;
  const rotation = toMatrix(currentRotation(now));
  // Turn around the middle of the box, which sits behind the front panel.
  const depth = (ease(fold) * FLAP_W) / 3;

  setStyle(zoomEl, 'transform', `translate(${panX}px, ${panY - lift()}px) scale(${fitScale() * zoom})`);
  setStyle(boxEl, 'transform', `${rotation} translateZ(${depth}px)`);

  for (const leaf of leaves) {
    const { parent, axis, x, y, hingeX, hingeY } = leaf;
    const angle = leaf.angle * stageOf(fold, ...leaf.when);
    const bend = new DOMMatrix().rotateAxisAngle(axis === 'X' ? 1 : 0, axis === 'Y' ? 1 : 0, 0, angle);
    setStyle(leaf.el, 'transform', `rotate${axis}(${angle}deg)`);

    // Where the piece ends up, for its shading and its shadow.
    leaf.facing = (parent ? parent.facing : rotation).multiply(bend);
    leaf.position = (parent ? parent.position : rotation.translate(0, 0, depth))
      .translate(x + hingeX, y + hingeY)
      .multiply(bend)
      .translate(-hingeX, -hingeY);

    const { m31, m32, m33 } = leaf.facing;
    const lit = m31 * LIGHT[0] + m32 * LIGHT[1] + m33 * LIGHT[2];
    // Each change repaints the artwork under it, which is slow on phones. So
    // shade only a side that faces the visitor (or is about to), in small steps.
    if (m33 > -0.3) setShade(leaf.frontShade, clamp((0.8 - lit) * 0.36, 0, 0.66));
    if (m33 < 0.3) setShade(leaf.backShade, clamp((0.8 + lit) * 0.42, 0.1, 0.66));
  }
}

// A flat shadow on the wrapping paper, in the same shape as the package.
// Call it after drawBox, which works out where each piece is.
export function drawShadow() {
  const { width, height, fold, zoom, panX, panY } = state;
  const scale = fitScale() * zoom;
  const drop = mix(10, 26, ease(fold)) * Math.min(1.6, zoom) * clamp(width / 1000, 0.5, 1);
  const centerX = width / 2 + panX + drop * 0.7;
  const centerY = height / 2 + panY - lift() + drop;

  shadow.clearRect(0, 0, width, height);
  shadow.fillStyle = '#2b0a06';

  // Each shape is drawn off to the left, and only its blurred shadow lands on
  // screen. This blurs the small canvas, which is far cheaper than a CSS blur,
  // and unlike ctx.filter it also works in Safari.
  const detail = shadow.getTransform().a;   // canvas pixels per screen pixel
  const aside = width * 3;
  shadow.shadowColor = '#2b0a06';
  shadow.shadowBlur = SHADOW_BLUR * detail * 2;
  shadow.shadowOffsetX = aside * detail;
  for (const { position: m, points } of leaves) {
    shadow.beginPath();
    for (const [x, y] of points) {
      const z = m.m13 * x + m.m23 * y + m.m43;
      const s = (scale * PERSPECTIVE) / (PERSPECTIVE - z);
      shadow.lineTo(
        centerX + (m.m11 * x + m.m21 * y + m.m41) * s - aside,
        centerY + (m.m12 * x + m.m22 * y + m.m42) * s,
      );
    }
    shadow.fill();
  }
}

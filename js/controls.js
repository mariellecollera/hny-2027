// Taps, drags, zooming, keys and buttons.
import { sticker } from './box.js';
import { burst } from './doodles.js';
import { NO_TURN, clamp, combine, normalize, turn } from './math.js';
import { isCardOpen, openCard } from './qr-card.js';
import { builtPose, currentRotation, fitScale, flatPose, lift, reducedMotion, state } from './state.js';

const TAP_DISTANCE = 7;   // moving further than this is a drag, not a tap
export const FOLD_TIME = 2600;

const stage = document.getElementById('stage');
const start = document.getElementById('start');
const tools = document.getElementById('tools');
const hint = document.getElementById('hint');
const DEFAULT_HINT = hint.textContent;
const reset = document.getElementById('reset');

const fingers = new Map();
let distance = 0;
let usedTwoFingers = false;

export const isTouching = () => fingers.size > 0;

// ---------- Moving the box ----------

export function rotate(dx, dy) {
  const drag = combine(turn(0, 1, 0, dx), turn(1, 0, 0, -dy));
  state.rotation = normalize(combine(drag, state.rotation));
}

function zoomAt(zoom, x, y) {
  zoom = clamp(zoom, 0.5, 8);
  const ratio = zoom / state.zoom;
  const fromX = x - state.width / 2;
  const fromY = y - (state.height / 2 - lift());
  state.panX = fromX - (fromX - state.panX) * ratio;
  state.panY = fromY - (fromY - state.panY) * ratio;
  state.zoom = zoom;
}

// Hands control to the visitor, from wherever the box is right now.
function takeOver() {
  state.rotation = currentRotation(performance.now());
  state.swaying = false;
  state.glide = null;
  state.spin = [0, 0];
}

// The reset button is only there when there is something to undo.
function setAdjusted(adjusted) {
  reset.hidden = !adjusted;
}

// Puts the package back where it started, flat or assembled.
function resetView() {
  setAdjusted(false);
  hint.textContent = DEFAULT_HINT;
  const folded = state.foldGoal === 1;
  glideTo(folded ? builtPose() : flatPose(), { swayAfter: folded });
}

function glideTo(rotation, { zoom = 1, panX = 0, panY = 0, time = 900, swayAfter = false } = {}) {
  takeOver();
  if (reducedMotion) {
    Object.assign(state, { rotation, zoom, panX, panY });
    return;
  }
  state.glide = {
    from: { rotation: state.rotation, zoom: state.zoom, panX: state.panX, panY: state.panY },
    to: { rotation, zoom, panX, panY },
    progress: 0,
    time,
    swayAfter,
  };
}

function setFolded(folded) {
  state.foldGoal = folded ? 1 : 0;
  if (reducedMotion) state.fold = state.foldGoal;
  hint.textContent = DEFAULT_HINT;
  setAdjusted(false);
  // main.js shows the buttons once the box is closed, and the prompt once it's flat.
  start.hidden = folded || state.fold > 0;
  tools.hidden = !folded || state.fold < 1;
  stage.classList.toggle('built', folded);
  glideTo(folded ? builtPose() : flatPose(), { time: FOLD_TIME, swayAfter: folded });
}

const views = {
  front: () => glideTo(NO_TURN),
  message: () => glideTo(turn(1, 0, 0, -120)),
  qr: () => {
    // Zoom until the stamp is about 150px wide, and center it.
    const zoom = clamp(150 / (80 * fitScale()), 1.6, 5);
    const scale = fitScale() * zoom * 1.03;
    glideTo(turn(1, 0, 0, 120), { zoom, panX: -385 * scale, panY: 27 * scale });
  },
};

// ---------- Touch and mouse ----------

stage.addEventListener('pointerdown', e => {
  if (e.button) return;
  if (!fingers.size) {
    distance = 0;
    usedTwoFingers = false;
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size > 1) usedTwoFingers = true;
  stage.setPointerCapture(e.pointerId);
});

stage.addEventListener('pointermove', e => {
  const finger = fingers.get(e.pointerId);
  if (!finger) return;
  const dx = e.clientX - finger.x;
  const dy = e.clientY - finger.y;
  const wasTap = distance <= TAP_DISTANCE;
  distance += Math.hypot(dx, dy);

  if (distance > TAP_DISTANCE || usedTwoFingers) {
    if (wasTap || state.glide || state.swaying) {
      takeOver();
      stage.classList.add('held');
    }
    setAdjusted(true);
    if (fingers.size === 2) {
      pinch(e, finger, dx, dy);
    } else if (e.shiftKey) {
      state.panX += dx;
      state.panY += dy;
    } else {
      const speed = 0.38 / Math.max(1, state.zoom * 0.8);
      state.spin = [dx * speed, dy * speed];
      rotate(...state.spin);
      finger.lastMove = performance.now();
    }
  }
  finger.x = e.clientX;
  finger.y = e.clientY;
});

function pinch(e, finger, dx, dy) {
  const [, other] = [...fingers].find(([id]) => id !== e.pointerId);
  const before = Math.hypot(finger.x - other.x, finger.y - other.y);
  const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
  zoomAt((state.zoom * after) / Math.max(1, before), (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
  state.panX += dx / 2;
  state.panY += dy / 2;
}

function release(e) {
  const finger = fingers.get(e.pointerId);
  if (!finger) return;
  fingers.delete(e.pointerId);
  if (fingers.size) return;
  stage.classList.remove('held');

  // Keep spinning only if the box was let go while moving.
  const flicked = finger.lastMove && performance.now() - finger.lastMove <= 80;
  if (usedTwoFingers || !flicked) state.spin = [0, 0];

  const tapped = e.type === 'pointerup' && distance <= TAP_DISTANCE && !usedTwoFingers;
  if (tapped) tap(e.clientX, e.clientY);
}

function tap(x, y) {
  if (state.foldGoal === 0) setFolded(true);
  else if (document.elementFromPoint(x, y) === sticker) openCard();
  else if (state.fold === 1) burst(x, y, 12);
}

stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);
stage.addEventListener('wheel', e => {
  e.preventDefault();
  takeOver();
  setAdjusted(true);
  zoomAt(state.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
}, { passive: false });

// ---------- Keyboard and buttons ----------

const ARROWS = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
const ZOOMS = { '+': 1.15, '=': 1.15, '-': 0.87 };

addEventListener('keydown', e => {
  if (isCardOpen() || e.ctrlKey || e.metaKey) return;
  if (ARROWS[e.key]) {
    e.preventDefault();
    takeOver();
    setAdjusted(true);
    rotate(...ARROWS[e.key]);
  } else if (ZOOMS[e.key]) {
    takeOver();
    setAdjusted(true);
    zoomAt(state.zoom * ZOOMS[e.key], state.width / 2, state.height / 2 - lift());
  }
});

reset.addEventListener('click', resetView);
start.addEventListener('click', () => setFolded(true));
document.getElementById('unfold').addEventListener('click', () => setFolded(false));
for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => {
    const name = button.dataset.view;
    hint.textContent = name === 'qr' ? 'Tap the stamp to open the QR code.' : DEFAULT_HINT;
    setAdjusted(true);
    views[name]();
  });
}
// Pointer taps on the stamp go through tap(). This one is for the keyboard.
sticker.addEventListener('click', e => {
  if (e.detail === 0) openCard();
});

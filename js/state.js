// Everything that changes while the page runs, and the sizes and poses
// worked out from it.
import { NO_TURN, combine, ease, mix, turn } from './math.js';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const state = {
  width: innerWidth,
  height: innerHeight,
  fold: 0,        // 0 is flat, 1 is assembled
  foldGoal: 0,
  rotation: NO_TURN,
  zoom: 1,
  panX: 0,
  panY: 0,
  spin: [0, 0],   // leftover speed after a drag
  glide: null,    // a move to a set view, while it plays
  swaying: false,
  swayStart: 0,
};

export const isTall = () => state.height > state.width;

// The box sits a little above the middle, to leave room for the buttons.
export const lift = () => (state.height > 520 ? 34 : 28);

// On tall screens the flat package lies sideways, so it fills the screen.
export const flatPose = () => (isTall() ? turn(0, 0, 1, 90) : NO_TURN);

export const builtPose = () => combine(
  turn(0, 0, 1, isTall() ? -24 : -7),
  combine(turn(1, 0, 0, 15), turn(0, 1, 0, 30)),
);

// The scale at which the package fits the screen, before any zooming.
export function fitScale() {
  const { width, height, fold } = state;
  // How much of the screen each form may take up. Lower numbers look smaller.
  const room = (height - 130) * 0.85;
  const flat = isTall()
    ? Math.min((width * 0.8) / 844, room / 1526)
    : Math.min((width * 0.8) / 1526, room / 844);
  const built = Math.min(
    (width * (isTall() ? 0.74 : 0.58)) / 996,
    (height - 190) / (isTall() ? 680 : 530),
    1.2,
  );
  return mix(flat, built, ease(fold));
}

export function startSway(now) {
  if (reducedMotion) return;
  state.swaying = true;
  state.swayStart = now;
}

// The rotation to draw, including the gentle sway while nobody is touching it.
export function currentRotation(now) {
  if (!state.swaying) return state.rotation;
  const degrees = Math.sin((now - state.swayStart) / 1700) * 7;
  return combine(turn(0, 1, 0, degrees), state.rotation);
}

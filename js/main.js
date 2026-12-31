// Starts the page: sizes the canvases and runs the animation loop.
import { drawBox, drawShadow } from './box.js';
import { FOLD_TIME, isTouching, rotate } from './controls.js';
import { burst, drawDoodles } from './doodles.js';
import { between, clamp, ease, mix } from './math.js';
import { flatPose, isTall, startSway, state } from './state.js';

const canvases = [document.getElementById('shadow'), document.getElementById('sky')];
let lastFrame = performance.now();

function resize() {
  const wasTall = isTall();
  state.width = innerWidth;
  state.height = innerHeight;
  const density = Math.min(2, devicePixelRatio || 1);
  for (const canvas of canvases) {
    canvas.width = state.width * density;
    canvas.height = state.height * density;
    canvas.getContext('2d').scale(density, density);
  }
  if (wasTall !== isTall() && state.foldGoal === 0) state.rotation = flatPose();
}

function updateFold(elapsed, now) {
  if (state.fold === state.foldGoal) return;
  const direction = Math.sign(state.foldGoal - state.fold);
  state.fold = clamp(state.fold + (direction * elapsed) / FOLD_TIME, 0, 1);
  if (state.fold === 0) document.getElementById('start').hidden = false;
  if (state.fold === 1) {
    document.getElementById('tools').hidden = false;
    burst(state.width * 0.16, state.height * 0.5);
    burst(state.width * 0.84, state.height * 0.46);
    if (!state.glide && !isTouching()) startSway(now);
  }
}

function updateGlide(elapsed, now) {
  const { glide } = state;
  glide.progress = Math.min(1, glide.progress + elapsed / glide.time);
  const t = ease(glide.progress);
  state.rotation = between(glide.from.rotation, glide.to.rotation, t);
  for (const key of ['zoom', 'panX', 'panY']) {
    state[key] = mix(glide.from[key], glide.to[key], t);
  }
  if (glide.progress === 1) {
    state.glide = null;
    if (glide.swayAfter) startSway(now);
  }
}

function updateSpin(elapsed) {
  if (isTouching() || Math.hypot(...state.spin) < 0.02) return;
  const frames = elapsed / 16.7;
  rotate(state.spin[0] * frames, state.spin[1] * frames);
  state.spin = state.spin.map(v => v * 0.95 ** frames);
}

function frame(now) {
  const elapsed = clamp(now - lastFrame, 0, 50);
  lastFrame = now;
  updateFold(elapsed, now);
  if (state.glide) updateGlide(elapsed, now);
  else updateSpin(elapsed);
  drawBox(now);
  drawShadow();
  drawDoodles(elapsed);
  requestAnimationFrame(frame);
}

addEventListener('resize', resize);
state.rotation = flatPose();
resize();
requestAnimationFrame(frame);

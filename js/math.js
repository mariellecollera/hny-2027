// Small number and rotation helpers. Nothing here touches the page.

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// Eased progress of one stage of a longer animation, from `start` to `end`.
export const stageOf = (t, start, end) => ease(clamp((t - start) / (end - start), 0, 1));

// Rotations are quaternions, [x, y, z, w]. They turn freely in any direction
// without the box getting stuck at certain angles.
export const NO_TURN = [0, 0, 0, 1];

export function turn(x, y, z, degrees) {
  const half = (degrees * Math.PI) / 360;
  const s = Math.sin(half);
  return [x * s, y * s, z * s, Math.cos(half)];
}

// The rotation `b` followed by the rotation `a`.
export const combine = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

export function normalize(q) {
  const length = Math.hypot(...q);
  return q.map(v => v / length);
}

// A rotation part of the way from `a` to `b`, by the shortest route.
export function between(a, b, t) {
  let dot = a.reduce((sum, v, i) => sum + v * b[i], 0);
  if (dot < 0) {
    b = b.map(v => -v);
    dot = -dot;
  }
  if (dot > 0.9995) return normalize(a.map((v, i) => mix(v, b[i], t)));
  const angle = Math.acos(dot);
  const s = Math.sin(angle);
  return a.map((v, i) => (v * Math.sin((1 - t) * angle) + b[i] * Math.sin(t * angle)) / s);
}

export const toMatrix = ([x, y, z, w]) => new DOMMatrix([
  1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
  2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
  2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
  0, 0, 0, 1,
]);

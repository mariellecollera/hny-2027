// The burst of falling doodles, one SVG for each drawing.
import { reducedMotion, state } from './state.js';

const NAMES = [
  'wine-bottle', 'wine-glass-empty', 'wine-glass-filled', 'fireworks', 'shooting-star',
  'asterisk-1', 'asterisk-2', 'sparkle-1', 'sparkle-2', 'sparkle-3', 'sparkle-4',
];
const MIN_RADIUS = 10;  // doodles are 20 to 40px on their longest side
const MAX_RADIUS = 20;

const sky = document.getElementById('sky').getContext('2d');
const drawings = NAMES.map(name => {
  const image = new Image();
  image.src = new URL(`../assets/images/doodles/${name}.svg`, import.meta.url).href;
  return image;
});

let doodles = [];

export function burst(x, y, count = 22) {
  if (reducedMotion) return;
  for (let i = 0; i < count; i++) {
    const direction = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
    const speed = 4 + Math.random() * 9;
    doodles.push({
      x,
      y,
      speedX: Math.cos(direction) * speed,
      speedY: Math.sin(direction) * speed,
      angle: Math.random() * 6,
      tumble: (Math.random() - 0.5) * 0.16,
      life: 1.5 + Math.random() * 0.6,
      radius: MIN_RADIUS + Math.random() * (MAX_RADIUS - MIN_RADIUS),
      drawing: drawings[Math.floor(Math.random() * drawings.length)],
    });
  }
}

export function drawDoodles(elapsed) {
  const frames = elapsed / 16.7;
  sky.imageSmoothingQuality = 'high';
  sky.clearRect(0, 0, state.width, state.height);

  for (const d of doodles) {
    d.life -= 0.014 * frames;
    d.speedX *= 0.97 ** frames;
    d.speedY = d.speedY * 0.97 ** frames + 0.16 * frames;
    d.x += d.speedX * frames;
    d.y += d.speedY * frames;
    d.angle += d.tumble * frames;
  }
  doodles = doodles.filter(d => d.life > 0 && d.y < state.height + 60);

  for (const { x, y, angle, life, radius, drawing } of doodles) {
    if (!drawing.naturalWidth) continue;   // not loaded yet
    const scale = (radius * 2) / Math.max(drawing.naturalWidth, drawing.naturalHeight);
    const width = drawing.naturalWidth * scale;
    const height = drawing.naturalHeight * scale;
    sky.save();
    sky.translate(x, y);
    sky.rotate(angle);
    sky.globalAlpha = Math.min(1, life * 3);
    sky.drawImage(drawing, -width / 2, -height / 2, width, height);
    sky.restore();
  }
}

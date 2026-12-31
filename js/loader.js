// The loading screen: a sparkler burns along the bar as the artwork arrives.
const MIN_TIME = 1800;     // long enough to watch the sparkler
const MAX_TIME = 10000;    // never keep a visitor waiting longer than this

const loader = document.getElementById('loader');
const track = loader.querySelector('.track');
const behind = document.querySelectorAll('#stage, #bar');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FILES = [
  'packaging.webp', 'paper.png', 'sparkler.png', 'sparkler-handle.png',
  ...['wine-bottle', 'wine-glass-empty', 'wine-glass-filled', 'fireworks', 'shooting-star',
    'asterisk-1', 'asterisk-2', 'sparkle-1', 'sparkle-2', 'sparkle-3', 'sparkle-4',
  ].map(name => `doodles/${name}.svg`),
];

let loaded = 0;
let finished = false;
const started = performance.now();

// A file that fails still counts, so one bad request can't freeze the screen.
const count = promise => promise.catch(() => {}).then(() => { loaded += 1; });

const tasks = FILES.map(file => {
  const image = new Image();
  image.src = new URL(`../assets/images/${file}`, import.meta.url).href;
  return count(image.decode());
});
tasks.push(count(document.fonts.load('300 13px Fraunces')));

function show(progress) {
  track.style.setProperty('--progress', progress);
  loader.setAttribute('aria-valuenow', Math.round(progress * 100));
}

function finish() {
  if (finished) return;
  finished = true;
  show(1);
  setTimeout(() => {
    for (const element of behind) element.inert = false;
    loader.classList.add('done');
    setTimeout(() => loader.remove(), 700);
  }, reduced ? 0 : 450);
}

// The bar follows the files, but no faster than MIN_TIME.
function step(now) {
  if (finished) return;
  const pace = reduced ? 1 : Math.min(1, (now - started) / MIN_TIME);
  const progress = Math.min(loaded / tasks.length, pace);
  show(progress);
  if (progress === 1) finish();
  else requestAnimationFrame(step);
}

for (const element of behind) element.inert = true;
requestAnimationFrame(step);
setTimeout(finish, MAX_TIME);

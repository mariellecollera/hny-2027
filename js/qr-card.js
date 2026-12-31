// The card that opens from the stamp, with the QR code and its link.
import { QR_LINK } from './config.js';

const QR_IMAGE = new URL('../assets/images/qr-code.png', import.meta.url).href;

const card = document.getElementById('card');
const code = document.getElementById('code');
const note = document.getElementById('note');
const link = document.getElementById('link');

document.getElementById('close').addEventListener('click', () => card.close());

export const isCardOpen = () => card.open;

export function openCard() {
  card.showModal();
  card.focus();   // or the browser outlines the close button on opening
  if (!QR_LINK) {
    note.textContent = 'The QR code isn’t ready yet. Check back soon!';
    return;
  }
  note.textContent = 'Scan this with another phone, or open the link here.';
  link.href = QR_LINK;
  link.hidden = false;
  if (!code.firstChild) showCode();
}

// The image loads only when someone opens the card.
function showCode() {
  const image = new Image();
  image.alt = 'QR code for the link below';
  image.onerror = () => {
    note.textContent = 'The QR code couldn’t load, but the link still works.';
    image.remove();
  };
  image.src = QR_IMAGE;
  code.append(image);
}

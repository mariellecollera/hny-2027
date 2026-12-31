// The card that opens from the stamp, with the QR code and its link.
import { QR_LINK } from './config.js';

const QR_LIBRARY = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';

const card = document.getElementById('card');
const code = document.getElementById('code');
const note = document.getElementById('note');
const link = document.getElementById('link');

document.getElementById('close').addEventListener('click', () => card.close());

export const isCardOpen = () => card.open;

export function openCard() {
  card.showModal();
  if (!QR_LINK) {
    note.textContent = 'The QR code isn’t ready yet. Check back soon!';
    return;
  }
  note.textContent = 'Scan this with another phone, or open the link here.';
  link.href = QR_LINK;
  link.hidden = false;
  if (!code.firstChild) drawCode();
}

// The library loads only when someone opens the card.
function drawCode() {
  const script = document.createElement('script');
  script.src = QR_LIBRARY;
  script.onload = () => {
    const qr = window.qrcode(0, 'M');
    qr.addData(QR_LINK);
    qr.make();
    code.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  };
  script.onerror = () => {
    note.textContent = 'The QR code couldn’t load, but the link still works.';
  };
  document.head.append(script);
}

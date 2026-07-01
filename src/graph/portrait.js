// Renders people as floating vintage *photographs* — an aged-paper print with a
// keyline, a soft sepia/B&W image (real when available, a restrained placeholder
// when not), and the name set in the bottom border. No glow, no neon: the photo
// is the object. Reused by node textures, panel thumbnails, and scrapbooks.

import { hash, rng } from '../config.js';

const PAPER = '#e8ddc6';
const PAPER_EDGE = '#d8cba8';
const INK = '#4a3d29';

function initials(name) {
  if (!name) return '';
  const a = (name.given || '')[0] || '';
  const b = (name.family || '')[0] || '';
  return (a + b).toUpperCase();
}

function fullName(name) {
  return [name?.given, name?.family].filter(Boolean).join(' ');
}

function paperGrain(ctx, w, h, seed) {
  const rand = rng(seed);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#000' : '#fff';
    ctx.fillRect(rand() * w, rand() * h, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function photoVignette(ctx, x, y, w, h) {
  const g = ctx.createRadialGradient(
    x + w / 2, y + h / 2, Math.min(w, h) * 0.25,
    x + w / 2, y + h / 2, Math.max(w, h) * 0.62
  );
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(30,20,8,0.4)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

// A quiet sepia studio placeholder — a soft bust, no bright monogram.
function drawPlaceholderPhoto(ctx, x, y, w, h, opts) {
  const seed = hash(opts.seedStr || fullName(opts.name) || 'x');
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, '#c7b491');
  bg.addColorStop(1, '#7c6a4d');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Soft bust silhouette.
  const cx = x + w / 2;
  const headR = w * 0.18;
  const headY = y + h * 0.4;
  ctx.fillStyle = 'rgba(74,61,41,0.55)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y + h);
  ctx.quadraticCurveTo(x + w * 0.24, y + h * 0.62, cx, y + h * 0.62);
  ctx.quadraticCurveTo(x + w * 0.76, y + h * 0.62, x + w * 0.8, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  photoVignette(ctx, x, y, w, h);
}

function drawImageCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

// Core: draw a framed print. opts: { name, seedStr, bw, caption, img }
function drawPrint(ctx, w, h, opts = {}) {
  // Paper.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  paperGrain(ctx, w, h, hash((opts.seedStr || '') + 'grain'));

  // Photo window: even margins, a deeper bottom border like a real print.
  const m = Math.round(w * 0.06);
  const bottom = Math.round(h * 0.15);
  const px = m, py = m, pw = w - 2 * m, ph = h - m - bottom;

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  if (opts.img) {
    drawImageCover(ctx, opts.img, px, py, pw, ph);
    if (opts.bw) {
      // Desaturate then warm it for an old-photo tone.
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#808080';
      ctx.fillRect(px, py, pw, ph);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(112,78,34,0.14)';
      ctx.fillRect(px, py, pw, ph);
    }
    photoVignette(ctx, px, py, pw, ph);
  } else {
    drawPlaceholderPhoto(ctx, px, py, pw, ph, opts);
  }
  ctx.restore();

  // Thin keyline around the photo.
  ctx.strokeStyle = 'rgba(40,30,16,0.35)';
  ctx.lineWidth = Math.max(1, w * 0.004);
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);

  // Name in the bottom border.
  const label = opts.caption || fullName(opts.name);
  if (label) {
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic ${Math.round(h * 0.052)}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(label, w / 2, h - bottom / 2, w * 0.9);
  }

  // Subtle worn paper edge.
  ctx.strokeStyle = PAPER_EDGE;
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.strokeRect(0, 0, w, h);
}

// Canvas of a framed print at (w,h). If opts.img is set, uses the real photo.
export function printCanvas(w, h, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawPrint(c.getContext('2d'), w, h, opts);
  return c;
}

// Convenience for HTML thumbnails (returns a data URL). Square-ish print.
export function portraitDataURL(size, opts = {}) {
  return printCanvas(size, Math.round(size * 1.18), opts).toDataURL('image/jpeg', 0.86);
}

export { fullName, initials };

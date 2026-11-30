// Canvas drawing: a night-sky backdrop, then every filled cell as a small
// shaded tile so piles of sand and pools of water read as real material.
import { MATERIALS, cellShade, EMPTY, FIRE, WATER } from './materials.js';

const SKY_TOP = '#0e1626';
const SKY_BOTTOM = '#1d2f45';
const GROUND_LINE = '#2c3a4d';

export function makeSky(width, height) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  // A few faint stars in the upper sky.
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let n = 0; n < 70; n += 1) {
    const x = rand() * width;
    const y = rand() * height * 0.45;
    const r = rand() * 1.4 + 0.4;
    ctx.globalAlpha = 0.15 + rand() * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A pale moon for depth.
  ctx.fillStyle = 'rgba(240,236,210,0.9)';
  ctx.beginPath();
  ctx.arc(width - 90, 64, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,198,175,0.9)';
  ctx.beginPath();
  ctx.arc(width - 98, 58, 6, 0, Math.PI * 2);
  ctx.arc(width - 82, 72, 4, 0, Math.PI * 2);
  ctx.fill();
  return off;
}

function shadeColor(base, amount) {
  const [r, g, b] = base;
  const f = 1 + amount;
  return `rgb(${Math.min(255, Math.max(0, Math.round(r * f)))},${Math.min(255, Math.max(0, Math.round(g * f)))},${Math.min(255, Math.max(0, Math.round(b * f)))})`;
}

export class SandboxRenderer {
  constructor(canvas, cols, rows, cell) {
    this.canvas = canvas;
    this.cols = cols;
    this.rows = rows;
    this.cell = cell;
    this.ctx = canvas.getContext('2d');
    this.sky = makeSky(canvas.width, canvas.height);
  }

  draw(world, timeMs) {
    const { ctx, cols, rows, cell } = this;
    ctx.drawImage(this.sky, 0, 0);
    const grid = world.grid;
    const life = world.life;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const m = grid[y * cols + x];
        if (m === EMPTY) continue;
        const mat = MATERIALS[m];
        let shade = (cellShade(x, y, m) - 0.5) * 0.36;
        let color = mat.color;
        if (m === FIRE) {
          // Flames flicker between orange and yellow as they age.
          const flicker = 0.5 + 0.5 * Math.sin(timeMs / 90 + x * 1.7 + y * 2.3);
          const age = life[y * cols + x] / 80;
          const hot = Math.min(1, flicker * 0.7 + age * 0.5);
          color = [255, Math.round(90 + 140 * hot), Math.round(20 + 40 * hot)];
          shade = 0;
        } else if (m === WATER) {
          const wave = 0.5 + 0.5 * Math.sin(timeMs / 700 + x * 0.35 + y * 0.2);
          shade = (wave - 0.5) * 0.25;
        }
        ctx.fillStyle = shadeColor(color, shade);
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
    // A thin ground line so the floor of the world reads as a floor.
    ctx.fillStyle = GROUND_LINE;
    ctx.fillRect(0, rows * cell - 2, cols * cell, 2);
    // Blast flash: a quick white ring where an explosion went off.
    if (world.flash > 0) {
      ctx.globalAlpha = world.flash / 14;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.globalAlpha = 1;
    }
    if (world.gravity === -1) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('GRAVITASI TERBALIK — tekan G untuk kembali normal', 14, 26);
    }
  }
}

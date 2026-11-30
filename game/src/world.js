// The cellular simulation: one grid of material ids, stepped bottom-up so
// falling grains never leapfrog the cell below them in the same tick.
import { EMPTY, SAND, WATER, FIRE, WOOD, METAL, STONE, ASH, makeRng } from './materials.js';

const FIRE_LIFE_MIN = 26;
const FIRE_LIFE_MAX = 80;
const IGNITE_CHANCE = 0.055;
const ASH_CHANCE = 0.35;
const WATER_SPREAD = 3;

export class SandboxWorld {
  constructor(cols, rows, seed = 1) {
    this.cols = cols;
    this.rows = rows;
    this.grid = new Uint8Array(cols * rows);
    this.life = new Uint8Array(cols * rows);
    this.moved = new Uint8Array(cols * rows);
    this.rng = makeRng(seed);
    this.gravity = 1; // 1 falls down, -1 falls up
    this.wind = 0; // -1 left, 0 calm, 1 right
    this.tick = 0;
    this.placed = 0;
    this.burnedWood = 0;
    this.extinguished = 0;
    this.blasts = 0;
    this.flash = 0;
  }

  index(x, y) {
    return y * this.cols + x;
  }

  inside(x, y) {
    return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
  }

  get(x, y) {
    return this.inside(x, y) ? this.grid[this.index(x, y)] : STONE;
  }

  set(x, y, mat) {
    if (!this.inside(x, y)) return;
    const i = this.index(x, y);
    this.grid[i] = mat;
    this.life[i] = mat === FIRE ? FIRE_LIFE_MIN + Math.floor(this.rng() * (FIRE_LIFE_MAX - FIRE_LIFE_MIN)) : 0;
  }

  clear() {
    this.grid.fill(EMPTY);
    this.life.fill(0);
    this.tick = 0;
    this.placed = 0;
    this.burnedWood = 0;
    this.extinguished = 0;
    this.blasts = 0;
    this.flash = 0;
  }

  /** Paint a disc of material centred on a cell; erasing paints EMPTY. */
  paint(cx, cy, radius, mat) {
    const r2 = radius * radius;
    for (let y = cy - radius; y <= cy + radius; y += 1) {
      for (let x = cx - radius; x <= cx + radius; x += 1) {
        if (!this.inside(x, y)) continue;
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > r2) continue;
        const i = this.index(x, y);
        if (mat === EMPTY) {
          this.grid[i] = EMPTY;
          this.life[i] = 0;
        } else if (this.grid[i] !== mat) {
          this.grid[i] = mat;
          this.life[i] = mat === FIRE ? FIRE_LIFE_MIN + Math.floor(this.rng() * (FIRE_LIFE_MAX - FIRE_LIFE_MIN)) : 0;
          this.placed += 1;
        }
      }
    }
  }

  fillRect(x0, y0, x1, y1, mat) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y += 1) {
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 1) this.set(x, y, mat);
    }
  }

  /** An explosion: clears a disc and sprays sand and fire outwards. */
  explode(cx, cy, radius) {
    const rng = this.rng;
    for (let y = cy - radius; y <= cy + radius; y += 1) {
      for (let x = cx - radius; x <= cx + radius; x += 1) {
        if (!this.inside(x, y)) continue;
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > radius * radius) continue;
        if (rng() < 0.85) this.set(x, y, EMPTY);
      }
    }
    for (let n = 0; n < radius * 6; n += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = radius + 1 + Math.floor(rng() * radius);
      const x = Math.round(cx + Math.cos(angle) * dist);
      const y = Math.round(cy + Math.sin(angle) * dist);
      if (!this.inside(x, y)) continue;
      this.set(x, y, rng() < 0.6 ? SAND : FIRE);
    }
    this.blasts += 1;
    this.flash = 10;
  }

  count(mat) {
    let n = 0;
    const grid = this.grid;
    for (let i = 0; i < grid.length; i += 1) if (grid[i] === mat) n += 1;
    return n;
  }

  counts() {
    const out = { sand: 0, water: 0, fire: 0, wood: 0, metal: 0, stone: 0, ash: 0 };
    const grid = this.grid;
    for (let i = 0; i < grid.length; i += 1) {
      const m = grid[i];
      if (m === SAND) out.sand += 1;
      else if (m === WATER) out.water += 1;
      else if (m === FIRE) out.fire += 1;
      else if (m === WOOD) out.wood += 1;
      else if (m === METAL) out.metal += 1;
      else if (m === STONE) out.stone += 1;
      else if (m === ASH) out.ash += 1;
    }
    return out;
  }

  moveCell(from, to) {
    this.grid[to] = this.grid[from];
    this.life[to] = this.life[from];
    this.grid[from] = EMPTY;
    this.life[from] = 0;
    this.moved[to] = 1;
  }

  swapCells(a, b) {
    const gm = this.grid[a];
    const lm = this.life[a];
    this.grid[a] = this.grid[b];
    this.life[a] = this.life[b];
    this.grid[b] = gm;
    this.life[b] = lm;
    this.moved[a] = 1;
    this.moved[b] = 1;
  }

  step() {
    this.moved.fill(0);
    if (this.flash > 0) this.flash -= 1;
    const { cols, rows, gravity } = this;
    const yStart = gravity === 1 ? rows - 1 : 0;
    const yEnd = gravity === 1 ? -1 : rows;
    const yStep = gravity === 1 ? -1 : 1;
    for (let y = yStart; y !== yEnd; y += yStep) {
      const leftFirst = this.rng() < 0.5;
      for (let xi = 0; xi < cols; xi += 1) {
        const x = leftFirst ? xi : cols - 1 - xi;
        const i = y * cols + x;
        if (this.moved[i]) continue;
        const m = this.grid[i];
        if (m === SAND) this.stepSand(i, x, y);
        else if (m === WATER) this.stepWater(i, x, y);
        else if (m === FIRE) this.stepFire(i, x, y);
        else if (m === ASH) this.stepAsh(i, x, y);
      }
    }
    this.tick += 1;
  }

  tryMove(i, x, y, nx, ny) {
    if (!this.inside(nx, ny)) return false;
    const j = this.index(nx, ny);
    if (this.grid[j] !== EMPTY || this.moved[j]) return false;
    this.moveCell(i, j);
    return true;
  }

  stepSand(i, x, y) {
    const g = this.gravity;
    const ny = y + g;
    if (this.inside(x, ny)) {
      const below = this.index(x, ny);
      if (this.grid[below] === WATER) {
        this.swapCells(i, below);
        return;
      }
    }
    if (this.tryMove(i, x, y, x, ny)) return;
    const dir = this.rng() < 0.5 ? 1 : -1;
    if (this.tryMove(i, x, y, x + dir, ny)) return;
    if (this.tryMove(i, x, y, x - dir, ny)) return;
    if (this.wind !== 0 && this.rng() < 0.4) this.tryMove(i, x, y, x + this.wind, y);
  }

  stepWater(i, x, y) {
    const g = this.gravity;
    const ny = y + g;
    if (this.tryMove(i, x, y, x, ny)) return;
    const dir = this.rng() < 0.5 ? 1 : -1;
    if (this.tryMove(i, x, y, x + dir, ny)) return;
    if (this.tryMove(i, x, y, x - dir, ny)) return;
    // Flow sideways, biased by the wind, up to a few cells.
    const flowDir = this.wind !== 0 && this.rng() < 0.7 ? this.wind : dir;
    for (let d = 1; d <= WATER_SPREAD; d += 1) {
      if (this.tryMove(i, x, y, x + flowDir * d, y)) return;
    }
    if (this.tryMove(i, x, y, x - flowDir, y)) return;
  }

  stepFire(i, x, y) {
    const rng = this.rng;
    if (this.life[i] > 0) this.life[i] -= 1;
    if (this.life[i] <= 0) {
      this.grid[i] = rng() < ASH_CHANCE ? ASH : EMPTY;
      this.life[i] = 0;
      return;
    }
    // Neighbours: water puts the flame out, wood catches fire.
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!this.inside(nx, ny)) continue;
      const j = this.index(nx, ny);
      const n = this.grid[j];
      if (n === WATER) {
        this.grid[i] = EMPTY;
        this.grid[j] = EMPTY;
        this.life[i] = 0;
        this.life[j] = 0;
        this.extinguished += 1;
        return;
      }
      if (n === WOOD && rng() < IGNITE_CHANCE) {
        this.grid[j] = FIRE;
        this.life[j] = FIRE_LIFE_MIN + Math.floor(rng() * (FIRE_LIFE_MAX - FIRE_LIFE_MIN));
        this.burnedWood += 1;
      }
    }
    // Flames climb away from gravity and drift with the wind.
    if (rng() < 0.55) {
      const up = y - this.gravity;
      const nx = x + (this.wind !== 0 && rng() < 0.5 ? this.wind : (rng() < 0.5 ? 1 : -1));
      if (this.tryMove(i, x, y, nx, up)) return;
      this.tryMove(i, x, y, x, up);
    }
  }

  stepAsh(i, x, y) {
    const rng = this.rng;
    if (rng() < 0.6) {
      if (this.tryMove(i, x, y, x, y + this.gravity)) return;
      const dir = rng() < 0.5 ? 1 : -1;
      if (this.tryMove(i, x, y, x + dir, y + this.gravity)) return;
    }
    if (this.wind !== 0 && rng() < 0.5) this.tryMove(i, x, y, x + this.wind, y);
  }
}

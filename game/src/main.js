// Bootstrapping and the game loop for Grainfall: creates the world, wires
// input and the toolbar, runs the simulation on a fixed timestep, and keeps
// the HUD, score and missions up to date.
import { SandboxWorld } from './world.js';
import { SandboxRenderer } from './render.js';
import { SandboxInput, BRUSH_NAMES } from './input.js';
import { SandboxAudio } from './audio.js';
import { PAINTABLE, SAND, WATER, FIRE, WOOD, EMPTY } from './materials.js';
import { PRESETS, buildPlayground } from './scenes.js';
import { runShotScene } from './shots.js';

export const COLS = 200;
export const ROWS = 112;
export const CELL = 6;

const MISSIONS = [
  { id: 'burn', name: 'Pembakar Kayu', target: 40, hint: 'Bakar 40 kayu dengan api', value: (w) => w.burnedWood },
  { id: 'water', name: 'Penampung Air', target: 600, hint: 'Tampung 600 sel air sekaligus', value: (w) => w.count(WATER) },
  { id: 'sand', name: 'Arsitek Pasir', target: 400, hint: 'Tumpuk 400 sel pasir sekaligus', value: (w) => w.count(SAND) },
];

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const canvas = document.getElementById('game');
const world = new SandboxWorld(COLS, ROWS, seed);
const renderer = new SandboxRenderer(canvas, COLS, ROWS, CELL);
const audio = new SandboxAudio();

const state = {
  cell: CELL,
  material: SAND,
  brush: 1,
  paused: false,
  mode: 'paint',
  paintable: PAINTABLE,
  paintableIds: PAINTABLE.map((m) => m.id),
  presets: PRESETS,
};

// Missions live in the HUD; each one tracks its best value and completion.
const missionState = MISSIONS.map((m) => ({ ...m, best: 0, done: false }));
let score = 0;

// Build the toolbar buttons first: the input wiring below attaches its
// handlers to them, so they must exist before it runs.
buildMaterialButtons();
buildBrushButtons();
buildPresetButtons();
buildMissionHud();

const input = new SandboxInput(canvas, state, world, audio);

function buildMissionHud() {
  const host = document.getElementById('missions');
  host.innerHTML = '';
  for (const m of missionState) {
    const row = document.createElement('div');
    row.className = 'mission';
    row.id = `mission-${m.id}`;
    row.innerHTML = `<span class="mission-name">${m.name}</span><span class="mission-hint">${m.hint}</span>` +
      `<span class="mission-bar"><span class="mission-fill"></span></span><span class="mission-count">0/${m.target}</span>`;
    host.appendChild(row);
  }
}

function updateHud() {
  const counts = world.counts();
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('stat-sand', `Pasir ${counts.sand}`);
  set('stat-water', `Air ${counts.water}`);
  set('stat-fire', `Api ${counts.fire}`);
  set('stat-wood', `Kayu ${counts.wood}`);
  set('stat-score', `Skor ${score}`);
  set('stat-brush', `Kuas: ${BRUSH_NAMES[state.brush]}`);
  let newlyDone = false;
  for (const m of missionState) {
    const v = Math.min(m.target, m.value(world));
    if (v > m.best) m.best = v;
    if (!m.done && m.best >= m.target) {
      m.done = true;
      score += 100;
      newlyDone = true;
    }
    const row = document.getElementById(`mission-${m.id}`);
    if (row) {
      row.classList.toggle('done', m.done);
      row.querySelector('.mission-fill').style.width = `${(m.best / m.target) * 100}%`;
      row.querySelector('.mission-count').textContent = m.done ? 'SELESAI ✓' : `${m.best}/${m.target}`;
    }
  }
  if (newlyDone) audio.missionDone();
  score = world.placed + world.burnedWood * 2 + world.blasts * 5 +
    missionState.filter((m) => m.done).length * 100;
}

function buildMaterialButtons() {
  const host = document.getElementById('materials');
  host.innerHTML = '';
  for (const mat of PAINTABLE) {
    const btn = document.createElement('button');
    btn.id = `mat-${mat.key}`;
    btn.className = 'tool-btn';
    btn.dataset.group = 'material';
    const [r, g, b] = mat.color;
    btn.innerHTML = `<span class="swatch" style="background:rgb(${r},${g},${b})"></span>${mat.name}`;
    host.appendChild(btn);
  }
  const erase = document.createElement('button');
  erase.id = 'mat-erase';
  erase.className = 'tool-btn';
  erase.dataset.group = 'material';
  erase.innerHTML = '<span class="swatch" style="background:#20242c;border:1px dashed #888"></span>Penghapus';
  host.appendChild(erase);
}

function buildBrushButtons() {
  const host = document.getElementById('brushes');
  host.innerHTML = '';
  BRUSH_NAMES.forEach((name, i) => {
    const btn = document.createElement('button');
    btn.id = `brush-${i}`;
    btn.className = 'tool-btn';
    btn.dataset.group = 'brush';
    btn.textContent = name;
    host.appendChild(btn);
  });
}

function buildPresetButtons() {
  const host = document.getElementById('presets');
  host.innerHTML = '';
  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.id = `preset-${preset.id}`;
    btn.className = 'tool-btn preset-btn';
    btn.textContent = preset.name;
    host.appendChild(btn);
  }
}

input.syncMaterialButtons();
input.syncBrushButtons();
input.syncGravityButton();
input.syncWindButton();
input.syncPauseButton();

if (shot) {
  // Screenshot mode: build a fixed scene and freeze it — no game loop runs,
  // and the pause banner stays hidden so the frame stays clean.
  runShotScene(world, shot, seed);
  document.getElementById('pause-banner').style.display = 'none';
  renderer.draw(world, 1200);
  updateHud();
  window.__shotReady = true;
  window.__sandbox = { world, state, missionState };
} else {
  buildPlayground(world);
  let last = performance.now();
  let acc = 0;
  const STEP_MS = 1000 / 60;
  let frames = 0;
  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    if (!state.paused) {
      acc += dt;
      let n = 0;
      while (acc >= STEP_MS && n < 4) {
        world.step();
        acc -= STEP_MS;
        n += 1;
      }
      if (n === 4) acc = 0;
    }
    renderer.draw(world, now);
    frames += 1;
    if (frames % 6 === 0) updateHud();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__sandbox = { world, state, missionState };
}

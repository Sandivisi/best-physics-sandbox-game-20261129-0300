// Mouse, touch and keyboard input: painting on the canvas, brush sizes,
// and every toolbar button and shortcut. The game state object it drives
// lives in main.js; this file only translates gestures into actions.
import { EMPTY } from './materials.js';

export const BRUSH_RADII = [1, 2, 4, 7];
export const BRUSH_NAMES = ['Kecil', 'Sedang', 'Besar', 'Raksasa'];

export class SandboxInput {
  constructor(canvas, state, world, audio) {
    this.canvas = canvas;
    this.state = state;
    this.world = world;
    this.audio = audio;
    this.painting = false;
    this.eraseMode = false;
    this.bindPointer();
    this.bindKeys();
    this.bindToolbar();
  }

  cellFromEvent(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    return {
      x: Math.floor(px / this.state.cell),
      y: Math.floor(py / this.state.cell),
    };
  }

  paintAt(event, erase) {
    const { x, y } = this.cellFromEvent(event);
    const mat = erase ? EMPTY : this.state.material;
    this.world.paint(x, y, BRUSH_RADII[this.state.brush], mat);
    this.audio.paintTick();
  }

  bindPointer() {
    const canvas = this.canvas;
    canvas.addEventListener('pointerdown', (event) => {
      this.audio.unlock();
      if (this.state.mode === 'blast') {
        const { x, y } = this.cellFromEvent(event);
        this.world.explode(x, y, 9);
        this.audio.explosion();
        this.state.mode = 'paint';
        this.syncModeButtons();
        return;
      }
      this.painting = true;
      this.eraseMode = event.button === 2 || this.state.material === EMPTY;
      canvas.setPointerCapture(event.pointerId);
      this.paintAt(event, this.eraseMode);
      event.preventDefault();
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.painting) return;
      this.paintAt(event, this.eraseMode);
    });
    const stop = () => {
      this.painting = false;
    };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  bindKeys() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      const mats = this.state.paintableIds;
      if (key >= '1' && key <= String(mats.length)) {
        this.state.material = mats[Number(key) - 1];
        this.syncMaterialButtons();
      } else if (key === 'e') {
        this.state.material = EMPTY;
        this.syncMaterialButtons();
      } else if (key === ' ') {
        this.state.paused = !this.state.paused;
        this.syncPauseButton();
        event.preventDefault();
      } else if (key === 'g') {
        this.world.gravity *= -1;
        this.syncGravityButton();
      } else if (key === 'w') {
        this.world.wind = this.world.wind === 0 ? 1 : this.world.wind === 1 ? -1 : 0;
        this.syncWindButton();
      } else if (key === 'b') {
        this.state.brush = (this.state.brush + 1) % BRUSH_RADII.length;
        this.syncBrushButtons();
      } else if (key === 'c') {
        this.world.clear();
      } else if (key === 'x') {
        this.state.mode = 'blast';
        this.syncModeButtons();
      }
    });
  }

  on(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.click();
      fn();
    });
  }

  bindToolbar() {
    for (const mat of this.state.paintable) {
      this.on(`mat-${mat.key}`, () => {
        this.state.material = mat.id;
        this.syncMaterialButtons();
      });
    }
    this.on('mat-erase', () => {
      this.state.material = EMPTY;
      this.syncMaterialButtons();
    });
    BRUSH_NAMES.forEach((name, i) => {
      this.on(`brush-${i}`, () => {
        this.state.brush = i;
        this.syncBrushButtons();
      });
    });
    this.on('btn-pause', () => {
      this.state.paused = !this.state.paused;
      this.syncPauseButton();
    });
    this.on('btn-gravity', () => {
      this.world.gravity *= -1;
      this.syncGravityButton();
    });
    this.on('btn-wind', () => {
      this.world.wind = this.world.wind === 0 ? 1 : this.world.wind === 1 ? -1 : 0;
      this.syncWindButton();
    });
    this.on('btn-blast', () => {
      this.state.mode = this.state.mode === 'blast' ? 'paint' : 'blast';
      this.syncModeButtons();
    });
    this.on('btn-clear', () => this.world.clear());
    this.on('btn-mute', () => {
      this.audio.muted = !this.audio.muted;
      document.getElementById('btn-mute').textContent = this.audio.muted ? 'Suara: Mati' : 'Suara: Nyala';
    });
    for (const preset of this.state.presets) {
      this.on(`preset-${preset.id}`, () => {
        preset.build(this.world);
        this.audio.click();
      });
    }
  }

  markActive(group, activeId) {
    for (const el of document.querySelectorAll(`[data-group="${group}"]`)) {
      el.classList.toggle('active', el.id === activeId);
    }
  }

  syncMaterialButtons() {
    const mat = this.state.paintable.find((m) => m.id === this.state.material);
    this.markActive('material', mat ? `mat-${mat.key}` : 'mat-erase');
  }

  syncBrushButtons() {
    this.markActive('brush', `brush-${this.state.brush}`);
  }

  syncPauseButton() {
    const el = document.getElementById('btn-pause');
    if (el) el.textContent = this.state.paused ? '▶ Lanjutkan' : '⏸ Jeda';
    document.getElementById('pause-banner').style.display = this.state.paused ? 'block' : 'none';
  }

  syncGravityButton() {
    const el = document.getElementById('btn-gravity');
    if (el) el.textContent = this.world.gravity === 1 ? 'Gravitasi: Bawah ↓' : 'Gravitasi: Atas ↑';
  }

  syncWindButton() {
    const el = document.getElementById('btn-wind');
    if (el) {
      el.textContent = this.world.wind === 0 ? 'Angin: Tenang' : this.world.wind === 1 ? 'Angin: Kanan →' : 'Angin: Kiri ←';
    }
  }

  syncModeButtons() {
    const el = document.getElementById('btn-blast');
    if (el) el.classList.toggle('active', this.state.mode === 'blast');
    document.getElementById('blast-hint').style.display = this.state.mode === 'blast' ? 'block' : 'none';
  }
}

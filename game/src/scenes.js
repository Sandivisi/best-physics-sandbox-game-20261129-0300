// Ready-made scenes: a tower that can burn and collapse, a bridge over a
// pond, a dam holding back water, and a meteor shower. They give the player
// something built to break, and the screenshots something built to show.
import { SAND, WATER, FIRE, WOOD, METAL, STONE } from './materials.js';

export function buildTower(world) {
  const { cols, rows } = world;
  const floor = rows - 1;
  world.fillRect(0, floor, cols - 1, floor, STONE);
  // Stone footings and a wooden platform the tower stands on.
  world.fillRect(52, floor - 2, 56, floor - 1, STONE);
  world.fillRect(144, floor - 2, 148, floor - 1, STONE);
  world.fillRect(52, floor - 3, 148, floor - 3, WOOD);
  // The tower itself: sand held between metal plates, wood bracing inside.
  for (let level = 0; level < 9; level += 1) {
    const y = floor - 4 - level * 4;
    const half = 16 - level;
    world.fillRect(100 - half, y - 3, 100 + half, y, SAND);
    world.fillRect(100 - half - 1, y, 100 - half - 1, y, METAL);
    world.fillRect(100 + half + 1, y, 100 + half + 1, y, METAL);
    if (level % 3 === 1) world.fillRect(100 - half, y - 3, 100 + half, y - 3, WOOD);
  }
  world.fillRect(96, floor - 4 - 36, 104, floor - 4 - 36, METAL);
  // A little kindling at the base, ready to light.
  world.fillRect(58, floor - 5, 66, floor - 4, WOOD);
  world.fillRect(134, floor - 5, 142, floor - 4, WOOD);
}

export function buildBridge(world) {
  const { cols, rows } = world;
  const floor = rows - 1;
  world.fillRect(0, floor, cols - 1, floor, STONE);
  // A pond under the bridge.
  world.fillRect(70, floor - 6, 130, floor - 1, WATER);
  // Stone pillars on both banks.
  world.fillRect(58, floor - 12, 66, floor - 1, STONE);
  world.fillRect(134, floor - 12, 142, floor - 1, STONE);
  // A wooden deck across the gap, with a sand cart waiting on it.
  world.fillRect(58, floor - 13, 142, floor - 13, WOOD);
  world.fillRect(58, floor - 14, 142, floor - 14, WOOD);
  world.fillRect(92, floor - 19, 108, floor - 15, SAND);
  world.fillRect(92, floor - 20, 108, floor - 20, METAL);
}

export function buildDam(world) {
  const { cols, rows } = world;
  const floor = rows - 1;
  world.fillRect(0, floor, cols - 1, floor, STONE);
  // A stone reservoir wall on the left, full of water behind it.
  world.fillRect(20, floor - 26, 24, floor - 1, STONE);
  world.fillRect(86, floor - 26, 90, floor - 1, STONE);
  world.fillRect(20, floor - 26, 90, floor - 26, STONE);
  world.fillRect(25, floor - 25, 85, floor - 1, WATER);
  // A dry sandy field on the right, waiting for the flood.
  world.fillRect(120, floor - 4, 180, floor - 1, SAND);
  world.fillRect(120, floor - 5, 180, floor - 5, WOOD);
}

export function buildPlayground(world) {
  const { cols, rows } = world;
  const floor = rows - 1;
  world.fillRect(0, floor, cols - 1, floor, STONE);
  // Left: the tower. Right: a dam and pond. Middle: dunes and a campfire.
  buildTower(world);
  world.fillRect(150, floor - 10, 190, floor - 1, WATER);
  world.fillRect(150, floor - 11, 190, floor - 11, STONE);
  world.fillRect(28, floor - 5, 46, floor - 1, SAND);
  world.fillRect(30, floor - 6, 44, floor - 6, SAND);
  world.fillRect(84, floor - 3, 116, floor - 1, WOOD);
  world.fillRect(96, floor - 6, 104, floor - 4, FIRE);
  world.fillRect(60, floor - 12, 62, floor - 8, METAL);
  world.fillRect(138, floor - 12, 140, floor - 8, METAL);
}

export function meteorShower(world, count = 46) {
  const rng = world.rng;
  // Only materials that fall: static stone, wood and metal would hang in the
  // air forever, so a meteor is sand, water or fire.
  const mats = [SAND, WATER, FIRE];
  for (let n = 0; n < count; n += 1) {
    const cx = 4 + Math.floor(rng() * (world.cols - 8));
    const cy = 2 + Math.floor(rng() * 10);
    const mat = mats[Math.floor(rng() * mats.length)];
    world.paint(cx, cy, 2 + Math.floor(rng() * 3), mat);
  }
}

/** Light the tower's wooden platform and bracing so it burns and collapses. */
export function igniteTowerBase(world) {
  const floor = world.rows - 1;
  for (const x of [62, 80, 100, 120, 138]) world.paint(x, floor - 3, 3, FIRE);
  world.paint(100, floor - 15, 2, FIRE);
  world.paint(100, floor - 27, 2, FIRE);
}

export const PRESETS = [
  { id: 'tower', name: 'Menara', build: buildTower },
  { id: 'bridge', name: 'Jembatan', build: buildBridge },
  { id: 'dam', name: 'Bendungan', build: buildDam },
  { id: 'playground', name: 'Taman Bermain', build: buildPlayground },
  { id: 'meteor', name: 'Hujan Meteor', build: (w) => meteorShower(w) },
];

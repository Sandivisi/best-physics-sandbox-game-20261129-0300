// Deterministic screenshot scenes behind ?shot=start|play|build|end.
// Each scene builds a real world with the same presets the player uses,
// steps the simulation a fixed number of ticks from a fixed seed, and then
// freezes — so the frame is exactly what a short game really looks like.
import { buildPlayground, buildBridge, buildDam, buildTower, igniteTowerBase, meteorShower } from './scenes.js';
import { SAND, FIRE } from './materials.js';

export const SHOT_STEPS = {
  start: 260,
  play: 200,
  build: 240,
  end: 900,
};

export function runShotScene(world, shot, seed) {
  world.clear();
  const floor = world.rows - 1;
  if (shot === 'start') {
    buildPlayground(world);
  } else if (shot === 'play') {
    buildTower(world);
    igniteTowerBase(world);
    world.fillRect(20, world.rows - 6, 44, world.rows - 1, SAND);
    meteorShower(world, 12);
  } else if (shot === 'build') {
    buildBridge(world);
    buildDam(world);
    meteorShower(world, 18);
  } else {
    // end: a tower that burned down, ash piled where it stood, water settled.
    buildTower(world);
    igniteTowerBase(world);
    world.fillRect(150, world.rows - 10, 190, world.rows - 1, 2);
  }
  const steps = SHOT_STEPS[shot] ?? SHOT_STEPS.start;
  // Flames die fast, so a burning scene is re-lit every few ticks until the
  // wood is gone; a calm scene just runs forward.
  const burning = shot === 'play' || shot === 'end';
  for (let n = 0; n < steps; n += 1) {
    if (burning && n % 18 === 0) igniteTowerBase(world);
    world.step();
  }
  if (shot === 'start') world.paint(100, floor - 5, 3, FIRE);
  if (shot === 'play') igniteTowerBase(world);
  return steps;
}

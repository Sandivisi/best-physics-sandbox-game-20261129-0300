// Material definitions for Grainfall, a falling-sand physics sandbox.
// Every material is one cell id in the simulation grid; the table here is
// the single place that says what each material looks like and how it acts.
export const EMPTY = 0;
export const SAND = 1;
export const WATER = 2;
export const FIRE = 3;
export const WOOD = 4;
export const METAL = 5;
export const STONE = 6;
export const ASH = 7;

export const MATERIALS = [
  { id: EMPTY, key: 'empty', name: 'Kosong', color: [0, 0, 0], solid: false, falls: false, liquid: false, flammable: false },
  { id: SAND, key: 'sand', name: 'Pasir', color: [217, 164, 65], solid: false, falls: true, liquid: false, flammable: false },
  { id: WATER, key: 'water', name: 'Air', color: [47, 127, 208], solid: false, falls: true, liquid: true, flammable: false },
  { id: FIRE, key: 'fire', name: 'Api', color: [255, 122, 26], solid: false, falls: false, liquid: false, flammable: false },
  { id: WOOD, key: 'wood', name: 'Kayu', color: [122, 74, 33], solid: true, falls: false, liquid: false, flammable: true },
  { id: METAL, key: 'metal', name: 'Logam', color: [154, 163, 173], solid: true, falls: false, liquid: false, flammable: false },
  { id: STONE, key: 'stone', name: 'Batu', color: [111, 111, 116], solid: true, falls: false, liquid: false, flammable: false },
  { id: ASH, key: 'ash', name: 'Abu', color: [141, 133, 120], solid: false, falls: true, liquid: false, flammable: false },
];

export const PAINTABLE = MATERIALS.filter((m) => m.id !== EMPTY && m.id !== ASH);

/** Small deterministic hash so each cell keeps one stable shade of its colour. */
export function cellShade(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  h = (h ^ (h >> 16)) >>> 0;
  return (h % 1000) / 1000;
}

/** A seeded random generator (mulberry32) so screenshot scenes replay exactly. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

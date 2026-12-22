// Building a circuit from its recipe, and projecting the world onto the
// screen. A segment knows its curve, its hill, what stands beside it, and
// what is lying on it waiting to be picked up or slipped on.

import { SEG_LEN, RUMBLE, ROAD_W, CAM_H, CAM_DEPTH, VIEW, COLORS,
         easeIn, easeInOut, makeRng } from './config.js';

const lastY = (segs) => (segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y);

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n, curve, sprites: [], karts: [], pickups: [],
    p1: { world: { x: 0, y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    color: Math.floor(n / RUMBLE) % 2 ? 'B' : 'A',
    fog: 0, clip: 0, looped: false, corner: null, boost: false, shortcut: false,
  });
}

function addRoad(segs, enter, hold, leave, curve, hill) {
  const startY = lastY(segs);
  const endY = startY + hill * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segs, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segs, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segs, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

// Roadside dressing by theme: lanterns everywhere (it is that kind of cup),
// then each circuit's own furniture. offset is in road half-widths.
const DRESSING = {
  'lantern-bay': ['lantern', 'lantern', 'boat', 'lantern', 'crate', 'lantern', 'sign', 'palm'],
  'bamboo-hollow': ['lantern', 'bamboo', 'bamboo', 'lantern', 'rock', 'bamboo', 'sign', 'lantern'],
  'volcano-market': ['lantern', 'stall', 'lantern', 'rock', 'stall', 'lantern', 'sign', 'crate'],
};

export function buildTrack(def, seed = 7) {
  const segs = [];
  for (const [enter, hold, leave, curve, hill] of def.pieces)
    addRoad(segs, enter, hold, leave, curve, hill);
  // Flatten the seam so lap two starts where lap one ended.
  const lift = lastY(segs) / segs.length;
  segs.forEach((s, i) => { s.p1.world.y -= lift * i; s.p2.world.y -= lift * (i + 1); });
  segs[segs.length - 1].p2.world.y = 0;

  const rng = makeRng(seed * 131 + def.id.length * 17);
  const dressing = DRESSING[def.id] || DRESSING['lantern-bay'];
  const total = segs.length;

  // Named corners: spread the names over the bendy pieces.
  def.corners.forEach((name, i) => {
    const at = Math.floor(((i + 0.5) / def.corners.length) * total);
    segs[at].corner = name;
  });

  for (let i = 0; i < total; i++) {
    const seg = segs[i];
    // Lanterns line both edges every few segments; furniture fills the gaps.
    if (i % 6 === 0) {
      seg.sprites.push({ kind: 'lantern', offset: -1.35 });
      seg.sprites.push({ kind: 'lantern', offset: 1.35 });
    } else if (rng() < 0.55) {
      const side = rng() < 0.5 ? -1 : 1;
      seg.sprites.push({ kind: dressing[Math.floor(rng() * dressing.length)],
                         offset: side * (1.7 + rng() * 2.6) });
    }
    // Item boxes in a row of three across the road, again and again: the
    // race is decided as much at these rows as at the corners.
    if (i % 90 === 45) {
      for (const off of [-0.55, 0, 0.55])
        seg.pickups.push({ kind: 'item', offset: off, taken: 0 });
    }
    // Lantern sparks in a tempting arc off the racing line.
    if (i % 60 === 20) {
      for (let k = 0; k < 5; k++) {
        const s2 = segs[(i + k * 2) % total];
        s2.pickups.push({ kind: 'spark', offset: -0.7 + k * 0.35, taken: 0 });
      }
    }
    // Boost pads on the exits, and one dirt shortcut per third of the lap:
    // shorter through the grass, but only a boost makes it pay.
    if (i % 150 === 100) { seg.boost = true; }
    if (i % 300 === 210) { for (let k = 0; k < 22; k++) segs[(i + k) % total].shortcut = true; }
  }
  // The start/finish straight wears chequers and the arch.
  for (let i = 0; i < RUMBLE * 2; i++) segs[i].color = i % 2 ? 'startB' : 'startA';
  segs[2].arch = true;

  return { def, segments: segs, length: total * SEG_LEN, segCount: total };
}

export const findSegment = (track, z) =>
  track.segments[((Math.floor(z / SEG_LEN) % track.segCount) + track.segCount) % track.segCount];

export function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + (p.screen.scale * p.camera.x * width) / 2);
  p.screen.y = Math.round(height / 2 - (p.screen.scale * p.camera.y * height) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * width) / 2);
}

export function segmentColors(track, seg) {
  const pal = track.def.palette;
  if (seg.color === 'startA') return { road: '#f4f1de', grass: pal.grassA, rumble: COLORS.rumbleB, lane: null };
  if (seg.color === 'startB') return { road: '#241b38', grass: pal.grassB, rumble: COLORS.rumbleA, lane: null };
  const a = seg.color === 'A';
  return {
    road: a ? pal.roadA : pal.roadB,
    grass: a ? pal.grassA : pal.grassB,
    rumble: a ? COLORS.rumbleA : COLORS.rumbleB,
    lane: a ? COLORS.lane : null,
  };
}

export { CAM_H, VIEW };

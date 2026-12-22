// The race itself: eight karts, three laps, drift that pays, items that
// rescue, and rivals who brake late and hold grudges. Fixed-step physics,
// so a race is the same race at any frame rate.

import { SEG_LEN, ROAD_W, MAX_SPEED, LAPS, RACER_DEFS, ITEMS, PLAYER_Z,
         clamp, overlap, makeRng } from './config.js';
import { findSegment } from './track.js';

const ACCEL = MAX_SPEED / 4.2;
const BRAKE = -MAX_SPEED * 0.9;
const DECEL = -MAX_SPEED / 6;
const OFFROAD_DECEL = -MAX_SPEED * 0.85;
const OFFROAD_LIMIT = MAX_SPEED / 3.4;
const CENTRIFUGAL = 0.31;
const KART_W = 0.62; // in road half-widths, for bumping

export function newRace(track, seed = 7) {
  const rng = makeRng(seed * 977 + 13);
  const karts = RACER_DEFS.map((def, i) => {
    // Grid: two columns, staggered rows, pole on the inside. You start
    // fourth — close enough to smell the lead, far enough to earn it.
    const slot = def.you ? 3 : (i < 3 ? i : i + 0); // grid order below
    return {
      def, name: def.name, you: !!def.you,
      z: 0, offset: 0, speed: 0, steer: 0, drift: 0, driftDir: 0, driftCharge: 0,
      boost: 0, spin: 0, shield: 0, star: 0, magnet: 0, sparks: 0,
      item: null, itemRoll: 0, lap: 1, lapStart: 0, lapTimes: [], finished: 0,
      total: 0, place: i + 1, wobble: rng() * Math.PI * 2, aiTimer: 0,
      aiOffset: 0, gridSlot: slot, bump: 0, offroad: false,
    };
  });
  // Lay the grid out properly: pole, then you in fourth, rivals around you.
  const order = [karts[3], karts[1], karts[7], karts[0], karts[5], karts[2], karts[6], karts[4]];
  order.forEach((kart, slot) => {
    kart.gridSlot = slot;
    kart.z = track.length - (Math.floor(slot / 2) + 1) * SEG_LEN * 4;
    kart.offset = slot % 2 === 0 ? -0.30 : 0.30;
    kart.total = kart.z - track.length; // negative until the line
  });
  return {
    track, karts, player: karts[0], rng,
    state: 'grid',        // grid -> count -> race -> done
    countT: 0, time: 0, message: '', messageT: 0, corner: '', cornerT: 0,
    events: [],           // {kind, kart} for sound + flashes, drained by main
    shake: 0, flash: 0, lastLap: false, winner: null,
  };
}

const wrapZ = (track, z) => ((z % track.length) + track.length) % track.length;

function say(race, text) { race.message = text; race.messageT = 2.6; }
function event(race, kind, kart) { race.events.push({ kind, kart }); }

// Position-weighted item roll: last place gets the bell and the star,
// first place gets a bubble and a prayer.
export function rollItem(race, kart) {
  const band = kart.place <= 2 ? 0 : kart.place <= 5 ? 1 : 2;
  let total = 0;
  for (const item of ITEMS) total += item.weight[band];
  let roll = race.rng() * total;
  for (const item of ITEMS) { roll -= item.weight[band]; if (roll <= 0) return item.id; }
  return 'chili';
}

export function useItem(race, kart) {
  if (!kart.item || kart.spin > 0) return;
  const id = kart.item;
  kart.item = null;
  if (id === 'chili') { kart.boost = Math.max(kart.boost, 1.6); event(race, 'boost', kart); }
  if (id === 'bubble') { kart.shield = 9; event(race, 'shield', kart); }
  if (id === 'magnet') { kart.magnet = 7; event(race, 'magnet', kart); }
  if (id === 'star') { kart.star = 6; kart.boost = Math.max(kart.boost, 6); event(race, 'star', kart); }
  if (id === 'slick') {
    const seg = findSegment(race.track, wrapZ(race.track, kart.z - SEG_LEN * 2));
    seg.pickups.push({ kind: 'slick', offset: kart.offset, taken: 0, owner: kart.name });
    event(race, 'slick', kart);
  }
  if (id === 'bell') {
    const leader = race.karts.find((k) => k.place === 1 && k !== kart);
    if (leader) hitKart(race, leader, kart, 'bell');
    event(race, 'bell', kart);
    if (kart.you) say(race, '🔔 THUNDER BELL — the leader heard that');
  }
  if (kart.you && id !== 'bell') say(race, `${id.toUpperCase()} away!`);
}

// A hit spins you exactly once. A bubble or a star eats it instead.
export function hitKart(race, kart, by, cause) {
  if (kart.star > 0) { event(race, 'shrugged', kart); return; }
  if (kart.shield > 0) {
    kart.shield = 0; event(race, 'pop', kart);
    if (kart.you) say(race, '🫧 bubble popped — you did not');
    return;
  }
  if (kart.spin > 0) return;
  kart.spin = 1.25;
  kart.speed *= 0.32;
  kart.sparks = Math.max(0, kart.sparks - 3);
  kart.driftCharge = 0;
  event(race, 'spin', kart);
  if (kart.you) { say(race, cause === 'slick' ? '🛢 oil! one full spin…' : '💥 spun out — once, exactly once'); race.shake = 0.5; }
  else if (by && by.you) say(race, `💥 ${kart.name} spins!`);
}

function updatePlaces(race) {
  const sorted = [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finished - b.finished;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.total - a.total;
  });
  sorted.forEach((kart, i) => { kart.place = i + 1; });
  race.standings = sorted;
}

function collectPickups(race, kart, seg) {
  for (const p of seg.pickups) {
    if (p.taken > 0) continue;
    const reach = p.kind === 'spark' && kart.magnet > 0 ? 1.6 : 0.34;
    if (!overlap(kart.offset, KART_W, p.offset, 0.3, reach * 2)) continue;
    if (p.kind === 'item') {
      if (kart.item || kart.itemRoll > 0) continue;
      p.taken = 6; kart.itemRoll = 0.9;
      event(race, 'itembox', kart);
      if (kart.you) say(race, '🎁 item box — rolling…');
    } else if (p.kind === 'spark') {
      p.taken = 9;
      if (kart.sparks < 10) { kart.sparks++; event(race, 'spark', kart); }
    } else if (p.kind === 'slick') {
      if (p.owner === kart.name) continue;
      p.taken = 9999;
      hitKart(race, kart, null, 'slick');
    }
  }
}

function stepKart(race, kart, dt, input) {
  const track = race.track;
  const seg = findSegment(track, kart.z);
  const speedPct = kart.speed / MAX_SPEED;
  const startZ = kart.z;

  // Steering bites harder as speed climbs; drift is steering with intent.
  const steerPower = dt * 2.1 * Math.min(1, speedPct * 1.6);
  const wantDrift = input.drift && Math.abs(input.steer) > 0.1 && speedPct > 0.42 && kart.spin <= 0;
  if (wantDrift && kart.driftDir === 0) kart.driftDir = Math.sign(input.steer);
  if (!input.drift || speedPct < 0.3) {
    if (kart.driftDir !== 0 && kart.driftCharge > 0.55) {
      // Release the drift, keep the fire: blue spark, orange spark, gone.
      kart.boost = Math.max(kart.boost, kart.driftCharge > 1.5 ? 1.5 : 0.8);
      event(race, 'miniturbo', kart);
      if (kart.you) say(race, kart.driftCharge > 1.5 ? '🔥 ORANGE MINI-TURBO!' : '💙 blue mini-turbo');
    }
    kart.driftDir = 0; kart.driftCharge = 0;
  }
  if (kart.driftDir !== 0) {
    kart.driftCharge += dt * (0.7 + Math.abs(seg.curve) * 0.12);
    kart.offset += kart.driftDir * steerPower * 1.35;
    kart.steer = kart.driftDir;
  } else {
    kart.offset += input.steer * steerPower;
    kart.steer = input.steer;
  }
  // The road pushes back: centrifugal shove out of every bend.
  kart.offset -= steerPower * speedPct * seg.curve * CENTRIFUGAL * (kart.driftDir ? 0.35 : 1);
  kart.offset = clamp(kart.offset, -2.6, 2.6);
  kart.offroad = Math.abs(kart.offset) > 1 && !seg.shortcut;

  // Speed: engine, brake, grass, boost, sparks in the tank.
  const sparkBonus = 1 + kart.sparks * 0.006;
  let top = MAX_SPEED * (kart.you ? 1 : kart.def.skill) * sparkBonus;
  if (kart.boost > 0) top = MAX_SPEED * 1.38;
  if (kart.spin > 0) top = MAX_SPEED * 0.12;
  if (input.up && kart.spin <= 0) kart.speed += ACCEL * dt * (kart.boost > 0 ? 1.7 : 1);
  else kart.speed += DECEL * dt;
  if (input.down) kart.speed += BRAKE * dt;
  if (kart.offroad && kart.speed > OFFROAD_LIMIT) kart.speed += OFFROAD_DECEL * dt;
  if (seg.boost && Math.abs(kart.offset) < 0.9 && kart.speed > MAX_SPEED * 0.3) {
    if (kart.boost <= 0) event(race, 'pad', kart);
    kart.boost = Math.max(kart.boost, 0.9);
  }
  kart.speed = clamp(kart.speed, 0, Math.max(top, kart.speed - MAX_SPEED * dt * 0.55));
  if (kart.speed > top) kart.speed = Math.max(top, kart.speed - MAX_SPEED * dt * 0.8);

  kart.z = wrapZ(track, kart.z + kart.speed * dt);
  let dz = kart.z - startZ;
  if (dz < -track.length / 2) dz += track.length;
  if (dz > track.length / 2) dz -= track.length;
  kart.total += dz;

  // Timers.
  for (const key of ['boost', 'spin', 'shield', 'star', 'magnet', 'bump'])
    if (kart[key] > 0) kart[key] = Math.max(0, kart[key] - dt);
  if (kart.itemRoll > 0) {
    kart.itemRoll -= dt;
    if (kart.itemRoll <= 0 && !kart.item) {
      kart.item = rollItem(race, kart);
      event(race, 'itemget', kart);
      if (kart.you) say(race, `🎁 ${kart.item.toUpperCase()} — SPACE to use`);
    }
  }

  collectPickups(race, kart, findSegment(track, kart.z + PLAYER_Z * 0.4));

  // Lap counting off the total distance, so the grid offset is honest.
  const lapNow = Math.floor(kart.total / track.length) + 1;
  if (lapNow > kart.lap && kart.total > 0) {
    kart.lapTimes.push(race.time - kart.lapStart);
    kart.lapStart = race.time;
    kart.lap = lapNow;
    if (kart.you) {
      if (lapNow === LAPS) { say(race, '🏮 FINAL LAP — every lantern lit!'); race.lastLap = true; event(race, 'finallap', kart); }
      else if (lapNow <= LAPS) say(race, `🏁 LAP ${lapNow} of ${LAPS}`);
    }
    if (lapNow > LAPS && !kart.finished) {
      kart.finished = race.time;
      event(race, 'finish', kart);
      if (kart.you) say(race, '🏁 FINISH — cross first, remember it');
    }
  }
}

// Rival brains: hold a line, brake for the bend ahead by nerve, use what
// they pick up, and lean on the rubber band only a little.
function aiInput(race, kart, dt) {
  const track = race.track;
  kart.aiTimer -= dt;
  if (kart.aiTimer <= 0) {
    kart.aiTimer = 0.6 + race.rng() * 0.9;
    kart.aiOffset = (race.rng() * 2 - 1) * 0.62;
    if (kart.item && race.rng() < 0.75) useItem(race, kart);
  }
  const ahead = findSegment(track, kart.z + SEG_LEN * 14);
  const bend = Math.abs(ahead.curve);
  const brave = 0.55 + kart.def.nerve * 0.45;
  const targetSpeed = MAX_SPEED * kart.def.skill * clamp(1.12 - bend * 0.085 / brave, 0.52, 1.05);
  // Rubber band, kept honest: a whisper, not a hand.
  const gap = race.player.total - kart.total;
  const band = clamp(gap / (SEG_LEN * 220), -0.035, 0.045);
  const want = targetSpeed * (1 + band);
  const drift = bend >= 4 && kart.speed > MAX_SPEED * 0.62;
  return {
    steer: clamp((kart.aiOffset - kart.offset) * 2.2 + Math.sign(ahead.curve) * (drift ? 0.8 : 0.25), -1, 1),
    up: kart.speed < want, down: kart.speed > want * 1.12, drift,
  };
}

function bumpKarts(race) {
  const karts = race.karts;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      let dz = a.z - b.z;
      if (dz > race.track.length / 2) dz -= race.track.length;
      if (dz < -race.track.length / 2) dz += race.track.length;
      if (Math.abs(dz) > SEG_LEN * 1.1) continue;
      if (!overlap(a.offset, KART_W, b.offset, KART_W, 0.85)) continue;
      const push = a.offset < b.offset ? -1 : 1;
      a.offset += push * 0.035; b.offset -= push * 0.035;
      const slower = a.speed < b.speed ? a : b;
      const faster = slower === a ? b : a;
      if (faster.star > 0 && slower.spin <= 0) hitKart(race, slower, faster, 'star');
      else { slower.speed *= 0.985; faster.speed *= 0.995; }
      a.bump = b.bump = 0.25;
      if (a.you || b.you) race.shake = Math.max(race.shake, 0.18);
    }
  }
}

export function stepRace(race, dt, input) {
  race.events.length = 0;
  if (race.messageT > 0) race.messageT -= dt;
  if (race.cornerT > 0) race.cornerT -= dt;
  if (race.shake > 0) race.shake = Math.max(0, race.shake - dt);
  if (race.flash > 0) race.flash = Math.max(0, race.flash - dt * 2);

  if (race.state === 'grid') return;
  if (race.state === 'count') {
    race.countT += dt;
    if (race.countT >= 3.2) { race.state = 'race'; race.time = 0; say(race, '🏮 GO! brake late, drift awake'); event(race, 'go', race.player); }
    return;
  }
  if (race.state !== 'race') return;
  race.time += dt;

  // Pickup respawn clocks tick on the segments near the action.
  for (const seg of race.track.segments)
    for (const p of seg.pickups) if (p.taken > 0 && p.taken < 9000) p.taken -= dt;

  for (const kart of race.karts) {
    const inp = kart.you ? input : aiInput(race, kart, dt);
    if (!kart.finished) stepKart(race, kart, dt, inp);
    else { kart.speed = Math.max(MAX_SPEED * 0.4, kart.speed - MAX_SPEED * dt * 0.2);
           kart.z = wrapZ(race.track, kart.z + kart.speed * dt); kart.total += kart.speed * dt; }
  }
  bumpKarts(race);
  updatePlaces(race);

  // Corner callouts: the track teaches its own names.
  const seg = findSegment(race.track, race.player.z + SEG_LEN * 20);
  if (seg.corner && seg.corner !== race.corner) {
    race.corner = seg.corner; race.cornerT = 2.2;
  }
  if (race.player.finished && race.state === 'race') {
    // The board needs a time for everyone: project the rest of the field
    // home from the distance they still owe the arch.
    for (const kart of race.karts) {
      if (!kart.finished) {
        const owed = Math.max(0, LAPS * race.track.length - kart.total);
        kart.finished = race.time + owed / (MAX_SPEED * 0.72);
        kart.projected = true;
      }
    }
    updatePlaces(race);
    race.state = 'done';
    race.winner = race.standings[0];
    event(race, 'podium', race.player);
  }
}

export function startCountdown(race) {
  if (race.state === 'grid') { race.state = 'count'; race.countT = 0; }
}

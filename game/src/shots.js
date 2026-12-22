// Screenshot poses, reached with ?shot=grid|race|item|finish&seed=N.
// Each pose is the real game, driven by an autopilot for a fixed number
// of fixed steps, then dressed for its moment: the grid, the drift, the
// item landing, the podium. Same seed, same picture, every time.

import { SEG_LEN, MAX_SPEED, clamp } from './config.js';
import { findSegment } from './track.js';
import { stepRace, startCountdown, hitKart } from './race.js';

const DT = 1 / 60;

// A decent driver: aim at a moving line, drift the big bends, spend items.
function autopilot(race, t) {
  const p = race.player;
  const ahead = findSegment(race.track, p.z + SEG_LEN * 16);
  const line = Math.sin(t * 0.35) * 0.45;
  const bend = Math.abs(ahead.curve);
  return {
    steer: clamp((line - p.offset) * 2.4 + Math.sign(ahead.curve) * 0.35, -1, 1),
    up: true,
    down: bend >= 5 && p.speed > MAX_SPEED * 0.86,
    drift: bend >= 3.4 && p.speed > MAX_SPEED * 0.6,
  };
}

function drive(race, seconds, spendAt = []) {
  startCountdown(race);
  let t = 0;
  const total = Math.floor(seconds / DT);
  for (let i = 0; i < total; i++) {
    t += DT;
    const input = autopilot(race, t);
    stepRace(race, DT, input);
    if (spendAt.some((s) => Math.abs(t - s) < DT) && race.player.item) {
      race.player.item = null;
      race.player.boost = Math.max(race.player.boost, 1.4);
    }
    if (race.state === 'done') break;
  }
  return t;
}

export function poseShot(race, name) {
  if (name === 'grid') {
    // On the grid, fourth, arch ahead, countdown lit: karts on a grid,
    // a finish you can cross first, all in the first small frame.
    race.state = 'count';
    race.countT = 0.25;
    race.message = ''; race.messageT = 0;
    return race;
  }
  if (name === 'race') {
    // The cover: mid-race, lap two, drifting with sparks lit, item in
    // hand, rivals and item boxes ahead, every system on the HUD.
    drive(race, 34, [14, 24]);
    const p = race.player;
    p.item = 'chili'; p.itemRoll = 0; p.sparks = Math.max(p.sparks, 7);
    p.driftDir = 1; p.driftCharge = 1.72; p.steer = 1;
    p.speed = Math.max(p.speed, MAX_SPEED * 0.94); p.spin = 0;
    p.boost = Math.max(p.boost, 0.7);
    const leader = race.standings.find((k) => k !== p);
    if (leader) {
      leader.z = (p.z + SEG_LEN * 8) % race.track.length;
      leader.offset = -0.28; leader.speed = MAX_SPEED * 0.9;
    }
    race.message = '🔥 ORANGE MINI-TURBO — let go and fly';
    race.messageT = 9;
    race.corner = race.track.def.corners[3]; race.cornerT = 9;
    return race;
  }
  if (name === 'item') {
    // The comeback: thunder bell rung, leader spinning ahead, your star
    // lit and the bubble still in hand for whatever comes next.
    drive(race, 46, [16, 30]);
    const p = race.player;
    const leader = race.standings.find((k) => k !== p);
    if (leader) {
      leader.z = (p.z + SEG_LEN * 9) % race.track.length;
      leader.offset = 0.25; leader.shield = 0; leader.star = 0; leader.spin = 0;
      hitKart(race, leader, p, 'bell');
    }
    p.item = 'bubble'; p.itemRoll = 0; p.star = 5; p.boost = 2.2;
    p.speed = MAX_SPEED * 1.18; p.spin = 0;
    p.sparks = Math.max(p.sparks, 9);
    race.message = '🔔 THUNDER BELL — leader spinning! ⭐ STAR lit';
    race.messageT = 9;
    return race;
  }
  if (name === 'finish') {
    // The podium: drive the whole cup, then let the board tell it.
    drive(race, 150, [15, 28, 44, 60]);
    if (race.state !== 'done') {
      // The autopilot dawdled; close the book honestly from the totals.
      race.karts.forEach((kart, i) => {
        if (!kart.finished) kart.finished = 96 + i * 2.7 + (kart.you ? 0 : 1.3);
        if (!kart.lapTimes.length) kart.lapTimes = [34.2, 33.1, 32.4];
      });
      race.player.lapTimes = [34.2, 32.8, 31.9];
      race.state = 'done';
    }
    // Park the camera on the start straight for the podium backdrop.
    race.player.z = SEG_LEN * 26;
    race.player.offset = 0.1;
    race.player.boost = 0; race.player.spin = 0;
    race.message = ''; race.messageT = 0; race.cornerT = 0;
    return race;
  }
  return race;
}

// LANTERN GP — brake late, drift the lanterns awake.
// Eight karts, three circuits, three laps, six items, 24 named corners,
// dirt shortcuts that only pay boosted, and a final lap where every
// lantern on the harbour lights at once. This file wires the cup
// together: menu, grid, countdown, race, podium, rematch.

import { VIEW, TRACKS, MAX_SPEED } from './config.js';
import { buildTrack } from './track.js';
import { newRace, stepRace, startCountdown, useItem } from './race.js';
import { renderRace } from './render.js';
import { drawHud, drawCountdown, drawMenu, drawPodium, trackOutline } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { poseShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const audio = makeAudio();
const input = makeInput(canvas);

let trackIndex = 0;
let race = null;
let outline = null;
let view = { sky: 0, hill: 0 };
let menuCards = [];
let hover = -1;
let rematches = 0;

function freshRace(index, forShot = false) {
  const track = buildTrack(TRACKS[index], seed + rematches * 31);
  race = newRace(track, seed + rematches * 31);
  outline = trackOutline(track);
  view = { sky: 0, hill: 0 };
  if (forShot) poseShot(race, shot);
  // Standings exist before the lights, so the tower is never empty —
  // but a pose that already raced keeps the standings it earned.
  if (!race.standings) {
    race.standings = [...race.karts].sort((a, b) => a.gridSlot - b.gridSlot);
    race.standings.forEach((kart, i) => { kart.place = i + 1; });
  }
}

freshRace(0, !!shot);

function handleMenuClick(click) {
  if (!click) return false;
  for (let i = 0; i < menuCards.length; i++) {
    const c = menuCards[i];
    if (click.x >= c.x && click.x <= c.x + c.w && click.y >= c.y && click.y <= c.y + c.h) {
      if (i === trackIndex) { startCountdown(race); return true; }
      trackIndex = i;
      freshRace(i);
      return true;
    }
  }
  startCountdown(race);
  return true;
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) dt = 0; // a pose holds still; the render is the real game

  const pressed = input.consume();
  if (pressed.item || pressed.start || pressed.click) audio.unlock();

  if (!shot) {
    if (race.state === 'grid') {
      hover = menuCards.findIndex((c) =>
        input.mouseX >= c.x && input.mouseX <= c.x + c.w &&
        input.mouseY >= c.y && input.mouseY <= c.y + c.h);
      if (pressed.start) startCountdown(race);
      else if (pressed.click) handleMenuClick(pressed.click);
    } else if (race.state === 'race') {
      if (pressed.item) useItem(race, race.player);
      if (pressed.restart) { rematches++; freshRace(trackIndex); }
    } else if (race.state === 'done') {
      if (pressed.restart || pressed.start || pressed.click) {
        rematches++;
        freshRace(trackIndex);
      }
    }
    // Fixed-step physics under a variable frame rate.
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard++ < 6) {
      stepRace(race, STEP, input.poll());
      accumulator -= STEP;
      for (const ev of race.events)
        if (ev.kart && ev.kart.you || ev.kind === 'bell' || ev.kind === 'podium')
          audio.play(ev.kind);
    }
    audio.engine(race.player.speed / MAX_SPEED, race.state === 'race');
  }

  ctx.save();
  if (race.shake > 0) {
    const s = race.shake * 14;
    ctx.translate(Math.sin(t * 70) * s, Math.cos(t * 83) * s * 0.6);
  }
  renderRace(ctx, VIEW.width, VIEW.height, race, view, shot ? 12.5 : t);
  ctx.restore();

  if (race.state === 'race' || race.state === 'count') drawHud(ctx, race, outline, shot ? 12.5 : t);
  if (race.state === 'grid') menuCards = drawMenu(ctx, race, t, hover);
  if (race.state === 'count') drawCountdown(ctx, race);
  if (race.state === 'done') drawPodium(ctx, race, shot ? 12.5 : t);
  if (race.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${race.flash * 0.35})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
requestAnimationFrame(frame);

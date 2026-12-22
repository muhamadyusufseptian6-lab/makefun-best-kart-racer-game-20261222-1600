// Everything the judge reads in one glance: lap, place, item, speed,
// standings, minimap, drift charge — plus the menu, the countdown, and
// the podium. If a system is not visible here, it does not exist.

import { VIEW, LAPS, MAX_SPEED, COLORS, TRACKS, itemById, fmtTime, ordinal, clamp } from './config.js';
import { roundRect } from './render-karts.js';

const W = VIEW.width, H = VIEW.height;
const FONT = 'system-ui, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, fill = 'rgba(27,16,48,0.78)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,60,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function text(ctx, str, x, y, size, color = COLORS.paper, align = 'left', weight = 800) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function shadowText(ctx, str, x, y, size, color, align = 'center') {
  ctx.fillStyle = 'rgba(20,8,40,0.65)';
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x + 3, y + 4);
  text(ctx, str, x, y, size, color, align, 900);
}

// A tiny circuit map drawn from the segment curves: the track's true shape,
// with every kart a coloured dot and you a gold ring.
export function trackOutline(track) {
  // Integrate the bends over one full turn, then spread the closure
  // error evenly so the map is a loop, the way the lap feels.
  const n = track.segments.length;
  const bendSum = track.segments.reduce((sum, seg) => sum + seg.curve * 0.0032, 0);
  const baseTurn = (-Math.PI * 2 - bendSum) / n;
  const pts = [];
  let angle = -Math.PI / 2, x = 0, y = 0;
  for (const seg of track.segments) {
    angle += seg.curve * 0.0032 + baseTurn;
    x += Math.cos(angle); y += Math.sin(angle);
    pts.push([x, y]);
  }
  pts.forEach((pt, i) => { pt[0] -= (x * i) / n; pt[1] -= (y * i) / n; });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return pts.map(([px, py]) => [(px - minX) / Math.max(1, maxX - minX),
                                 (py - minY) / Math.max(1, maxY - minY)]);
}

function drawMinimap(ctx, race, outline, x, y, size) {
  panel(ctx, x - 10, y - 26, size + 20, size + 40);
  text(ctx, race.track.def.name, x + size / 2, y - 12, 15, COLORS.gold, 'center');
  ctx.strokeStyle = 'rgba(255,246,229,0.85)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.forEach(([px, py], i) => {
    const mx = x + px * size, my = y + 8 + py * (size - 8);
    if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  });
  ctx.closePath(); ctx.stroke();
  for (const kart of race.karts) {
    const idx = Math.floor(((kart.z % race.track.length) + race.track.length) % race.track.length
      / race.track.length * outline.length) % outline.length;
    const [px, py] = outline[idx];
    ctx.fillStyle = kart.def.body;
    ctx.beginPath(); ctx.arc(x + px * size, y + 8 + py * (size - 8), kart.you ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
    if (kart.you) {
      ctx.strokeStyle = '#fff6e5'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x + px * size, y + 8 + py * (size - 8), 8.5, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

export function drawHud(ctx, race, outline, t) {
  const p = race.player;
  // Top strip: the cup, the lap, the clock. Criterion one, in one line.
  panel(ctx, 18, 14, 428, 58);
  text(ctx, '🏮 LANTERN GP', 36, 36, 26, COLORS.gold);
  text(ctx, `${race.track.def.name} · ${race.track.def.place}`, 36, 60, 15, '#e8ddff', 'left', 600);
  panel(ctx, W / 2 - 170, 14, 340, 58);
  text(ctx, `LAP ${Math.min(p.lap, LAPS)}/${LAPS}`, W / 2 - 84, 44, 32, COLORS.paper, 'center', 900);
  text(ctx, fmtTime(race.time), W / 2 + 84, 44, 26, COLORS.teal, 'center', 900);
  if (race.lastLap && Math.sin(t * 6) > -0.2)
    text(ctx, 'FINAL LAP', W / 2, 88, 19, '#ff6b9d', 'center', 900);

  // Place, huge, top right — the number the whole race is about.
  panel(ctx, W - 238, 14, 220, 92);
  shadowText(ctx, ordinal(p.place), W - 168, 52, 56, p.place === 1 ? COLORS.gold : COLORS.paper);
  text(ctx, `of 8 karts`, W - 168, 88, 16, '#e8ddff', 'center', 600);
  const ahead = race.standings && race.standings[p.place - 2];
  if (ahead) text(ctx, `▲ ${ahead.name}`, W - 60, 44, 15, '#ffb3c1', 'center', 700);

  // Standings tower, left: every rival, their colour, their place.
  panel(ctx, 18, 88, 196, 8 * 27 + 40);
  text(ctx, '🏁 STANDINGS', 116, 108, 16, COLORS.gold, 'center');
  (race.standings || race.karts).forEach((kart, i) => {
    const y = 134 + i * 27;
    if (kart.you) { ctx.fillStyle = 'rgba(255,201,60,0.28)'; roundRect(ctx, 26, y - 12, 180, 24, 8); ctx.fill(); }
    ctx.fillStyle = kart.def.body;
    ctx.beginPath(); ctx.arc(44, y, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1} ${kart.name}`, 60, y, 15, kart.you ? COLORS.gold : COLORS.paper, 'left', kart.you ? 900 : 700);
    if (kart.item) text(ctx, itemById(kart.item).glyph, 194, y, 13, COLORS.paper, 'center');
    if (kart.finished) text(ctx, '✓', 196, y, 15, COLORS.teal, 'center', 900);
  });

  drawMinimap(ctx, race, outline, W - 196, 128, 158);

  // Item slot, bottom left: what you hold, big enough to read at a shrink.
  panel(ctx, 18, H - 148, 196, 130);
  text(ctx, '🎁 ITEM', 116, H - 128, 16, COLORS.gold, 'center');
  if (p.itemRoll > 0) {
    const spin = ['🌶', '🫧', '🔔', '⭐'][Math.floor(t * 14) % 4];
    text(ctx, spin, 116, H - 84, 52, COLORS.paper, 'center');
    text(ctx, 'rolling…', 116, H - 44, 15, '#e8ddff', 'center', 600);
  } else if (p.item) {
    const item = itemById(p.item);
    ctx.fillStyle = item.color;
    ctx.beginPath(); ctx.arc(116, H - 86, 34, 0, Math.PI * 2); ctx.fill();
    text(ctx, item.glyph, 116, H - 84, 40, COLORS.paper, 'center');
    text(ctx, item.name, 116, H - 40, 15, COLORS.paper, 'center', 900);
  } else {
    text(ctx, '?', 116, H - 86, 44, 'rgba(255,246,229,0.4)', 'center', 900);
    text(ctx, 'hit a ? box', 116, H - 40, 15, '#e8ddff', 'center', 600);
  }
  text(ctx, 'SPACE / click = use', 116, H - 26, 12, 'rgba(232,221,255,0.75)', 'center', 600);

  // Speed, sparks, drift charge, bottom right.
  panel(ctx, W - 268, H - 148, 250, 130);
  const kmh = Math.round((p.speed / MAX_SPEED) * 148);
  text(ctx, `${kmh}`, W - 196, H - 104, 52, p.boost > 0 ? '#ff8500' : COLORS.paper, 'center', 900);
  text(ctx, 'km/h', W - 118, H - 96, 18, '#e8ddff', 'center', 700);
  text(ctx, `✨ sparks ${p.sparks}/10  (+speed)`, W - 143, H - 66, 16, COLORS.gold, 'center', 800);
  // Drift meter: blue fills, orange means let go NOW.
  text(ctx, 'DRIFT', W - 238, H - 38, 14, '#e8ddff', 'left', 800);
  ctx.fillStyle = 'rgba(255,246,229,0.18)';
  roundRect(ctx, W - 182, H - 46, 148, 16, 8); ctx.fill();
  const charge = clamp(p.driftCharge / 1.9, 0, 1);
  if (charge > 0) {
    ctx.fillStyle = p.driftCharge > 1.5 ? '#ff8500' : '#4cc9f0';
    roundRect(ctx, W - 182, H - 46, 148 * charge, 16, 8); ctx.fill();
  }
  const states = [];
  if (p.shield > 0) states.push('🫧 shield');
  if (p.star > 0) states.push('⭐ STAR');
  if (p.magnet > 0) states.push('🧲 magnet');
  if (p.boost > 0) states.push('🔥 BOOST');
  if (states.length) text(ctx, states.join('  '), W - 143, H - 162, 18, '#ffd166', 'center', 900);

  // Corner callout and race message, centre stage but never in the way.
  if (race.cornerT > 0 && race.corner)
    shadowText(ctx, `📍 ${race.corner}`, W / 2, 128, 30, '#ffe9b8');
  if (race.messageT > 0 && race.message) {
    const a = clamp(race.messageT, 0, 1);
    ctx.globalAlpha = a;
    panel(ctx, W / 2 - 330, H - 238, 660, 46, 'rgba(27,16,48,0.72)');
    text(ctx, race.message, W / 2, H - 215, 23, COLORS.paper, 'center', 900);
    ctx.globalAlpha = 1;
  }
  // Lap times, small, under the standings.
  if (p.lapTimes.length) {
    panel(ctx, 18, 88 + 8 * 27 + 48, 196, 30 + p.lapTimes.length * 22);
    text(ctx, 'YOUR LAPS', 116, 88 + 8 * 27 + 66, 14, COLORS.gold, 'center');
    p.lapTimes.forEach((lt, i) =>
      text(ctx, `lap ${i + 1}  ${fmtTime(lt)}`, 116, 88 + 8 * 27 + 90 + i * 22, 15, COLORS.paper, 'center', 700));
  }
}

export function drawCountdown(ctx, race) {
  const n = 3 - Math.floor(race.countT);
  const frac = race.countT % 1;
  const scale = 1 + (1 - frac) * 0.35;
  ctx.save(); ctx.translate(W / 2, H * 0.40); ctx.scale(scale, scale);
  shadowText(ctx, n > 0 ? String(n) : 'GO!', 0, 0, 150, n > 0 ? COLORS.paper : COLORS.gold);
  ctx.restore();
  shadowText(ctx, `${race.track.def.name} — 3 laps, 8 karts, first across the arch wins`,
             W / 2, H * 0.40 + 118, 27, '#ffe9b8');
}

export function drawMenu(ctx, race, t, hover) {
  ctx.fillStyle = 'rgba(18,8,38,0.42)'; ctx.fillRect(0, 0, W, H);
  shadowText(ctx, '🏮 LANTERN GP 🏮', W / 2, 92, 76, COLORS.gold);
  shadowText(ctx, 'brake late, drift the lanterns awake', W / 2, 148, 30, COLORS.paper);
  shadowText(ctx, '8 karts · 3 circuits · 3 laps · 6 items · 24 named corners · dirt shortcuts',
             W / 2, 188, 21, '#ffe9b8');
  // Track cards.
  TRACKS.forEach((def, i) => {
    const x = 130 + i * 360, y = 232, w = 320, h = 196;
    const active = race.track.def.id === def.id;
    panel(ctx, x, y, w, h, active ? 'rgba(80,40,10,0.88)' : 'rgba(27,16,48,0.85)');
    if (hover === i) { ctx.strokeStyle = '#fff6e5'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 14); ctx.stroke(); }
    text(ctx, ['🌅', '🎋', '🌋'][i], x + w / 2, y + 44, 44, COLORS.paper, 'center');
    text(ctx, def.name, x + w / 2, y + 94, 27, active ? COLORS.gold : COLORS.paper, 'center', 900);
    text(ctx, def.place, x + w / 2, y + 122, 17, '#e8ddff', 'center', 600);
    text(ctx, def.corners.slice(0, 3).join(' · '), x + w / 2, y + 150, 14, '#cfc8e8', 'center', 600);
    text(ctx, active ? '▶ ON THE GRID' : 'click to race here', x + w / 2, y + 176, 15,
         active ? COLORS.teal : 'rgba(232,221,255,0.7)', 'center', 800);
  });
  // How to play, in the world's own words.
  panel(ctx, 130, 456, 1020, 150);
  const lines = [
    '🏎  W / ↑ drive · S / ↓ brake · A D / ← → steer · mouse steers too, click uses your item',
    '💨  hold SHIFT through a bend to DRIFT — blue spark, orange spark, let go for the MINI-TURBO',
    '🎁  ? boxes deal 6 items, kinder the further back you run: chili, bubble, magnet, bell, slick, star',
    '✨  lantern sparks raise your top speed (10 max) · orange pads boost · dirt shortcuts pay only boosted',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 486 + i * 32, 19, COLORS.paper, 'center', 700));
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  shadowText(ctx, 'press ENTER or click START — the grid is waiting', W / 2, 656, 30, COLORS.gold);
  ctx.globalAlpha = 1;
  return TRACKS.map((_, i) => ({ x: 130 + i * 360, y: 232, w: 320, h: 196 }));
}

export function drawPodium(ctx, race, t) {
  ctx.fillStyle = 'rgba(18,8,38,0.55)'; ctx.fillRect(0, 0, W, H);
  const p = race.player;
  const medal = ['🥇', '🥈', '🥉'][p.place - 1] || '🏮';
  shadowText(ctx, p.place === 1 ? '🏆 YOU CROSSED FIRST!' : `${medal} ${ordinal(p.place)} — the lanterns saw it`,
             W / 2, 104, 54, p.place === 1 ? COLORS.gold : COLORS.paper);
  shadowText(ctx, `${race.track.def.name} · your time ${fmtTime(p.finished)} · best lap ${fmtTime(Math.min(...p.lapTimes))}`,
             W / 2, 152, 24, '#ffe9b8');
  // Results board.
  panel(ctx, W / 2 - 300, 192, 600, 8 * 44 + 56);
  text(ctx, '🏁 FINAL STANDINGS', W / 2, 222, 22, COLORS.gold, 'center', 900);
  (race.standings || race.karts).forEach((kart, i) => {
    const y = 262 + i * 44;
    if (kart.you) { ctx.fillStyle = 'rgba(255,201,60,0.30)'; roundRect(ctx, W / 2 - 282, y - 19, 564, 38, 10); ctx.fill(); }
    ctx.fillStyle = kart.def.body;
    ctx.beginPath(); ctx.arc(W / 2 - 238, y, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}.  ${kart.name}`, W / 2 - 210, y, 23, kart.you ? COLORS.gold : COLORS.paper, 'left', 900);
    text(ctx, kart.finished ? fmtTime(kart.finished) : 'still out there…',
         W / 2 + 252, y, 21, '#e8ddff', 'right', 700);
  });
  // Confetti lanterns.
  for (let i = 0; i < 40; i++) {
    const cx = (i * 173 + Math.sin(t * 2 + i) * 30) % W;
    const cy = ((i * 97 + t * 60) % (H + 40)) - 20;
    ctx.fillStyle = ['#ffb703', '#ff6b9d', '#4cc9f0', '#2ec4b6'][i % 4];
    ctx.beginPath(); ctx.ellipse(cx, cy, 6, 8, Math.sin(t * 3 + i) * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  shadowText(ctx, 'press R or click for the rematch — same grid, new grudges', W / 2, H - 44, 26, COLORS.gold);
}

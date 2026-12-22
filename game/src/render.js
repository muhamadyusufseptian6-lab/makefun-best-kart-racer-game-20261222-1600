// The view: a dusk sky that deepens as the laps burn down, hills that
// slide with the bends, and the road itself — rumble strips, boost pads,
// item boxes you can read before you hit them, lanterns on both edges.

import { SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, DRAW_DIST, PLAYER_Z, COLORS,
         clamp } from './config.js';
import { findSegment, project, segmentColors } from './track.js';
import { drawKart, roundRect } from './render-karts.js';

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawSky(ctx, w, h, race, skyOffset, hillOffset) {
  const lapGlow = race.lastLap ? 1 : (race.player.lap - 1) / 2;
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, lapGlow > 0.6 ? '#1a0b38' : COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // The sun, sinking a little lower every lap.
  const sunY = h * (0.40 + lapGlow * 0.10);
  const sun = ctx.createRadialGradient(w * 0.72, sunY, 8, w * 0.72, sunY, 190);
  sun.addColorStop(0, 'rgba(255,209,102,0.95)');
  sun.addColorStop(0.35, 'rgba(255,150,70,0.55)');
  sun.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h * 0.7);
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath(); ctx.arc(w * 0.72, sunY, 44, 0, Math.PI * 2); ctx.fill();
  // Early stars and drifting paper clouds.
  ctx.fillStyle = 'rgba(255,246,229,0.8)';
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 173.3 - skyOffset * 900) % w + w) % w;
    const sy = (i * 67.7) % (h * 0.34);
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 14;
    ctx.fillRect(sx, sy, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,190,170,0.34)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 - skyOffset * 1400) % (w + 320) + w + 320) % (w + 320) - 160;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 92, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 7, 64, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two hill ridges sliding at different speeds: the bend you can feel.
  ridge(ctx, w, h, hillOffset * 0.6, h * 0.475, 46, COLORS.hillFar);
  ridge(ctx, w, h, hillOffset, h * 0.525, 34, COLORS.hillNear);
  // Distant lantern strings between the hills on the final lap.
  if (race.lastLap) {
    for (let i = 0; i < 26; i++) {
      const lx = ((i * 97 - hillOffset * 2000) % w + w) % w;
      const ly = h * 0.46 + Math.sin(i * 1.3) * 12;
      ctx.fillStyle = i % 3 ? '#ffb703' : '#ff6b9d';
      ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function ridge(ctx, w, h, offset, baseY, amp, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, h * 0.62);
  for (let x = 0; x <= w; x += 32) {
    const y = baseY - Math.abs(Math.sin((x + offset * 2600) * 0.004)) * amp
                  - Math.sin((x + offset * 2600) * 0.011) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h * 0.62); ctx.closePath(); ctx.fill();
}

function drawSegment(ctx, w, seg, colors) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  ctx.fillStyle = colors.grass;
  ctx.fillRect(0, p2.y, w, p1.y - p2.y);
  const r1 = p1.w / 7, r2 = p2.w / 7;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, colors.rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, colors.rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, colors.road);
  if (seg.shortcut) {
    // The dirt cut: paler, rougher, clearly not the racing line.
    polygon(ctx, p1.x + p1.w, p1.y, p1.x + p1.w * 1.9, p1.y,
            p2.x + p2.w * 1.9, p2.y, p2.x + p2.w, p2.y, 'rgba(214,178,120,0.55)');
  }
  if (seg.boost) {
    const bw1 = p1.w * 0.78, bw2 = p2.w * 0.78;
    polygon(ctx, p1.x - bw1, p1.y, p1.x + bw1, p1.y, p2.x + bw2, p2.y, p2.x - bw2, p2.y, '#ff8500');
    polygon(ctx, p1.x - bw1 * 0.55, p1.y, p1.x, p1.y - (p1.y - p2.y) * 0.9,
            p1.x + bw1 * 0.55, p1.y, p1.x, p1.y, '#ffd166');
  }
  if (colors.lane) {
    const lw1 = p1.w * 0.018, lw2 = p2.w * 0.018;
    for (const laneX of [-0.34, 0.34]) {
      polygon(ctx, p1.x + p1.w * laneX - lw1, p1.y, p1.x + p1.w * laneX + lw1, p1.y,
              p2.x + p2.w * laneX + lw2, p2.y, p2.x + p2.w * laneX - lw2, p2.y, colors.lane);
    }
  }
}

// Roadside furniture, drawn as flat painted signs with real silhouettes.
function drawSprite(ctx, kind, x, y, roadHalfW, w, race, t) {
  const KIND_SCALE = { lantern: 0.52, bamboo: 0.85, palm: 0.78, stall: 0.50,
                       boat: 0.46, rock: 0.40, crate: 0.32, sign: 0.44 };
  const s = roadHalfW * (KIND_SCALE[kind] || 0.5); // height in px at this depth
  if (s < 3) return;
  ctx.save(); ctx.translate(x, y);
  if (kind === 'lantern') {
    ctx.strokeStyle = '#2b1a3e'; ctx.lineWidth = Math.max(1, s * 0.035);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.92); ctx.stroke();
    const lit = race.lastLap || race.player.lap >= 2;
    const glow = ctx.createRadialGradient(0, -s * 0.86, 1, 0, -s * 0.86, s * 0.34);
    glow.addColorStop(0, lit ? 'rgba(255,183,3,0.85)' : 'rgba(255,150,70,0.45)');
    glow.addColorStop(1, 'rgba(255,140,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -s * 0.86, s * 0.34, 0, Math.PI * 2); ctx.fill();
    const paper = ['#ffb703', '#ff6b9d', '#4cc9f0', '#ff8500'][Math.abs(Math.round(x)) % 4];
    ctx.fillStyle = lit ? paper : '#ff9e5e';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.86, s * 0.185, s * 0.155, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(160,60,20,0.55)'; ctx.lineWidth = Math.max(1, s * 0.012);
    for (const rib of [-0.10, -0.05, 0, 0.05, 0.10]) {
      ctx.beginPath(); ctx.ellipse(rib * s, -s * 0.86, s * 0.05, s * 0.155, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#7a2d12';
    ctx.fillRect(-s * 0.07, -s * 1.03, s * 0.14, s * 0.045);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-s * 0.05, -s * 0.68, s * 0.10, s * 0.10);
  } else if (kind === 'bamboo') {
    for (const [bx, bh, lean] of [[-0.16, 1.15, -4], [0, 1.35, 2], [0.17, 1.0, 6]]) {
      ctx.strokeStyle = '#1f7a3d'; ctx.lineWidth = Math.max(1.5, s * 0.055); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx * s, 0);
      ctx.quadraticCurveTo(bx * s + lean, -s * bh * 0.6, bx * s + lean * 2, -s * bh); ctx.stroke();
      ctx.fillStyle = '#2a9d5c';
      for (let i = 0; i < 4; i++) {
        const ly = -s * bh * (0.55 + i * 0.13);
        ctx.beginPath();
        ctx.ellipse(bx * s + lean * 2 + (i % 2 ? s * 0.14 : -s * 0.14), ly, s * 0.15, s * 0.045,
                    i % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'palm') {
    ctx.strokeStyle = '#6b4226'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.12, -s * 0.6, s * 0.30, -s * 0.95); ctx.stroke();
    ctx.strokeStyle = '#1d7a4f'; ctx.lineWidth = Math.max(1.5, s * 0.04);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI - 0.2;
      ctx.beginPath(); ctx.moveTo(s * 0.30, -s * 0.95);
      ctx.quadraticCurveTo(s * 0.30 + Math.cos(a) * s * 0.4, -s * 0.95 - Math.sin(a) * s * 0.28,
                           s * 0.30 + Math.cos(a) * s * 0.62, -s * 0.95 - Math.sin(a) * s * 0.1 + s * 0.12);
      ctx.stroke();
    }
  } else if (kind === 'stall') {
    ctx.fillStyle = '#7a4a21'; ctx.fillRect(-s * 0.34, -s * 0.42, s * 0.68, s * 0.42);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-s * 0.44, -s * 0.42); ctx.lineTo(0, -s * 0.78); ctx.lineTo(s * 0.44, -s * 0.42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6e5';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * s * 0.16 - s * 0.035, -s * 0.60 + Math.abs(i) * s * 0.07, s * 0.07, s * 0.16);
    ctx.fillStyle = '#ffb703';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-s * 0.22 + i * s * 0.15, -s * 0.30, s * 0.055, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'boat') {
    ctx.fillStyle = '#5b3a8e';
    ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.08); ctx.lineTo(s * 0.5, -s * 0.08);
    ctx.lineTo(s * 0.32, -s * 0.30); ctx.lineTo(-s * 0.32, -s * 0.30); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b1a3e'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.28); ctx.lineTo(0, -s * 0.95); ctx.stroke();
    ctx.fillStyle = '#fff6e5';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.95); ctx.lineTo(s * 0.36, -s * 0.34); ctx.lineTo(0, -s * 0.34); ctx.closePath(); ctx.fill();
  } else if (kind === 'rock') {
    ctx.fillStyle = '#5a5266';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, 0); ctx.lineTo(-s * 0.22, -s * 0.42); ctx.lineTo(s * 0.08, -s * 0.58);
    ctx.lineTo(s * 0.4, -s * 0.26); ctx.lineTo(s * 0.44, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.moveTo(-s * 0.22, -s * 0.42); ctx.lineTo(s * 0.08, -s * 0.58);
    ctx.lineTo(s * 0.12, -s * 0.30); ctx.lineTo(-s * 0.08, -s * 0.18); ctx.closePath(); ctx.fill();
  } else if (kind === 'crate') {
    ctx.fillStyle = '#9c6644'; ctx.fillRect(-s * 0.26, -s * 0.5, s * 0.52, s * 0.5);
    ctx.strokeStyle = '#6b4226'; ctx.lineWidth = Math.max(1, s * 0.03);
    ctx.strokeRect(-s * 0.26, -s * 0.5, s * 0.52, s * 0.5);
    ctx.beginPath(); ctx.moveTo(-s * 0.26, -s * 0.5); ctx.lineTo(s * 0.26, 0);
    ctx.moveTo(s * 0.26, -s * 0.5); ctx.lineTo(-s * 0.26, 0); ctx.stroke();
  } else { // sign
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = Math.max(1.5, s * 0.045);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.72); ctx.stroke();
    ctx.fillStyle = '#fff6e5';
    roundRect(ctx, -s * 0.36, -s * 0.95, s * 0.72, s * 0.30, s * 0.05); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.font = `900 ${Math.max(8, s * 0.19)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('➜', 0, -s * 0.79);
  }
  ctx.restore();
}

function drawPickup(ctx, p, x, y, roadHalfW, w, t) {
  const s = roadHalfW;
  if (s < 2) return;
  const bob = Math.sin(t * 3.2 + x * 0.01) * s * 0.06;
  if (p.kind === 'item') {
    const box = Math.min(64, s * 0.24);
    const spin = Math.abs(Math.cos(t * 2.4)) * 0.28 + 0.72;
    ctx.save(); ctx.translate(x, y - s * 0.30 + bob); ctx.scale(spin, 1);
    const grad = ctx.createLinearGradient(-box, -box, box, box);
    grad.addColorStop(0, '#4cc9f0'); grad.addColorStop(0.5, '#9d4edd'); grad.addColorStop(1, '#f72585');
    ctx.fillStyle = grad;
    roundRect(ctx, -box / 2, -box / 2, box, box, box * 0.16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,229,0.95)'; ctx.lineWidth = Math.max(1.5, box * 0.06);
    roundRect(ctx, -box / 2, -box / 2, box, box, box * 0.16); ctx.stroke();
    ctx.fillStyle = '#fff6e5';
    ctx.font = `900 ${box * 0.72}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, box * 0.04);
    ctx.restore();
  } else if (p.kind === 'spark') {
    const r = Math.min(24, s * 0.085);
    const glow = ctx.createRadialGradient(x, y - r * 1.6 + bob, 1, x, y - r * 1.6 + bob, r * 2.6);
    glow.addColorStop(0, 'rgba(255,201,60,0.9)'); glow.addColorStop(1, 'rgba(255,150,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - r * 1.6 + bob, r * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffc93c';
    ctx.beginPath(); ctx.ellipse(x, y - r * 1.6 + bob, r * 0.8, r * 1.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.fillRect(x - r * 0.3, y - r * 0.45 + bob, r * 0.6, r * 0.5);
  } else if (p.kind === 'slick') {
    ctx.fillStyle = 'rgba(18,14,28,0.88)';
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.30, s * 0.075, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,90,200,0.5)';
    ctx.beginPath(); ctx.ellipse(x - s * 0.08, y - s * 0.015, s * 0.16, s * 0.035, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawArch(ctx, seg, w, race, t) {
  const p = seg.p1.screen;
  const half = p.w * 1.25, top = p.y - p.w * 0.92;
  if (half < 30) return;
  ctx.fillStyle = '#2b1a3e';
  ctx.fillRect(p.x - half - half * 0.05, top, half * 0.10, p.y - top);
  ctx.fillRect(p.x + half - half * 0.05, top, half * 0.10, p.y - top);
  // Chequered banner with the cup name: the finish you can cross first.
  const bh = Math.max(16, half * 0.20);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#1b1030' : '#fff6e5';
    ctx.fillRect(p.x - half + (i * half * 2) / 14, top, (half * 2) / 14 + 1, bh * 0.42);
    ctx.fillStyle = i % 2 ? '#fff6e5' : '#1b1030';
    ctx.fillRect(p.x - half + (i * half * 2) / 14, top + bh * 0.42, (half * 2) / 14 + 1, bh * 0.42);
  }
  ctx.fillStyle = '#e63946';
  roundRect(ctx, p.x - half * 0.62, top + bh * 0.84, half * 1.24, bh * 0.85, bh * 0.2); ctx.fill();
  ctx.fillStyle = '#fff6e5';
  ctx.font = `900 ${Math.max(10, bh * 0.58)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`🏮 ${race.track.def.name} 🏮`, p.x, top + bh * 1.28);
  // Lantern string under the banner, swaying.
  for (let i = 0; i < 9; i++) {
    const lx = p.x - half * 0.9 + i * half * 0.225;
    const ly = top + bh * 1.85 + Math.sin(t * 2 + i) * bh * 0.06 + Math.abs(i - 4) * -bh * 0.05;
    ctx.fillStyle = ['#ffb703', '#ff6b9d', '#4cc9f0'][i % 3];
    ctx.beginPath(); ctx.ellipse(lx, ly, bh * 0.16, bh * 0.21, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function renderRace(ctx, w, h, race, view, t) {
  const track = race.track;
  const player = race.player;
  const cameraZ = player.z - PLAYER_Z;
  const baseSeg = findSegment(track, cameraZ);
  const basePct = (((cameraZ % SEG_LEN) + SEG_LEN) % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(track, player.z + PLAYER_Z);
  const playerPct = ((player.z + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  const maxY = h;
  let x = 0, dx = -(baseSeg.curve * basePct);

  drawSky(ctx, w, h, race, view.sky, view.hill);

  // Project and paint the road far-to-near in one pass of segments.
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.segCount];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2);
    seg.clip = maxY;
    const camZ = cameraZ - (seg.looped ? track.length : 0);
    project(seg.p1, player.offset * ROAD_W - x, playerY + CAM_H, camZ, w, h);
    project(seg.p2, player.offset * ROAD_W - x - dx, playerY + CAM_H, camZ, w, h);
    x += dx; dx += seg.curve;
    seg.p1.world.x = x; // remember the bend for sprite placement
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.hidden = true; continue;
    }
    seg.hidden = false;
    drawn.push(seg);
    drawSegment(ctx, w, seg, segmentColors(track, seg));
    if (seg.fog > 0.02) {
      ctx.globalAlpha = seg.fog * 0.72;
      ctx.fillStyle = COLORS.fog;
      ctx.fillRect(0, seg.p2.screen.y, w, seg.p1.screen.y - seg.p2.screen.y);
      ctx.globalAlpha = 1;
    }
  }

  // Karts know which segment they stand on.
  for (const seg of track.segments) seg.karts.length = 0;
  for (const kart of race.karts) {
    if (kart.you) continue;
    findSegment(track, kart.z).karts.push(kart);
  }

  // Everything standing on the road, painted near-last so it overlaps right.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    for (const sprite of seg.sprites) {
      const sx = seg.p1.screen.x + (scale * sprite.offset * ROAD_W * w) / 2;
      drawSprite(ctx, sprite.kind, sx, seg.p1.screen.y, seg.p1.screen.w, w, race, t);
    }
    for (const p of seg.pickups) {
      if (p.taken > 0) continue;
      const px = seg.p1.screen.x + (scale * p.offset * ROAD_W * w) / 2;
      drawPickup(ctx, p, px, seg.p1.screen.y, seg.p1.screen.w, w, t);
    }
    if (seg.arch) drawArch(ctx, seg, w, race, t);
    for (const kart of seg.karts) {
      const pct = (kart.z % SEG_LEN) / SEG_LEN;
      const kx = seg.p1.screen.x + (scale * kart.offset * ROAD_W * w) / 2;
      const ky = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      const kw = seg.p1.screen.w * 0.26;
      if (kw > 4) drawKart(ctx, kx, ky, kw, kart, t);
    }
  }

  // Your kart, big in the foreground, bouncing with the road.
  const bounce = Math.sin(player.z * 0.012) * (player.speed > 0 ? 2.2 : 0)
               + (player.offroad ? Math.sin(t * 46) * 3.4 : 0);
  const px = w / 2 + (player.steer || 0) * 14;
  const py = h - 26 + bounce;
  drawKart(ctx, px, py, w * 0.185, player, t);
  if (player.boost > 0) {
    ctx.strokeStyle = 'rgba(255,246,229,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const lx = (i * 149 + Math.floor(t * 900)) % w;
      const ly = (i * 83) % h;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 46); ctx.stroke();
    }
  }
  view.sky += baseSeg.curve * (player.speed / SEG_LEN) * 0.00006;
  view.hill += baseSeg.curve * (player.speed / SEG_LEN) * 0.00012;
  return { baseSeg, playerSeg };
}

export { clamp };

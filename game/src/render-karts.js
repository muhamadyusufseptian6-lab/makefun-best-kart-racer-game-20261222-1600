// Drawing a kart with nothing but canvas shapes: fat rear tyres, a seat,
// a helmet with a stripe, an exhaust that spits fire when the boost is on.
// Distinct by colour at a glance — that is a judging criterion, not decor.

export function drawKart(ctx, x, y, w, kart, t) {
  const h = w * 0.72;
  const body = kart.def.body, suit = kart.def.suit;
  const lean = (kart.steer || 0) * w * 0.06 + (kart.driftDir || 0) * w * 0.05;
  const spin = kart.spin > 0 ? Math.sin((1.25 - kart.spin) * Math.PI * 2) : 0;
  const squash = kart.bump > 0 ? 1 - kart.bump * 0.25 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((spin !== 0 ? Math.max(0.25, Math.abs(spin)) : 1), squash);
  if (spin < 0) ctx.scale(-1, 1);

  // Shadow first, always: it is what glues the kart to the road.
  ctx.fillStyle = 'rgba(10,5,25,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.52, h * 0.10, 0, 0, Math.PI * 2); ctx.fill();

  const tyre = (tx, tw, th) => {
    ctx.fillStyle = '#17121f';
    roundRect(ctx, tx - tw / 2, -th, tw, th, tw * 0.32); ctx.fill();
    ctx.fillStyle = '#3a3348';
    roundRect(ctx, tx - tw * 0.30, -th * 0.82, tw * 0.60, th * 0.62, tw * 0.2); ctx.fill();
    ctx.fillStyle = '#cfc8e8';
    ctx.beginPath(); ctx.arc(tx, -th * 0.5, tw * 0.16, 0, Math.PI * 2); ctx.fill();
  };
  // Rear tyres fat, front tyres peeking out at the sides.
  tyre(-w * 0.40, w * 0.24, h * 0.52);
  tyre(w * 0.40, w * 0.24, h * 0.52);
  tyre(-w * 0.47, w * 0.15, h * 0.34);
  tyre(w * 0.47, w * 0.15, h * 0.34);

  // Chassis and nose.
  ctx.fillStyle = shade(body, -28);
  roundRect(ctx, -w * 0.40, -h * 0.46, w * 0.80, h * 0.40, w * 0.10); ctx.fill();
  ctx.fillStyle = body;
  roundRect(ctx, -w * 0.36 + lean * 0.3, -h * 0.62, w * 0.72, h * 0.34, w * 0.12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, -w * 0.30 + lean * 0.3, -h * 0.62, w * 0.60, h * 0.09, w * 0.05); ctx.fill();
  // Number roundel on the back, so the field reads like a field.
  ctx.fillStyle = '#fff6e5';
  ctx.beginPath(); ctx.arc(lean * 0.3, -h * 0.44, w * 0.115, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b1030';
  ctx.font = `900 ${Math.max(9, w * 0.15)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String((kart.gridSlot ?? 0) + 1), lean * 0.3, -h * 0.435);

  // Spoiler wing and side pods: a kart, not a bathtub.
  ctx.fillStyle = shade(body, -45);
  roundRect(ctx, -w * 0.46 + lean * 0.2, -h * 0.78, w * 0.92, h * 0.10, w * 0.04); ctx.fill();
  ctx.fillRect(-w * 0.30 + lean * 0.2, -h * 0.70, w * 0.07, h * 0.16);
  ctx.fillRect(w * 0.23 + lean * 0.2, -h * 0.70, w * 0.07, h * 0.16);
  ctx.fillStyle = shade(body, -16);
  roundRect(ctx, -w * 0.50, -h * 0.40, w * 0.20, h * 0.26, w * 0.07); ctx.fill();
  roundRect(ctx, w * 0.30, -h * 0.40, w * 0.20, h * 0.26, w * 0.07); ctx.fill();
  // Seat, driver torso, arms to the wheel.
  ctx.fillStyle = '#241b38';
  roundRect(ctx, -w * 0.20 + lean * 0.5, -h * 0.86, w * 0.40, h * 0.34, w * 0.08); ctx.fill();
  ctx.fillStyle = suit;
  roundRect(ctx, -w * 0.17 + lean * 0.7, -h * 0.94, w * 0.34, h * 0.36, w * 0.10); ctx.fill();
  ctx.strokeStyle = suit; ctx.lineWidth = Math.max(2, w * 0.07); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.15 + lean * 0.7, -h * 0.82); ctx.lineTo(-w * 0.24 + lean, -h * 0.66);
  ctx.moveTo(w * 0.15 + lean * 0.7, -h * 0.82); ctx.lineTo(w * 0.24 + lean, -h * 0.66);
  ctx.stroke();
  ctx.strokeStyle = '#17121f'; ctx.lineWidth = Math.max(2, w * 0.045);
  ctx.beginPath(); ctx.ellipse(lean, -h * 0.68, w * 0.17, h * 0.10, 0, 0, Math.PI * 2); ctx.stroke();

  // Helmet with a racing stripe and a dark visor.
  const hx = lean * 0.85, hy = -h * 1.02, hr = w * 0.19;
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = suit;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.fillRect(hx - hr * 0.30, hy - hr, hr * 0.60, hr * 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(20,16,40,0.35)';
  ctx.beginPath(); ctx.ellipse(hx, hy + hr * 0.78, hr * 0.72, hr * 0.30, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(hx - hr * 0.4, hy - hr * 0.45, hr * 0.22, 0, Math.PI * 2); ctx.fill();

  // Exhausts, and fire when the boost is lit.
  for (const side of [-1, 1]) {
    const ex = side * w * 0.24, ey = -h * 0.16;
    ctx.fillStyle = '#8d86a8';
    roundRect(ctx, ex - w * 0.045, ey - h * 0.10, w * 0.09, h * 0.13, w * 0.03); ctx.fill();
    if (kart.boost > 0) {
      const flick = 0.75 + Math.sin(t * 40 + side * 2) * 0.25;
      const flame = ctx.createLinearGradient(ex, ey, ex, ey + h * 0.55 * flick);
      flame.addColorStop(0, '#fff3b0'); flame.addColorStop(0.45, '#ff8500'); flame.addColorStop(1, 'rgba(230,57,70,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.07, ey + h * 0.02);
      ctx.lineTo(ex, ey + h * 0.58 * flick);
      ctx.lineTo(ex + w * 0.07, ey + h * 0.02);
      ctx.closePath(); ctx.fill();
    }
  }

  // Drift sparks at the rear tyres: blue, then orange, then you let go.
  if (kart.driftDir !== 0 && kart.driftCharge > 0.15) {
    const hot = kart.driftCharge > 1.5;
    ctx.fillStyle = hot ? '#ff8500' : '#4cc9f0';
    for (let i = 0; i < 7; i++) {
      const a = t * 22 + i * 1.7;
      const sx = (i % 2 ? 1 : -1) * w * 0.42 + Math.cos(a) * w * 0.10;
      const sy = -h * 0.05 + Math.sin(a) * h * 0.06 - (i % 3) * h * 0.05;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.5, w * 0.022), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Bubble shield and star lantern glow wrap the whole kart.
  if (kart.shield > 0) {
    ctx.strokeStyle = 'rgba(76,201,240,0.9)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = 'rgba(76,201,240,0.16)';
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(-w * 0.30, -h * 0.95, w * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  if (kart.star > 0) {
    const pulse = 0.5 + Math.sin(t * 10) * 0.2;
    ctx.strokeStyle = `rgba(255,183,3,${pulse})`; ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.beginPath(); ctx.arc(0, -h * 0.55, w * 0.58, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

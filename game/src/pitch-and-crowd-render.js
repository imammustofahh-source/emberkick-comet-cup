// Pitch, crowd, weather, players and ball rendering. Canvas 1280x720, dense broadcast look.
"use strict";
const VIEW = { w: 1280, h: 720, pitchX: 168, pitchY: 66, pitchW: 944, pitchH: 592 };
function pitchScale() { return Math.min(VIEW.pitchW / (PITCH.w + 6), VIEW.pitchH / (PITCH.h + 6)); }
function pitchToScreen(x, y) {
  const s = pitchScale();
  const ox = VIEW.pitchX + (VIEW.pitchW - PITCH.w * s) / 2;
  const oy = VIEW.pitchY + (VIEW.pitchH - PITCH.h * s) / 2;
  return { x: ox + x * s, y: oy + y * s, s: s };
}
function screenToPitch(px, py) {
  const s = pitchScale();
  const ox = VIEW.pitchX + (VIEW.pitchW - PITCH.w * s) / 2;
  const oy = VIEW.pitchY + (VIEW.pitchH - PITCH.h * s) / 2;
  return { x: (px - ox) / s, y: (py - oy) / s };
}
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function drawText(ctx, text, x, y, size, color, align, weight) {
  ctx.font = (weight || "700") + " " + size + "px 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}
function drawNightSky(ctx, weather, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, weather.sky[0]);
  grad.addColorStop(1, weather.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Stars / distant lights.
  const rng = makeSeededRng(42);
  for (let i = 0; i < 130; i++) {
    const x = rng() * VIEW.w, y = rng() * 120;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + i));
    ctx.fillStyle = "rgba(255,255,255," + (0.5 * tw).toFixed(2) + ")";
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  // Moon.
  ctx.beginPath(); ctx.arc(1218, 34, 17, 0, Math.PI * 2);
  ctx.fillStyle = "#f6f1d3"; ctx.fill();
  ctx.beginPath(); ctx.arc(1210, 28, 14, 0, Math.PI * 2);
  ctx.fillStyle = weather.sky[0]; ctx.fill();
}
function drawCrowdStands(ctx, match, time) {
  const heat = match ? match.crowdHeat : 0.5;
  const rng = makeSeededRng(99);
  const bands = [
    { x: VIEW.pitchX - 4, y: VIEW.pitchY - 14, w: VIEW.pitchW + 8, h: 16 },
    { x: VIEW.pitchX - 4, y: VIEW.pitchY + VIEW.pitchH - 2, w: VIEW.pitchW + 8, h: 16 },
  ];
  for (const band of bands) {
    ctx.fillStyle = "#141a2e";
    ctx.fillRect(band.x, band.y, band.w, band.h);
    for (let i = 0; i < 520; i++) {
      const x = band.x + rng() * band.w;
      const row = Math.floor(rng() * 3);
      const bounce = Math.abs(Math.sin(time * (2 + heat * 5) + i * 0.7)) * heat * 3.2;
      const y = band.y + 3 + row * 4.6 - bounce;
      const colors = ["#ffd23f", "#ff5a2a", "#4cc9f0", "#f1fa8c", "#ffffff", "#ef476f", "#06d6a0"];
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x, y, 2.4, 3.2);
      ctx.globalAlpha = 1;
    }
  }
  if (heat > 0.72) {
    // Flares and confetti when the crowd erupts.
    for (let i = 0; i < 70; i++) {
      const x = VIEW.pitchX + rng() * VIEW.pitchW;
      const y = VIEW.pitchY - 8 + ((time * 46 + i * 37) % 90);
      ctx.fillStyle = ["#ffd23f", "#ff5a2a", "#ffffff", "#4cc9f0"][i % 4];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 3 + i);
      ctx.fillRect(-2.5, -1, 5, 2);
      ctx.restore();
    }
    for (const fx of [VIEW.pitchX + 90, VIEW.pitchX + VIEW.pitchW - 90, VIEW.w / 2]) {
      const g = ctx.createRadialGradient(fx, VIEW.pitchY - 6, 2, fx, VIEW.pitchY - 6, 54);
      g.addColorStop(0, "rgba(255,120,40,0.85)");
      g.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, VIEW.pitchY - 6, 54, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function drawAdBoards(ctx, match) {
  const boards = ["☄ EMBERKICK", "COMET CUP", "PASS = CHARGE THE FLAME", match.stadium.name.toUpperCase(), "16 CLUBS • 256 PLAYERS", "☄ COMET SHOT"];
  const bw = VIEW.pitchW / boards.length;
  boards.forEach((text, i) => {
    const x = VIEW.pitchX + i * bw;
    ctx.fillStyle = i % 2 === 0 ? "#101736" : "#2b0f2e";
    ctx.fillRect(x, VIEW.pitchY + VIEW.pitchH + 14, bw - 2, 20);
    ctx.strokeStyle = i % 2 === 0 ? "#4cc9f0" : "#ff5a2a";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, VIEW.pitchY + VIEW.pitchH + 14, bw - 2, 20);
    drawText(ctx, text, x + bw / 2, VIEW.pitchY + VIEW.pitchH + 24, 10.5, "#ffffff", "center", "800");
  });
}
function drawPitchMarkings(ctx, match) {
  const stadium = match.stadium;
  const tl = pitchToScreen(0, 0), br = pitchToScreen(PITCH.w, PITCH.h);
  const s = tl.s;
  // Mowing stripes.
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 === 0 ? stadium.pitch[0] : stadium.pitch[1];
    ctx.fillRect(tl.x + (br.x - tl.x) * i / 14, tl.y, (br.x - tl.x) / 14 + 1, br.y - tl.y);
  }
  // Floodlight sheen.
  const sheen = ctx.createRadialGradient(VIEW.w / 2, VIEW.pitchY + 40, 60, VIEW.w / 2, VIEW.h / 2, 720);
  sheen.addColorStop(0, "rgba(255,255,220,0.16)");
  sheen.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = sheen;
  ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 2;
  ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
  const mid = pitchToScreen(PITCH.w / 2, PITCH.h / 2);
  ctx.beginPath(); ctx.moveTo(mid.x, tl.y); ctx.lineTo(mid.x, br.y); ctx.stroke();
  ctx.beginPath(); ctx.arc(mid.x, mid.y, PITCH.circle * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(mid.x, mid.y, 3, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? 0 : PITCH.w;
    const dir = side === 0 ? 1 : -1;
    const boxTl = pitchToScreen(Math.min(gx, gx + dir * PITCH.boxW), (PITCH.h - PITCH.boxH) / 2);
    ctx.strokeRect(boxTl.x, boxTl.y, PITCH.boxW * s, PITCH.boxH * s);
    const sixTl = pitchToScreen(Math.min(gx, gx + dir * PITCH.sixW), (PITCH.h - PITCH.sixH) / 2);
    ctx.strokeRect(sixTl.x, sixTl.y, PITCH.sixW * s, PITCH.sixH * s);
    const spot = pitchToScreen(gx + dir * PITCH.spot, PITCH.h / 2);
    ctx.beginPath(); ctx.arc(spot.x, spot.y, 2.6, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, PITCH.circle * s, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    drawGoal(ctx, gx, dir, s);
  }
  // Corner arcs.
  for (const [cx, cy] of [[0, 0], [PITCH.w, 0], [0, PITCH.h], [PITCH.w, PITCH.h]]) {
    const c = pitchToScreen(cx, cy);
    ctx.beginPath(); ctx.arc(c.x, c.y, 1 * s, 0, Math.PI * 2); ctx.stroke();
  }
  // Weather tint.
  ctx.fillStyle = match.weather.tint;
  ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
}
function drawGoal(ctx, gx, dir, s) {
  const top = pitchToScreen(gx, PITCH.h / 2 - PITCH.goalHalf);
  const depth = 2.2 * s;
  const x0 = dir > 0 ? top.x - depth : top.x;
  const h = PITCH.goalHalf * 2 * s;
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(x0, top.y, depth, h);
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(x0 + depth * i / 5, top.y); ctx.lineTo(x0 + depth * i / 5, top.y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, top.y + h * i / 5); ctx.lineTo(x0 + depth, top.y + h * i / 5); ctx.stroke();
  }
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(top.x, top.y + h);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(top.x, top.y, 3.4, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.beginPath(); ctx.arc(top.x, top.y + h, 3.4, 0, Math.PI * 2); ctx.fill();
}
function drawWeatherParticles(ctx, match, time) {
  const id = match.weather.id;
  if (id === "clear-night" || id === "golden-dusk" || id === "heatwave") return;
  const rng = makeSeededRng(7);
  const count = id === "storm" ? 260 : id === "fog" ? 26 : 180;
  for (let i = 0; i < count; i++) {
    const seedX = rng() * VIEW.pitchW, seedY = rng() * VIEW.pitchH, seedV = 0.6 + rng();
    if (id === "rain" || id === "storm") {
      const x = VIEW.pitchX + ((seedX + time * 130 * seedV) % VIEW.pitchW);
      const y = VIEW.pitchY + ((seedY + time * 430 * seedV) % VIEW.pitchH);
      ctx.strokeStyle = "rgba(170,205,255,0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13); ctx.stroke();
    } else if (id === "snow") {
      const x = VIEW.pitchX + ((seedX + Math.sin(time + i) * 16 + VIEW.pitchW) % VIEW.pitchW);
      const y = VIEW.pitchY + ((seedY + time * 42 * seedV) % VIEW.pitchH);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (id === "ember-ash") {
      const x = VIEW.pitchX + ((seedX + time * 26 * seedV) % VIEW.pitchW);
      const y = VIEW.pitchY + ((seedY - time * 34 * seedV) % VIEW.pitchH + VIEW.pitchH) % VIEW.pitchH;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,140,50,0.95)" : "rgba(255,210,120,0.7)";
      ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI * 2); ctx.fill();
    } else if (id === "fog") {
      const x = VIEW.pitchX + ((seedX + time * 18 * seedV) % (VIEW.pitchW + 220)) - 110;
      const y = VIEW.pitchY + seedY;
      const g = ctx.createRadialGradient(x, y, 4, x, y, 110);
      g.addColorStop(0, "rgba(215,228,240,0.16)");
      g.addColorStop(1, "rgba(215,228,240,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 110, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (id === "storm" && Math.sin(time * 0.7) > 0.985) {
    ctx.fillStyle = "rgba(230,240,255,0.35)";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}
function drawPlayerFigure(ctx, match, p, time) {
  if (p.sentOff) return;
  const pos = pitchToScreen(p.x, p.y);
  const club = match.clubs[p.team];
  const isKeeper = p.idx === 0;
  const kit = isKeeper ? "#111111" : club.kit;
  const trim = isKeeper ? "#ffd23f" : club.kit2;
  const r = 10.5;
  const speed = Math.hypot(p.vx, p.vy);
  const bounce = p.celebrateTimer > 0 ? Math.abs(Math.sin(time * 9 + p.idx)) * 7 : Math.abs(Math.sin(p.runPhase * 3)) * (speed > 0.4 ? 2.2 : 0.5);
  // Shadow.
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 11, 11, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();
  // Legs (running stride).
  const stride = Math.sin(p.runPhase * 4.4) * (speed > 0.4 ? 6 : 1.5);
  ctx.strokeStyle = "#1c1c28";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pos.x - 3, pos.y + 5 - bounce);
  ctx.lineTo(pos.x - 3 + stride * Math.cos(p.facing), pos.y + 12 + stride * Math.sin(p.facing) * 0.4);
  ctx.moveTo(pos.x + 3, pos.y + 5 - bounce);
  ctx.lineTo(pos.x + 3 - stride * Math.cos(p.facing), pos.y + 12 - stride * Math.sin(p.facing) * 0.4);
  ctx.stroke();
  // Arms.
  ctx.strokeStyle = kit;
  ctx.lineWidth = 3;
  const armSwing = p.celebrateTimer > 0 ? -9 : Math.sin(p.runPhase * 4.4) * 3;
  ctx.beginPath();
  ctx.moveTo(pos.x - r + 2, pos.y - 2 - bounce);
  ctx.lineTo(pos.x - r - 3, pos.y + 4 - bounce + armSwing);
  ctx.moveTo(pos.x + r - 2, pos.y - 2 - bounce);
  ctx.lineTo(pos.x + r + 3, pos.y + 4 - bounce - armSwing);
  ctx.stroke();
  // Body / kit with sash.
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - bounce, r, 0, Math.PI * 2);
  ctx.fillStyle = kit;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(pos.x, pos.y - bounce, r - 1, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = trim;
  ctx.translate(pos.x, pos.y - bounce);
  ctx.rotate(-0.7);
  ctx.fillRect(-r, -3, r * 2, 5.5);
  ctx.restore();
  // Head.
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - bounce - r - 3.5, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = ["#f2c79b", "#c68642", "#8d5524", "#ffdbac"][p.idx % 4];
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - bounce - r - 5.5, 5.2, Math.PI, Math.PI * 2);
  ctx.fillStyle = ["#201510", "#4a2c14", "#0d0d0d", "#6b4423"][(p.idx + p.team) % 4];
  ctx.fill();
  // Shirt number.
  drawText(ctx, String(p.idx + 1), pos.x, pos.y - bounce + 0.5, 10, "#ffffff", "center", "900");
  // Stamina arc.
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - bounce, r + 3.4, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (p.stamina / 100));
  ctx.strokeStyle = p.stamina > 55 ? "#7CFC98" : p.stamina > 28 ? "#ffd23f" : "#ff5964";
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // Card marker.
  if (p.card > 0) {
    ctx.fillStyle = "#ffd60a";
    ctx.fillRect(pos.x + r - 1, pos.y - bounce - r - 8, 6, 8);
  }
  const isControlled = p.team === 0 && p.idx === match.controlled;
  const hasBall = match.ball.owner === p;
  if (isControlled) {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y + 4, 15 + Math.sin(time * 6) * 1.6, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y - bounce - 30);
    ctx.lineTo(pos.x - 6, pos.y - bounce - 40);
    ctx.lineTo(pos.x + 6, pos.y - bounce - 40);
    ctx.closePath();
    ctx.fillStyle = "#ffd23f";
    ctx.fill();
  }
  if (hasBall || isControlled) {
    const label = p.name.split(" ").slice(-1)[0] + " " + p.rating;
    ctx.font = "800 10px 'Segoe UI', Arial, sans-serif";
    const w = ctx.measureText(label).width + 10;
    fillRoundRect(ctx, pos.x - w / 2, pos.y - bounce - 56, w, 15, 7, "rgba(8,10,24,0.82)");
    drawText(ctx, label, pos.x, pos.y - bounce - 48.5, 10, "#ffffff", "center", "800");
  }
}
function drawBall(ctx, match, time) {
  const b = match.ball;
  // Trail: ember glow grows with the meter, full flame on a Comet Shot.
  const meterGlow = match.meter[b.lastTouch] / 100;
  b.trail.forEach((t, i) => {
    const pos = pitchToScreen(t.x, t.y);
    const f = i / Math.max(1, b.trail.length);
    if (t.comet) {
      const r = 3 + f * 11;
      const g = ctx.createRadialGradient(pos.x, pos.y - t.z * 9, 1, pos.x, pos.y - t.z * 9, r);
      g.addColorStop(0, "rgba(255,230,150," + (0.85 * f).toFixed(2) + ")");
      g.addColorStop(0.5, "rgba(255,110,30," + (0.6 * f).toFixed(2) + ")");
      g.addColorStop(1, "rgba(220,30,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(pos.x, pos.y - t.z * 9, r, 0, Math.PI * 2); ctx.fill();
    } else if (meterGlow > 0.35 && f > 0.55) {
      ctx.fillStyle = "rgba(255,150,50," + (0.34 * f * meterGlow).toFixed(2) + ")";
      ctx.beginPath(); ctx.arc(pos.x, pos.y - t.z * 9, 2 + f * 5, 0, Math.PI * 2); ctx.fill();
    }
  });
  const pos = pitchToScreen(b.x, b.y);
  const lift = b.z * 9;
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 4, 8 - Math.min(4, b.z), 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fill();
  if (b.comet || meterGlow >= 1) {
    const g = ctx.createRadialGradient(pos.x, pos.y - lift, 2, pos.x, pos.y - lift, 26);
    g.addColorStop(0, "rgba(255,220,130,0.95)");
    g.addColorStop(0.45, "rgba(255,110,30,0.65)");
    g.addColorStop(1, "rgba(255,60,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(pos.x, pos.y - lift, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - lift, 7.6, 0, Math.PI * 2);
  ctx.fillStyle = b.comet ? "#ffb703" : "#ffffff";
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#22223b";
  ctx.stroke();
  const spin = time * 4 + b.x * 0.4;
  for (let i = 0; i < 5; i++) {
    const a = spin + i * (Math.PI * 2 / 5);
    ctx.beginPath();
    ctx.arc(pos.x + Math.cos(a) * 4.2, pos.y - lift + Math.sin(a) * 4.2, 1.9, 0, Math.PI * 2);
    ctx.fillStyle = b.comet ? "#7b2cbf" : "#22223b";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - lift, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = b.comet ? "#d90429" : "#22223b";
  ctx.fill();
}
function drawPassingLanes(ctx, match) {
  const owner = match.ball.owner;
  if (!owner || owner.team !== 0 || match.phase !== "play") return;
  const from = pitchToScreen(owner.x, owner.y);
  const mates = match.players.filter((p) => p.team === 0 && p.idx !== owner.idx && p.idx !== 0 && !p.sentOff)
    .sort((a, b) => dist2d(owner.x, owner.y, a.x, a.y) - dist2d(owner.x, owner.y, b.x, b.y))
    .slice(0, 4);
  ctx.setLineDash([5, 6]);
  for (const mate of mates) {
    const to = pitchToScreen(mate.x, mate.y);
    ctx.strokeStyle = "rgba(255,210,63,0.4)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(to.x, to.y + 4, 13, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,210,63,0.65)";
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (match.meter[0] >= 100) {
    const gx = goalXOf(match, 0);
    const goal = pitchToScreen(gx, PITCH.h / 2);
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "rgba(255,110,30,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(goal.x, goal.y); ctx.stroke();
    ctx.setLineDash([]);
    drawText(ctx, "☄ COMET LANE", (from.x + goal.x) / 2, (from.y + goal.y) / 2 - 12, 13, "#ffb703", "center", "900");
  }
}
function drawReplayGhosts(ctx, match) {
  if (!match.replay) return;
  const frame = match.replay.frames[Math.floor(match.replay.t * 9) % match.replay.frames.length];
  if (!frame) return;
  for (const p of frame.players) {
    const pos = pitchToScreen(p.x, p.y);
    ctx.beginPath(); ctx.arc(pos.x, pos.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = p.team === 0 ? "rgba(255,210,63,0.4)" : "rgba(76,201,240,0.4)";
    ctx.fill();
  }
  const bp = pitchToScreen(frame.ball.x, frame.ball.y);
  ctx.beginPath(); ctx.arc(bp.x, bp.y - frame.ball.z * 9, 6, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fill();
  fillRoundRect(ctx, VIEW.w / 2 - 150, VIEW.pitchY + 8, 300, 30, 8, "rgba(8,10,24,0.85)");
  drawText(ctx, "↺ REPLAY — " + frame.minute + "'  (R to close)", VIEW.w / 2, VIEW.pitchY + 23, 14, "#ffd23f", "center", "900");
}
function drawMatchScene(ctx, match, time) {
  drawNightSky(ctx, match.weather, time);
  drawCrowdStands(ctx, match, time);
  drawPitchMarkings(ctx, match);
  drawPassingLanes(ctx, match);
  const sorted = match.players.slice().sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayerFigure(ctx, match, p, time);
  drawBall(ctx, match, time);
  drawWeatherParticles(ctx, match, time);
  drawAdBoards(ctx, match);
  drawReplayGhosts(ctx, match);
}

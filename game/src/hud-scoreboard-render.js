// Broadcast HUD: scoreboard, clock, Ember Meter, stats panels, commentary, minimap, banners.
"use strict";
function formatClock(match) {
  const total = Math.floor(match.clockMin);
  const secs = Math.floor((match.clockMin - total) * 60);
  return String(total).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
}
function drawClubBadge(ctx, club, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.85, y - r * 0.55);
  ctx.lineTo(x + r * 0.85, y + r * 0.25);
  ctx.quadraticCurveTo(x + r * 0.8, y + r * 0.85, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.8, y + r * 0.85, x - r * 0.85, y + r * 0.25);
  ctx.lineTo(x - r * 0.85, y - r * 0.55);
  ctx.closePath();
  ctx.fillStyle = club.kit;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = club.kit2;
  ctx.stroke();
  drawText(ctx, club.short, x, y + 1, r * 0.62, "#ffffff", "center", "900");
}
function drawScoreboard(ctx, match, modeLabel) {
  fillRoundRect(ctx, 8, 6, VIEW.w - 16, 50, 10, "rgba(7,10,26,0.92)");
  ctx.strokeStyle = "#ff5a2a";
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, 8, 6, VIEW.w - 16, 50, 10);
  ctx.stroke();
  drawText(ctx, "☄ EMBERKICK", 20, 28, 19, "#ffb703", "left", "900");
  drawText(ctx, "COMET CUP", 24, 48, 9.5, "#ff8c5a", "left", "800");
  drawClubBadge(ctx, match.clubs[0], 332, 31, 18);
  drawText(ctx, match.clubs[0].name, 306, 31, 15, "#ffffff", "right", "800");
  fillRoundRect(ctx, 358, 12, 124, 38, 8, "#101736");
  drawText(ctx, match.score[0] + " – " + match.score[1], 420, 31, 29, "#ffffff", "center", "900");
  drawText(ctx, match.clubs[1].name, 534, 31, 15, "#ffffff", "left", "800");
  drawClubBadge(ctx, match.clubs[1], 508, 31, 18);
  // Clock.
  fillRoundRect(ctx, 760, 12, 108, 38, 8, "#7b1d12");
  drawText(ctx, "⏱ " + formatClock(match), 814, 26, 19, "#ffd23f", "center", "900");
  drawText(ctx, match.half === 1 ? "1ST HALF" : "2ND HALF", 814, 43, 9.5, "#ffffff", "center", "800");
  drawText(ctx, modeLabel || "", 882, 22, 12.5, "#4cc9f0", "left", "800");
  drawText(ctx, match.stadium.name + " • " + match.weather.icon + " " + match.weather.name, 882, 41, 11.5, "#cfe3ff", "left", "700");
}
function drawEmberMeter(ctx, match, x, y, w) {
  drawText(ctx, "🔥 EMBER", x, y, 12, "#ffb703", "left", "900");
  drawText(ctx, Math.round(match.meter[0]) + "%", x + w, y, 12, "#ffffff", "right", "900");
  fillRoundRect(ctx, x, y + 10, w, 17, 8, "rgba(255,255,255,0.14)");
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#ffd23f");
  grad.addColorStop(0.6, "#ff7b2a");
  grad.addColorStop(1, "#d90429");
  if (match.meter[0] > 1) fillRoundRect(ctx, x + 2, y + 12, (w - 4) * match.meter[0] / 100, 13, 6, grad);
  for (let i = 1; i < 5; i++) {
    ctx.fillStyle = "rgba(10,10,20,0.65)";
    ctx.fillRect(x + w * i / 5, y + 11, 2, 15);
  }
  const label = match.meter[0] >= 100 ? "☄ COMET SHOT READY — SPACE!" : "Pass chain x" + match.chain[0] + " • best x" + match.bestChain[0];
  drawText(ctx, label, x + w / 2, y + 40, 10.5, match.meter[0] >= 100 ? "#ffd23f" : "#cfe3ff", "center", "800");
  drawText(ctx, "Rival meter " + Math.round(match.meter[1]) + "%", x + w / 2, y + 55, 9.5, "#9fb6d8", "center", "700");
}
function drawStatRow(ctx, label, homeVal, awayVal, x, y, w) {
  drawText(ctx, String(homeVal), x, y, 11.5, "#ffffff", "left", "800");
  drawText(ctx, label, x + w / 2, y, 10, "#9fb6d8", "center", "700");
  drawText(ctx, String(awayVal), x + w, y, 11.5, "#ffffff", "right", "800");
  const total = Math.max(1, Number(homeVal) + Number(awayVal));
  const hw = (w / 2 - 34) * (Number(homeVal) / total);
  const aw = (w / 2 - 34) * (Number(awayVal) / total);
  ctx.fillStyle = "#ff5a2a";
  ctx.fillRect(x + w / 2 - 34 - hw, y + 7, hw, 3.4);
  ctx.fillStyle = "#4cc9f0";
  ctx.fillRect(x + w / 2 + 34, y + 7, aw, 3.4);
}
function drawLeftPanel(ctx, match, profile) {
  const x = 8, y = 66, w = 152, h = 592;
  fillRoundRect(ctx, x, y, w, h, 10, "rgba(7,10,26,0.88)");
  ctx.strokeStyle = "rgba(76,201,240,0.5)";
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, x, y, w, h, 10); ctx.stroke();
  drawText(ctx, "📊 MATCH STATS", x + w / 2, y + 17, 12.5, "#4cc9f0", "center", "900");
  const poss = possessionPercent(match);
  const rows = [
    ["Possession %", poss[0], poss[1]],
    ["Shots", match.stats[0].shots, match.stats[1].shots],
    ["On target", match.stats[0].onTarget, match.stats[1].onTarget],
    ["Passes", match.stats[0].passOk, match.stats[1].passOk],
    ["Pass acc %", passAccuracy(match, 0), passAccuracy(match, 1)],
    ["Tackles", match.stats[0].tackles, match.stats[1].tackles],
    ["Fouls", match.stats[0].fouls, match.stats[1].fouls],
    ["Corners", match.stats[0].corners, match.stats[1].corners],
    ["Saves", match.stats[0].saves, match.stats[1].saves],
    ["Offsides", match.stats[0].offsides, match.stats[1].offsides],
  ];
  rows.forEach((row, i) => drawStatRow(ctx, row[0], row[1], row[2], x + 10, y + 42 + i * 27, w - 20));
  let cy = y + 42 + rows.length * 27 + 8;
  drawText(ctx, "⚽ SCORERS", x + w / 2, cy, 11.5, "#ffd23f", "center", "900");
  cy += 16;
  if (match.scorers.length === 0) {
    drawText(ctx, "No goals yet —", x + w / 2, cy, 10, "#9fb6d8", "center", "700");
    drawText(ctx, "charge the meter!", x + w / 2, cy + 14, 10, "#9fb6d8", "center", "700");
    cy += 30;
  } else {
    for (const s of match.scorers.slice(-5)) {
      drawText(ctx, s.minute + "' " + s.name.split(" ").slice(-1)[0] + (s.comet ? " ☄" : ""), x + 12, cy, 10.5, s.team === 0 ? "#ffb703" : "#4cc9f0", "left", "800");
      drawText(ctx, match.clubs[s.team].short, x + w - 10, cy, 10, "#ffffff", "right", "800");
      cy += 16;
    }
  }
  cy += 6;
  drawText(ctx, "🏅 MEDALS " + medalsEarned(profile) + "/60", x + w / 2, cy, 11.5, "#ffd23f", "center", "900");
  cy += 17;
  const next = challengeProgress(profile).filter((c) => !c.done).slice(0, 3);
  for (const c of next) {
    drawText(ctx, c.def.icon + " " + c.def.name, x + 10, cy, 9.5, "#cfe3ff", "left", "700");
    drawText(ctx, c.value + "/" + c.def.target, x + w - 10, cy, 9.5, "#ffffff", "right", "800");
    cy += 15;
  }
  cy += 4;
  drawText(ctx, "Subs " + match.subsUsed[0] + "/5 • Cards " + match.cards.length, x + w / 2, cy, 10, "#9fb6d8", "center", "700");
  drawText(ctx, match.formations[0].id + " " + match.formations[0].name, x + w / 2, cy + 16, 10, "#cfe3ff", "center", "800");
  drawText(ctx, match.tactic.name + " • " + match.difficulty.name, x + w / 2, cy + 32, 9.5, "#9fb6d8", "center", "700");
}
function wrapTextLines(ctx, text, maxWidth, font) {
  ctx.font = font;
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
function drawRightPanel(ctx, match) {
  const x = 1120, y = 66, w = 152, h = 592;
  fillRoundRect(ctx, x, y, w, h, 10, "rgba(7,10,26,0.88)");
  ctx.strokeStyle = "rgba(255,90,42,0.55)";
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, x, y, w, h, 10); ctx.stroke();
  drawEmberMeter(ctx, match, x + 10, y + 18, w - 20);
  drawText(ctx, "🎙 LIVE COMMENTARY", x + w / 2, y + 104, 11.5, "#4cc9f0", "center", "900");
  let cy = y + 122;
  for (const entry of match.commentary.slice(0, 7)) {
    const lines = wrapTextLines(ctx, entry.minute + "' " + entry.text, w - 20, "700 10px 'Segoe UI', Arial, sans-serif");
    for (const line of lines.slice(0, 3)) {
      drawText(ctx, line, x + 10, cy, 10, entry.kind.includes("goal") || entry.kind.includes("Goal") ? "#ffd23f" : "#e8f1ff", "left", "700");
      cy += 13.5;
    }
    cy += 5;
    if (cy > y + 392) break;
  }
  drawMinimap(ctx, match, x + 10, y + 392, w - 20, 74);
  const controls = [
    "WASD / Arrows — move",
    "X or Click mate — pass",
    "C — through ball",
    "SPACE / Click goal — shoot",
    "SHIFT — sprint (stamina)",
    "E — tackle / press",
    "Q — switch player",
    "T tactics • B sub • R replay",
    "P pause • M mute • ESC menu",
  ];
  let ky = y + 482;
  drawText(ctx, "⌨ CONTROLS", x + w / 2, ky, 11, "#ffd23f", "center", "900");
  ky += 14;
  for (const line of controls) {
    drawText(ctx, line, x + w / 2, ky, 9.3, "#cfe3ff", "center", "700");
    ky += 11.6;
  }
}
function drawMinimap(ctx, match, x, y, w, h) {
  fillRoundRect(ctx, x, y, w, h, 6, "#14532d");
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1;
  roundRectPath(ctx, x, y, w, h, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, h * 0.2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(x, y + h * 0.22, w * 0.14, h * 0.56);
  ctx.strokeRect(x + w * 0.86, y + h * 0.22, w * 0.14, h * 0.56);
  for (const p of match.players) {
    if (p.sentOff) continue;
    ctx.beginPath();
    ctx.arc(x + (p.x / PITCH.w) * w, y + (p.y / PITCH.h) * h, p.team === 0 && p.idx === match.controlled ? 3.4 : 2.4, 0, Math.PI * 2);
    ctx.fillStyle = p.team === 0 ? "#ffb703" : "#4cc9f0";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x + (match.ball.x / PITCH.w) * w, y + (match.ball.y / PITCH.h) * h, 3, 0, Math.PI * 2);
  ctx.fillStyle = match.ball.comet ? "#ff5a2a" : "#ffffff";
  ctx.fill();
  drawText(ctx, "RADAR", x + w / 2, y - 8, 9, "#9fb6d8", "center", "800");
}
function drawBottomTicker(ctx, match, profile) {
  fillRoundRect(ctx, 8, 686, VIEW.w - 16, 28, 8, "rgba(7,10,26,0.92)");
  const ticker = "☄ Every pass charges the Ember Meter — full meter = Comet Shot  •  16 clubs • 256 players • 36 stadium settings • 10 formations • 6 modes • 60 medals  •  Medals " + medalsEarned(profile) + "/60";
  drawText(ctx, ticker, VIEW.w / 2, 700, 12, "#cfe3ff", "center", "700");
}
function drawBanner(ctx, match, time) {
  if (match.bannerTimer <= 0 || !match.banner) return;
  const scale = 1 + Math.max(0, match.bannerTimer - 2.1) * 0.12;
  const w = 560 * scale, h = 86 * scale;
  const x = VIEW.w / 2 - w / 2, y = 150;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, "rgba(123,29,18,0.94)");
  grad.addColorStop(0.5, "rgba(217,4,41,0.92)");
  grad.addColorStop(1, "rgba(255,90,42,0.94)");
  fillRoundRect(ctx, x, y, w, h, 16, grad);
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 3;
  roundRectPath(ctx, x, y, w, h, 16); ctx.stroke();
  drawText(ctx, match.banner, VIEW.w / 2, y + h / 2 - 14, 40 * scale, "#ffffff", "center", "900");
  drawText(ctx, match.bannerSub, VIEW.w / 2, y + h / 2 + 22, 15 * scale, "#ffe9c9", "center", "800");
  if (match.phase === "goal") {
    drawText(ctx, "🎉 THE CROWD ERUPTS AT " + match.stadium.name.toUpperCase() + " 🎉", VIEW.w / 2, y + h + 24, 15, "#ffd23f", "center", "900");
  }
}
function drawMatchHud(ctx, match, profile, modeLabel, time) {
  drawScoreboard(ctx, match, modeLabel);
  drawLeftPanel(ctx, match, profile);
  drawRightPanel(ctx, match);
  drawBottomTicker(ctx, match, profile);
  drawBanner(ctx, match, time);
}
function drawButton(ctx, button, hover) {
  const grad = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
  if (button.primary) { grad.addColorStop(0, "#ff7b2a"); grad.addColorStop(1, "#d90429"); }
  else if (button.selected) { grad.addColorStop(0, "#1d4e89"); grad.addColorStop(1, "#12325c"); }
  else { grad.addColorStop(0, "rgba(24,32,64,0.95)"); grad.addColorStop(1, "rgba(13,18,42,0.95)"); }
  fillRoundRect(ctx, button.x, button.y, button.w, button.h, 10, grad);
  ctx.strokeStyle = hover ? "#ffd23f" : button.selected ? "#4cc9f0" : "rgba(160,190,230,0.45)";
  ctx.lineWidth = hover ? 2.6 : 1.4;
  roundRectPath(ctx, button.x, button.y, button.w, button.h, 10); ctx.stroke();
  if (button.label) drawText(ctx, button.label, button.x + button.w / 2, button.y + (button.sub ? button.h / 2 - 9 : button.h / 2), button.fontSize || 15, "#ffffff", "center", "800");
  if (button.sub) drawText(ctx, button.sub, button.x + button.w / 2, button.y + button.h / 2 + 13, 10.5, "#cfe3ff", "center", "700");
}

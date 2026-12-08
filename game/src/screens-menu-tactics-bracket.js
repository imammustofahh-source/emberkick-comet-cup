// Screens: main menu, club/mode select, tactics board, halftime, full-time,
// cup bracket, season table, training drills + medals, penalty shootout.
"use strict";
function screenBackdrop(ctx, weather, time, title, subtitle) {
  drawNightSky(ctx, weather, time);
  // Floodlight beams.
  for (const fx of [90, VIEW.w - 90]) {
    const g = ctx.createRadialGradient(fx, 30, 8, fx, 30, 420);
    g.addColorStop(0, "rgba(255,244,200,0.28)");
    g.addColorStop(1, "rgba(255,244,200,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  drawText(ctx, title, VIEW.w / 2, 44, 40, "#ffb703", "center", "900");
  if (subtitle) drawText(ctx, subtitle, VIEW.w / 2, 76, 15, "#cfe3ff", "center", "700");
}
function addButton(G, id, x, y, w, h, label, sub, opts) {
  const button = Object.assign({ id: id, x: x, y: y, w: w, h: h, label: label, sub: sub || "" }, opts || {});
  G.buttons.push(button);
  return button;
}
function drawButtons(ctx, G) {
  for (const b of G.buttons) drawButton(ctx, b, G.hoverId === b.id);
}

function drawMenuScreen(ctx, G, time) {
  screenBackdrop(ctx, weatherById("ember-ash"), time, "☄ EMBERKICK: COMET CUP",
    "Every pass charges the Ember Meter — a full meter turns your next shot into a flaming Comet Shot");
  drawText(ctx, "16 clubs • 256 named players • 12 stadiums x 3 conditions = 36 settings • 10 formations • 6 modes • 60 medals • 15-round season",
    VIEW.w / 2, 102, 14.5, "#ffd23f", "center", "800");
  MODES.forEach((mode, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 120 + col * 360, y = 132 + row * 118;
    addButton(G, "mode:" + mode.id, x, y, 328, 98, mode.icon + "  " + mode.name, mode.desc,
      { selected: G.sel.mode === mode.id, fontSize: 21 });
  });
  const infoY = 392;
  fillRoundRect(ctx, 120, infoY, 1040, 128, 12, "rgba(7,10,26,0.88)");
  ctx.strokeStyle = "rgba(255,183,3,0.6)"; ctx.lineWidth = 1.4;
  roundRectPath(ctx, 120, infoY, 1040, 128, 12); ctx.stroke();
  drawText(ctx, "HOW IT PLAYS", 150, infoY + 24, 15, "#ffb703", "left", "900");
  const how = [
    "⚽ Pass (X / click a teammate) to build chains — each completed pass fills the 🔥 Ember Meter.",
    "☄ At 100% your next shot (SPACE / click the goal) becomes a Comet Shot: faster, flaming, harder to save.",
    "🛡 Press and tackle (E), sprint on stamina (SHIFT), switch player (Q), through ball (C), tactics (T), subs (B).",
    "🌦 Rain, storm, snow, fog and ember ash change ball speed, grip and stamina across 36 stadium settings.",
  ];
  how.forEach((line, i) => drawText(ctx, line, 150, infoY + 50 + i * 19, 13.5, "#e8f1ff", "left", "700"));
  addButton(G, "goto:clubs", 330, 532, 290, 62, "▶  CHOOSE CLUBS", CLUBS[G.sel.home].name + " vs " + CLUBS[G.sel.away].name, { primary: true, fontSize: 19 });
  addButton(G, "goto:training", 660, 532, 290, 62, "📋  DRILLS & MEDALS", medalsEarned(G.profile) + "/60 medals earned", { fontSize: 19 });
  drawText(ctx, "Keyboard + mouse • WASD move • X pass • C through • SPACE shoot • E tackle • Q switch • SHIFT sprint • P pause • M " + (SoundSynth.enabled ? "mute" : "unmute"),
    VIEW.w / 2, 632, 13, "#9fb6d8", "center", "700");
  drawText(ctx, "Original clubs, players, stadiums and sounds. No network, no downloads — just football and fire.",
    VIEW.w / 2, 660, 12, "#7e93b5", "center", "700");
  drawButtons(ctx, G);
}

function drawClubsScreen(ctx, G, time) {
  screenBackdrop(ctx, WEATHERS[0], time, "CHOOSE YOUR CLUBS",
    "Click a club for YOU (left), then click a rival. 16 original clubs, 16 named players each.");
  CLUBS.forEach((club, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 56 + col * 300, y = 118 + row * 104;
    const selected = G.sel.home === i || G.sel.away === i;
    addButton(G, "club:" + i, x, y, 272, 88, "", "", { selected: selected });
    drawClubBadge(ctx, club, x + 34, y + 40, 24);
    drawText(ctx, club.name, x + 68, y + 24, 15.5, "#ffffff", "left", "900");
    drawText(ctx, club.city + " • " + club.style, x + 68, y + 44, 11, "#cfe3ff", "left", "700");
    const star = bestPlayer(club);
    drawText(ctx, "★ " + star[0] + " " + star[2] + " • Squad " + squadAverage(club), x + 68, y + 62, 11, "#ffd23f", "left", "800");
    if (G.sel.home === i) drawText(ctx, "YOU", x + 248, y + 18, 12, "#ffb703", "center", "900");
    if (G.sel.away === i) drawText(ctx, "RIVAL", x + 248, y + 18, 12, "#4cc9f0", "center", "900");
  });
  const y = 548;
  drawText(ctx, "Mode: " + MODES.find((m) => m.id === G.sel.mode).name, 70, y + 18, 15, "#ffffff", "left", "800");
  addButton(G, "goto:menu", 70, y + 40, 180, 52, "← MODES", "", { fontSize: 16 });
  addButton(G, "goto:tactics", 880, y + 40, 330, 52, "TACTICS & KICK-OFF →", CLUBS[G.sel.home].short + " vs " + CLUBS[G.sel.away].short, { primary: true, fontSize: 17 });
  drawButtons(ctx, G);
}

function drawTacticsScreen(ctx, G, time) {
  const stadium = STADIUMS[G.sel.stadium];
  const weather = weatherById(stadium.conditions[G.sel.condition]);
  screenBackdrop(ctx, weather, time, "TACTICS BOARD",
    CLUBS[G.sel.home].name + " vs " + CLUBS[G.sel.away].name + " • " + MODES.find((m) => m.id === G.sel.mode).name);
  // Formation pitch (left).
  const px = 56, py = 118, pw = 520, ph = 340;
  fillRoundRect(ctx, px, py, pw, ph, 12, "#14532d");
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(px + pw * i / 10, py, pw / 10, ph);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2;
  roundRectPath(ctx, px, py, pw, ph, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(px, py + ph * 0.22, pw * 0.14, ph * 0.56);
  ctx.strokeRect(px + pw * 0.86, py + ph * 0.22, pw * 0.14, ph * 0.56);
  const formation = formationById(G.sel.formation);
  formation.slots.forEach((slot, i) => {
    const x = px + slot[0] * pw / 0.78 * 0.78 + slot[0] * 60;
    const cx = px + 30 + slot[0] * (pw - 90);
    const cy = py + 24 + slot[1] * (ph - 48);
    const player = CLUBS[G.sel.home].players[i];
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fillStyle = CLUBS[G.sel.home].kit; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    drawText(ctx, player[1], cx, cy, 9.5, "#ffffff", "center", "900");
    drawText(ctx, player[0].split(" ").slice(-1)[0] + " " + player[2], cx, cy + 25, 10, "#ffffff", "center", "800");
  });
  drawText(ctx, formation.id + " — " + formation.name, px + pw / 2, py + ph + 22, 16, "#ffd23f", "center", "900");
  // Controls (right).
  const rx = 616, rw = 608;
  drawText(ctx, "FORMATION (10)", rx, 126, 13, "#4cc9f0", "left", "900");
  FORMATIONS.forEach((f, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    addButton(G, "formation:" + f.id, rx + col * 122, 142 + row * 46, 114, 38, f.id, "", { selected: G.sel.formation === f.id, fontSize: 14 });
  });
  drawText(ctx, "TEAM TACTIC", rx, 252, 13, "#4cc9f0", "left", "900");
  TACTIC_PRESETS.forEach((t, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    addButton(G, "tactic:" + i, rx + col * 204, 268 + row * 46, 196, 38, t.name, "", { selected: G.sel.tactic === i, fontSize: 13.5 });
  });
  drawText(ctx, "STADIUM (12) — click to cycle • CONDITION (3 each = 36 settings)", rx, 380, 13, "#4cc9f0", "left", "900");
  addButton(G, "stadium:cycle", rx, 396, 392, 44, "🏟 " + stadium.name, stadium.city + " • cap " + stadium.capacity.toLocaleString("en-US") + " • " + stadium.feature, { fontSize: 15 });
  stadium.conditions.forEach((condId, i) => {
    const w = weatherById(condId);
    addButton(G, "condition:" + i, rx + 404 + i * 68, 396, 62, 44, w.icon, w.name.split(" ")[0], { selected: G.sel.condition === i, fontSize: 16 });
  });
  drawText(ctx, "DIFFICULTY", rx, 466, 13, "#4cc9f0", "left", "900");
  DIFFICULTIES.forEach((d, i) => {
    addButton(G, "difficulty:" + i, rx + i * 154, 482, 146, 40, d.name, "", { selected: G.sel.difficulty === i, fontSize: 13.5 });
  });
  drawText(ctx, "MATCH LENGTH", rx, 548, 13, "#4cc9f0", "left", "900");
  MATCH_LENGTHS.forEach((len, i) => {
    addButton(G, "length:" + i, rx + i * 154, 564, 146, 40, len.name, "", { selected: G.sel.length === i, fontSize: 13.5 });
  });
  // Squad list bottom-left.
  const squad = CLUBS[G.sel.home].players;
  drawText(ctx, "SQUAD — " + CLUBS[G.sel.home].name.toUpperCase() + " (11 + 5 bench)", 56, 512, 12.5, "#ffd23f", "left", "900");
  squad.forEach((p, i) => {
    const col = Math.floor(i / 8), row = i % 8;
    const x = 56 + col * 262, y = 530 + row * 17.5;
    drawText(ctx, (i + 1) + ". " + p[0], x, y, 11.5, i < 11 ? "#ffffff" : "#9fb6d8", "left", "700");
    drawText(ctx, p[1] + " " + p[2], x + 238, y, 11.5, "#ffd23f", "right", "800");
  });
  addButton(G, "goto:clubs", 56, 664, 170, 42, "← CLUBS", "", { fontSize: 15 });
  addButton(G, "kickoff", 880, 650, 344, 56, "⚽  KICK OFF", weather.icon + " " + weather.name + " at " + stadium.name, { primary: true, fontSize: 20 });
  drawButtons(ctx, G);
}

function drawHalftimeScreen(ctx, G, time) {
  const match = G.match;
  drawMatchScene(ctx, match, time);
  drawMatchHud(ctx, match, G.profile, G.modeLabel, time);
  ctx.fillStyle = "rgba(5,8,20,0.72)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  fillRoundRect(ctx, 290, 110, 700, 470, 16, "rgba(10,14,36,0.97)");
  ctx.strokeStyle = "#ffb703"; ctx.lineWidth = 2;
  roundRectPath(ctx, 290, 110, 700, 470, 16); ctx.stroke();
  drawText(ctx, "⏸ HALF-TIME", VIEW.w / 2, 152, 36, "#ffb703", "center", "900");
  drawClubBadge(ctx, match.clubs[0], 470, 212, 30);
  drawClubBadge(ctx, match.clubs[1], 810, 212, 30);
  drawText(ctx, match.score[0] + " – " + match.score[1], VIEW.w / 2, 212, 52, "#ffffff", "center", "900");
  drawText(ctx, match.clubs[0].name, 470, 258, 14, "#ffffff", "center", "800");
  drawText(ctx, match.clubs[1].name, 810, 258, 14, "#ffffff", "center", "800");
  const poss = possessionPercent(match);
  const rows = [
    ["Possession", poss[0] + "%", poss[1] + "%"],
    ["Shots (on target)", match.stats[0].shots + " (" + match.stats[0].onTarget + ")", match.stats[1].shots + " (" + match.stats[1].onTarget + ")"],
    ["Pass accuracy", passAccuracy(match, 0) + "%", passAccuracy(match, 1) + "%"],
    ["Best pass chain", "x" + match.bestChain[0], "x" + match.bestChain[1]],
    ["Ember Meter", Math.round(match.meter[0]) + "%", Math.round(match.meter[1]) + "%"],
    ["Fouls / corners", match.stats[0].fouls + " / " + match.stats[0].corners, match.stats[1].fouls + " / " + match.stats[1].corners],
  ];
  rows.forEach((row, i) => {
    const y = 300 + i * 30;
    drawText(ctx, row[1], 470, y, 16, "#ffb703", "center", "900");
    drawText(ctx, row[0], VIEW.w / 2, y, 13.5, "#9fb6d8", "center", "700");
    drawText(ctx, row[2], 810, y, 16, "#4cc9f0", "center", "900");
  });
  drawText(ctx, "Teams swap ends. Stamina restored +22. Fresh legs on the bench (B).", VIEW.w / 2, 492, 13, "#cfe3ff", "center", "700");
  addButton(G, "secondhalf", 490, 512, 300, 52, "▶  SECOND HALF", "", { primary: true, fontSize: 19 });
  drawButtons(ctx, G);
}

function drawFulltimeScreen(ctx, G, time) {
  const match = G.match;
  drawMatchScene(ctx, match, time);
  drawMatchHud(ctx, match, G.profile, G.modeLabel, time);
  ctx.fillStyle = "rgba(5,8,20,0.66)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  fillRoundRect(ctx, 190, 78, 900, 540, 16, "rgba(10,14,36,0.97)");
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 2.2;
  roundRectPath(ctx, 190, 78, 900, 540, 16); ctx.stroke();
  const userWon = match.score[0] > match.score[1];
  const drew = match.score[0] === match.score[1];
  drawText(ctx, "🏁 FULL-TIME", VIEW.w / 2, 116, 34, "#ffb703", "center", "900");
  drawText(ctx, drew ? "Honours even under the lights" : userWon ? "🎉 " + match.clubs[0].name + " WIN!" : match.clubs[1].name + " take the night",
    VIEW.w / 2, 150, 17, "#ffffff", "center", "800");
  drawClubBadge(ctx, match.clubs[0], 430, 208, 34);
  drawClubBadge(ctx, match.clubs[1], 850, 208, 34);
  drawText(ctx, match.score[0] + " – " + match.score[1], VIEW.w / 2, 208, 60, "#ffffff", "center", "900");
  drawText(ctx, match.clubs[0].name, 430, 258, 15, "#ffffff", "center", "800");
  drawText(ctx, match.clubs[1].name, 850, 258, 15, "#ffffff", "center", "800");
  // Scorers.
  let sy = 292;
  drawText(ctx, "⚽ GOALS", 330, sy, 13, "#ffd23f", "center", "900");
  if (match.scorers.length === 0) drawText(ctx, "No goals — a keeper's night", 330, sy + 24, 12.5, "#9fb6d8", "center", "700");
  match.scorers.slice(0, 7).forEach((s, i) => {
    drawText(ctx, s.minute + "' " + s.name + (s.comet ? " ☄ COMET" : "") + " (" + match.clubs[s.team].short + ")",
      330, sy + 24 + i * 20, 12.5, s.team === 0 ? "#ffb703" : "#4cc9f0", "center", "800");
  });
  // Stats.
  const poss = possessionPercent(match);
  const rows = [
    ["Possession", poss[0] + "%", poss[1] + "%"],
    ["Shots / on target", match.stats[0].shots + "/" + match.stats[0].onTarget, match.stats[1].shots + "/" + match.stats[1].onTarget],
    ["Passes / accuracy", match.stats[0].passOk + " / " + passAccuracy(match, 0) + "%", match.stats[1].passOk + " / " + passAccuracy(match, 1) + "%"],
    ["Tackles / fouls", match.stats[0].tackles + " / " + match.stats[0].fouls, match.stats[1].tackles + " / " + match.stats[1].fouls],
    ["Corners / saves", match.stats[0].corners + " / " + match.stats[0].saves, match.stats[1].corners + " / " + match.stats[1].saves],
    ["Best chain", "x" + match.bestChain[0], "x" + match.bestChain[1]],
  ];
  drawText(ctx, "📊 MATCH STATISTICS", 760, 292, 13, "#4cc9f0", "center", "900");
  rows.forEach((row, i) => {
    const y = 320 + i * 26;
    drawText(ctx, row[1], 620, y, 14, "#ffb703", "center", "900");
    drawText(ctx, row[0], 760, y, 12, "#9fb6d8", "center", "700");
    drawText(ctx, row[2], 900, y, 14, "#4cc9f0", "center", "900");
  });
  // Highlights + medals.
  let hy = 492;
  drawText(ctx, "🎬 HIGHLIGHTS", 330, hy, 12.5, "#ffd23f", "center", "900");
  match.highlights.slice(-3).forEach((h, i) => {
    drawText(ctx, h.minute + "' " + h.kind + ": " + h.text, 330, hy + 22 + i * 18, 11, "#e8f1ff", "center", "700");
  });
  drawText(ctx, "🏅 Medals " + medalsEarned(G.profile) + "/60 • " + match.stadium.name + " • " + match.weather.name, 760, hy + 10, 13, "#ffd23f", "center", "900");
  const motm = manOfTheMatch(match);
  if (motm) {
    drawText(ctx, "⭐ Player of the Match: " + motm.name + " (" + match.clubs[motm.team].short + ") " + motm.rating.toFixed(1) + " — " + motm.note,
      760, hy + 34, 12.5, "#ffffff", "center", "800");
  }
  const topRatings = playerMatchRatings(match).slice(0, 4);
  topRatings.forEach((r, i) => {
    drawText(ctx, r.name.split(" ").slice(-1)[0] + " " + r.rating.toFixed(1), 620 + i * 96, hy + 54, 11.5,
      r.team === 0 ? "#ffb703" : "#4cc9f0", "center", "800");
  });
  drawText(ctx, "Momentum " + momentumPercent(match) + "% " + match.clubs[0].short + " • " + G.nextLabel, 760, hy + 74, 11.5, "#cfe3ff", "center", "700");
  addButton(G, "continue", 490, 574, 300, 42, G.continueLabel || "▶  CONTINUE", "", { primary: true, fontSize: 18 });
  drawButtons(ctx, G);
}

function drawBracketScreen(ctx, G, time) {
  screenBackdrop(ctx, WEATHERS[0], time, "🏆 COMET CUP BRACKET",
    "16 clubs, 4 rounds, one flaming trophy. Your club: " + CLUBS[G.sel.home].name);
  const cup = G.cup;
  cup.rounds.forEach((round, r) => {
    const x = 44 + r * 312;
    drawText(ctx, round.name.toUpperCase(), x + 140, 122, 14.5, r === cup.currentRound ? "#ffd23f" : "#9fb6d8", "center", "900");
    const ties = round.ties;
    const slotH = 440 / Math.max(1, ties.length);
    ties.forEach((tie, i) => {
      const y = 142 + i * slotH + Math.max(0, (slotH - 64) / 2);
      const isUser = tie.home === G.sel.home || tie.away === G.sel.home;
      fillRoundRect(ctx, x, y, 280, 64, 9, isUser ? "rgba(70,32,10,0.95)" : "rgba(10,14,36,0.92)");
      ctx.strokeStyle = isUser ? "#ffb703" : "rgba(120,150,200,0.4)";
      ctx.lineWidth = isUser ? 2 : 1.2;
      roundRectPath(ctx, x, y, 280, 64, 9); ctx.stroke();
      drawClubBadge(ctx, CLUBS[tie.home], x + 22, y + 18, 12);
      drawClubBadge(ctx, CLUBS[tie.away], x + 22, y + 46, 12);
      drawText(ctx, CLUBS[tie.home].name, x + 42, y + 18, 12.5, tie.winner === tie.home ? "#ffd23f" : "#ffffff", "left", "800");
      drawText(ctx, CLUBS[tie.away].name, x + 42, y + 46, 12.5, tie.winner === tie.away ? "#ffd23f" : "#ffffff", "left", "800");
      drawText(ctx, tie.homeScore === null ? "vs" : tie.homeScore + " – " + tie.awayScore, x + 262, y + 32, 15, "#ffffff", "right", "900");
    });
  });
  if (cup.champion !== null && cup.champion !== undefined) {
    drawText(ctx, "🏆 CHAMPIONS: " + CLUBS[cup.champion].name + " 🏆", VIEW.w / 2, 612, 24, "#ffd23f", "center", "900");
    addButton(G, "goto:menu", 490, 636, 300, 50, "▶  MAIN MENU", "", { primary: true, fontSize: 17 });
  } else {
    const nextTie = cup.rounds[cup.currentRound].ties.find((t) => t.home === G.sel.home || t.away === G.sel.home);
    drawText(ctx, "Next: " + cup.rounds[cup.currentRound].name + " — " + CLUBS[nextTie.home].name + " vs " + CLUBS[nextTie.away].name,
      VIEW.w / 2, 612, 16, "#ffffff", "center", "800");
    addButton(G, "cup:play", 440, 632, 400, 52, "⚽  PLAY " + cup.rounds[cup.currentRound].name.toUpperCase(), "", { primary: true, fontSize: 17 });
  }
  drawButtons(ctx, G);
}

function drawSeasonScreen(ctx, G, time) {
  screenBackdrop(ctx, WEATHERS[0], time, "📅 15-ROUND SEASON",
    "16 clubs • 120 matches • Round " + Math.min(15, G.seasonRound + 1) + " of 15 • Your club: " + CLUBS[G.sel.home].name);
  const table = computeLeagueTable(G.season);
  fillRoundRect(ctx, 56, 118, 560, 500, 12, "rgba(10,14,36,0.94)");
  ctx.strokeStyle = "rgba(76,201,240,0.5)"; ctx.lineWidth = 1.4;
  roundRectPath(ctx, 56, 118, 560, 500, 12); ctx.stroke();
  drawText(ctx, "#  CLUB", 76, 140, 12, "#9fb6d8", "left", "900");
  drawText(ctx, "P   W   D   L   GF  GA   PTS", 596, 140, 12, "#9fb6d8", "right", "900");
  table.forEach((row, i) => {
    const y = 166 + i * 27.5;
    if (row.club === G.sel.home) fillRoundRect(ctx, 64, y - 12, 544, 24, 6, "rgba(255,140,40,0.22)");
    if (i < 4) drawText(ctx, "★", 70, y, 11, "#ffd23f", "center", "900");
    drawText(ctx, String(i + 1), 92, y, 12.5, "#ffffff", "center", "800");
    drawClubBadge(ctx, CLUBS[row.club], 122, y, 10);
    drawText(ctx, CLUBS[row.club].name, 142, y, 12.5, row.club === G.sel.home ? "#ffb703" : "#ffffff", "left", "800");
    drawText(ctx, [row.played, row.won, row.drawn, row.lost, row.gf, row.ga].join("    ") + "    " + row.points,
      596, y, 12.5, "#e8f1ff", "right", "800");
  });
  // Fixtures for current round.
  const fx = 648;
  fillRoundRect(ctx, fx, 118, 576, 500, 12, "rgba(10,14,36,0.94)");
  ctx.strokeStyle = "rgba(255,183,3,0.5)"; ctx.lineWidth = 1.4;
  roundRectPath(ctx, fx, 118, 576, 500, 12); ctx.stroke();
  const roundIdx = Math.min(14, G.seasonRound);
  drawText(ctx, G.season[roundIdx].name.toUpperCase() + " FIXTURES", fx + 288, 140, 14, "#ffd23f", "center", "900");
  G.season[roundIdx].matches.forEach((m, i) => {
    const y = 176 + i * 44;
    const isUser = m.home === G.sel.home || m.away === G.sel.home;
    if (isUser) fillRoundRect(ctx, fx + 12, y - 17, 552, 36, 7, "rgba(255,140,40,0.2)");
    drawClubBadge(ctx, CLUBS[m.home], fx + 36, y, 12);
    drawText(ctx, CLUBS[m.home].name, fx + 56, y, 13, "#ffffff", "left", "800");
    drawText(ctx, m.homeScore === null ? "vs" : m.homeScore + " – " + m.awayScore, fx + 288, y, 15, "#ffd23f", "center", "900");
    drawText(ctx, CLUBS[m.away].name, fx + 520, y, 13, "#ffffff", "right", "800");
    drawClubBadge(ctx, CLUBS[m.away], fx + 540, y, 12);
  });
  if (G.seasonRound >= 15) {
    drawText(ctx, "🏆 SEASON CHAMPIONS: " + CLUBS[table[0].club].name, fx + 288, 548, 17, "#ffd23f", "center", "900");
    addButton(G, "goto:menu", fx + 138, 566, 300, 44, "▶  MAIN MENU", "", { primary: true, fontSize: 16 });
  } else {
    const userMatch = G.season[G.seasonRound].matches.find((m) => m.home === G.sel.home || m.away === G.sel.home);
    drawText(ctx, "Your match: " + CLUBS[userMatch.home].name + " vs " + CLUBS[userMatch.away].name, fx + 288, 540, 14, "#ffffff", "center", "800");
    addButton(G, "season:play", fx + 88, 558, 400, 48, "⚽  PLAY ROUND " + (G.seasonRound + 1), "", { primary: true, fontSize: 17 });
  }
  drawButtons(ctx, G);
}

function drawTrainingScreen(ctx, G, time) {
  screenBackdrop(ctx, weatherById("golden-dusk"), time, "📋 TRAINING DRILLS & MEDALS",
    "12 drills to master the flame • 60 medals to collect • " + medalsEarned(G.profile) + "/60 earned");
  DRILLS.forEach((drill, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 48 + col * 302, y = 118 + row * 104;
    addButton(G, "drill:" + drill.id, x, y, 284, 90, "", "", { selected: G.sel.drill === drill.id });
    drawText(ctx, drill.icon + " " + drill.name, x + 142, y + 22, 14.5, "#ffffff", "center", "900");
    const lines = wrapTextLines(ctx, drill.desc, 258, "700 11px 'Segoe UI', Arial, sans-serif");
    lines.slice(0, 2).forEach((line, li) => drawText(ctx, line, x + 142, y + 44 + li * 15, 11, "#cfe3ff", "center", "700"));
    drawText(ctx, "Target: " + drill.target + " " + drill.unit, x + 142, y + 78, 11.5, "#ffd23f", "center", "900");
  });
  // Medal wall: 60 medals in a grid.
  const my = 448;
  fillRoundRect(ctx, 48, my, 1184, 168, 12, "rgba(10,14,36,0.94)");
  ctx.strokeStyle = "rgba(255,210,63,0.55)"; ctx.lineWidth = 1.4;
  roundRectPath(ctx, 48, my, 1184, 168, 12); ctx.stroke();
  drawText(ctx, "🏅 MEDAL WALL — " + medalsEarned(G.profile) + "/60", 70, my + 22, 14, "#ffd23f", "left", "900");
  const progress = challengeProgress(G.profile);
  progress.forEach((c, i) => {
    const col = i % 20, row = Math.floor(i / 20);
    const x = 84 + col * 57, y = my + 58 + row * 38;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = c.done ? "#ffb703" : "rgba(255,255,255,0.1)";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = c.done ? "#ffe9a8" : "rgba(160,190,230,0.4)";
    ctx.stroke();
    drawText(ctx, c.def.icon, x, y + 1, 13, "#ffffff", "center", "800");
    drawText(ctx, c.value + "/" + c.def.target, x, y + 24, 8.5, c.done ? "#ffd23f" : "#9fb6d8", "center", "800");
  });
  addButton(G, "goto:menu", 48, 640, 190, 50, "← MENU", "", { fontSize: 16 });
  addButton(G, "drill:start", 842, 640, 390, 50, "🥅  START " + drillById(G.sel.drill).name.toUpperCase(), "Target " + drillById(G.sel.drill).target + " " + drillById(G.sel.drill).unit, { primary: true, fontSize: 16 });
  drawButtons(ctx, G);
}

function drawPenaltyScreen(ctx, G, time) {
  const pen = G.pen;
  drawNightSky(ctx, WEATHERS[0], time);
  // Crowd band + goal.
  const fakeMatch = { crowdHeat: pen.phase === "result" && pen.result === "GOAL!" ? 1 : 0.55 };
  drawCrowdStands(ctx, fakeMatch, time);
  // Pitch strip.
  ctx.fillStyle = "#176332";
  ctx.fillRect(0, 470, VIEW.w, 250);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
    ctx.fillRect(i * VIEW.w / 12, 470, VIEW.w / 12, 250);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3;
  ctx.strokeRect(190, 470, 900, 190);
  ctx.beginPath(); ctx.arc(VIEW.w / 2, 618, 6, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
  // Goal frame.
  const gx = 340, gy = 120, gw = 600, gh = 300;
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.fillRect(gx, gy, gw, gh);
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(gx + gw * i / 12, gy); ctx.lineTo(gx + gw * i / 12, gy + gh); ctx.stroke(); }
  for (let i = 1; i < 7; i++) { ctx.beginPath(); ctx.moveTo(gx, gy + gh * i / 7); ctx.lineTo(gx + gw, gy + gh * i / 7); ctx.stroke(); }
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 7;
  ctx.strokeRect(gx, gy, gw, gh);
  // Aim target zones.
  if (pen.phase === "aim") {
    for (const zx of [-0.85, -0.4, 0, 0.4, 0.85]) {
      const cx = VIEW.w / 2 + zx * (gw / 2 - 30);
      ctx.beginPath(); ctx.arc(cx, gy + gh * 0.55, 34, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,210,63,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    }
    const aimCx = VIEW.w / 2 + G.aimX * (gw / 2 - 20);
    const aimCy = gy + gh - G.aimY * (gh - 40) - 10;
    ctx.beginPath(); ctx.arc(aimCx, aimCy, 16 + Math.sin(time * 7) * 2.5, 0, Math.PI * 2);
    ctx.strokeStyle = "#ff5a2a"; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(aimCx - 24, aimCy); ctx.lineTo(aimCx + 24, aimCy);
    ctx.moveTo(aimCx, aimCy - 24); ctx.lineTo(aimCx, aimCy + 24);
    ctx.stroke();
  }
  // Keeper.
  const keeperClub = pen.clubs[1 - pen.turn];
  const dive = pen.phase === "result" ? pen.keeperDive * 210 : Math.sin(time * 2.4) * 26;
  const kx = VIEW.w / 2 + dive, ky = gy + gh - 58 - (pen.phase === "result" ? Math.abs(pen.keeperDive) * 46 : 0);
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(pen.phase === "result" ? pen.keeperDive * 0.85 : Math.sin(time * 2.4) * 0.08);
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#111111"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = "#ffd23f"; ctx.stroke();
  drawText(ctx, "1", 0, 1, 22, "#ffd23f", "center", "900");
  ctx.beginPath(); ctx.arc(0, -36, 12, 0, Math.PI * 2); ctx.fillStyle = "#f2c79b"; ctx.fill();
  ctx.strokeStyle = "#111111"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(-52, -30); ctx.moveTo(22, -6); ctx.lineTo(52, -30); ctx.stroke();
  ctx.restore();
  drawText(ctx, "🧤 " + pen.keeperName + " (" + keeperClub.short + ")", kx, ky + 44, 13, "#ffffff", "center", "800");
  // Ball + shooter.
  const shooterClub = pen.clubs[pen.turn];
  if (pen.phase === "result") {
    const bx = VIEW.w / 2 + pen.aimX * (gw / 2 - 20);
    const by = gy + gh - pen.aimY * (gh - 40) - 10;
    if (pen.result === "GOAL!") {
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, 44);
      g.addColorStop(0, "rgba(255,220,130,0.95)"); g.addColorStop(1, "rgba(255,60,20,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, 44, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#22223b"; ctx.stroke();
    drawText(ctx, pen.result, VIEW.w / 2, 76, 44, pen.result === "GOAL!" ? "#ffd23f" : "#ff5964", "center", "900");
  } else {
    ctx.beginPath(); ctx.arc(VIEW.w / 2, 618, 15, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "#22223b"; ctx.stroke();
    ctx.beginPath(); ctx.arc(VIEW.w / 2 - 64, 646, 24, 0, Math.PI * 2);
    ctx.fillStyle = shooterClub.kit; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    drawText(ctx, "10", VIEW.w / 2 - 64, 647, 19, "#ffffff", "center", "900");
    ctx.beginPath(); ctx.arc(VIEW.w / 2 - 64, 612, 11, 0, Math.PI * 2); ctx.fillStyle = "#c68642"; ctx.fill();
    drawText(ctx, pen.shooterName + " (" + shooterClub.short + ") to take it", VIEW.w / 2, 692, 15, "#ffffff", "center", "800");
  }
  // Scoreboard.
  fillRoundRect(ctx, 24, 18, 430, 118, 12, "rgba(7,10,26,0.92)");
  ctx.strokeStyle = "#ffb703"; ctx.lineWidth = 1.6;
  roundRectPath(ctx, 24, 18, 430, 118, 12); ctx.stroke();
  drawText(ctx, "🎯 PENALTY SHOOTOUT", 44, 42, 17, "#ffb703", "left", "900");
  pen.clubs.forEach((club, i) => {
    const y = 74 + i * 34;
    drawClubBadge(ctx, club, 58, y, 13);
    drawText(ctx, club.name, 82, y, 14.5, "#ffffff", "left", "800");
    drawText(ctx, pen.history[i].join(" ") || "—", 300, y, 14, "#ffffff", "left", "800");
    drawText(ctx, String(pen.score[i]), 428, y, 20, "#ffd23f", "right", "900");
  });
  fillRoundRect(ctx, 826, 18, 430, 118, 12, "rgba(7,10,26,0.92)");
  ctx.strokeStyle = "rgba(76,201,240,0.6)"; ctx.lineWidth = 1.4;
  roundRectPath(ctx, 826, 18, 430, 118, 12); ctx.stroke();
  if (pen.phase === "done") {
    drawText(ctx, "🏆 " + pen.clubs[pen.winner].name + " WIN THE SHOOTOUT!", 1041, 62, 16.5, "#ffd23f", "center", "900");
    addButton(G, "goto:menu", 941, 86, 200, 40, "▶ MAIN MENU", "", { primary: true, fontSize: 15 });
  } else if (pen.turn === 0) {
    drawText(ctx, "YOUR KICK — Round " + pen.round, 1041, 44, 16, "#ffffff", "center", "900");
    drawText(ctx, "Move mouse / arrows to aim, click or SPACE to shoot", 1041, 70, 12.5, "#cfe3ff", "center", "700");
    drawText(ctx, "Corners beat the keeper — too much power flies over!", 1041, 92, 12.5, "#cfe3ff", "center", "700");
    // Power bar.
    fillRoundRect(ctx, 896, 108, 290, 14, 7, "rgba(255,255,255,0.15)");
    fillRoundRect(ctx, 898, 110, 286 * G.power, 10, 5, G.power > 0.85 ? "#d90429" : "#ffb703");
  } else {
    drawText(ctx, "RIVAL KICK — Round " + pen.round, 1041, 52, 16, "#ffffff", "center", "900");
    drawText(ctx, "Pick a dive: ←  ↓  →  or click a side", 1041, 80, 13, "#cfe3ff", "center", "700");
    addButton(G, "dive:-0.8", 856, 96, 120, 34, "← DIVE LEFT", "", { fontSize: 12.5 });
    addButton(G, "dive:0", 986, 96, 110, 34, "STAY", "", { fontSize: 12.5 });
    addButton(G, "dive:0.8", 1106, 96, 120, 34, "DIVE RIGHT →", "", { fontSize: 12.5 });
  }
  drawButtons(ctx, G);
}

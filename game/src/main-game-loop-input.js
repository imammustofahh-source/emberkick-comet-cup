// EMBERKICK: Comet Cup — main loop, input (keyboard + mouse), screen flow,
// cup/season progression, profile/medals persistence, deterministic screenshot presets.
"use strict";
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
const SEED = parseInt(params.get("seed") || "7", 10) || 7;

const G = {
  screen: "menu",
  buttons: [],
  hoverId: null,
  mouse: { x: 0, y: 0, down: false },
  keys: {},
  time: 0,
  profile: loadProfile(),
  sel: { mode: "quick", home: 0, away: 6, formation: "4-3-3", tactic: 1, stadium: 0, condition: 1, difficulty: 1, length: 1, drill: "finish" },
  match: null,
  pen: null,
  cup: null,
  season: null,
  seasonRound: 0,
  modeLabel: "",
  nextLabel: "",
  continueLabel: "▶  CONTINUE",
  paused: false,
  aimX: 0.55,
  aimY: 0.45,
  power: 0.62,
  powerDir: 1,
  moveTarget: null,
  profileCounted: false,
  penReturn: null,
  drillCounted: false,
};

function modeName(id) { return MODES.find((m) => m.id === id).name; }
function selectedWeatherId() { return STADIUMS[G.sel.stadium].conditions[G.sel.condition]; }

function startMatch(homeIdx, awayIdx, modeId, label) {
  G.match = createMatch({
    home: homeIdx, away: awayIdx, mode: modeId, seed: SEED + Math.floor(Math.random() * 100000),
    stadium: G.sel.stadium, weather: selectedWeatherId(),
    difficulty: G.sel.difficulty, tactic: G.sel.tactic, formation: G.sel.formation,
    lengthSeconds: MATCH_LENGTHS[G.sel.length].seconds,
    drill: modeId === "training" ? G.sel.drill : null,
  });
  G.modeLabel = label || modeName(modeId);
  G.screen = "match";
  G.paused = false;
  G.profileCounted = false;
  G.drillCounted = false;
  if (modeId === "training") {
    const drill = drillById(G.sel.drill);
    setBanner(G.match, drill.icon + " " + drill.name.toUpperCase(), "Target: " + drill.target + " " + drill.unit + " — " + drill.desc, 3.2);
  } else if (modeId === "golden") {
    setBanner(G.match, "✨ GOLDEN GOAL", "First goal wins the night — charge the meter!", 3);
  }
  SoundSynth.whistle(1);
  SoundSynth.crowdCheer(false);
}

function startSelectedMode() {
  const mode = G.sel.mode;
  if (mode === "penalties") {
    G.pen = createPenaltyShootout(CLUBS[G.sel.home], CLUBS[G.sel.away], SEED + 5);
    G.penReturn = null;
    G.screen = "penalties";
    return;
  }
  if (mode === "cup") {
    if (!G.cup || G.cup.champion !== null && G.cup.champion !== undefined) G.cup = createCupBracket(G.sel.home);
    G.screen = "bracket";
    return;
  }
  if (mode === "season") {
    if (!G.season || G.seasonRound >= 15) { G.season = createSeasonFixtures(); G.seasonRound = 0; }
    G.screen = "season";
    return;
  }
  startMatch(G.sel.home, G.sel.away, mode, modeName(mode));
}

function userCupTie() {
  if (!G.cup) return null;
  return G.cup.rounds[G.cup.currentRound].ties.find((t) => t.home === G.sel.home || t.away === G.sel.home);
}
function playCupTie() {
  const tie = userCupTie();
  if (!tie) { G.screen = "menu"; return; }
  const opponent = tie.home === G.sel.home ? tie.away : tie.home;
  startMatch(G.sel.home, opponent, "cup", "🏆 Comet Cup — " + G.cup.rounds[G.cup.currentRound].name);
}
function resolveCupAfterMatch() {
  const match = G.match;
  const tie = userCupTie();
  if (!tie) { G.screen = "menu"; return; }
  const userIsHome = tie.home === G.sel.home;
  tie.homeScore = userIsHome ? match.score[0] : match.score[1];
  tie.awayScore = userIsHome ? match.score[1] : match.score[0];
  tie.winner = match.score[0] > match.score[1] ? G.sel.home : tie.home === G.sel.home ? tie.away : tie.home;
  const rng = makeSeededRng(SEED + G.cup.currentRound * 131 + 17);
  for (const t of G.cup.rounds[G.cup.currentRound].ties) {
    if (t === tie) continue;
    const result = simulateAiResult(rng, t.home, t.away);
    t.homeScore = result[0]; t.awayScore = result[1];
    t.winner = result[0] >= result[1] ? t.home : t.away;
    if (result[0] === result[1]) { t.homeScore++; }
  }
  if (G.cup.currentRound >= 3) {
    G.cup.champion = tie.winner;
  } else {
    const winners = G.cup.rounds[G.cup.currentRound].ties.map((t) => t.winner);
    const nextRound = G.cup.rounds[G.cup.currentRound + 1];
    nextRound.ties.forEach((t, i) => { t.home = winners[i * 2]; t.away = winners[i * 2 + 1]; });
    G.cup.currentRound++;
    if (tie.winner !== G.sel.home) G.cup.champion = winners[0];
  }
  G.screen = "bracket";
}
function playSeasonRound() {
  const round = G.season[G.seasonRound];
  const userMatch = round.matches.find((m) => m.home === G.sel.home || m.away === G.sel.home);
  const opponent = userMatch.home === G.sel.home ? userMatch.away : userMatch.home;
  startMatch(G.sel.home, opponent, "season", "📅 Season — Round " + (G.seasonRound + 1) + "/15");
}
function resolveSeasonAfterMatch() {
  const match = G.match;
  const round = G.season[G.seasonRound];
  const rng = makeSeededRng(SEED + G.seasonRound * 977 + 31);
  for (const m of round.matches) {
    if (m.home === G.sel.home || m.away === G.sel.home) {
      if (m.home === G.sel.home) { m.homeScore = match.score[0]; m.awayScore = match.score[1]; }
      else { m.homeScore = match.score[1]; m.awayScore = match.score[0]; }
    } else {
      const result = simulateAiResult(rng, m.home, m.away);
      m.homeScore = result[0]; m.awayScore = result[1];
    }
  }
  G.seasonRound++;
  G.screen = "season";
}

function countProfileFromMatch() {
  if (G.profileCounted || !G.match) return;
  G.profileCounted = true;
  const match = G.match;
  const p = G.profile;
  p.goals += match.score[0];
  p.cometGoals += match.scorers.filter((s) => s.team === 0 && s.comet).length;
  p.passes += match.stats[0].passOk;
  if (match.bestChain[0] >= 5) p.chains += 1;
  p.shots += match.stats[0].shots;
  p.tackles += match.stats[0].tackles;
  p.saves += match.stats[0].saves;
  if (match.score[0] > match.score[1]) p.wins += 1;
  if (match.score[1] === 0) p.cleanSheets += 1;
  if (match.players.some((pl) => pl.team === 0 && pl.goals >= 3)) p.hatTricks += 1;
  if (match.mode === "training" && !G.drillCounted) {
    const drill = drillById(G.sel.drill);
    const value = drillProgressValue(match, drill);
    if (value >= drill.target) { p.drillsDone += 1; G.drillCounted = true; }
  }
  saveProfile(p);
}
function drillProgressValue(match, drill) {
  switch (drill.id) {
    case "rondo": case "through": case "switch": return match.stats[0].passOk;
    case "finish": case "freekick": case "headers": case "counter": return match.score[0];
    case "cross": return match.stats[0].corners + match.stats[0].passOk;
    case "press": return match.stats[0].tackles;
    case "keeper": return match.stats[0].saves;
    case "sprint": return match.bestChain[0] * 2;
    case "penalty": return G.profile.penaltiesScored;
    default: return match.stats[0].passOk;
  }
}

function onMatchFinished() {
  countProfileFromMatch();
  const match = G.match;
  if (match.mode === "cup") {
    if (match.score[0] === match.score[1]) {
      G.nextLabel = "Drawn cup tie — penalty shootout decides who advances!";
      G.continueLabel = "🎯  PENALTY SHOOTOUT";
    } else {
      G.nextLabel = match.score[0] > match.score[1] ? "You advance in the Comet Cup!" : "Cup run ends — the bracket remembers";
      G.continueLabel = "🏆  VIEW BRACKET";
    }
  } else if (match.mode === "season") {
    G.nextLabel = "Round " + (G.seasonRound + 1) + " of 15 complete — check the table";
    G.continueLabel = "📅  LEAGUE TABLE";
  } else if (match.mode === "training") {
    const drill = drillById(G.sel.drill);
    const value = drillProgressValue(match, drill);
    G.nextLabel = drill.name + ": " + value + "/" + drill.target + " " + drill.unit + (value >= drill.target ? " — drill complete! 📋" : " — keep training");
    G.continueLabel = "📋  DRILLS & MEDALS";
  } else {
    G.nextLabel = "Rematch, new clubs, or chase the Comet Cup";
    G.continueLabel = "▶  MAIN MENU";
  }
  G.screen = "fulltime";
}

function handleContinue() {
  const match = G.match;
  if (!match) { G.screen = "menu"; return; }
  if (match.mode === "cup") {
    if (match.score[0] === match.score[1]) {
      G.pen = createPenaltyShootout(match.clubs[0], match.clubs[1], SEED + 23);
      G.penReturn = "cup";
      G.screen = "penalties";
    } else resolveCupAfterMatch();
  } else if (match.mode === "season") resolveSeasonAfterMatch();
  else if (match.mode === "training") G.screen = "training";
  else G.screen = "menu";
}

function handleButton(id) {
  SoundSynth.uiClick();
  if (id.startsWith("mode:")) { G.sel.mode = id.slice(5); return; }
  if (id.startsWith("club:")) {
    const idx = parseInt(id.slice(5), 10);
    if (G.sel.home === idx) return;
    if (G.sel.away === idx || G.pickRival) { G.sel.away = idx; G.pickRival = false; }
    else { G.sel.home = idx; G.pickRival = true; if (G.sel.away === idx) G.sel.away = (idx + 1) % 16; }
    G.cup = null; G.season = null; G.seasonRound = 0;
    return;
  }
  if (id.startsWith("formation:")) { G.sel.formation = id.slice(10); return; }
  if (id.startsWith("tactic:")) { G.sel.tactic = parseInt(id.slice(7), 10); return; }
  if (id === "stadium:cycle") { G.sel.stadium = (G.sel.stadium + 1) % STADIUMS.length; G.sel.condition = 0; return; }
  if (id.startsWith("condition:")) { G.sel.condition = parseInt(id.slice(10), 10); return; }
  if (id.startsWith("difficulty:")) { G.sel.difficulty = parseInt(id.slice(11), 10); return; }
  if (id.startsWith("length:")) { G.sel.length = parseInt(id.slice(7), 10); return; }
  if (id.startsWith("drill:") && id !== "drill:start") { G.sel.drill = id.slice(6); return; }
  if (id === "drill:start") { G.sel.mode = "training"; startMatch(G.sel.home, G.sel.away, "training", "📋 " + drillById(G.sel.drill).name); return; }
  if (id === "goto:menu") { G.screen = "menu"; return; }
  if (id === "goto:clubs") { G.screen = "clubs"; return; }
  if (id === "goto:tactics") { G.screen = "tactics"; return; }
  if (id === "goto:training") { G.screen = "training"; return; }
  if (id === "kickoff") { startSelectedMode(); return; }
  if (id === "cup:play") { playCupTie(); return; }
  if (id === "season:play") { playSeasonRound(); return; }
  if (id === "secondhalf") {
    G.match.phase = "play";
    resetKickoff(G.match, 1);
    G.screen = "match";
    SoundSynth.whistle(1);
    return;
  }
  if (id === "continue") { handleContinue(); return; }
  if (id.startsWith("dive:")) {
    const dive = parseFloat(id.slice(5));
    // Rival kick: aim is generated, your dive choice decides the save chance.
    const aim = [-0.85, -0.4, 0, 0.4, 0.85][Math.floor(G.pen.rng() * 5)];
    const savedByYou = Math.abs(aim - dive) < 0.35;
    penaltyShoot(G.pen, savedByYou ? dive : aim, 0.45, 0.6);
    if (savedByYou) { G.pen.result = "SAVED!"; G.pen.history[1][G.pen.history[1].length - 1] = "🧤"; }
    return;
  }
}

function currentInput() {
  let moveX = 0, moveY = 0;
  if (G.keys["a"] || G.keys["arrowleft"]) moveX -= 1;
  if (G.keys["d"] || G.keys["arrowright"]) moveX += 1;
  if (G.keys["w"] || G.keys["arrowup"]) moveY -= 1;
  if (G.keys["s"] || G.keys["arrowdown"]) moveY += 1;
  if (moveX === 0 && moveY === 0 && G.moveTarget && G.match) {
    const p = G.match.players.find((q) => q.team === 0 && q.idx === G.match.controlled);
    if (p) {
      const dx = G.moveTarget.x - p.x, dy = G.moveTarget.y - p.y;
      if (Math.hypot(dx, dy) > 1.2) { moveX = dx; moveY = dy; }
      else G.moveTarget = null;
    }
  }
  return { moveX: moveX, moveY: moveY, sprint: !!(G.keys["shift"]) };
}

function updateGame(dt) {
  G.time += dt;
  if (SHOT) return; // Screenshot presets are frozen, deterministic frames.
  if (G.screen === "match" && G.match && !G.paused) {
    const match = G.match;
    if (match.replay) match.replay.t += dt;
    updateMatch(match, dt, currentInput());
    if (match.phase === "halftime") G.screen = "halftime";
    if (match.phase === "fulltime") onMatchFinished();
  }
  if (G.screen === "penalties" && G.pen) {
    const pen = G.pen;
    if (pen.phase === "aim" && pen.turn === 0) {
      G.power += G.powerDir * dt * 0.85;
      if (G.power > 1) { G.power = 1; G.powerDir = -1; }
      if (G.power < 0.15) { G.power = 0.15; G.powerDir = 1; }
      if (G.keys["arrowleft"]) G.aimX = clampNum(G.aimX - dt * 1.6, -1.05, 1.05);
      if (G.keys["arrowright"]) G.aimX = clampNum(G.aimX + dt * 1.6, -1.05, 1.05);
      if (G.keys["arrowup"]) G.aimY = clampNum(G.aimY + dt * 1.4, 0, 1.05);
      if (G.keys["arrowdown"]) G.aimY = clampNum(G.aimY - dt * 1.4, 0, 1.05);
    }
    if (pen.phase === "result") {
      pen.timer -= dt;
      if (pen.timer <= 0) {
        if (pen.turn === 0 && pen.result === "GOAL!") { G.profile.penaltiesScored++; saveProfile(G.profile); }
        penaltyAdvance(pen);
        if (pen.phase === "done" && G.penReturn === "cup" && G.match) {
          if (pen.winner === 0) G.match.score[0]++; else G.match.score[1]++;
          G.penReturn = null;
          resolveCupAfterMatch();
        }
      }
    }
  }
}

function drawCoverOverlay(ctx) {
  fillRoundRect(ctx, 300, 64, 680, 74, 14, "rgba(7,10,26,0.82)");
  ctx.strokeStyle = "#ffb703"; ctx.lineWidth = 2;
  roundRectPath(ctx, 300, 64, 680, 74, 14); ctx.stroke();
  drawText(ctx, "☄ EMBERKICK: COMET CUP", VIEW.w / 2, 92, 34, "#ffb703", "center", "900");
  drawText(ctx, "Every pass charges the flame — full meter = flaming Comet Shot", VIEW.w / 2, 120, 14.5, "#ffffff", "center", "800");
}

function renderGame() {
  G.buttons = [];
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  switch (G.screen) {
    case "menu": drawMenuScreen(ctx, G, G.time); break;
    case "clubs": drawClubsScreen(ctx, G, G.time); break;
    case "tactics": drawTacticsScreen(ctx, G, G.time); break;
    case "training": drawTrainingScreen(ctx, G, G.time); break;
    case "bracket": drawBracketScreen(ctx, G, G.time); break;
    case "season": drawSeasonScreen(ctx, G, G.time); break;
    case "penalties": drawPenaltyScreen(ctx, G, G.time); break;
    case "halftime": drawHalftimeScreen(ctx, G, G.time); break;
    case "fulltime": drawFulltimeScreen(ctx, G, G.time); break;
    case "match":
    default:
      if (G.match) {
        drawMatchScene(ctx, G.match, G.time);
        drawMatchHud(ctx, G.match, G.profile, G.modeLabel, G.time);
        if (SHOT === "cover") drawCoverOverlay(ctx);
        if (G.paused) {
          ctx.fillStyle = "rgba(5,8,20,0.66)";
          ctx.fillRect(0, 0, VIEW.w, VIEW.h);
          drawText(ctx, "⏸ PAUSED", VIEW.w / 2, 300, 44, "#ffb703", "center", "900");
          drawText(ctx, "P resume • T change tactic • B substitution • R replay • ESC menu", VIEW.w / 2, 348, 16, "#ffffff", "center", "800");
        }
      }
      break;
  }
}

let lastTimestamp = 0;
function gameLoop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  updateGame(dt);
  renderGame();
  requestAnimationFrame(gameLoop);
}

// ---- Input events ----
function canvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}
canvas.addEventListener("mousemove", (event) => {
  const pos = canvasPosition(event);
  G.mouse.x = pos.x; G.mouse.y = pos.y;
  const hover = G.buttons.find((b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
  G.hoverId = hover ? hover.id : null;
  canvas.style.cursor = hover ? "pointer" : "default";
  if (G.screen === "penalties" && G.pen && G.pen.phase === "aim" && G.pen.turn === 0) {
    G.aimX = clampNum((pos.x - VIEW.w / 2) / 280, -1.05, 1.05);
    G.aimY = clampNum((420 - pos.y) / 290, 0, 1.05);
  }
});
canvas.addEventListener("mousedown", (event) => {
  SoundSynth.ensureContext();
  const pos = canvasPosition(event);
  const button = G.buttons.find((b) => pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h);
  if (button) { handleButton(button.id); return; }
  if (G.screen === "penalties" && G.pen && G.pen.phase === "aim" && G.pen.turn === 0) {
    penaltyShoot(G.pen, G.aimX, G.aimY, G.power);
    return;
  }
  if (G.screen === "match" && G.match && G.match.phase === "play" && !G.paused) {
    const pitchPos = screenToPitch(pos.x, pos.y);
    const match = G.match;
    const owner = match.ball.owner;
    if (owner && owner.team === 0) {
      const mate = match.players.filter((p) => p.team === 0 && p.idx !== owner.idx && p.idx !== 0)
        .sort((a, b) => dist2d(pitchPos.x, pitchPos.y, a.x, a.y) - dist2d(pitchPos.x, pitchPos.y, b.x, b.y))[0];
      const gx = goalXOf(match, 0);
      if (Math.abs(pitchPos.x - gx) < 9 && Math.abs(pitchPos.y - PITCH.h / 2) < 12) {
        userShoot(match, clampNum((pitchPos.y - PITCH.h / 2) / PITCH.goalHalf, -1, 1), 0.8);
        return;
      }
      if (mate && dist2d(pitchPos.x, pitchPos.y, mate.x, mate.y) < 7) {
        executePass(match, owner, mate, dist2d(owner.x, owner.y, mate.x, mate.y) > 26);
        return;
      }
    }
    G.moveTarget = { x: clampNum(pitchPos.x, 1, PITCH.w - 1), y: clampNum(pitchPos.y, 1, PITCH.h - 1) };
  }
});
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  G.keys[key] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  SoundSynth.ensureContext();
  if (key === "m") { SoundSynth.enabled = !SoundSynth.enabled; return; }
  if (key === "escape") { G.screen = "menu"; G.paused = false; return; }
  if (G.screen === "penalties" && G.pen && G.pen.phase === "aim") {
    if (G.pen.turn === 0 && key === " ") penaltyShoot(G.pen, G.aimX, G.aimY, G.power);
    if (G.pen.turn === 1 && key === "arrowleft") handleButton("dive:-0.8");
    if (G.pen.turn === 1 && key === "arrowdown") handleButton("dive:0");
    if (G.pen.turn === 1 && key === "arrowright") handleButton("dive:0.8");
    return;
  }
  if (G.screen !== "match" || !G.match) {
    if (key === "enter" && G.screen === "menu") G.screen = "clubs";
    return;
  }
  const match = G.match;
  if (key === "p") { G.paused = !G.paused; return; }
  if (G.paused) return;
  if (key === "x") userPass(match, false);
  else if (key === "c") userPass(match, true);
  else if (key === " ") userShoot(match);
  else if (key === "e") userTackle(match);
  else if (key === "q") userSwitchPlayer(match);
  else if (key === "b") makeSubstitution(match, 0);
  else if (key === "t") {
    G.sel.tactic = (G.sel.tactic + 1) % TACTIC_PRESETS.length;
    match.tactic = TACTIC_PRESETS[G.sel.tactic];
    setBanner(match, "🧭 TACTIC: " + match.tactic.name.toUpperCase(), "Press " + Math.round(match.tactic.press * 100) + "% • width " + match.tactic.width + " • tempo " + match.tactic.tempo, 1.6);
  } else if (key === "r") {
    if (match.replay) match.replay = null;
    else if (match.snapshots.length > 8) match.replay = { frames: match.snapshots.slice(), t: 0 };
  }
});
window.addEventListener("keyup", (event) => { G.keys[event.key.toLowerCase()] = false; });

// ---- Deterministic screenshot presets (?shot=cover|attack|goal|result&seed=N) ----
function presetMatch() {
  G.sel.home = 0; G.sel.away = 9; G.sel.stadium = 0; G.sel.condition = 1;
  const match = createMatch({
    home: 0, away: 9, mode: "cup", seed: SEED, stadium: 0, weather: "ember-ash",
    difficulty: 1, tactic: 1, formation: "4-3-3", lengthSeconds: 240,
  });
  G.match = match;
  G.modeLabel = "🏆 Comet Cup — Semi-Final";
  G.screen = "match";
  match.clockMin = 63.4;
  match.elapsed = 63.4 / 90 * 240;
  match.half = 2;
  // Second half: home attacks left. Flip anchors, then stage an attack.
  resetPositions(match);
  match.score = [2, 1];
  match.meter = [86, 41];
  match.chain = [6, 0];
  match.bestChain = [8, 5];
  match.stats[0] = { shots: 11, onTarget: 6, passes: 214, passOk: 187, tackles: 14, fouls: 7, corners: 5, possession: 96, saves: 3, offsides: 1 };
  match.stats[1] = { shots: 8, onTarget: 4, passes: 176, passOk: 141, tackles: 17, fouls: 9, corners: 3, possession: 72, saves: 4, offsides: 2 };
  match.scorers = [
    { team: 0, name: "Finn Harrow", minute: 23, comet: false },
    { team: 1, name: "Takumi Hayashi", minute: 41, comet: false },
    { team: 0, name: "Owen Lark", minute: 58, comet: true },
  ];
  match.highlights = [
    { minute: 23, kind: "Goal", text: "Finn Harrow — EMB 1–0 STM", trail: [] },
    { minute: 58, kind: "Comet Goal", text: "Owen Lark — EMB 2–1 STM", trail: [] },
  ];
  match.commentary = [];
  addCommentary(match, "weather", {});
  addCommentary(match, "tackle", { player: "Nils Corven", team: "Emberfall United" });
  addCommentary(match, "cometGoal", { player: "Owen Lark", team: "Emberfall United" });
  addCommentary(match, "pass", { player: "Tomas Rey", team: "Emberfall United" });
  addCommentary(match, "chain", { team: "Emberfall United" });
  match.commentary[0].minute = 63;
  match.commentary[1].minute = 62;
  match.commentary[2].minute = 58;
  match.commentary[3].minute = 55;
  match.commentary[4].minute = 51;
  // Stage players: home pressing an attack toward the left goal (2nd half).
  const stage = {
    "0-9": [24, 30], "0-8": [31, 14], "0-10": [33, 52], "0-6": [42, 34], "0-7": [45, 48],
    "0-5": [52, 34], "0-1": [66, 12], "0-2": [70, 28], "0-3": [70, 42], "0-4": [66, 58], "0-0": [99, 34],
    "1-0": [5, 34], "1-1": [16, 16], "1-2": [14, 30], "1-3": [14, 40], "1-4": [17, 54],
    "1-5": [30, 34], "1-6": [38, 24], "1-7": [40, 46], "1-8": [56, 16], "1-9": [58, 36], "1-10": [56, 54],
  };
  for (const p of match.players) {
    const pos = stage[p.team + "-" + p.idx];
    if (pos) { p.x = pos[0]; p.y = pos[1]; }
    p.stamina = 58 + ((p.idx * 7 + p.team * 13) % 38);
    p.facing = p.team === 0 ? Math.PI : 0;
  }
  const striker = match.players.find((p) => p.team === 0 && p.idx === 9);
  striker.goals = 1;
  match.players.find((p) => p.team === 0 && p.idx === 8).goals = 1;
  match.players.find((p) => p.team === 1 && p.idx === 9).goals = 1;
  match.controlled = 9;
  match.ball.owner = striker;
  match.ball.x = striker.x - 1;
  match.ball.y = striker.y;
  match.ball.lastTouch = 0;
  match.ball.trail = [];
  for (let i = 0; i < 26; i++) match.ball.trail.push({ x: 44 - i * 0.8, y: 40 - i * 0.38, z: 0, comet: false });
  match.crowdHeat = 0.82;
  G.profile = Object.assign({}, PROFILE_DEFAULTS, {
    goals: 14, cometGoals: 5, passes: 420, chains: 6, shots: 48, tackles: 31,
    saves: 9, wins: 5, cleanSheets: 2, hatTricks: 1, penaltiesScored: 4, drillsDone: 7,
  });
  return match;
}
function setupShotPreset() {
  if (!SHOT) return;
  // Full-bleed frame for maker screenshots: canvas exactly fills the viewport.
  const stage = document.getElementById("stage");
  if (stage) { stage.style.padding = "0"; stage.style.gap = "0"; stage.style.minHeight = "0"; }
  const fallback = document.getElementById("fallback");
  if (fallback) fallback.style.display = "none";
  canvas.style.width = "1280px";
  canvas.style.border = "none";
  canvas.style.borderRadius = "0";
  document.body.style.margin = "0";
  G.time = 12.5;
  if (SHOT === "cover") {
    presetMatch();
  } else if (SHOT === "attack") {
    const match = presetMatch();
    match.clockMin = 78.2;
    match.score = [2, 2];
    match.meter = [0, 52];
    match.chain = [0, 0];
    const striker = match.players.find((p) => p.team === 0 && p.idx === 9);
    striker.x = 27; striker.y = 27;
    match.ball.owner = null;
    match.ball.shotBy = striker;
    match.ball.comet = true;
    match.ball.x = 13.5; match.ball.y = 30.5; match.ball.z = 1.4;
    match.ball.vx = -38; match.ball.vy = 3;
    match.ball.trail = [];
    for (let i = 0; i < 42; i++) {
      const f = i / 41;
      match.ball.trail.push({ x: 26.2 - f * 12.7, y: 27.4 + f * 3.1, z: f * 1.4, comet: true });
    }
    const keeper = match.players.find((p) => p.team === 1 && p.idx === 0);
    keeper.x = 4.2; keeper.y = 29; keeper.diveTimer = 0.6;
    setBanner(match, "☄ COMET SHOT!", "Finn Harrow unleashes the flame — 78'", 3);
    match.commentary.unshift({ minute: 78, text: "COMET SHOT! Finn Harrow unleashes a ball of fire!", kind: "cometShot" });
    match.crowdHeat = 0.95;
  } else if (SHOT === "goal") {
    const match = presetMatch();
    match.clockMin = 84.6;
    match.score = [3, 1];
    match.meter = [24, 38];
    match.phase = "goal";
    match.phaseTimer = 3;
    match.ball.owner = null;
    match.ball.comet = true;
    match.ball.x = -1.4; match.ball.y = 32.6; match.ball.z = 0.8;
    match.ball.trail = [];
    for (let i = 0; i < 46; i++) {
      const f = i / 45;
      match.ball.trail.push({ x: 22 - f * 23.4, y: 26 + f * 6.6, z: Math.sin(f * Math.PI) * 1.5, comet: true });
    }
    match.scorers.push({ team: 0, name: "Finn Harrow", minute: 84, comet: true });
    match.highlights.push({ minute: 84, kind: "Comet Goal", text: "Finn Harrow — EMB 3–1 STM", trail: [] });
    match.players.find((p) => p.team === 0 && p.idx === 9).goals = 2;
    for (const p of match.players) if (p.team === 0) p.celebrateTimer = 2.4;
    const striker = match.players.find((p) => p.team === 0 && p.idx === 9);
    striker.x = 18; striker.y = 24;
    setBanner(match, "☄ COMET GOAL!", "Finn Harrow 84'  •  EMB 3 – 1 STM", 3);
    match.commentary.unshift({ minute: 84, text: "COMET GOAL! A flaming finish from Finn Harrow! Unstoppable!", kind: "cometGoal" });
    match.crowdHeat = 1;
  } else if (SHOT === "result") {
    const match = presetMatch();
    match.clockMin = 90;
    match.score = [3, 1];
    match.phase = "fulltime";
    match.scorers.push({ team: 0, name: "Finn Harrow", minute: 84, comet: true });
    match.highlights.push({ minute: 84, kind: "Comet Goal", text: "Finn Harrow — EMB 3–1 STM", trail: [] });
    match.players.find((p) => p.team === 0 && p.idx === 9).goals = 2;
    match.stats[0].shots = 14; match.stats[0].onTarget = 8;
    G.nextLabel = "🏆 Comet Cup Semi-Final won — the Final awaits at Emberfall Cauldron!";
    G.continueLabel = "🏆  VIEW BRACKET";
    G.screen = "fulltime";
  } else if (SHOT === "menu") {
    G.screen = "menu";
  } else if (SHOT === "tactics") {
    G.screen = "tactics";
  }
}
setupShotPreset();
requestAnimationFrame(gameLoop);

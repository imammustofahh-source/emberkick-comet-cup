// Match engine: players, ball physics, passing chains, Ember Meter, Comet Shots,
// pressing AI, stamina, fouls/cards, offside-lite, substitutions, clock, penalties.
"use strict";
const PITCH = { w: 105, h: 68, goalHalf: 3.66, boxW: 16.5, boxH: 40.3, sixW: 5.5, sixH: 18.3, spot: 11, circle: 9.15 };
function makeSeededRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist2d(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

function createTeamPlayers(club, teamIndex, formation, attackDir) {
  return club.players.slice(0, 11).map((p, i) => {
    const slot = formation.slots[i];
    const homeX = attackDir > 0 ? slot[0] * PITCH.w : (1 - slot[0]) * PITCH.w;
    const homeY = slot[1] * PITCH.h;
    return {
      team: teamIndex, idx: i, name: p[0], role: p[1], rating: p[2],
      x: homeX, y: homeY, vx: 0, vy: 0, homeX: homeX, homeY: homeY,
      stamina: 100, card: 0, sentOff: false, goals: 0, facing: attackDir > 0 ? 0 : Math.PI,
      runPhase: i * 1.7, decisionTimer: 0, diveTimer: 0, celebrateTimer: 0,
    };
  });
}

function createMatch(options) {
  const rng = makeSeededRng(options.seed || 7);
  const homeClub = CLUBS[options.home];
  const awayClub = CLUBS[options.away];
  const stadium = STADIUMS[options.stadium];
  const weather = weatherById(options.weather);
  const match = {
    mode: options.mode, seed: options.seed || 7, rng: rng,
    clubs: [homeClub, awayClub], clubIndex: [options.home, options.away],
    stadium: stadium, weather: weather,
    difficulty: DIFFICULTIES[options.difficulty] || DIFFICULTIES[1],
    tactic: TACTIC_PRESETS[options.tactic] || TACTIC_PRESETS[0],
    formations: [formationById(options.formation), FORMATIONS[Math.floor(rng() * 4)]],
    lengthSeconds: options.lengthSeconds || 240,
    players: [], bench: [homeClub.players.slice(11), awayClub.players.slice(11)],
    ball: { x: PITCH.w / 2, y: PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, trail: [], passTarget: null, shotBy: null, comet: false },
    score: [0, 0], clockMin: 0, elapsed: 0, half: 1, phase: "play", phaseTimer: 0,
    meter: [18, 12], chain: [0, 0], bestChain: [0, 0],
    stats: [
      { shots: 0, onTarget: 0, passes: 0, passOk: 0, tackles: 0, fouls: 0, corners: 0, possession: 0, saves: 0, offsides: 0 },
      { shots: 0, onTarget: 0, passes: 0, passOk: 0, tackles: 0, fouls: 0, corners: 0, possession: 0, saves: 0, offsides: 0 },
    ],
    commentary: [], highlights: [], scorers: [], cards: [],
    controlled: 9, subsUsed: [0, 0], crowdHeat: 0.45, banner: "", bannerSub: "", bannerTimer: 0,
    replay: null, snapshots: [], snapshotTimer: 0, drill: options.drill || null,
    penalty: null, message: "", offsideCheck: null, restartTeam: 0,
  };
  match.players = [
    ...createTeamPlayers(homeClub, 0, match.formations[0], 1),
    ...createTeamPlayers(awayClub, 1, match.formations[1], -1),
  ];
  resetKickoff(match, 0);
  addCommentary(match, "kickoff", {});
  addCommentary(match, "weather", {});
  return match;
}

function attackDirOf(match, team) {
  const base = team === 0 ? 1 : -1;
  return match.half === 1 ? base : -base;
}
function goalXOf(match, team) { return attackDirOf(match, team) > 0 ? PITCH.w : 0; }
function ownGoalXOf(match, team) { return attackDirOf(match, team) > 0 ? 0 : PITCH.w; }
function commentaryVars(match, extra) {
  return Object.assign({
    stadium: match.stadium.name, home: match.clubs[0].name, away: match.clubs[1].name,
    homeKit: match.clubs[0].kit, homeScore: match.score[0], awayScore: match.score[1],
    weather: match.weather.name, player: "", team: "", keeper: "",
  }, extra || {});
}
function addCommentary(match, kind, extra) {
  const text = pickCommentary(match.rng, kind, commentaryVars(match, extra));
  match.commentary.unshift({ minute: Math.floor(match.clockMin), text: text, kind: kind });
  if (match.commentary.length > 14) match.commentary.pop();
  return text;
}
function setBanner(match, title, sub, seconds) {
  match.banner = title; match.bannerSub = sub || ""; match.bannerTimer = seconds || 2.4;
}

function resetPositions(match) {
  for (const p of match.players) {
    const formation = match.formations[p.team];
    const slot = formation.slots[p.idx];
    const dir = attackDirOf(match, p.team);
    p.homeX = dir > 0 ? slot[0] * PITCH.w : (1 - slot[0]) * PITCH.w;
    p.homeY = slot[1] * PITCH.h;
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.facing = dir > 0 ? 0 : Math.PI;
  }
}
function resetKickoff(match, team) {
  resetPositions(match);
  const striker = match.players.find((p) => p.team === team && p.idx === 9);
  striker.x = PITCH.w / 2 - attackDirOf(match, team) * 0.6;
  striker.y = PITCH.h / 2;
  match.ball.x = PITCH.w / 2; match.ball.y = PITCH.h / 2;
  match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0; match.ball.vz = 0;
  match.ball.owner = striker; match.ball.lastTouch = team;
  match.ball.passTarget = null; match.ball.shotBy = null; match.ball.comet = false;
  match.ball.trail = [];
  match.chain = [0, 0];
  match.phase = "play"; match.phaseTimer = 0;
  if (team === 0) match.controlled = 9;
}

function nearestPlayer(match, x, y, team, excludeIdx) {
  let best = null, bestD = 1e9;
  for (const p of match.players) {
    if (p.team !== team || p.sentOff) continue;
    if (excludeIdx !== undefined && p.idx === excludeIdx) continue;
    const d = dist2d(x, y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
function secondLastDefenderX(match, attackingTeam) {
  const dir = attackDirOf(match, attackingTeam);
  const xs = match.players.filter((p) => p.team !== attackingTeam && !p.sentOff)
    .map((p) => p.x).sort((a, b) => (dir > 0 ? b - a : a - b));
  return xs.length > 1 ? xs[1] : goalXOf(match, attackingTeam);
}

function chargeEmberMeter(match, team, amount) {
  const before = match.meter[team];
  match.meter[team] = clampNum(match.meter[team] + amount, 0, 100);
  if (before < 100 && match.meter[team] >= 100 && team === 0) {
    addCommentary(match, "cometReady", {});
    SoundSynth.cometCharge();
    setBanner(match, "☄ COMET SHOT READY", "Next shot (SPACE / click goal) unleashes the flame", 1.6);
  }
}

function executePass(match, passer, target, through) {
  const dir = attackDirOf(match, passer.team);
  const lead = through ? 6.5 : 1.6;
  const tx = clampNum(target.x + dir * lead * (through ? 1 : 0.3), 1, PITCH.w - 1);
  const ty = clampNum(target.y + (target.y - PITCH.h / 2) * (through ? 0.08 : 0), 1, PITCH.h - 1);
  const d = dist2d(match.ball.x, match.ball.y, tx, ty);
  const speed = clampNum(13 + d * 0.55, 14, 30) * match.weather.ballSpeed;
  const a = angleTo(match.ball.x, match.ball.y, tx, ty);
  match.ball.vx = Math.cos(a) * speed;
  match.ball.vy = Math.sin(a) * speed;
  match.ball.owner = null;
  match.ball.passTarget = target;
  match.ball.shotBy = null;
  match.ball.comet = false;
  match.ball.lastTouch = passer.team;
  match.stats[passer.team].passes++;
  passer.facing = a;
  if (through) {
    const lineX = secondLastDefenderX(match, passer.team);
    const beyond = dir > 0 ? target.x > lineX + 2.2 : target.x < lineX - 2.2;
    const inHalf = dir > 0 ? target.x > PITCH.w / 2 : target.x < PITCH.w / 2;
    match.offsideCheck = beyond && inHalf ? { player: target, timer: 0.55 } : null;
  } else {
    match.offsideCheck = null;
  }
  SoundSynth.pass();
}

function executeShot(match, shooter, aimY, power) {
  const team = shooter.team;
  const gx = goalXOf(match, team);
  const comet = match.meter[team] >= 100;
  const spread = (1 - shooter.rating / 130) * (comet ? 0.7 : 1.6);
  const ty = PITCH.h / 2 + aimY * (PITCH.goalHalf - 0.35) + (match.rng() - 0.5) * spread;
  const d = dist2d(shooter.x, shooter.y, gx, ty);
  const speed = clampNum((24 + power * 16) * (comet ? 1.28 : 1), 22, 52) * match.weather.ballSpeed;
  const a = angleTo(match.ball.x, match.ball.y, gx, ty);
  match.ball.vx = Math.cos(a) * speed;
  match.ball.vy = Math.sin(a) * speed;
  match.ball.vz = 2.2 + power * 3.4;
  match.ball.owner = null;
  match.ball.passTarget = null;
  match.ball.shotBy = shooter;
  match.ball.comet = comet;
  match.ball.lastTouch = team;
  match.stats[team].shots++;
  shooter.facing = a;
  if (comet) {
    match.meter[team] = 0;
    addCommentary(match, "cometShot", { player: shooter.name, team: match.clubs[team].name });
    SoundSynth.cometShot();
    setBanner(match, "☄ COMET SHOT!", shooter.name + " unleashes the flame", 1.4);
  } else {
    addCommentary(match, "shot", { player: shooter.name, team: match.clubs[team].name });
    SoundSynth.kick();
  }
  match.chain[team] = 0;
}

function registerGoal(match, scoringTeam) {
  const scorer = match.ball.shotBy || nearestPlayer(match, match.ball.x, match.ball.y, scoringTeam);
  const comet = match.ball.comet;
  match.score[scoringTeam]++;
  if (scorer) scorer.goals++;
  match.stats[scoringTeam].onTarget++;
  match.scorers.push({ team: scoringTeam, name: scorer ? scorer.name : "Unknown", minute: Math.floor(match.clockMin), comet: comet });
  match.highlights.push({
    minute: Math.floor(match.clockMin), kind: comet ? "Comet Goal" : "Goal",
    text: (scorer ? scorer.name : "") + " — " + match.clubs[0].short + " " + match.score[0] + "–" + match.score[1] + " " + match.clubs[1].short,
    trail: match.ball.trail.slice(-90),
  });
  addCommentary(match, comet ? "cometGoal" : "goal", { player: scorer ? scorer.name : "", team: match.clubs[scoringTeam].name });
  match.crowdHeat = 1;
  SoundSynth.crowdCheer(true);
  SoundSynth.whistle(1);
  for (const p of match.players) if (p.team === scoringTeam) p.celebrateTimer = 2.6;
  if (match.mode === "golden") {
    addCommentary(match, "goldenGoal", { player: scorer ? scorer.name : "", team: match.clubs[scoringTeam].name });
    endMatch(match);
    return;
  }
  match.phase = "goal";
  match.phaseTimer = 3.2;
  match.restartTeam = 1 - scoringTeam;
  setBanner(match, comet ? "☄ COMET GOAL!" : "⚽ GOAL!", (scorer ? scorer.name : "") + "  •  " + match.clubs[0].short + " " + match.score[0] + " – " + match.score[1] + " " + match.clubs[1].short, 3.0);
}

function awardRestart(match, kind, team, x, y) {
  match.phase = "restart";
  match.phaseTimer = 1.1;
  match.restartTeam = team;
  const taker = nearestPlayer(match, x, y, team, 0) || nearestPlayer(match, x, y, team);
  if (taker) { taker.x = x; taker.y = y; }
  match.ball.x = x; match.ball.y = y; match.ball.vx = 0; match.ball.vy = 0; match.ball.z = 0;
  match.ball.owner = taker; match.ball.passTarget = null; match.ball.shotBy = null; match.ball.comet = false;
  match.chain = [0, 0];
  if (kind === "corner") { match.stats[team].corners++; addCommentary(match, "corner", { team: match.clubs[team].name }); }
  if (kind === "throw") addCommentary(match, "throwin", { team: match.clubs[team].name });
  if (kind === "goalkick") addCommentary(match, "goalkick", { team: match.clubs[team].name });
  if (team === 0 && taker) match.controlled = taker.idx;
}

function handleBallOutOfPlay(match) {
  const b = match.ball;
  const last = b.lastTouch;
  if (b.y < 0 || b.y > PITCH.h) {
    awardRestart(match, "throw", 1 - last, clampNum(b.x, 2, PITCH.w - 2), b.y < 0 ? 0.8 : PITCH.h - 0.8);
    return true;
  }
  const inGoalMouth = Math.abs(b.y - PITCH.h / 2) <= PITCH.goalHalf;
  if (b.x <= 0 || b.x >= PITCH.w) {
    const attackingTeam = b.x >= PITCH.w ? (attackDirOf(match, 0) > 0 ? 0 : 1) : (attackDirOf(match, 0) > 0 ? 1 : 0);
    if (inGoalMouth && b.z < 2.44) { registerGoal(match, attackingTeam); return true; }
    if (last === attackingTeam) {
      const gx = attackingTeam === 0 ? ownGoalXOf(match, 1) : ownGoalXOf(match, 0);
      awardRestart(match, "goalkick", 1 - attackingTeam, gx + (gx === 0 ? 5.5 : -5.5), PITCH.h / 2);
    } else {
      const cx = b.x >= PITCH.w ? PITCH.w - 1 : 1;
      const cy = b.y < PITCH.h / 2 ? 1 : PITCH.h - 1;
      awardRestart(match, "corner", attackingTeam, cx, cy);
    }
    return true;
  }
  return false;
}

function attemptTackle(match, tackler) {
  const owner = match.ball.owner;
  if (!owner || owner.team === tackler.team) return false;
  const d = dist2d(tackler.x, tackler.y, owner.x, owner.y);
  if (d > 2.1) return false;
  const foulChance = 0.16 + (100 - tackler.stamina) * 0.0012;
  if (match.rng() < foulChance) {
    match.stats[tackler.team].fouls++;
    addCommentary(match, "foul", { player: tackler.name, team: match.clubs[tackler.team].name });
    SoundSynth.whistle(1);
    if (match.rng() < 0.45) {
      tackler.card++;
      match.cards.push({ team: tackler.team, name: tackler.name, minute: Math.floor(match.clockMin), red: tackler.card >= 2 });
      addCommentary(match, "card", { player: tackler.name });
      SoundSynth.cardWhistle();
      setBanner(match, tackler.card >= 2 ? "🟥 RED CARD" : "🟨 YELLOW CARD", tackler.name + " — " + match.clubs[tackler.team].name, 1.8);
      if (tackler.card >= 2) tackler.sentOff = true;
    }
    awardRestart(match, "freekick", owner.team, owner.x, owner.y);
    return true;
  }
  const winChance = 0.42 + (tackler.rating - owner.rating) * 0.012;
  if (match.rng() < winChance) {
    match.stats[tackler.team].tackles++;
    match.ball.owner = tackler;
    match.ball.lastTouch = tackler.team;
    match.chain[owner.team] = 0;
    chargeEmberMeter(match, tackler.team, 4);
    addCommentary(match, "tackle", { player: tackler.name, team: match.clubs[tackler.team].name });
    if (tackler.team === 0) match.controlled = tackler.idx;
    SoundSynth.kick();
    return true;
  }
  return false;
}

function makeSubstitution(match, team) {
  if (match.subsUsed[team] >= 5) return null;
  const onPitch = match.players.filter((p) => p.team === team && p.idx !== 0 && !p.sentOff);
  onPitch.sort((a, b) => a.stamina - b.stamina);
  const tired = onPitch[0];
  const bench = match.bench[team];
  if (!tired || bench.length === 0) return null;
  const fresh = bench.shift();
  const oldName = tired.name;
  tired.name = fresh[0]; tired.role = fresh[1]; tired.rating = fresh[2];
  tired.stamina = 100; tired.card = 0; tired.goals = 0;
  match.subsUsed[team]++;
  addCommentary(match, "sub", { player: fresh[0], team: match.clubs[team].name });
  setBanner(match, "🔁 SUBSTITUTION", oldName + "  →  " + fresh[0] + " (" + match.clubs[team].short + ")", 1.8);
  return fresh[0];
}

function aiDecideWithBall(match, owner, dt) {
  owner.decisionTimer -= dt;
  const dir = attackDirOf(match, owner.team);
  const gx = goalXOf(match, owner.team);
  const distGoal = Math.abs(gx - owner.x);
  const pressured = match.players.some((p) => p.team !== owner.team && dist2d(p.x, p.y, owner.x, owner.y) < 4.5);
  if (owner.decisionTimer > 0) return;
  owner.decisionTimer = 0.35 + match.rng() * 0.5;
  const shotRange = owner.team === 0 ? 30 : 30 * match.difficulty.aiShot;
  if (distGoal < shotRange && Math.abs(owner.y - PITCH.h / 2) < 22 && match.rng() < 0.62) {
    executeShot(match, owner, (match.rng() * 2 - 1) * 0.9, 0.55 + match.rng() * 0.45);
    return;
  }
  const mates = match.players.filter((p) => p.team === owner.team && p.idx !== owner.idx && p.idx !== 0 && !p.sentOff);
  mates.sort((a, b) => {
    const aScore = (dir > 0 ? a.x : -a.x) - dist2d(owner.x, owner.y, a.x, a.y) * 0.35 + match.rng() * 14;
    const bScore = (dir > 0 ? b.x : -b.x) - dist2d(owner.x, owner.y, b.x, b.y) * 0.35 + match.rng() * 14;
    return bScore - aScore;
  });
  if (pressured || match.rng() < 0.72) {
    const target = mates[Math.floor(match.rng() * Math.min(4, mates.length))];
    if (target) executePass(match, owner, target, match.rng() < 0.22);
  }
}

function movePlayerToward(p, tx, ty, speed, dt) {
  const d = dist2d(p.x, p.y, tx, ty);
  if (d < 0.25) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const a = angleTo(p.x, p.y, tx, ty);
  const sp = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = Math.cos(a) * sp;
  p.vy = Math.sin(a) * sp;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.facing = a;
  p.runPhase += dt * sp * 1.6;
}

function updatePlayers(match, dt, input) {
  const ball = match.ball;
  const ownerTeam = ball.owner ? ball.owner.team : ball.lastTouch;
  for (const p of match.players) {
    if (p.sentOff) { p.x = -6; p.y = -6; continue; }
    if (p.celebrateTimer > 0) p.celebrateTimer -= dt;
    if (p.diveTimer > 0) p.diveTimer -= dt;
    const isUser = p.team === 0 && p.idx === match.controlled && match.phase === "play";
    const staminaFactor = 0.72 + (p.stamina / 100) * 0.28;
    let baseSpeed = (5.6 + (p.rating - 80) * 0.09) * staminaFactor;
    if (p.team === 1) baseSpeed *= match.difficulty.aiSpeed;
    const dir = attackDirOf(match, p.team);
    if (isUser) {
      const sprint = input.sprint && p.stamina > 4;
      const sp = baseSpeed * (sprint ? 1.45 : 1.0) * match.weather.grip;
      const mx = input.moveX, my = input.moveY;
      const len = Math.hypot(mx, my);
      if (len > 0.05) {
        p.vx = (mx / len) * sp; p.vy = (my / len) * sp;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.facing = Math.atan2(my, mx);
        p.runPhase += dt * sp * 1.7;
        p.stamina = clampNum(p.stamina - dt * (sprint ? 3.2 : 0.9) / match.weather.stamina, 0, 100);
      } else { p.vx *= 0.8; p.vy *= 0.8; }
      p.x = clampNum(p.x, 0.6, PITCH.w - 0.6);
      p.y = clampNum(p.y, 0.6, PITCH.h - 0.6);
      continue;
    }
    if (p.idx === 0) {
      const gx = ownGoalXOf(match, p.team);
      const tx = gx + (gx === 0 ? 2.6 : -2.6) + clampNum((ball.x - PITCH.w / 2) * 0.03 * (gx === 0 ? 1 : -1), -1.4, 1.4);
      const ty = PITCH.h / 2 + clampNum((ball.y - PITCH.h / 2) * 0.42, -PITCH.goalHalf, PITCH.goalHalf);
      movePlayerToward(p, tx, ty, baseSpeed * 1.25, dt);
      continue;
    }
    if (ball.owner === p) {
      const gx = goalXOf(match, p.team);
      const weave = Math.sin(match.elapsed * 1.7 + p.idx) * 6;
      movePlayerToward(p, gx, clampNum(PITCH.h / 2 + weave, 6, PITCH.h - 6), baseSpeed * 0.92, dt);
      p.stamina = clampNum(p.stamina - dt * 1.1 / match.weather.stamina, 0, 100);
      aiDecideWithBall(match, p, dt);
      continue;
    }
    if (ball.passTarget === p) {
      movePlayerToward(p, ball.x, ball.y, baseSpeed * 1.02, dt);
      continue;
    }
    if (!ball.owner && !ball.shotBy && p.idx !== 0) {
      const chasers = match.players.filter((q) => q.team === p.team && q.idx !== 0 && !q.sentOff)
        .sort((a, b) => dist2d(a.x, a.y, ball.x, ball.y) - dist2d(b.x, b.y, ball.x, ball.y));
      if (chasers[0] === p && !(p.team === 0 && p.idx === match.controlled)) {
        movePlayerToward(p, ball.x, ball.y, baseSpeed * 1.0, dt);
        continue;
      }
    }
    const shiftX = (ball.x - PITCH.w / 2) * 0.34;
    const shiftY = (ball.y - PITCH.h / 2) * 0.16;
    let tx = p.homeX + shiftX;
    let ty = PITCH.h / 2 + (p.homeY - PITCH.h / 2) * (p.team === 0 ? match.tactic.width : 1.0) + shiftY;
    if (p.team === 0) tx += dir * match.tactic.line * PITCH.w;
    const defending = ownerTeam !== p.team;
    const pressLevel = p.team === 0 ? match.tactic.press : match.difficulty.aiPress;
    const sorted = match.players.filter((q) => q.team === p.team && q.idx !== 0 && !q.sentOff)
      .sort((a, b) => dist2d(a.x, a.y, ball.x, ball.y) - dist2d(b.x, b.y, ball.x, ball.y));
    const pressRank = sorted.indexOf(p);
    let speed = baseSpeed * 0.86;
    if (defending && pressRank < Math.round(1 + pressLevel * 2) && ball.owner) {
      tx = ball.owner.x; ty = ball.owner.y;
      speed = baseSpeed * (0.98 + pressLevel * 0.14);
      p.stamina = clampNum(p.stamina - dt * 2.0 / match.weather.stamina, 0, 100);
      if (dist2d(p.x, p.y, ball.owner.x, ball.owner.y) < 2.0 && match.rng() < dt * 1.5) attemptTackle(match, p);
    } else if (!defending && p.idx >= 8) {
      tx += dir * 7;
      speed = baseSpeed * 0.95;
    }
    movePlayerToward(p, clampNum(tx, 1, PITCH.w - 1), clampNum(ty, 1, PITCH.h - 1), speed, dt);
    p.stamina = clampNum(p.stamina - dt * 0.35 / match.weather.stamina + dt * 0.12, 0, 100);
  }
}

function updateBall(match, dt) {
  const b = match.ball;
  b.trail.push({ x: b.x, y: b.y, z: b.z, comet: b.comet });
  if (b.trail.length > 110) b.trail.shift();
  if (b.owner) {
    const o = b.owner;
    const dribble = 0.85 + Math.sin(o.runPhase * 2.2) * 0.18;
    b.x = o.x + Math.cos(o.facing) * dribble;
    b.y = o.y + Math.sin(o.facing) * dribble;
    b.vx = o.vx; b.vy = o.vy; b.z = 0; b.vz = 0;
    match.stats[o.team].possession += dt;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 14 * dt;
    if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 2 ? -b.vz * 0.45 : 0; }
  }
  const friction = Math.pow(0.42, dt) * (match.weather.id === "rain" || match.weather.id === "storm" ? 1.06 : 1);
  b.vx *= friction; b.vy *= friction;
  const speed = Math.hypot(b.vx, b.vy);
  if (match.offsideCheck) {
    match.offsideCheck.timer -= dt;
    if (match.offsideCheck.timer <= 0) {
      const p = match.offsideCheck.player;
      match.offsideCheck = null;
      match.stats[p.team].offsides++;
      addCommentary(match, "offside", { player: p.name, team: match.clubs[p.team].name });
      SoundSynth.whistle(1);
      setBanner(match, "🚩 OFFSIDE", p.name + " went too early", 1.6);
      awardRestart(match, "freekick", 1 - p.team, p.x, p.y);
      return;
    }
  }
  // Goalkeeper save check on shots.
  if (b.shotBy && speed > 9) {
    const defTeam = 1 - b.shotBy.team;
    const keeper = match.players.find((p) => p.team === defTeam && p.idx === 0);
    if (keeper && dist2d(b.x, b.y, keeper.x, keeper.y) < 2.5 && b.z < 2.6) {
      const keeperSkill = (keeper.rating / 100) * (defTeam === 1 ? match.difficulty.keeper : 1);
      const saveChance = clampNum(keeperSkill - (b.comet ? 0.34 : 0.08) - speed * 0.004, 0.08, 0.92);
      keeper.diveTimer = 0.7;
      keeper.facing = angleTo(keeper.x, keeper.y, b.x, b.y);
      if (match.rng() < saveChance) {
        match.stats[defTeam].saves++;
        match.stats[b.shotBy.team].onTarget++;
        addCommentary(match, "save", { keeper: keeper.name, team: match.clubs[defTeam].name });
        SoundSynth.saveThump();
        match.highlights.push({ minute: Math.floor(match.clockMin), kind: "Save", text: keeper.name + " denies " + b.shotBy.name, trail: b.trail.slice(-70) });
        if (match.rng() < 0.45) {
          b.owner = keeper; b.vx = 0; b.vy = 0; b.shotBy = null; b.comet = false; b.lastTouch = defTeam;
          keeper.decisionTimer = 0.8;
        } else {
          const deflect = angleTo(keeper.x, keeper.y, b.x, b.y) + (match.rng() - 0.5) * 1.4;
          b.vx = Math.cos(deflect) * 13; b.vy = Math.sin(deflect) * 13;
          b.shotBy = null; b.comet = false; b.lastTouch = defTeam;
        }
        return;
      }
    }
    // Post check.
    for (const gx of [0, PITCH.w]) {
      for (const py of [PITCH.h / 2 - PITCH.goalHalf, PITCH.h / 2 + PITCH.goalHalf]) {
        if (dist2d(b.x, b.y, gx, py) < 0.55 && b.z < 2.44) {
          b.vx = -b.vx * 0.55; b.vy = -b.vy * 0.55 + (match.rng() - 0.5) * 6;
          addCommentary(match, "nearMiss", { team: match.clubs[defTeam].name });
          SoundSynth.postClang();
          match.crowdHeat = Math.min(1, match.crowdHeat + 0.35);
          return;
        }
      }
    }
  }
  if (handleBallOutOfPlay(match)) return;
  // Interception / reception.
  if (speed < 34) {
    for (const p of match.players) {
      if (p.sentOff) continue;
      const reach = p.idx === 0 ? 1.9 : 1.65;
      if (dist2d(b.x, b.y, p.x, p.y) < reach && b.z < 1.6) {
        const isTarget = b.passTarget === p;
        const isMate = b.passTarget && b.passTarget.team === p.team;
        if (b.shotBy && p.team === b.shotBy.team) continue;
        if (!isTarget && !isMate && speed > 17 && match.rng() < 0.55) continue;
        const passerTeam = b.lastTouch;
        b.owner = p; b.vx = 0; b.vy = 0; b.z = 0;
        const wasShot = !!b.shotBy;
        b.passTarget = null; b.shotBy = null; b.comet = false;
        if (!wasShot && passerTeam === p.team) {
          match.stats[p.team].passOk++;
          match.chain[p.team]++;
          match.bestChain[p.team] = Math.max(match.bestChain[p.team], match.chain[p.team]);
          chargeEmberMeter(match, p.team, 7 + match.chain[p.team] * 1.6);
          if (match.chain[p.team] === 5) addCommentary(match, "chain", { team: match.clubs[p.team].name });
          else if (match.rng() < 0.16) addCommentary(match, "pass", { player: p.name, team: match.clubs[p.team].name });
        } else if (!wasShot) {
          match.chain[passerTeam] = 0;
          chargeEmberMeter(match, p.team, 3);
        }
        b.lastTouch = p.team;
        if (p.team === 0) match.controlled = p.idx;
        p.decisionTimer = 0.45;
        return;
      }
    }
  }
  if (speed < 1.1 && match.phase === "play") {
    const p = nearestPlayer(match, b.x, b.y, 0) && nearestPlayer(match, b.x, b.y, 1)
      ? (dist2d(b.x, b.y, nearestPlayer(match, b.x, b.y, 0).x, nearestPlayer(match, b.x, b.y, 0).y) <
         dist2d(b.x, b.y, nearestPlayer(match, b.x, b.y, 1).x, nearestPlayer(match, b.x, b.y, 1).y)
         ? nearestPlayer(match, b.x, b.y, 0) : nearestPlayer(match, b.x, b.y, 1))
      : null;
    if (p) { b.owner = p; b.lastTouch = p.team; if (p.team === 0) match.controlled = p.idx; }
  }
}

function endMatch(match) {
  match.phase = "fulltime";
  addCommentary(match, "fulltime", {});
  SoundSynth.whistle(3);
  SoundSynth.crowdCheer(true);
  setBanner(match, "🏁 FULL-TIME", match.clubs[0].name + " " + match.score[0] + " – " + match.score[1] + " " + match.clubs[1].name, 4);
}

function updateMatch(match, dt, input) {
  if (match.bannerTimer > 0) match.bannerTimer -= dt;
  match.crowdHeat = clampNum(match.crowdHeat - dt * 0.05, 0.32, 1);
  if (match.phase === "goal" || match.phase === "restart") {
    match.phaseTimer -= dt;
    updatePlayers(match, dt * 0.35, { moveX: 0, moveY: 0, sprint: false });
    if (match.phaseTimer <= 0) {
      if (match.phase === "goal") resetKickoff(match, match.restartTeam);
      else match.phase = "play";
    }
    return;
  }
  if (match.phase !== "play") return;
  match.elapsed += dt;
  const minutesPerSecond = 90 / match.lengthSeconds;
  match.clockMin = Math.min(90, match.elapsed * minutesPerSecond);
  if (match.half === 1 && match.clockMin >= 45) {
    match.half = 2;
    match.phase = "halftime";
    addCommentary(match, "halftime", {});
    SoundSynth.whistle(2);
    setBanner(match, "⏸ HALF-TIME", match.clubs[0].short + " " + match.score[0] + " – " + match.score[1] + " " + match.clubs[1].short + "  •  teams swap ends", 3.5);
    for (const p of match.players) p.stamina = clampNum(p.stamina + 22, 0, 100);
    return;
  }
  if (match.clockMin >= 90) { endMatch(match); return; }
  updatePlayers(match, dt, input);
  updateBall(match, dt);
  match.snapshotTimer -= dt;
  if (match.snapshotTimer <= 0) {
    match.snapshotTimer = 0.12;
    match.snapshots.push({
      ball: { x: match.ball.x, y: match.ball.y, z: match.ball.z },
      players: match.players.map((p) => ({ x: p.x, y: p.y, team: p.team, idx: p.idx })),
      minute: Math.floor(match.clockMin),
    });
    if (match.snapshots.length > 110) match.snapshots.shift();
  }
  if (match.rng() < dt * 0.012) addCommentary(match, "stamina", { team: match.clubs[match.rng() < 0.5 ? 0 : 1].name });
}

function userPass(match, through) {
  const owner = match.ball.owner;
  if (!owner || owner.team !== 0) return false;
  const dir = attackDirOf(match, 0);
  const mates = match.players.filter((p) => p.team === 0 && p.idx !== owner.idx && p.idx !== 0 && !p.sentOff);
  mates.sort((a, b) => {
    const aFwd = dir > 0 ? a.x - owner.x : owner.x - a.x;
    const bFwd = dir > 0 ? b.x - owner.x : owner.x - b.x;
    const aScore = aFwd * (through ? 1.5 : 0.7) - Math.abs(a.y - owner.y) * 0.5;
    const bScore = bFwd * (through ? 1.5 : 0.7) - Math.abs(b.y - owner.y) * 0.5;
    return bScore - aScore;
  });
  if (mates[0]) { executePass(match, owner, mates[0], through); return true; }
  return false;
}
function userShoot(match, aimY, power) {
  const owner = match.ball.owner;
  if (!owner || owner.team !== 0) return false;
  executeShot(match, owner, aimY === undefined ? (owner.y - PITCH.h / 2) / 14 : aimY, power || 0.75);
  return true;
}
function userSwitchPlayer(match) {
  const sorted = match.players.filter((p) => p.team === 0 && p.idx !== 0 && !p.sentOff)
    .sort((a, b) => dist2d(a.x, a.y, match.ball.x, match.ball.y) - dist2d(b.x, b.y, match.ball.x, match.ball.y));
  const current = sorted.findIndex((p) => p.idx === match.controlled);
  const next = sorted[(current + 1) % Math.min(4, sorted.length)];
  if (next) match.controlled = next.idx;
}
function userTackle(match) {
  const p = match.players.find((q) => q.team === 0 && q.idx === match.controlled);
  if (p) return attemptTackle(match, p);
  return false;
}
function possessionPercent(match) {
  const total = match.stats[0].possession + match.stats[1].possession;
  if (total <= 0) return [50, 50];
  const home = Math.round((match.stats[0].possession / total) * 100);
  return [home, 100 - home];
}
function passAccuracy(match, team) {
  const s = match.stats[team];
  return s.passes === 0 ? 100 : Math.round((s.passOk / s.passes) * 100);
}

// ---- Penalty shootout ----
function createPenaltyShootout(homeClub, awayClub, seed) {
  return {
    clubs: [homeClub, awayClub], rng: makeSeededRng(seed || 11),
    round: 1, turn: 0, score: [0, 0], taken: [0, 0], history: [[], []],
    phase: "aim", aimX: 0, aimY: 0.4, power: 0, keeperDive: 0, result: "", timer: 0, winner: null,
    shooterName: homeClub.players[9][0], keeperName: awayClub.players[0][0],
  };
}
function penaltyShoot(pen, aimX, aimY, power) {
  const team = pen.turn;
  const keeperGuess = [-0.85, -0.4, 0, 0.4, 0.85][Math.floor(pen.rng() * 5)];
  pen.keeperDive = keeperGuess;
  pen.aimX = aimX; pen.aimY = aimY; pen.power = power;
  const offTarget = Math.abs(aimX) > 1 || aimY > 1 || (power > 0.92 && pen.rng() < 0.4);
  const saved = !offTarget && Math.abs(aimX - keeperGuess) < 0.34 && aimY < 0.75 && pen.rng() < 0.8;
  const goal = !offTarget && !saved;
  pen.taken[team]++;
  if (goal) pen.score[team]++;
  pen.history[team].push(goal ? "⚽" : offTarget ? "✖" : "🧤");
  pen.result = goal ? "GOAL!" : offTarget ? "OFF TARGET!" : "SAVED!";
  pen.phase = "result";
  pen.timer = 1.7;
  if (goal) SoundSynth.crowdCheer(true); else SoundSynth.crowdGroan();
  SoundSynth.kick();
  return goal;
}
function penaltyAdvance(pen) {
  const remaining0 = 5 - pen.taken[0], remaining1 = 5 - pen.taken[1];
  if (pen.taken[0] >= 5 && pen.taken[1] >= 5) {
    if (pen.score[0] !== pen.score[1] && pen.taken[0] === pen.taken[1]) { pen.winner = pen.score[0] > pen.score[1] ? 0 : 1; pen.phase = "done"; return; }
  } else {
    if (pen.score[0] > pen.score[1] + remaining1) { pen.winner = 0; pen.phase = "done"; return; }
    if (pen.score[1] > pen.score[0] + remaining0) { pen.winner = 1; pen.phase = "done"; return; }
  }
  pen.turn = 1 - pen.turn;
  if (pen.turn === 0) pen.round++;
  pen.phase = "aim";
  pen.result = "";
  const shooters = [9, 10, 8, 7, 6, 5, 4, 3, 2, 1];
  const idx = shooters[(pen.taken[pen.turn]) % shooters.length];
  pen.shooterName = pen.clubs[pen.turn].players[idx][0];
  pen.keeperName = pen.clubs[1 - pen.turn].players[0][0];
}

// ---- Cup and season structures ----
function createCupBracket(userClub) {
  const order = CLUBS.map((c, i) => i).filter((i) => i !== userClub);
  const seeded = [userClub, ...order];
  const rounds = [];
  const names = ["Round of 16", "Quarter-Finals", "Semi-Finals", "Comet Cup Final"];
  let teams = seeded.slice();
  for (let r = 0; r < 4; r++) {
    const ties = [];
    for (let i = 0; i < teams.length / 2; i++) {
      ties.push({ home: teams[i * 2], away: teams[i * 2 + 1], homeScore: null, awayScore: null, winner: null });
    }
    rounds.push({ name: names[r], ties: ties });
    teams = teams.slice(0, teams.length / 2);
  }
  return { rounds: rounds, currentRound: 0, champion: null };
}
function simulateAiResult(rng, homeIdx, awayIdx) {
  const diff = (CLUBS[homeIdx].rating - CLUBS[awayIdx].rating) * 0.09;
  const homeGoals = Math.max(0, Math.round(rng() * 2.6 + diff + 0.25));
  const awayGoals = Math.max(0, Math.round(rng() * 2.6 - diff));
  return [homeGoals, awayGoals];
}
function createSeasonFixtures() {
  // Circle-method round robin: 16 clubs, 15 rounds, 8 matches per round = 120 matches.
  const teams = CLUBS.map((c, i) => i);
  const rounds = [];
  let ring = teams.slice();
  for (let r = 0; r < 15; r++) {
    const matches = [];
    for (let i = 0; i < 8; i++) {
      const home = r % 2 === 0 ? ring[i] : ring[15 - i];
      const away = r % 2 === 0 ? ring[15 - i] : ring[i];
      matches.push({ home: home, away: away, homeScore: null, awayScore: null });
    }
    rounds.push({ name: "Round " + (r + 1), matches: matches });
    ring = [ring[0], ring[15], ...ring.slice(1, 15)];
  }
  return rounds;
}
function computeLeagueTable(fixtures) {
  const table = CLUBS.map((c, i) => ({ club: i, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 }));
  for (const round of fixtures) {
    for (const m of round.matches) {
      if (m.homeScore === null) continue;
      const h = table[m.home], a = table[m.away];
      h.played++; a.played++;
      h.gf += m.homeScore; h.ga += m.awayScore;
      a.gf += m.awayScore; a.ga += m.homeScore;
      if (m.homeScore > m.awayScore) { h.won++; a.lost++; h.points += 3; }
      else if (m.homeScore < m.awayScore) { a.won++; h.lost++; a.points += 3; }
      else { h.drawn++; a.drawn++; h.points++; a.points++; }
    }
  }
  table.sort((x, y) => y.points - x.points || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
  return table;
}

// ---- Player match ratings and momentum (full-time report) ----
function playerMatchRatings(match) {
  const ratings = [];
  for (const p of match.players) {
    if (p.sentOff && p.goals === 0) {
      ratings.push({ name: p.name, team: p.team, role: p.role, rating: 4.5, note: "sent off" });
      continue;
    }
    let score = 6.0 + (p.rating - 84) * 0.04;
    score += p.goals * 1.15;
    if (p.idx === 0) score += match.stats[p.team].saves * 0.16;
    if (match.score[1 - p.team] === 0 && p.idx <= 4) score += 0.55;
    score += (p.stamina / 100) * 0.35;
    score -= p.card * 0.45;
    if (match.ball.owner === p) score += 0.2;
    const note = p.goals >= 3 ? "hat-trick hero"
      : p.goals === 2 ? "brace"
      : p.goals === 1 ? "on the scoresheet"
      : p.idx === 0 && match.stats[p.team].saves >= 4 ? "wall in goal"
      : p.card > 0 ? "booked"
      : "solid shift";
    ratings.push({
      name: p.name, team: p.team, role: p.role,
      rating: Math.round(clampNum(score, 4.0, 10.0) * 10) / 10, note: note,
    });
  }
  ratings.sort((a, b) => b.rating - a.rating);
  return ratings;
}
function manOfTheMatch(match) {
  const ratings = playerMatchRatings(match);
  return ratings.length ? ratings[0] : null;
}
function momentumPercent(match) {
  const homeThreat = match.stats[0].shots * 2 + match.stats[0].onTarget * 3 + match.meter[0] * 0.08 + match.score[0] * 6;
  const awayThreat = match.stats[1].shots * 2 + match.stats[1].onTarget * 3 + match.meter[1] * 0.08 + match.score[1] * 6;
  const total = Math.max(1, homeThreat + awayThreat);
  return Math.round((homeThreat / total) * 100);
}

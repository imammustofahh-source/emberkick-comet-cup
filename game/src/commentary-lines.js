// Live commentary feed: template pools picked by match events, seeded for screenshot determinism.
"use strict";
const COMMENTARY = {
  kickoff: [
    "We are under way at {stadium} — the crowd is already bouncing!",
    "Kick-off! {home} in {homeKit} against {away} tonight.",
    "The referee checks the watch, and the Comet Cup night begins!",
    "A wall of noise greets the teams at {stadium}.",
  ],
  pass: [
    "{player} keeps it ticking, the Ember Meter glows brighter.",
    "Neat triangles from {team} — the meter is charging.",
    "{player} slides it wide, the crowd hums with approval.",
    "Patient build-up. Every pass feeds the flame.",
    "{team} stroke it around like a training rondo.",
  ],
  chain: [
    "Five passes in a row! The Ember Meter is roaring!",
    "What a chain — {team} are painting patterns on the pitch!",
    "The meter is nearly full, the next shot could be a Comet!",
    "One-touch, two-touch — {team} are in total control.",
  ],
  cometReady: [
    "EMBER METER FULL! The next shot becomes a COMET SHOT!",
    "The ball is glowing — a Comet Shot is loaded!",
    "Listen to this crowd — they can smell the comet coming!",
  ],
  shot: [
    "{player} lets fly!",
    "{player} shapes to shoot...",
    "Hit first time by {player}!",
    "{player} winds up the big right boot!",
  ],
  cometShot: [
    "COMET SHOT! {player} unleashes a ball of fire!",
    "The comet screams through the night sky!",
    "Flames trail behind it — what a strike from {player}!",
  ],
  goal: [
    "GOOOAL! {player} scores for {team}! The {stadium} erupts!",
    "IT'S IN! {player} buries it and the crowd goes wild!",
    "GOAL! {team} strike, and the flares light up the stand!",
    "{player} wheels away — {team} have their goal!",
  ],
  cometGoal: [
    "COMET GOAL! A flaming finish from {player}! Unstoppable!",
    "The comet crashes into the net! {team} are in dreamland!",
    "That is why they call it EMBERKICK — {player} scorches the net!",
  ],
  save: [
    "What a save! The keeper throws a glove at it!",
    "Denied! {keeper} reads it all the way.",
    "Strong wrists from {keeper} — tipped away!",
    "The keeper flies across goal and somehow keeps it out!",
  ],
  miss: [
    "Wide! {player} holds his head in his hands.",
    "Over the bar — the crowd groans as one.",
    "Dragged past the post. So close for {team}.",
  ],
  tackle: [
    "Crunching tackle from {player} — ball won cleanly!",
    "{player} steps in and nicks it away.",
    "The press pays off! {team} swarm and steal it.",
  ],
  foul: [
    "Foul! The referee reaches for a card...",
    "Late challenge from {player} — free kick given.",
    "The whistle goes. {player} protests, but it's a foul.",
  ],
  card: [
    "Yellow card for {player} — one more and he's off.",
    "Into the book goes {player}.",
    "The referee shows {player} a yellow card.",
  ],
  offside: [
    "Flag up — offside! {player} went a fraction early.",
    "Offside! The assistant's flag cuts the attack short.",
  ],
  corner: [
    "Corner to {team} — the big men lumber forward.",
    "Deflected behind. Corner ball, and the crowd rises.",
  ],
  throwin: [
    "Throw-in to {team} on the far side.",
    "Out of play — {team} to restart with a throw.",
  ],
  goalkick: [
    "Goal kick. The keeper takes his time over it.",
    "Behind for a goal kick — pressure relieved.",
  ],
  halftime: [
    "Half-time at {stadium}: {home} {homeScore}–{awayScore} {away}.",
    "The whistle ends a breathless first half.",
  ],
  fulltime: [
    "FULL-TIME! {home} {homeScore}–{awayScore} {away} at {stadium}.",
    "It's all over — what a night of Emberkick football!",
  ],
  sub: [
    "Substitution for {team}: {player} comes on with fresh legs.",
    "{team} turn to the bench — {player} enters the fray.",
  ],
  weather: [
    "The {weather} is making every touch an adventure tonight.",
    "Conditions update: {weather} over {stadium}.",
    "Players are slipping and sliding in this {weather}.",
  ],
  stamina: [
    "Legs are heavy now — {team} need fresh energy.",
    "The press is fading as stamina drains away.",
  ],
  penalty: [
    "PENALTY! The referee points to the spot!",
    "Spot kick! Nerves of steel required now.",
  ],
  penaltyGoal: [
    "Buried from the spot! No chance for the keeper!",
    "Penalty converted — ice in the veins!",
  ],
  penaltySave: [
    "SAVED! The keeper guesses right and the crowd explodes!",
    "Penalty kept out! What a moment for {keeper}!",
  ],
  goldenGoal: [
    "GOLDEN GOAL! {player} wins it in an instant!",
    "First goal takes all — {team} are champions of the night!",
  ],
  nearMiss: [
    "Off the post! The woodwork saves {team}!",
    "Inches wide — the keeper was beaten all ends up!",
  ],
};
function fillCommentary(template, vars) {
  let out = template;
  for (const key of Object.keys(vars)) out = out.split("{" + key + "}").join(String(vars[key]));
  return out;
}
function pickCommentary(rng, kind, vars) {
  const pool = COMMENTARY[kind] || COMMENTARY.pass;
  const line = pool[Math.floor(rng() * pool.length) % pool.length];
  return fillCommentary(line, vars);
}
function commentaryPoolSize() {
  return Object.values(COMMENTARY).reduce((s, pool) => s + pool.length, 0);
}

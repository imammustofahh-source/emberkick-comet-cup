// 60 tracked challenges/medals and 12 training drills. Progress is checked live from match stats.
"use strict";
const CHALLENGE_DEFS = [];
function addChallengeTier(metric, label, tiers, icon) {
  tiers.forEach((target, i) => {
    CHALLENGE_DEFS.push({
      id: metric + "-" + (i + 1),
      metric: metric,
      icon: icon,
      name: label + " " + ["I", "II", "III", "IV", "V"][i],
      target: target,
      desc: "Reach " + target + " " + label.toLowerCase(),
    });
  });
}
addChallengeTier("goals", "Goals Scored", [1, 3, 6, 10, 16], "⚽");
addChallengeTier("cometGoals", "Comet Shot Goals", [1, 2, 4, 7, 11], "☄");
addChallengeTier("passes", "Completed Passes", [10, 30, 60, 110, 180], "↗");
addChallengeTier("chains", "Pass Chains of 5+", [1, 3, 6, 10, 15], "⛓");
addChallengeTier("shots", "Shots Taken", [5, 12, 22, 36, 55], "🎯");
addChallengeTier("tackles", "Clean Tackles", [3, 8, 15, 25, 40], "🛡");
addChallengeTier("saves", "Keeper Saves", [2, 5, 10, 16, 24], "🧤");
addChallengeTier("wins", "Matches Won", [1, 2, 4, 7, 11], "🏆");
addChallengeTier("cleanSheets", "Clean Sheets", [1, 2, 3, 5, 8], "🧱");
addChallengeTier("hatTricks", "Hat-Tricks", [1, 2, 3, 4, 5], "🎩");
addChallengeTier("penaltiesScored", "Penalties Scored", [1, 3, 6, 10, 15], "🥅");
addChallengeTier("drillsDone", "Drills Completed", [1, 3, 6, 9, 12], "📋");
// 12 categories x 5 tiers = 60 challenges.
function challengeProgress(profile) {
  return CHALLENGE_DEFS.map((c) => ({
    def: c,
    value: Math.min(profile[c.metric] || 0, c.target),
    done: (profile[c.metric] || 0) >= c.target,
  }));
}
function medalsEarned(profile) {
  return challengeProgress(profile).filter((c) => c.done).length;
}

const DRILLS = [
  { id: "rondo", name: "Ember Rondo", icon: "🔁", target: 20, unit: "passes", desc: "Keep the ball moving in the circle; every pass charges the meter" },
  { id: "through", name: "Through-Ball Gates", icon: "🚪", target: 10, unit: "gates", desc: "Thread passes through the glowing gates" },
  { id: "finish", name: "Comet Finishing", icon: "☄", target: 8, unit: "goals", desc: "Charge the meter, then unleash flaming finishes" },
  { id: "cross", name: "Lantern Crosses", icon: "↪", target: 10, unit: "crosses", desc: "Whip crosses to the far-post runner" },
  { id: "press", name: "Pressing Trap", icon: "🕸", target: 12, unit: "regains", desc: "Hunt in packs and win the ball in 6 seconds" },
  { id: "keeper", name: "Keeper Reflexes", icon: "🧤", target: 15, unit: "saves", desc: "Face rapid-fire shots from every angle" },
  { id: "sprint", name: "Dune Sprints", icon: "💨", target: 10, unit: "sprints", desc: "Full-pitch sprints without losing the ball" },
  { id: "headers", name: "Archfield Headers", icon: "🗣", target: 8, unit: "headers", desc: "Attack the cross at its highest point" },
  { id: "freekick", name: "Free-Kick Wall", icon: "🧱", target: 6, unit: "goals", desc: "Bend it over the wall into the top corner" },
  { id: "penalty", name: "Spot-Kick Nerves", icon: "🎯", target: 10, unit: "penalties", desc: "Pick a corner, beat the keeper, repeat" },
  { id: "switch", name: "Longbow Switches", icon: "🏹", target: 12, unit: "switches", desc: "Switch play flank to flank in one pass" },
  { id: "counter", name: "Meteor Counter", icon: "🌠", target: 6, unit: "counters", desc: "Win it deep, score within 10 seconds" },
];
function drillById(id) { return DRILLS.find((d) => d.id === id) || DRILLS[0]; }

const PROFILE_DEFAULTS = {
  goals: 0, cometGoals: 0, passes: 0, chains: 0, shots: 0, tackles: 0,
  saves: 0, wins: 0, cleanSheets: 0, hatTricks: 0, penaltiesScored: 0, drillsDone: 0,
};
function loadProfile() {
  try {
    const raw = localStorage.getItem("emberkick-profile");
    if (raw) return Object.assign({}, PROFILE_DEFAULTS, JSON.parse(raw));
  } catch (e) { /* storage unavailable: play with a fresh profile */ }
  return Object.assign({}, PROFILE_DEFAULTS);
}
function saveProfile(profile) {
  try { localStorage.setItem("emberkick-profile", JSON.stringify(profile)); } catch (e) { /* ignore */ }
}

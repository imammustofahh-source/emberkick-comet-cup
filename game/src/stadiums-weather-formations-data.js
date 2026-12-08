// 12 original stadiums x 3 kickoff conditions each = 36 match settings.
"use strict";
const WEATHERS = [
  { id: "clear-night", name: "Clear Night", icon: "★", ballSpeed: 1.0, grip: 1.0, stamina: 1.0, crowd: 1.0, sky: ["#0b1026", "#1b2a4a"], tint: "rgba(120,160,255,0.05)" },
  { id: "golden-dusk", name: "Golden Dusk", icon: "◐", ballSpeed: 1.02, grip: 1.0, stamina: 0.98, crowd: 1.05, sky: ["#2b1055", "#ff7e47"], tint: "rgba(255,150,60,0.10)" },
  { id: "rain", name: "Rain", icon: "☂", ballSpeed: 1.12, grip: 0.82, stamina: 0.94, crowd: 0.9, sky: ["#16202e", "#33475e"], tint: "rgba(90,140,200,0.14)" },
  { id: "storm", name: "Storm", icon: "⚡", ballSpeed: 1.18, grip: 0.72, stamina: 0.9, crowd: 0.8, sky: ["#0a0f1e", "#25304d"], tint: "rgba(70,90,180,0.18)" },
  { id: "snow", name: "Snowfall", icon: "❄", ballSpeed: 0.88, grip: 0.86, stamina: 0.92, crowd: 0.92, sky: ["#1a2438", "#5b7ba8"], tint: "rgba(220,235,255,0.16)" },
  { id: "ember-ash", name: "Ember Ash", icon: "♨", ballSpeed: 1.05, grip: 0.95, stamina: 0.88, crowd: 1.15, sky: ["#1e0a12", "#5c1a1a"], tint: "rgba(255,90,40,0.14)" },
  { id: "fog", name: "Harbor Fog", icon: "≋", ballSpeed: 0.97, grip: 0.94, stamina: 1.0, crowd: 0.85, sky: ["#141c26", "#42566b"], tint: "rgba(200,215,230,0.20)" },
  { id: "heatwave", name: "Heatwave", icon: "☀", ballSpeed: 1.0, grip: 1.02, stamina: 0.82, crowd: 0.95, sky: ["#30133d", "#c94f2e"], tint: "rgba(255,180,80,0.12)" },
];
const STADIUMS = [
  { name: "Emberfall Cauldron", city: "Emberfall", capacity: 61240, pitch: ["#1e7a3c", "#176332"], roof: "#ff5a2a", conditions: ["clear-night", "ember-ash", "golden-dusk"], feature: "Volcano rim floodlights" },
  { name: "Lantern Harbor Bowl", city: "Lantern Harbor", capacity: 44800, pitch: ["#1b7a4a", "#14603a"], roof: "#22c1ee", conditions: ["fog", "rain", "clear-night"], feature: "Harbor lantern ring" },
  { name: "Verdant Crown Garden", city: "Verdant", capacity: 52300, pitch: ["#22884a", "#1a6b3a"], roof: "#1faa59", conditions: ["golden-dusk", "clear-night", "rain"], feature: "Living ivy stands" },
  { name: "Ironpeak Forge Arena", city: "Ironpeak", capacity: 39750, pitch: ["#1d7040", "#155a33"], roof: "#8d99ae", conditions: ["snow", "storm", "clear-night"], feature: "Mountain forge chimneys" },
  { name: "Solaris Dune Dome", city: "Solaris", capacity: 47100, pitch: ["#2a8a44", "#1f6e36"], roof: "#ffb703", conditions: ["heatwave", "golden-dusk", "clear-night"], feature: "Retractable sun sail" },
  { name: "Frosthaven Icefield", city: "Frosthaven", capacity: 33400, pitch: ["#1f7a52", "#17603f"], roof: "#a8dadc", conditions: ["snow", "clear-night", "fog"], feature: "Aurora glass roof" },
  { name: "Comet City Meteor Park", city: "Comet City", capacity: 58900, pitch: ["#1e7a3c", "#166030"], roof: "#d90429", conditions: ["clear-night", "ember-ash", "storm"], feature: "Meteor shower scoreboard" },
  { name: "Nocturne Owl Hollow", city: "Nocturne", capacity: 41200, pitch: ["#1a6e3e", "#13572f"], roof: "#3a0ca3", conditions: ["clear-night", "fog", "rain"], feature: "Moonlit owl towers" },
  { name: "Archfield Longbow Ground", city: "Archfield", capacity: 36600, pitch: ["#238245", "#1a6636"], roof: "#f4a261", conditions: ["golden-dusk", "clear-night", "heatwave"], feature: "Golden arch stands" },
  { name: "Stormbreak Thunderdome", city: "Stormbreak", capacity: 55400, pitch: ["#1b7048", "#145a39"], roof: "#4361ee", conditions: ["storm", "rain", "clear-night"], feature: "Lightning conductor spires" },
  { name: "Copper Canyon Echo Bowl", city: "Copper Canyon", capacity: 29800, pitch: ["#2a8440", "#206832"], roof: "#bc6c25", conditions: ["heatwave", "golden-dusk", "ember-ash"], feature: "Canyon echo walls" },
  { name: "Aurora Bay Skyfield", city: "Aurora Bay", capacity: 42900, pitch: ["#1e7a4e", "#16603d"], roof: "#06d6a0", conditions: ["clear-night", "snow", "fog"], feature: "Northern lights canopy" },
];
function weatherById(id) { return WEATHERS.find((w) => w.id === id) || WEATHERS[0]; }
function matchSettingsCount() { return STADIUMS.reduce((s, st) => s + st.conditions.length, 0); }

// 10 formations. Coordinates are [x,y] in pitch space: x 0..1 own goal to attack, y 0..1 top to bottom.
const FORMATIONS = [
  { id: "4-3-3", name: "Comet Trident", slots: [[0.04,0.5],[0.2,0.14],[0.16,0.38],[0.16,0.62],[0.2,0.86],[0.36,0.5],[0.42,0.28],[0.42,0.72],[0.62,0.16],[0.66,0.5],[0.62,0.84]] },
  { id: "4-4-2", name: "Classic Forge", slots: [[0.04,0.5],[0.2,0.14],[0.16,0.38],[0.16,0.62],[0.2,0.86],[0.42,0.14],[0.38,0.38],[0.38,0.62],[0.42,0.86],[0.64,0.36],[0.64,0.64]] },
  { id: "3-5-2", name: "Wingback Wave", slots: [[0.04,0.5],[0.17,0.24],[0.15,0.5],[0.17,0.76],[0.4,0.1],[0.36,0.34],[0.34,0.5],[0.36,0.66],[0.4,0.9],[0.64,0.36],[0.64,0.64]] },
  { id: "4-2-3-1", name: "Lantern Pyramid", slots: [[0.04,0.5],[0.2,0.14],[0.16,0.38],[0.16,0.62],[0.2,0.86],[0.34,0.36],[0.34,0.64],[0.52,0.16],[0.5,0.5],[0.52,0.84],[0.66,0.5]] },
  { id: "5-3-2", name: "Glacier Wall", slots: [[0.04,0.5],[0.22,0.1],[0.16,0.3],[0.14,0.5],[0.16,0.7],[0.22,0.9],[0.4,0.3],[0.38,0.5],[0.4,0.7],[0.62,0.36],[0.62,0.64]] },
  { id: "3-4-3", name: "Phoenix Fan", slots: [[0.04,0.5],[0.17,0.24],[0.15,0.5],[0.17,0.76],[0.4,0.12],[0.36,0.38],[0.36,0.62],[0.4,0.88],[0.62,0.16],[0.66,0.5],[0.62,0.84]] },
  { id: "4-1-4-1", name: "Anchor & Arrows", slots: [[0.04,0.5],[0.2,0.14],[0.16,0.38],[0.16,0.62],[0.2,0.86],[0.32,0.5],[0.5,0.14],[0.46,0.38],[0.46,0.62],[0.5,0.86],[0.66,0.5]] },
  { id: "4-3-1-2", name: "Diamond Forge", slots: [[0.04,0.5],[0.2,0.14],[0.16,0.38],[0.16,0.62],[0.2,0.86],[0.36,0.24],[0.34,0.5],[0.36,0.76],[0.52,0.5],[0.64,0.34],[0.64,0.66]] },
  { id: "2-3-5", name: "Vintage Comet", slots: [[0.04,0.5],[0.16,0.34],[0.16,0.66],[0.34,0.2],[0.32,0.5],[0.34,0.8],[0.58,0.1],[0.6,0.3],[0.66,0.5],[0.6,0.7],[0.58,0.9]] },
  { id: "5-4-1", name: "Harbor Lock", slots: [[0.04,0.5],[0.22,0.1],[0.16,0.3],[0.14,0.5],[0.16,0.7],[0.22,0.9],[0.42,0.14],[0.38,0.38],[0.38,0.62],[0.42,0.86],[0.64,0.5]] },
];
function formationById(id) { return FORMATIONS.find((f) => f.id === id) || FORMATIONS[0]; }

const MODES = [
  { id: "quick", name: "Quick Match", icon: "⚽", desc: "One match, any two clubs, any stadium", rounds: 1 },
  { id: "cup", name: "Comet Cup", icon: "🏆", desc: "16-club knockout: R16, QF, SF, Final", rounds: 4 },
  { id: "season", name: "15-Round Season", icon: "📅", desc: "16 clubs, 15 rounds, full league table", rounds: 15 },
  { id: "penalties", name: "Penalty Shootout", icon: "🎯", desc: "Best of five from the spot, then sudden death", rounds: 5 },
  { id: "training", name: "Training Drills", icon: "🥅", desc: "12 drills: passing, finishing, pressing, keeping", rounds: 12 },
  { id: "golden", name: "Golden Goal", icon: "✨", desc: "First goal wins — every pass still charges the meter", rounds: 1 },
];
const DIFFICULTIES = [
  { id: "amateur", name: "Amateur", aiSpeed: 0.82, aiPress: 0.55, aiShot: 0.7, keeper: 0.72 },
  { id: "pro", name: "Professional", aiSpeed: 0.95, aiPress: 0.8, aiShot: 0.88, keeper: 0.86 },
  { id: "legend", name: "Legend", aiSpeed: 1.06, aiPress: 1.0, aiShot: 1.0, keeper: 0.96 },
  { id: "comet", name: "Comet Class", aiSpeed: 1.16, aiPress: 1.2, aiShot: 1.12, keeper: 1.05 },
];
const TACTIC_PRESETS = [
  { id: "balanced", name: "Balanced", press: 0.5, width: 1.0, line: 0.0, tempo: 1.0 },
  { id: "gegenpress", name: "Comet Press", press: 1.0, width: 0.85, line: 0.08, tempo: 1.15 },
  { id: "possession", name: "Tide Possession", press: 0.35, width: 1.15, line: 0.02, tempo: 0.85 },
  { id: "counter", name: "Meteor Counter", press: 0.45, width: 0.8, line: -0.07, tempo: 1.25 },
  { id: "parkbus", name: "Harbor Lock", press: 0.2, width: 0.7, line: -0.12, tempo: 0.75 },
  { id: "allout", name: "All-Out Ember", press: 0.9, width: 1.2, line: 0.12, tempo: 1.2 },
];
const MATCH_LENGTHS = [
  { id: "sprint", name: "Sprint 2 min", seconds: 120 },
  { id: "classic", name: "Classic 4 min", seconds: 240 },
  { id: "epic", name: "Epic 6 min", seconds: 360 },
];

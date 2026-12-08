// EMBERKICK: Comet Cup — 16 original clubs, 16 named players each (256 total).
// Every pass charges the Ember Meter; a full meter turns the next shot into a flaming Comet Shot.
"use strict";
const CLUBS = [
  { name: "Emberfall United", short: "EMB", city: "Emberfall", kit: "#ff5a2a", kit2: "#ffd23f", rating: 88, style: "Comet Press", stadium: 0, motto: "Strike while the sky burns", players: [
    ["Kael Thorn", "GK", 86], ["Rune Aldis", "LB", 84], ["Miro Vane", "CB", 87], ["Dario Flint", "CB", 85], ["Sef Arlo", "RB", 84],
    ["Nils Corven", "DM", 86], ["Tomas Rey", "CM", 88], ["Ilya Brandt", "CM", 87], ["Owen Lark", "LW", 89], ["Finn Harrow", "ST", 90], ["Jude Marrow", "RW", 88],
    ["Pavel Ost", "GK", 79], ["Hugo Senn", "DF", 80], ["Leo Brisk", "MF", 82], ["Aris Vale", "FW", 83], ["Cato Wynn", "MF", 81] ] },
  { name: "Harbor Lanterns", short: "HAR", city: "Lantern Harbor", kit: "#22c1ee", kit2: "#ffffff", rating: 84, style: "Tide Passing", stadium: 1, motto: "Light the way home", players: [
    ["Bram Solace", "GK", 83], ["Eli Mariner", "LB", 82], ["Jonas Reef", "CB", 84], ["Piotr Gale", "CB", 83], ["Sam Whitlock", "RB", 81],
    ["Ren Okafor", "DM", 84], ["Milo Strand", "CM", 85], ["Theo Beacon", "CM", 84], ["Kian Shore", "LW", 86], ["Rafe Delmar", "ST", 87], ["Noah Quill", "RW", 85],
    ["Ivo Pallas", "GK", 77], ["Gus Ferran", "DF", 79], ["Alfie Rook", "MF", 80], ["Dane Mercer", "FW", 81], ["Silas Vow", "MF", 79] ] },
  { name: "Verdant Crown", short: "VER", city: "Verdant", kit: "#1faa59", kit2: "#f5e663", rating: 86, style: "Garden Control", stadium: 2, motto: "Grow, then conquer", players: [
    ["Alder Moss", "GK", 84], ["Felix Fern", "LB", 83], ["Hector Vale", "CB", 86], ["Basil Thorn", "CB", 84], ["Rowan Ash", "RB", 83],
    ["Cedric Lune", "DM", 85], ["Marco Briar", "CM", 87], ["Emil Sorrel", "CM", 85], ["Lucian Hart", "LW", 87], ["Orin Meadow", "ST", 88], ["Soren Blythe", "RW", 86],
    ["Nico Petal", "GK", 78], ["Otto Grove", "DF", 80], ["Remy Fennel", "MF", 81], ["Hale Juniper", "FW", 82], ["Iris Corin", "MF", 80] ] },
  { name: "Ironpeak Rovers", short: "IRN", city: "Ironpeak", kit: "#8d99ae", kit2: "#1b263b", rating: 83, style: "Forge Wall", stadium: 3, motto: "Bent, never broken", players: [
    ["Garrick Stone", "GK", 85], ["Bruno Kett", "LB", 81], ["Viktor Hammer", "CB", 86], ["Oskar Anvil", "CB", 85], ["Dmitri Forge", "RB", 80],
    ["Yuri Slate", "DM", 84], ["Karl Brenner", "CM", 83], ["Anton Richter", "CM", 82], ["Stefan Wolf", "LW", 84], ["Max Eisen", "ST", 85], ["Lukas Brandt", "RW", 83],
    ["Emil Rauch", "GK", 76], ["Jonas Stahl", "DF", 79], ["Fritz Adler", "MF", 78], ["Rudi Kranz", "FW", 80], ["Heinrich Voss", "MF", 78] ] },
  { name: "Solaris Nomads", short: "SOL", city: "Solaris", kit: "#ffb703", kit2: "#7b2cbf", rating: 85, style: "Dune Sprint", stadium: 4, motto: "Chase every horizon", players: [
    ["Zaid Amari", "GK", 82], ["Yusuf Karim", "LB", 83], ["Omar Haddad", "CB", 84], ["Tariq Aziz", "CB", 83], ["Bilal Nasser", "RB", 84],
    ["Hamza Idris", "DM", 85], ["Karim Saleh", "CM", 86], ["Adam Farouk", "CM", 84], ["Rayan Mansour", "LW", 88], ["Sami Qureshi", "ST", 87], ["Nabil Rahal", "RW", 86],
    ["Fares Nour", "GK", 77], ["Jamal Eddin", "DF", 79], ["Walid Sari", "MF", 81], ["Hassan Rami", "FW", 82], ["Adil Mansour", "MF", 80] ] },
  { name: "Frostbite Athletic", short: "FRO", city: "Frosthaven", kit: "#a8dadc", kit2: "#1d3557", rating: 82, style: "Glacier Block", stadium: 5, motto: "Cold hearts, warm boots", players: [
    ["Eirik Frost", "GK", 84], ["Lars Hagen", "LB", 80], ["Bjorn Skagen", "CB", 84], ["Anders Vik", "CB", 82], ["Mats Lindqvist", "RB", 80],
    ["Sven Halvorsen", "DM", 83], ["Elias Nord", "CM", 83], ["Olav Strand", "CM", 81], ["Henrik Aas", "LW", 84], ["Kasper Lund", "ST", 85], ["Tobias Berg", "RW", 83],
    ["Nils Eriksen", "GK", 76], ["Jonas Haugen", "DF", 78], ["Marius Lie", "MF", 79], ["Andreas Solberg", "FW", 80], ["Fredrik Moen", "MF", 77] ] },
  { name: "Crimson Comets", short: "CRM", city: "Comet City", kit: "#d90429", kit2: "#ffffff", rating: 87, style: "Meteor Counter", stadium: 6, motto: "Fall fast, burn bright", players: [
    ["Rocco Vela", "GK", 85], ["Dante Moretti", "LB", 84], ["Luca Ferretti", "CB", 86], ["Marco Santi", "CB", 85], ["Enzo Ricci", "RB", 84],
    ["Fabio Conti", "DM", 86], ["Alessandro Greco", "CM", 87], ["Matteo Bruno", "CM", 86], ["Simone Rizzo", "LW", 88], ["Andrea Vitale", "ST", 89], ["Giovanni Serra", "RW", 87],
    ["Paolo Marino", "GK", 78], ["Stefano Gallo", "DF", 80], ["Davide Costa", "MF", 82], ["Federico Leone", "FW", 83], ["Riccardo Fontana", "MF", 81] ] },
  { name: "Midnight Owls", short: "OWL", city: "Nocturne", kit: "#3a0ca3", kit2: "#f72585", rating: 84, style: "Silent Stalk", stadium: 7, motto: "We see in the dark", players: [
    ["Corvin Shade", "GK", 83], ["Albin Nox", "LB", 82], ["Silvan Umbra", "CB", 84], ["Orfeo Vane", "CB", 83], ["Lazlo Krell", "RB", 82],
    ["Marek Dusk", "DM", 85], ["Ivo Talon", "CM", 85], ["Renzo Vesper", "CM", 84], ["Casimir Holt", "LW", 86], ["Thaddeus Rook", "ST", 86], ["Ambrose Fen", "RW", 85],
    ["Balthazar Wren", "GK", 77], ["Gideon Marsh", "DF", 79], ["Lucian Pryce", "MF", 80], ["Ezra Hollow", "FW", 81], ["Cyrus Night", "MF", 79] ] },
  { name: "Golden Archers", short: "GLD", city: "Archfield", kit: "#f4a261", kit2: "#264653", rating: 85, style: "Longbow Switch", stadium: 8, motto: "Aim beyond the wall", players: [
    ["Robin Hale", "GK", 82], ["Will Archer", "LB", 83], ["Jack Fletcher", "CB", 84], ["Tom Bowman", "CB", 83], ["Harry Quiver", "RB", 83],
    ["George Longbow", "DM", 85], ["Edward Shaft", "CM", 86], ["Charles Nock", "CM", 84], ["Arthur Vale", "LW", 87], ["Henry Marksman", "ST", 88], ["James Fletch", "RW", 85],
    ["Peter Stringer", "GK", 77], ["Samuel Bolt", "DF", 79], ["Oliver Reed", "MF", 81], ["Benjamin Cross", "FW", 82], ["Daniel Arrow", "MF", 80] ] },
  { name: "Stormbreak FC", short: "STM", city: "Stormbreak", kit: "#4361ee", kit2: "#4cc9f0", rating: 86, style: "Tempest Press", stadium: 9, motto: "Ride the thunder", players: [
    ["Kai Tempest", "GK", 84], ["Ryu Kazama", "LB", 84], ["Daichi Mori", "CB", 85], ["Sora Tanaka", "CB", 84], ["Ren Ishikawa", "RB", 85],
    ["Yuto Nakamura", "DM", 86], ["Haru Sato", "CM", 87], ["Kaito Fujiwara", "CM", 85], ["Shohei Mori", "LW", 87], ["Takumi Hayashi", "ST", 88], ["Riku Yamamoto", "RW", 86],
    ["Akira Kobayashi", "GK", 78], ["Naoki Ito", "DF", 80], ["Shun Watanabe", "MF", 81], ["Yuki Takahashi", "FW", 82], ["Koki Suzuki", "MF", 80] ] },
  { name: "Copper Canyon", short: "COP", city: "Copper Canyon", kit: "#bc6c25", kit2: "#283618", rating: 81, style: "Canyon Trap", stadium: 10, motto: "Echoes become goals", players: [
    ["Cole Danner", "GK", 81], ["Wyatt Boone", "LB", 79], ["Travis Holt", "CB", 82], ["Dustin Reyes", "CB", 81], ["Cody Marlow", "RB", 79],
    ["Shane Porter", "DM", 82], ["Blake Sutton", "CM", 82], ["Garrett Voss", "CM", 80], ["Hunter Cole", "LW", 83], ["Austin Mercer", "ST", 84], ["Dylan Cross", "RW", 82],
    ["Ryder Nash", "GK", 75], ["Logan Pierce", "DF", 77], ["Mason Reid", "MF", 78], ["Ethan Brooks", "FW", 79], ["Caleb Ford", "MF", 77] ] },
  { name: "Aurora Borealis", short: "AUR", city: "Aurora Bay", kit: "#06d6a0", kit2: "#073b4c", rating: 84, style: "Northern Lights", stadium: 11, motto: "Paint the night sky", players: [
    ["Aksel Aurora", "GK", 83], ["Frej Lindholm", "LB", 82], ["Viggo Strand", "CB", 84], ["Einar Solheim", "CB", 83], ["Leif Andersen", "RB", 82],
    ["Sigurd Haugen", "DM", 84], ["Halvor Nilsen", "CM", 85], ["Rune Kristensen", "CM", 83], ["Stian Olsen", "LW", 86], ["Magnus Eriksen", "ST", 87], ["Torben Larsen", "RW", 84],
    ["Odin Bakken", "GK", 77], ["Sverre Moen", "DF", 79], ["Asbjorn Lie", "MF", 80], ["Knut Pedersen", "FW", 81], ["Ivar Johansen", "MF", 79] ] },
  { name: "Velvet Vipers", short: "VLV", city: "Velvetine", kit: "#7209b7", kit2: "#ffd60a", rating: 85, style: "Silk Serpent", stadium: 6, motto: "Soft touch, sharp bite", players: [
    ["Vera Kobra", "GK", 83], ["Mina Serpent", "LB", 83], ["Lila Voss", "CB", 84], ["Nadia Rahm", "CB", 84], ["Tessa Vale", "RB", 83],
    ["Ines Duarte", "DM", 85], ["Carmen Ruiz", "CM", 86], ["Lucia Ferrer", "CM", 85], ["Sofia Mendez", "LW", 87], ["Valentina Rios", "ST", 88], ["Isabela Cruz", "RW", 86],
    ["Paloma Ortiz", "GK", 77], ["Renata Silva", "DF", 80], ["Beatriz Lima", "MF", 81], ["Camila Torres", "FW", 82], ["Daniela Prado", "MF", 80] ] },
  { name: "Clockwork City", short: "CLK", city: "Gearhaven", kit: "#e0aa3e", kit2: "#22223b", rating: 86, style: "Gear Rotation", stadium: 3, motto: "Every cog on time", players: [
    ["Otto Gearhart", "GK", 84], ["Felix Cogwheel", "LB", 83], ["Hugo Ratchet", "CB", 85], ["Emil Sprocket", "CB", 84], ["Karl Pendulum", "RB", 84],
    ["Anton Flywheel", "DM", 86], ["Bruno Escapement", "CM", 87], ["Victor Mainspring","CM",85], ["Stefan Barrel", "LW", 86], ["Max Tourbillon", "ST", 87], ["Lukas Balance", "RW", 85],
    ["Emil Rotor", "GK", 78], ["Jonas Pinion", "DF", 80], ["Fritz Lever", "MF", 81], ["Rudi Camshaft", "FW", 82], ["Heinrich Dial", "MF", 80] ] },
  { name: "Saltmarsh United", short: "SLT", city: "Saltmarsh", kit: "#90e0ef", kit2: "#03045e", rating: 80, style: "Marsh Ambush", stadium: 1, motto: "Low tide, high hopes", players: [
    ["Marlon Reed", "GK", 80], ["Cyrus Marsh", "LB", 78], ["Elias Boggs", "CB", 81], ["Amos Fenwick", "CB", 80], ["Silas Crane", "RB", 78],
    ["Tobias Wader", "DM", 81], ["Nathaniel Heron", "CM", 81], ["Josiah Pike", "CM", 79], ["Ezekiel Gull", "LW", 82], ["Cornelius Dune", "ST", 83], ["Bartholomew Tide", "RW", 81],
    ["Obadiah Silt", "GK", 74], ["Phineas Loam", "DF", 76], ["Zachariah Brine", "MF", 77], ["Thaddeus Kelp", "FW", 78], ["Ephraim Shoal", "MF", 76] ] },
  { name: "Phoenix Rising", short: "PHX", city: "Ashenford", kit: "#ef476f", kit2: "#ffd166", rating: 87, style: "Rebirth Rush", stadium: 0, motto: "From ash, glory", players: [
    ["Phoenix Ashford", "GK", 85], ["Blaze Emberton", "LB", 84], ["Cinder Vale", "CB", 86], ["Flint Ashworth", "CB", 85], ["Spark Hollis", "RB", 84],
    ["Kindle Rowan", "DM", 86], ["Ignis Marlowe", "CM", 87], ["Ember Quinn", "CM", 86], ["Flare Donovan", "LW", 88], ["Pyro Castellan", "ST", 89], ["Ashen Wilder", "RW", 87],
    ["Coal Brennan", "GK", 78], ["Sear Maddox", "DF", 80], ["Brandt Holloway", "MF", 82], ["Scorch Delaney", "FW", 83], ["Fume Callahan", "MF", 81] ] },
];
const ROLE_NAMES = { GK: "Goalkeeper", LB: "Left Back", CB: "Centre Back", RB: "Right Back", DM: "Defensive Mid", CM: "Central Mid", LW: "Left Wing", ST: "Striker", RW: "Right Wing", DF: "Defender", MF: "Midfielder", FW: "Forward" };
function clubByShort(short) { return CLUBS.find((c) => c.short === short) || CLUBS[0]; }
function squadAverage(club) { return Math.round(club.players.slice(0, 11).reduce((s, p) => s + p[2], 0) / 11); }
function bestPlayer(club) { return club.players.slice().sort((a, b) => b[2] - a[2])[0]; }

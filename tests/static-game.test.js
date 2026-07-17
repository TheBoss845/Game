"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");

const game = fs.readFileSync("game.js", "utf8");
const page = fs.readFileSync("index.html", "utf8");
const readme = fs.readFileSync("README.md", "utf8");

const requiredSystems = [
  ["3000px world", "WORLD = 3000"],
  ["fog of war", "destination-out"],
  ["formation movement", "FORMATION ORDER CONFIRMED"],
  ["cover deflection", /Math\.random\(\)\s*<\s*0\.75/],
  ["tank cover destruction", "TANK CRUSHED SANDBAG LINE"],
  ["morale panic", "COMBAT PANIC"],
  ["enemy commander", "COORDINATED ASSAULT"],
  ["supply truck economy", "SUPPLY TRUCK DELIVERED"],
  ["command-base capture", /capture\.blue\s*>=\s*100/],
  ["elite deployment", "JUGGERNAUT DROP AUTHORISED"],
  ["animated soldiers", "function drawSoldier"],
  ["battlefield scenery", "function drawScenery"],
  ["combat impact effects", "const glow = ctx.createRadialGradient"],
];

for (const [name, marker] of requiredSystems) {
  assert.ok(
    typeof marker === "string" ? game.includes(marker) : marker.test(game),
    `Missing core system: ${name}`,
  );
}

assert.ok(
  game.indexOf("ctx.globalCompositeOperation") <
    game.indexOf("if (u.dead || !visible(u)) continue"),
  "Fog must be composited before visible units are drawn.",
);

assert.match(
  page,
  /BUILD 0\.5\.0/,
  "The deployed build identifier must be present.",
);
assert.match(page, /id="game"/, "The playable canvas must be present.");
assert.match(page, /id="capture"/, "The capture HUD must be present.");
assert.match(page, /id="restart"/, "The replay control must be present.");
assert.match(
  readme,
  /Commander controls/,
  "The player guide must document controls.",
);

console.log(`Verified ${requiredSystems.length} core gameplay-system markers.`);

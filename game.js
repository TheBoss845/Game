"use strict";
const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const $ = (s) => document.querySelector(s);
const BUILD_VERSION = "0.5.0";
const WORLD = 3000,
  BASE = { blue: { x: 260, y: 1500 }, red: { x: 2740, y: 1500 } };
const stats = {
  infantry: {
    hp: 100,
    speed: 92,
    range: 170,
    damage: 16,
    spread: 0.22,
    vision: 260,
    cost: 120,
    color: "#62e4ff",
  },
  sniper: {
    hp: 62,
    speed: 70,
    range: 430,
    damage: 44,
    spread: 0.05,
    vision: 440,
    cost: 260,
    color: "#d2e8ff",
  },
  tank: {
    hp: 300,
    speed: 48,
    range: 260,
    damage: 35,
    spread: 0.12,
    vision: 310,
    cost: 480,
    color: "#91b497",
  },
  juggernaut: {
    hp: 300,
    speed: 62,
    range: 250,
    damage: 42,
    spread: 0.1,
    vision: 350,
    color: "#f3c24e",
  },
};
const scenery = {
  houses: [
    { x: 520, y: 1710, w: 115, h: 82, roof: "#854638" },
    { x: 760, y: 1840, w: 98, h: 70, roof: "#6b4c31" },
    { x: 1360, y: 890, w: 124, h: 84, roof: "#70443b" },
    { x: 1670, y: 1900, w: 110, h: 76, roof: "#553b32" },
    { x: 2280, y: 760, w: 120, h: 84, roof: "#854638" },
  ],
  trees: Array.from({ length: 46 }, (_, index) => ({
    x: 130 + ((index * 347) % 2700),
    y: 130 + ((index * 619) % 2700),
    size: 18 + ((index * 7) % 17),
  })),
};
let w = 0,
  h = 0,
  now = 0,
  last = 0,
  capture = { blue: 0, red: 0 },
  credits = 850,
  gold = 100,
  paused = false,
  gameOver = false,
  units = [],
  bullets = [],
  effects = [],
  cover = [],
  trucks = [],
  selected = [],
  drag = null,
  mouse = { x: 0, y: 0 },
  camera = { x: 560, y: 1325, z: 0.82 },
  lastAi = 0,
  lastTruck = 0;
function resize() {
  w = canvas.width = innerWidth * devicePixelRatio;
  h = canvas.height = innerHeight * devicePixelRatio;
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
addEventListener("resize", resize);
resize();
$("#build").textContent = `BUILD ${BUILD_VERSION}`;
function make(team, type, x, y) {
  const s = stats[type];
  return {
    team,
    type,
    x,
    y,
    tx: x,
    ty: y,
    hp: s.hp,
    max: s.hp,
    morale: 100,
    angle: team === "blue" ? 0 : Math.PI,
    fire: 0,
    selected: false,
    panic: false,
    calm: 0,
    hit: 0,
    dead: false,
    cover: false,
    stride: Math.random() * Math.PI * 2,
  };
}
function start() {
  units = [];
  bullets = [];
  effects = [];
  cover = [];
  trucks = [];
  selected = [];
  gameOver = false;
  capture = { blue: 0, red: 0 };
  credits = 850;
  gold = 100;
  camera = { x: 560, y: 1325, z: 0.82 };
  $("#battleResult").classList.remove("show");
  for (let i = 0; i < 20; i++)
    units.push(
      make(
        "blue",
        i % 7 === 0 ? "sniper" : i % 11 === 0 ? "tank" : "infantry",
        380 + (i % 5) * 34,
        1240 + Math.floor(i / 5) * 45,
      ),
    );
  for (let i = 0; i < 24; i++)
    units.push(
      make(
        "red",
        i % 7 === 0 ? "sniper" : i % 10 === 0 ? "tank" : "infantry",
        2450 + (i % 5) * 38,
        1180 + Math.floor(i / 5) * 50,
      ),
    );
  for (let i = 0; i < 9; i++)
    cover.push({
      x: 1280 + (i % 3) * 230,
      y: 1100 + Math.floor(i / 3) * 250,
      hp: 150,
    });
}
start();
function screen(o) {
  return {
    x: (o.x - camera.x) * camera.z + innerWidth / 2,
    y: (o.y - camera.y) * camera.z + innerHeight / 2,
  };
}
function worldPos(x, y) {
  return {
    x: (x - innerWidth / 2) / camera.z + camera.x,
    y: (y - innerHeight / 2) / camera.z + camera.y,
  };
}
function visible(u) {
  return (
    u.team === "blue" ||
    units.some(
      (v) =>
        v.team === "blue" &&
        !v.dead &&
        Math.hypot(v.x - u.x, v.y - u.y) < stats[v.type].vision,
    )
  );
}
function notice(text) {
  const n = $("#notice");
  n.textContent = text;
  n.classList.add("show");
  clearTimeout(notice.t);
  notice.t = setTimeout(() => n.classList.remove("show"), 1800);
}
function drawBase(base, team) {
  const p = screen(base);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = team === "blue" ? "#174b5b" : "#5b241f";
  ctx.fillRect(-50 * camera.z, -50 * camera.z, 100 * camera.z, 100 * camera.z);
  ctx.strokeStyle = team === "blue" ? "#59ddff" : "#ff615b";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    -50 * camera.z,
    -50 * camera.z,
    100 * camera.z,
    100 * camera.z,
  );
  ctx.fillStyle = "#dbe8e1";
  ctx.font = `${12 * camera.z}px DM Mono`;
  ctx.fillText(team === "blue" ? "HOME BASE" : "ENEMY HQ", -40 * camera.z, 4);
  ctx.restore();
}
function drawScenery() {
  for (const tree of scenery.trees) {
    const p = screen(tree);
    const size = tree.size * camera.z;
    ctx.fillStyle = "#203d2c";
    ctx.beginPath();
    ctx.arc(p.x, p.y + size * 0.18, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#315b3a";
    ctx.beginPath();
    ctx.arc(p.x - size * 0.2, p.y - size * 0.12, size * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const house of scenery.houses) {
    const p = screen(house);
    const width = house.w * camera.z;
    const height = house.h * camera.z;
    ctx.fillStyle = "#9b8563";
    ctx.fillRect(p.x - width / 2, p.y - height / 2, width, height);
    ctx.fillStyle = house.roof;
    ctx.beginPath();
    ctx.moveTo(p.x - width * 0.6, p.y - height / 2);
    ctx.lineTo(p.x, p.y - height);
    ctx.lineTo(p.x + width * 0.6, p.y - height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#253340";
    ctx.fillRect(
      p.x - width * 0.13,
      p.y + height * 0.05,
      width * 0.26,
      height * 0.45,
    );
    ctx.fillStyle = "#c6da9b";
    ctx.fillRect(
      p.x - width * 0.37,
      p.y - height * 0.16,
      width * 0.17,
      height * 0.2,
    );
  }
}
function drawSoldier(unit, size) {
  const walk = Math.sin(now * 9 + unit.stride) * size * 0.25;
  const uniform = unit.panic
    ? "#ff42b8"
    : unit.team === "blue"
      ? "#3a92a9"
      : "#a3443d";
  ctx.strokeStyle = "#1b2220";
  ctx.lineWidth = Math.max(1, size * 0.22);
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, size * 0.38);
  ctx.lineTo(-size * 0.2 + walk, size * 0.86);
  ctx.moveTo(size * 0.16, size * 0.38);
  ctx.lineTo(size * 0.2 - walk, size * 0.86);
  ctx.stroke();
  ctx.fillStyle = uniform;
  ctx.fillRect(-size * 0.42, -size * 0.08, size * 0.84, size * 0.64);
  ctx.fillStyle = "#d5a47f";
  ctx.beginPath();
  ctx.arc(0, -size * 0.44, size * 0.31, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a3432";
  ctx.fillRect(-size * 0.34, -size * 0.78, size * 0.68, size * 0.18);
  ctx.strokeStyle = unit.type === "sniper" ? "#dbe5dd" : "#333d39";
  ctx.lineWidth = Math.max(1, size * 0.16);
  ctx.beginPath();
  ctx.moveTo(size * 0.12, size * 0.05);
  ctx.lineTo(size * 1.18, -size * 0.05);
  ctx.stroke();
}
function draw() {
  ctx.fillStyle = "#16221e";
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  const grid = 100 * camera.z;
  ctx.strokeStyle = "#293832";
  ctx.lineWidth = 1;
  for (
    let x = (innerWidth / 2 - camera.x * camera.z) % grid;
    x < innerWidth;
    x += grid
  ) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, innerHeight);
    ctx.stroke();
  }
  for (
    let y = (innerHeight / 2 - camera.y * camera.z) % grid;
    y < innerHeight;
    y += grid
  ) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(innerWidth, y);
    ctx.stroke();
  }
  drawScenery();
  ctx.save();
  ctx.fillStyle = "rgba(1,4,4,.88)";
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  ctx.globalCompositeOperation = "destination-out";
  for (const u of units) {
    if (u.team !== "blue" || u.dead) continue;
    const p = screen(u),
      r = stats[u.type].vision * camera.z,
      g = ctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.72, "rgba(0,0,0,.9)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fill();
  }
  ctx.restore();

  drawBase(BASE.blue, "blue");
  drawBase(BASE.red, "red");
  for (const c of cover) {
    if (c.hp <= 0) continue;
    const p = screen(c);
    ctx.fillStyle = "#7c6a4c";
    ctx.fillRect(
      p.x - 35 * camera.z,
      p.y - 10 * camera.z,
      70 * camera.z,
      20 * camera.z,
    );
    ctx.strokeStyle = "#b69a69";
    ctx.strokeRect(
      p.x - 35 * camera.z,
      p.y - 10 * camera.z,
      70 * camera.z,
      20 * camera.z,
    );
  }
  for (const t of trucks) {
    const p = screen(t);
    ctx.fillStyle = "#d9b248";
    ctx.fillRect(
      p.x - 12 * camera.z,
      p.y - 7 * camera.z,
      24 * camera.z,
      14 * camera.z,
    );
  }
  for (const effect of effects) {
    const p = screen(effect);
    const progress = 1 - effect.life / effect.maxLife;
    const radius = (12 + progress * 42) * camera.z;
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    glow.addColorStop(0, "rgba(255,244,182,.95)");
    glow.addColorStop(0.28, "rgba(255,126,51,.72)");
    glow.addColorStop(1, "rgba(55,18,10,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const b of bullets) {
    const a = screen(b),
      z = screen({ x: b.x - b.vx * 0.06, y: b.y - b.vy * 0.06 });
    ctx.strokeStyle = b.team === "blue" ? "#d6ff69" : "#ff9d6f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(z.x, z.y);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
  }
  for (const u of units) {
    if (u.dead || !visible(u)) continue;
    const p = screen(u),
      s =
        (u.type === "tank" ? 22 : u.type === "juggernaut" ? 21 : 12) * camera.z;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(u.angle);
    ctx.fillStyle = u.panic
      ? "#ff42b8"
      : u.team === "blue"
        ? stats[u.type].color
        : "#ff625c";
    if (u.type === "tank" || u.type === "juggernaut") {
      ctx.fillRect(-s, -s * 0.65, s * 2, s * 1.3);
      ctx.fillStyle = "#1e2b28";
      ctx.fillRect(0, -s * 0.16, s * 1.2, s * 0.32);
    } else {
      drawSoldier(u, s);
    }
    if (u.selected) {
      ctx.strokeStyle = "#c9ff54";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s + 8, 0, 7);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#07100d";
    ctx.fillRect(p.x - 13, p.y - s - 8, 26, 3);
    ctx.fillStyle = u.panic ? "#ff42b8" : "#76e6a0";
    ctx.fillRect(p.x - 13, p.y - s - 8, 26 * (u.hp / u.max), 3);
    if (u.cover) {
      ctx.fillStyle = "#f5d67d";
      ctx.font = "9px DM Mono";
      ctx.fillText("COVER", p.x - 15, p.y + s + 13);
    }
    if (u.panic) {
      ctx.fillStyle = "#ff69c6";
      ctx.font = "9px DM Mono";
      ctx.fillText("PANIC", p.x - 15, p.y + s + 13);
    }
  }
  drawMini();
  requestAnimationFrame(draw);
}
function drawMini() {
  const mini = $("#minimap");
  mini.querySelectorAll(".dot").forEach((n) => n.remove());
  for (const u of units) {
    if (u.dead || (u.team === "red" && !visible(u))) continue;
    const d = document.createElement("i");
    d.className = "dot " + (u.team === "red" ? "enemy" : "");
    d.style.left = (u.x / WORLD) * 100 + "%";
    d.style.top = (u.y / WORLD) * 100 + "%";
    mini.append(d);
  }
  const view = $("#mapView");
  view.style.left =
    ((camera.x - innerWidth / camera.z / 2) / WORLD) * 100 + "%";
  view.style.top =
    ((camera.y - innerHeight / camera.z / 2) / WORLD) * 100 + "%";
  view.style.width = (innerWidth / camera.z / WORLD) * 100 + "%";
  view.style.height = (innerHeight / camera.z / WORLD) * 100 + "%";
}
draw();
function nearest(u) {
  let best = null,
    dist = Infinity;
  for (const v of units)
    if (v.team !== u.team && !v.dead) {
      const d = Math.hypot(v.x - u.x, v.y - u.y);
      if (d < dist) {
        best = v;
        dist = d;
      }
    }
  return [best, dist];
}
function updateUnit(u, dt) {
  if (u.dead) return;
  u.cover = cover.some(
    (c) => c.hp > 0 && Math.hypot(c.x - u.x, c.y - u.y) < 75,
  );
  if (u.panic) {
    u.tx = BASE[u.team].x;
    u.ty = BASE[u.team].y;
    u.calm += dt;
    if (Math.hypot(u.x - u.tx, u.y - u.ty) < 150 && u.calm > 5) {
      u.panic = false;
      u.morale = 55;
      notice("UNIT REGROUPED");
    }
  } else {
    u.calm = 0;
    const [target, d] = nearest(u);
    if (target && d < stats[u.type].range) {
      u.angle = Math.atan2(target.y - u.y, target.x - u.x);
      u.fire -= dt;
      if (u.fire <= 0) {
        u.fire = u.type === "sniper" ? 1.25 : 0.48;
        const spread = (Math.random() - 0.5) * stats[u.type].spread;
        bullets.push({
          team: u.team,
          x: u.x,
          y: u.y,
          vx: Math.cos(u.angle + spread) * 650,
          vy: Math.sin(u.angle + spread) * 650,
          life: Math.min(1.2, d / 650),
          target,
          damage: stats[u.type].damage,
        });
      }
    }
  }
  const dx = u.tx - u.x,
    dy = u.ty - u.y,
    d = Math.hypot(dx, dy);
  if (
    d > 4 &&
    (u.panic || !nearest(u)[0] || nearest(u)[1] > stats[u.type].range * 0.82)
  ) {
    u.angle = Math.atan2(dy, dx);
    const speed = stats[u.type].speed * (u.panic ? 1.5 : 1);
    u.x += (dx / d) * speed * dt;
    u.y += (dy / d) * speed * dt;
  }
  if (u.type === "tank")
    for (const c of cover)
      if (c.hp > 0 && Math.hypot(c.x - u.x, c.y - u.y) < 42) {
        c.hp = 0;
        notice("TANK CRUSHED SANDBAG LINE");
      }
}
function damage(target, amount, team) {
  if (target.cover && Math.random() < 0.75) {
    return;
  }
  target.hp -= target.cover ? amount * 0.35 : amount;
  target.morale -= target.cover ? 3 : 11;
  target.hit = 1;
  if (target.morale < 35 && !target.panic) {
    target.panic = true;
    target.calm = 0;
    notice("COMBAT PANIC — UNIT RETREATING");
  }
  if (target.hp <= 0) {
    target.dead = true;
    for (const u of units)
      if (
        u.team === target.team &&
        !u.dead &&
        Math.hypot(u.x - target.x, u.y - target.y) < 220
      ) {
        u.morale -= 25;
        if (u.morale < 35) u.panic = true;
      }
    notice(target.team === "blue" ? "FRIENDLY CASUALTY" : "HOSTILE ELIMINATED");
  }
}
function update(dt) {
  if (paused || gameOver) return;
  credits += dt * 6;
  for (const t of trucks) {
    t.x += t.speed * dt;
    if (t.x > BASE.blue.x) {
      credits += 300;
      t.done = true;
      notice("SUPPLY TRUCK DELIVERED +300");
    }
  }
  trucks = trucks.filter((t) => !t.done);
  if (now - lastTruck > 16) {
    lastTruck = now;
    trucks.push({ x: WORLD - 80, y: 1350 + Math.random() * 300, speed: -75 });
    notice("INCOMING SUPPLY TRUCK");
  }
  for (const u of units) updateUnit(u, dt);
  for (const b of bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 && !b.hit) {
      b.hit = true;
      effects.push({ x: b.x, y: b.y, life: 0.32, maxLife: 0.32 });
      if (!b.target.dead) damage(b.target, b.damage, b.team);
    }
  }
  bullets = bullets.filter((b) => b.life > 0);
  effects.forEach((effect) => (effect.life -= dt));
  effects = effects.filter((effect) => effect.life > 0);
  if (now - lastAi > 5) {
    lastAi = now;
    const blue = units.filter((u) => u.team === "blue" && !u.dead);
    if (blue.length) {
      const center = blue.reduce((a, u) => ({ x: a.x + u.x, y: a.y + u.y }), {
        x: 0,
        y: 0,
      });
      center.x /= blue.length;
      center.y /= blue.length;
      units
        .filter((u) => u.team === "red" && !u.dead && !u.panic)
        .forEach((u, i) => {
          u.tx = center.x + ((i % 6) - 3) * 55;
          u.ty = center.y + (Math.floor(i / 6) - 2) * 55;
        });
      notice("ENEMY COMMANDER: COORDINATED ASSAULT");
    }
  }
  const blueAtBase = units.some(
      (u) =>
        u.team === "blue" &&
        !u.dead &&
        !u.panic &&
        Math.hypot(u.x - BASE.red.x, u.y - BASE.red.y) < 115,
    ),
    redAtBase = units.some(
      (u) =>
        u.team === "red" &&
        !u.dead &&
        !u.panic &&
        Math.hypot(u.x - BASE.blue.x, u.y - BASE.blue.y) < 115,
    );
  capture.blue = Math.max(
    0,
    Math.min(100, capture.blue + (blueAtBase ? dt * 14 : -dt * 6)),
  );
  capture.red = Math.max(
    0,
    Math.min(100, capture.red + (redAtBase ? dt * 14 : -dt * 6)),
  );
  $("#capture").value = capture.blue;
  const blueAlive = units.some((u) => u.team === "blue" && !u.dead),
    redAlive = units.some((u) => u.team === "red" && !u.dead),
    won = capture.blue >= 100 || !redAlive,
    lost = capture.red >= 100 || !blueAlive;
  if (won || lost) {
    gameOver = true;
    $("#sector").textContent = won ? "SECURED" : "LOST";
    $("#objective").textContent = won
      ? "VICTORY — ENEMY COMMAND CAPTURED"
      : "DEFEAT — COMMAND BASE LOST";
    notice("BATTLE COMPLETE");
    const result = $("#battleResult");
    result.textContent = won ? "SECTOR SECURED" : "COMMAND LOST";
    result.classList.add("show");
    if (won)
      localStorage.setItem(
        "frontlineWins",
        String((+localStorage.getItem("frontlineWins") || 0) + 1),
      );
  }
  $("#credits").textContent = Math.floor(credits);
  $("#gold").textContent = gold;
}
function loop(t) {
  now = t / 1000;
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  update(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
function deploy(type) {
  const s = stats[type];
  if (credits < s.cost) {
    notice("INSUFFICIENT SUPPLY CREDITS");
    return;
  }
  credits -= s.cost;
  units.push(
    make(
      "blue",
      type,
      BASE.blue.x + 70,
      BASE.blue.y + (Math.random() - 0.5) * 180,
    ),
  );
  notice(`${type.toUpperCase()} DEPLOYED`);
}
document
  .querySelectorAll("[data-unit]")
  .forEach((b) => (b.onclick = () => deploy(b.dataset.unit)));
$("#restart").onclick = () => {
  paused = false;
  start();
  notice("BATTLEFIELD RESET");
};
$("#elite").onclick = () => {
  paused = true;
  $("#shop").classList.add("open");
};
document.querySelectorAll(".close").forEach(
  (b) =>
    (b.onclick = () => {
      paused = false;
      $("#shop").classList.remove("open");
      $("#manual").classList.remove("open");
    }),
);
$("#helpButton").onclick = () => {
  paused = true;
  $("#manual").classList.add("open");
};
$("#buy").onclick = () => {
  if (gold < 100) {
    $("#shopError").textContent = "INSUFFICIENT COMMAND GOLD";
    return;
  }
  gold -= 100;
  units.push(make("blue", "juggernaut", BASE.blue.x + 100, BASE.blue.y));
  paused = false;
  $("#shop").classList.remove("open");
  notice("JUGGERNAUT DROP AUTHORISED");
};
addEventListener("mousemove", (e) => {
  mouse = { x: e.clientX, y: e.clientY };
  if (drag) {
    const l = Math.min(drag.x, e.clientX),
      t = Math.min(drag.y, e.clientY);
    Object.assign($("#selection").style, {
      display: "block",
      left: l + "px",
      top: t + "px",
      width: Math.abs(e.clientX - drag.x) + "px",
      height: Math.abs(e.clientY - drag.y) + "px",
    });
  }
});
addEventListener("mousedown", (e) => {
  if (e.button === 0 && !paused) drag = { x: e.clientX, y: e.clientY };
});
addEventListener("mouseup", (e) => {
  if (!drag) return;
  const l = Math.min(drag.x, e.clientX),
    r = Math.max(drag.x, e.clientX),
    t = Math.min(drag.y, e.clientY),
    b = Math.max(drag.y, e.clientY);
  selected = units.filter((u) => {
    const p = screen(u);
    return (
      u.team === "blue" &&
      !u.dead &&
      !u.panic &&
      p.x >= l &&
      p.x <= r &&
      p.y >= t &&
      p.y <= b
    );
  });
  units.forEach((u) => (u.selected = selected.includes(u)));
  $("#selection").style.display = "none";
  if (selected.length) notice(`${selected.length} UNITS SELECTED`);
  drag = null;
});
addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (!selected.length || paused) return;
  const p = worldPos(e.clientX, e.clientY);
  selected.forEach((u, i) => {
    u.tx = p.x + ((i % 6) - 2.5) * 42;
    u.ty = p.y + (Math.floor(i / 6) - 2) * 42;
  });
  notice("FORMATION ORDER CONFIRMED");
});
addEventListener("wheel", (e) => {
  camera.z = Math.max(
    0.3,
    Math.min(1.4, camera.z * (e.deltaY > 0 ? 0.88 : 1.12)),
  );
});
setInterval(() => {
  if (paused) return;
  const edge = 36,
    speed = 430 / camera.z;
  if (mouse.x < edge) camera.x -= speed * 0.04;
  if (mouse.x > innerWidth - edge) camera.x += speed * 0.04;
  if (mouse.y < edge) camera.y -= speed * 0.04;
  if (mouse.y > innerHeight - edge) camera.y += speed * 0.04;
  camera.x = Math.max(
    innerWidth / camera.z / 2,
    Math.min(WORLD - innerWidth / camera.z / 2, camera.x),
  );
  camera.y = Math.max(
    innerHeight / camera.z / 2,
    Math.min(WORLD - innerHeight / camera.z / 2, camera.y),
  );
}, 40);

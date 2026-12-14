// Lanternfin Cove — a day on the water.
//
// One fisher, one dock, sixteen casts a day. Aim and charge a cast,
// read the bobber through false nibbles, strike inside the bite window,
// then play the tension: reel while the fish rests, ease off while it
// runs, or the line sings itself apart. Sell the creel at the tackle
// shop, buy better gear, and meet the inn's daily coin goal before the
// lanterns take over from the sun.

import {
  W, H, WATER_Y, DOCK_X, DAY_CASTS, DAY_GOAL,
  PHASES, SPOTS, SPECIES, RARITY_COLOR, RODS, BAITS, LINES,
  makeRng, pickSpecies,
} from "./data.js";
import { drawScene, drawFisher, drawFish, drawBobber, drawParticles, panel, rr, text } from "./art.js";
import { ensureAudio, toggleMute, isMuted, sfx } from "./audio.js";

const canvas = document.getElementById("cv");
const g = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const rng = makeRng(Number(params.get("seed") || 7) * 7919 + 13);
const rand = shot ? rng : Math.random;
const between = (a, b) => a + rand() * (b - a);

const S = {
  mode: "title",            // title ready charging flying waiting bite reeling caught shop dayend
  t: 0,
  paused: false,
  help: false,
  day: 1,
  coins: 40,
  castsUsed: 0,
  caughtToday: 0,
  totalCaught: 0,
  earnedToday: 0,
  bestKg: 0,
  log: [],                  // { sp, kg, value, sold, day }
  spot: 1,
  rod: 0, bait: 0, line: 0,
  aim: 42,                  // degrees above horizontal
  power: 0,
  powerDir: 1,
  holding: false,
  bobber: { x: 760, y: WATER_Y + 54 },
  fly: null,
  wait: null,
  hooked: null,
  lastCatch: null,
  toast: "",
  toastT: 0,
  particles: [],
  ripples: [],
  shadows: [],
  zones: [],
  shopFrom: "ready",
  dayWon: false,
  mouse: { x: 800, y: 300 },
};

for (let i = 0; i < 7; i++) {
  S.shadows.push({
    x: between(430, 1240), y: WATER_Y + between(52, 210),
    len: between(46, 130), dir: rand() < 0.5 ? -1 : 1, speed: between(9, 26),
  });
}

const phase = () => PHASES[Math.min(4, Math.floor(S.castsUsed / (DAY_CASTS / 5)))];
const castsLeft = () => DAY_CASTS - S.castsUsed;
const creel = () => S.log.filter((e) => !e.sold);
const creelWorth = () => creel().reduce((sum, e) => sum + e.value, 0);
const dayWorth = () => S.earnedToday + creelWorth();

function toast(msg, secs = 2.6) { S.toast = msg; S.toastT = secs; }

function splash(x, y, n = 22, color = "#eaf7ff") {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x, y, vx: between(-90, 90), vy: between(-190, -40),
      r: between(1.6, 4.2), age: 0, life: between(0.4, 0.9), color,
    });
  }
  S.ripples.push({ x, y: y + 4, age: 0, life: 1.5 });
}

function sparkle(x, y, color = "#ffd75e") {
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    S.particles.push({
      x, y, vx: Math.cos(a) * between(30, 130), vy: Math.sin(a) * between(30, 130) - 40,
      r: between(1.6, 3.6), age: 0, life: between(0.5, 1.1), color,
    });
  }
}

// ---------------------------------------------------------------- flow
function startDay() {
  S.castsUsed = 0;
  S.caughtToday = 0;
  S.earnedToday = 0;
  S.mode = "ready";
  toast(`Day ${S.day} — the inn wants ${DAY_GOAL} coins of fish by lantern-light.`, 3.6);
}

function beginCharge() {
  if (S.mode !== "ready" || castsLeft() <= 0) return;
  S.mode = "charging";
  S.power = 0;
  S.powerDir = 1;
}

function releaseCast() {
  if (S.mode !== "charging") return;
  S.castsUsed++;
  const spot = SPOTS[S.spot];
  const reach = 300 + S.power * 640 + spot.depth * 90;
  const landX = Math.min(1215, DOCK_X + 120 + reach * Math.cos((S.aim - 42) * 0.011));
  const landY = WATER_Y + 30 + S.power * 96 + spot.depth * 26;
  S.fly = {
    t: 0, dur: 0.55 + S.power * 0.55,
    from: rodTip(), to: { x: landX, y: landY },
    peak: 130 + S.power * 210 + S.aim * 1.6,
  };
  S.mode = "flying";
  sfx.cast();
}

function landBobber() {
  S.bobber = { ...S.fly.to };
  S.fly = null;
  S.mode = "waiting";
  const biteSpeed = BAITS[S.bait].bite;
  S.wait = {
    elapsed: 0,
    biteAt: between(2.2, 5.6) / biteSpeed,
    nextNibble: between(0.7, 1.6),
    dipped: 0,
  };
  splash(S.bobber.x, S.bobber.y, 16);
  sfx.plop();
}

function rollFish() {
  const sp = pickSpecies(rand, SPOTS[S.spot].id, phase().id, BAITS[S.bait].luck);
  // Weight leans small; the top of the range is a story for the inn.
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(rand(), 1.7);
  return { sp, kg, value: Math.max(2, Math.round(kg * sp.perKg)) };
}

function strike() {
  if (S.mode === "waiting") {
    if (rand() < 0.45) {
      toast("Too soon — you spooked whatever was circling.");
      sfx.escape();
      endCast();
    } else {
      toast("Easy… that was only a nibble. Watch the bobber.");
      sfx.nibble();
    }
    return;
  }
  if (S.mode !== "bite") return;
  const fish = S.pendingFish;
  S.hooked = {
    ...fish,
    dist: 1,                       // 1 = far out, 0 = in the net
    tension: 0.35,
    surge: 0,                      // seconds left of a run
    nextSurge: between(1.0, 2.0),
    redTime: 0,
    slackTime: 0,
    fishX: S.bobber.x,
    jump: 0,
    tickT: 0,
  };
  S.mode = "reeling";
  splash(S.bobber.x, S.bobber.y, 30);
  sfx.strike();
  toast(`Hooked — something ${fish.sp.fight > 1.2 ? "heavy" : "lively"}! Reel, but ease off when it runs.`, 3);
}

function landFish() {
  const h = S.hooked;
  const entry = { sp: h.sp, kg: h.kg, value: h.value, sold: false, day: S.day };
  S.log.push(entry);
  S.lastCatch = entry;
  S.caughtToday++;
  S.totalCaught++;
  S.bestKg = Math.max(S.bestKg, h.kg);
  S.hooked = null;
  S.mode = "caught";
  splash(DOCK_X + 150, WATER_Y + 8, 34);
  sparkle(DOCK_X + 150, WATER_Y - 70, RARITY_COLOR[h.sp.rarity]);
  sfx.caught(h.sp.rarity);
}

function loseFish(reason) {
  S.hooked = null;
  toast(reason, 3.2);
  endCast();
}

function endCast() {
  S.wait = null;
  S.pendingFish = null;
  if (castsLeft() <= 0) {
    S.dayWon = dayWorth() >= DAY_GOAL;
    S.mode = "dayend";
    sfx.bell();
  } else {
    S.mode = "ready";
  }
}

function openShop() {
  if (!["ready", "caught", "dayend"].includes(S.mode)) return;
  S.shopFrom = S.mode;
  S.mode = "shop";
  sfx.click();
}
function closeShop() {
  S.mode = S.shopFrom === "caught" ? "ready" : S.shopFrom;
  if (S.mode === "ready" && castsLeft() <= 0) endCast();
}

function sellAll() {
  const items = creel();
  if (!items.length) { sfx.denied(); toast("The creel is empty — nothing to sell."); return; }
  const sum = creelWorth();
  items.forEach((e) => { e.sold = true; });
  S.coins += sum;
  S.earnedToday += sum;
  sfx.coin();
  toast(`Sold ${items.length} fish for ${sum} coins. The innkeeper nods, impressed.`);
}

function buy(kind) {
  const table = { rod: RODS, bait: BAITS, line: LINES }[kind];
  const next = S[kind] + 1;
  if (next >= table.length) { sfx.denied(); return; }
  const item = table[next];
  if (S.coins < item.price) {
    sfx.denied();
    toast(`${item.name} costs ${item.price} coins — sell some fish first.`);
    return;
  }
  S.coins -= item.price;
  S[kind] = next;
  sfx.buy();
  toast(`${item.name} is yours. ${item.blurb}`);
}

// ------------------------------------------------------------- geometry
function gripPoint() { return { x: DOCK_X + 52, y: WATER_Y - 128 }; }

function rodTip() {
  const grip = gripPoint();
  const bend = S.mode === "reeling" ? S.hooked.tension * 46
    : S.mode === "charging" ? S.power * 22 : 6;
  const ang = (S.mode === "ready" || S.mode === "charging" || S.mode === "title")
    ? -S.aim * Math.PI / 180
    : -0.62;
  const len = 196;
  return {
    x: grip.x + Math.cos(ang) * len - bend * 0.35,
    y: grip.y + Math.sin(ang) * len + bend,
    grip, ang, len, bend,
  };
}

function lineEnd() {
  if (S.mode === "flying" && S.fly) {
    const k = S.fly.t / S.fly.dur;
    return {
      x: S.fly.from.x + (S.fly.to.x - S.fly.from.x) * k,
      y: S.fly.from.y + (S.fly.to.y - S.fly.from.y) * k - Math.sin(k * Math.PI) * S.fly.peak,
    };
  }
  if (S.mode === "reeling" && S.hooked) {
    return { x: S.hooked.fishX, y: WATER_Y + 20 + Math.sin(S.t * 5) * 5 - S.hooked.jump * 66 };
  }
  if (["waiting", "bite"].includes(S.mode)) return { x: S.bobber.x, y: S.bobber.y - 14 };
  return null;
}

// --------------------------------------------------------------- update
function update(dt) {
  S.t += dt;
  if (S.toastT > 0) S.toastT -= dt;
  for (const p of S.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
  }
  S.particles = S.particles.filter((p) => p.age < p.life);
  for (const r of S.ripples) r.age += dt;
  S.ripples = S.ripples.filter((r) => r.age < r.life);
  for (const sh of S.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x < 400) sh.dir = 1;
    if (sh.x > 1260) sh.dir = -1;
  }
  if (rand() < dt * 0.5) {
    S.ripples.push({ x: between(450, 1220), y: WATER_Y + between(24, 200), age: 0, life: 1.8 });
  }

  if (S.mode === "charging") {
    S.power += S.powerDir * dt * 1.15;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  }

  if (S.mode === "flying" && S.fly) {
    S.fly.t += dt;
    if (S.fly.t >= S.fly.dur) landBobber();
  }

  if (S.mode === "waiting" && S.wait) {
    const w = S.wait;
    w.elapsed += dt;
    if (w.dipped > 0) w.dipped -= dt;
    if (w.elapsed >= w.nextNibble && w.elapsed < w.biteAt - 0.4) {
      w.dipped = 0.22;
      w.nextNibble = w.elapsed + between(0.8, 1.9);
      S.ripples.push({ x: S.bobber.x, y: S.bobber.y + 4, age: 0, life: 1.1 });
      sfx.nibble();
    }
    if (w.elapsed >= w.biteAt) {
      S.pendingFish = rollFish();
      S.mode = "bite";
      S.biteWindow = 0.9;
      splash(S.bobber.x, S.bobber.y, 26);
      sfx.bite();
    }
  }

  if (S.mode === "bite") {
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) {
      toast("It spat the hook and vanished. Strike the instant the bobber dives!");
      sfx.escape();
      endCast();
    }
  }

  if (S.mode === "reeling" && S.hooked) updateFight(dt);
}

function updateFight(dt) {
  const h = S.hooked;
  const fight = h.sp.fight * SPOTS[S.spot].fight;
  h.nextSurge -= dt;
  if (h.nextSurge <= 0 && h.surge <= 0) {
    h.surge = between(0.55, 1.0);
    h.nextSurge = between(1.3, 2.6) / Math.max(0.6, fight);
    h.jump = 1;
    splash(h.fishX, WATER_Y + 16, 20);
    sfx.splash();
  }
  if (h.surge > 0) h.surge -= dt;
  h.jump = Math.max(0, h.jump - dt * 1.7);

  const reeling = S.holding;
  if (reeling) {
    h.tension += dt * (0.34 + fight * 0.22 + (h.surge > 0 ? 0.85 : 0)) / RODS[S.rod].forgive;
    h.dist -= dt * (h.surge > 0 ? 0.012 : 0.085) * (1.25 - Math.min(0.6, fight * 0.28));
    h.tickT -= dt;
    if (h.tickT <= 0) { sfx.reelTick(); h.tickT = 0.09; }
    if (h.tension > 0.82 && rand() < dt * 3) sfx.creak();
  } else {
    h.tension -= dt * 0.55;
    h.dist += dt * (h.surge > 0 ? 0.075 * fight : 0.016);
  }
  h.tension = Math.max(0, Math.min(1.15, h.tension));
  h.dist = Math.min(1.12, h.dist);

  // The fish is dragged toward the dock as distance closes.
  const farX = S.bobber.x;
  h.fishX = DOCK_X + 150 + (farX - DOCK_X - 150) * Math.max(0, h.dist);

  if (h.tension >= 1) {
    h.redTime += dt;
    if (h.redTime > 0.55 * LINES[S.line].hold) {
      sfx.snap();
      loseFish("Snap! The line gave way in the red. Ease off during a run — or buy stronger line.");
      return;
    }
  } else {
    h.redTime = Math.max(0, h.redTime - dt * 2);
  }
  if (h.tension < 0.06 && !reeling) {
    h.slackTime += dt;
    if (h.slackTime > 2.4) {
      sfx.escape();
      loseFish("Too much slack — it shook the hook free. Keep gentle pressure on.");
      return;
    }
  } else {
    h.slackTime = 0;
  }
  if (h.dist >= 1.12) {
    sfx.escape();
    loseFish("It ran for the deep channel and never looked back.");
    return;
  }
  if (h.dist <= 0) landFish();
}

// --------------------------------------------------------------- render
function button(x, y, w, h, label, action, opts = {}) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  rr(g, x, y, w, h, 10);
  g.fillStyle = opts.primary ? (hover ? "#e8a33d" : "#d98f2b")
    : hover ? "rgba(255,226,170,0.28)" : "rgba(16,40,56,0.78)";
  g.fill();
  g.strokeStyle = opts.primary ? "#ffe2ae" : "rgba(255,214,150,0.6)";
  g.lineWidth = 1.5;
  g.stroke();
  text(g, label, x + w / 2, y + h / 2 + 1, opts.size || 17,
    opts.primary ? "#2a1a08" : "#f4ead2", "center", 700);
  S.zones.push({ x, y, w, h, action });
}

function drawRodAndLine() {
  const tip = rodTip();
  const grip = tip.grip;
  // Rod blank, bending toward the fish under load
  g.strokeStyle = "#5d4026";
  g.lineWidth = 5;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(grip.x - 26, grip.y + 16);
  g.quadraticCurveTo(
    grip.x + Math.cos(tip.ang) * tip.len * 0.55,
    grip.y + Math.sin(tip.ang) * tip.len * 0.55 + tip.bend * 0.25,
    tip.x, tip.y);
  g.stroke();
  g.strokeStyle = "#8a653f";
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(grip.x - 26, grip.y + 16);
  g.quadraticCurveTo(
    grip.x + Math.cos(tip.ang) * tip.len * 0.55,
    grip.y + Math.sin(tip.ang) * tip.len * 0.55 + tip.bend * 0.25,
    tip.x, tip.y);
  g.stroke();
  // Reel
  g.beginPath(); g.arc(grip.x - 6, grip.y + 16, 9, 0, Math.PI * 2);
  g.fillStyle = "#c9a24d"; g.fill();
  g.beginPath(); g.arc(grip.x - 6, grip.y + 16, 4, 0, Math.PI * 2);
  g.fillStyle = "#6b5320"; g.fill();

  const end = lineEnd();
  if (end) {
    const taut = S.mode === "reeling" ? S.hooked.tension : 0.25;
    const sag = (1 - taut) * 46;
    g.strokeStyle = S.mode === "reeling" && S.hooked.tension > 0.85
      ? "rgba(255,110,90,0.95)" : "rgba(250,250,240,0.9)";
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(tip.x, tip.y);
    g.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
    g.stroke();
  }
  return tip;
}

function drawAimGuide() {
  if (!["ready", "charging"].includes(S.mode)) return;
  const tip = rodTip();
  const power = S.mode === "charging" ? S.power : 0.55;
  const spot = SPOTS[S.spot];
  const landX = Math.min(1215, DOCK_X + 120 + (300 + power * 640 + spot.depth * 90));
  const landY = WATER_Y + 30 + power * 96 + spot.depth * 26;
  g.save();
  g.setLineDash([3, 9]);
  g.strokeStyle = "rgba(255,240,200,0.55)";
  g.lineWidth = 2.4;
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const k = i / 24;
    const x = tip.x + (landX - tip.x) * k;
    const y = tip.y + (landY - tip.y) * k - Math.sin(k * Math.PI) * (130 + power * 210 + S.aim * 1.6);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  g.setLineDash([]);
  g.beginPath();
  g.ellipse(landX, landY + 4, 26, 8, 0, 0, Math.PI * 2);
  g.strokeStyle = "rgba(255,214,120,0.8)";
  g.stroke();
  g.restore();
}

function drawPowerMeter() {
  if (S.mode !== "charging") return;
  const x = DOCK_X + 96, y = WATER_Y - 300, w = 26, h = 210;
  panel(g, x - 12, y - 34, w + 24, h + 66);
  text(g, "POWER", x + w / 2, y - 17, 14, "#ffd9a0", "center", 700);
  rr(g, x, y, w, h, 8);
  g.fillStyle = "rgba(255,255,255,0.14)"; g.fill();
  const fillH = h * S.power;
  const grad = g.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, "#57c98a");
  grad.addColorStop(0.65, "#f2c14e");
  grad.addColorStop(1, "#e4572e");
  rr(g, x, y + h - fillH, w, fillH, 8);
  g.fillStyle = grad; g.fill();
  text(g, "release!", x + w / 2, y + h + 18, 14, "#f4ead2", "center", 600);
}

function drawHud() {
  panel(g, 14, 12, W - 28, 58, "rgba(8,24,36,0.78)");
  text(g, "Lanternfin Cove", 34, 41, 25, "#ffd9a0", "left", 700);
  text(g, `Day ${S.day} · ${phase().label}`, 268, 41, 18, "#cfe8f2");
  // Casts remaining as little bobbers
  for (let i = 0; i < DAY_CASTS; i++) {
    const cx = 452 + i * 17;
    g.beginPath(); g.arc(cx, 41, 6, Math.PI, 0); g.closePath();
    g.fillStyle = i < castsLeft() ? "#d64533" : "rgba(255,255,255,0.16)"; g.fill();
    g.beginPath(); g.arc(cx, 41, 6, 0, Math.PI); g.closePath();
    g.fillStyle = i < castsLeft() ? "#f6efdd" : "rgba(255,255,255,0.1)"; g.fill();
  }
  text(g, `🎣 ${S.caughtToday} caught`, 748, 41, 18, "#f4ead2");
  text(g, `🪙 ${S.coins}`, 884, 41, 19, "#ffd75e", "left", 700);
  // Goal progress
  const gx = 972, gw = 176;
  rr(g, gx, 30, gw, 13, 6);
  g.fillStyle = "rgba(255,255,255,0.16)"; g.fill();
  rr(g, gx, 30, gw * Math.min(1, dayWorth() / DAY_GOAL), 13, 6);
  g.fillStyle = dayWorth() >= DAY_GOAL ? "#57c98a" : "#f2c14e"; g.fill();
  text(g, `inn goal ${dayWorth()}/${DAY_GOAL}`, gx + gw / 2, 56, 13.5, "#cfe8f2", "center");
  button(1160, 22, 92, 38, isMuted() ? "🔇 sound" : "🔊 sound", () => { ensureAudio(); toggleMute(); }, { size: 14 });
}

function drawSpotTabs() {
  if (!["ready", "charging"].includes(S.mode)) return;
  SPOTS.forEach((spot, i) => {
    const x = 404 + i * 196, y = 84;
    const active = S.spot === i;
    rr(g, x, y, 184, 52, 12);
    g.fillStyle = active ? "rgba(217,143,43,0.92)" : "rgba(10,30,44,0.72)";
    g.fill();
    g.strokeStyle = "rgba(255,214,150,0.65)";
    g.stroke();
    text(g, `${i + 1} · ${spot.name}`, x + 92, y + 17, 16.5, active ? "#2a1a08" : "#f4ead2", "center", 700);
    text(g, spot.blurb, x + 92, y + 37, 12.5, active ? "#4a2f10" : "#b9d4de", "center", 500);
    S.zones.push({ x, y, w: 184, h: 52, action: () => { S.spot = i; sfx.click(); } });
  });
}

function hintLine() {
  switch (S.mode) {
    case "ready": return "Aim with mouse or ↑ ↓ · hold SPACE / mouse to charge the cast · 1–3 change spot · B shop & log · H help";
    case "charging": return "Release to cast — deeper water, heavier shadows…";
    case "flying": return "Away she goes…";
    case "waiting": return "Watch the bobber. Nibbles dip it; a real bite drags it under — strike then, not before!";
    case "bite": return "STRIKE! Press SPACE or click NOW!";
    case "reeling": return "HOLD to reel · RELEASE while it runs · keep tension out of the red, never fully slack";
    case "caught": return "SPACE to keep fishing · B to open the creel log & shop";
    case "shop": return "Sell the creel, upgrade gear, then close and cast again. ESC closes.";
    case "dayend": return "The lanterns are lit. Sell up, then start tomorrow.";
    default: return "";
  }
}

function drawHint() {
  if (S.mode === "title") return;
  panel(g, 190, H - 52, 900, 40, "rgba(8,24,36,0.72)");
  text(g, hintLine(), W / 2, H - 31, 16.5,
    S.mode === "bite" ? "#ffd75e" : "#e9f2f4", "center", S.mode === "bite" ? 800 : 600);
  if (S.toastT > 0 && S.toast) {
    panel(g, 290, 148, 700, 46, "rgba(20,44,34,0.88)");
    text(g, S.toast, W / 2, 171, 17.5, "#ffe9bd", "center", 650);
  }
}

function drawFightUi() {
  const h = S.hooked;
  if (!h) return;
  // The fish itself, thrashing at the end of the line
  const fishY = WATER_Y + 26 + Math.sin(S.t * 5) * 5 - h.jump * 66;
  const len = 84 + h.kg * 9;
  drawFish(g, h.fishX, fishY, len, h.sp, S.t * 11, -1);
  if (h.surge > 0) {
    text(g, "IT RUNS!", h.fishX, fishY - 58, 24, "#ff9d7a", "center", 800);
  }
  // Tension + distance panel
  const x = 390, y = 566, w = 500;
  panel(g, x, y, w, 92);
  text(g, `${h.sp.name} · ${h.kg.toFixed(1)} kg`, x + 22, y + 24, 18, RARITY_COLOR[h.sp.rarity], "left", 700);
  text(g, S.holding ? "REELING" : "easing off", x + w - 22, y + 24, 16,
    S.holding ? "#8fd8a8" : "#b9d4de", "right", 700);
  // Tension bar with safe / warn / snap zones
  const bx = x + 22, bw = w - 44, by = y + 44;
  rr(g, bx, by, bw, 16, 8);
  const zones = g.createLinearGradient(bx, 0, bx + bw, 0);
  zones.addColorStop(0, "#3d7ea6");
  zones.addColorStop(0.45, "#57c98a");
  zones.addColorStop(0.78, "#f2c14e");
  zones.addColorStop(1, "#e4572e");
  g.fillStyle = zones; g.fill();
  const needleX = bx + bw * Math.min(1, h.tension);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.moveTo(needleX, by - 7); g.lineTo(needleX - 7, by - 17); g.lineTo(needleX + 7, by - 17);
  g.closePath(); g.fill();
  g.fillRect(needleX - 2, by - 4, 4, 24);
  if (h.tension > 0.92) text(g, "LINE SCREAMING!", x + w / 2, by + 34, 17, "#ff8a70", "center", 800);
  // Distance to the net
  const dy = y + 74;
  rr(g, bx, dy, bw, 9, 5);
  g.fillStyle = "rgba(255,255,255,0.16)"; g.fill();
  rr(g, bx, dy, bw * (1 - Math.max(0, Math.min(1, h.dist))), 9, 5);
  g.fillStyle = "#7db8f0"; g.fill();
  text(g, "to the net", bx + bw, dy - 2, 12.5, "#b9d4de", "right");
}

function drawTitle() {
  panel(g, 330, 118, 620, 470, "rgba(8,26,40,0.86)");
  text(g, "🏮 Lanternfin Cove 🎣", W / 2, 178, 46, "#ffd9a0", "center", 800);
  text(g, "a day on the water", W / 2, 218, 21, "#b9d4de", "center", 500);
  const lines = [
    "Sixteen casts from dawn to lantern-light.",
    "Aim, charge, and drop your bobber in three spots —",
    "the reed shallows, the old pier, the deep channel.",
    "Species bite by spot and by hour: moon trout at night,",
    "ember koi at dawn and dusk, and one gilded legend…",
    "",
    "Read the nibbles. Strike when the bobber dives.",
    "Reel while it rests, ease off while it runs —",
    "red tension snaps the line, slack shakes the hook.",
    "",
    `Sell your creel, upgrade rod, bait and line, and bring`,
    `the inn ${DAY_GOAL} coins of fish before the day ends.`,
  ];
  lines.forEach((line, i) => text(g, line, W / 2, 254 + i * 21, 17.5, "#f4ead2", "center", 550));
  button(520, 496, 240, 56, "▶  Start fishing", () => { ensureAudio(); startDay(); }, { primary: true, size: 21 });
  text(g, "keyboard + mouse · sound on for splashes · H for help anytime", W / 2, 572, 14.5, "#8fb2c2", "center", 500);
}

function drawCaught() {
  const c = S.lastCatch;
  if (!c) return;
  panel(g, 390, 150, 500, 400, "rgba(8,26,40,0.9)");
  text(g, "CAUGHT!", W / 2, 196, 34, "#ffd75e", "center", 800);
  const len = Math.min(300, 150 + c.kg * 22);
  drawFish(g, W / 2, 292 + Math.sin(S.t * 3) * 5, len, c.sp, S.t * 6, 1);
  sparkleGlow(c);
  text(g, c.sp.name, W / 2, 382, 30, RARITY_COLOR[c.sp.rarity], "center", 800);
  text(g, `${c.sp.rarity} · ${c.kg.toFixed(2)} kg · worth ${c.value} coins`, W / 2, 418, 19, "#f4ead2", "center", 600);
  text(g, `Catch #${S.caughtToday} today · creel now worth ${creelWorth()} coins · ${castsLeft()} casts left`,
    W / 2, 450, 16.5, "#b9d4de", "center", 550);
  button(452, 476, 176, 50, "Keep fishing", () => { S.mode = "ready"; if (castsLeft() <= 0) endCast(); }, { primary: true });
  button(652, 476, 176, 50, "Log & shop (B)", openShop);
}
function sparkleGlow(c) {
  g.save();
  const halo = g.createRadialGradient(W / 2, 292, 10, W / 2, 292, 190);
  halo.addColorStop(0, "rgba(255,220,150,0.28)");
  halo.addColorStop(1, "rgba(255,220,150,0)");
  g.fillStyle = halo;
  g.fillRect(W / 2 - 200, 92, 400, 400);
  g.restore();
}

function gearRow(x, y, label, table, owned, kind) {
  text(g, label, x, y, 16, "#8fb2c2", "left", 700);
  text(g, table[owned].name, x + 64, y, 17.5, "#f4ead2", "left", 650);
  const next = owned + 1;
  if (next < table.length) {
    const item = table[next];
    button(x + 268, y - 19, 196, 38, `${item.name} · ${item.price}🪙`, () => buy(kind), { size: 14.5 });
    text(g, item.blurb, x + 64, y + 22, 13, "#9fc0ce", "left", 500);
  } else {
    text(g, "best in the cove ✓", x + 268, y, 15, "#8fd8a8", "left", 600);
  }
}

function drawShop() {
  panel(g, 120, 92, 1040, 540, "rgba(8,26,40,0.93)");
  text(g, "🧺 Creel Log & Tackle Shop", 160, 134, 30, "#ffd9a0", "left", 800);
  text(g, `Day ${S.day} · ${phase().label} · 🪙 ${S.coins} coins`, 1120, 134, 18, "#ffd75e", "right", 700);
  text(g, `Today: ${S.caughtToday} caught · sold for ${S.earnedToday} · creel worth ${creelWorth()} · day total ${dayWorth()} / ${DAY_GOAL} goal`,
    160, 168, 17.5, "#cfe8f2", "left", 600);

  // Left: the log of today's catches
  text(g, "TODAY'S LOG", 160, 204, 15, "#8fb2c2", "left", 700);
  const todays = S.log.filter((e) => e.day === S.day);
  if (!todays.length) {
    text(g, "No fish yet today. The cove is waiting…", 160, 240, 17, "#b9d4de");
  }
  todays.slice(-9).forEach((e, i) => {
    const y = 234 + i * 40;
    drawFish(g, 196, y, 58, e.sp, i * 1.7, 1, e.sold ? 0.45 : 1);
    text(g, e.sp.name, 238, y - 8, 16.5, RARITY_COLOR[e.sp.rarity], "left", 650);
    text(g, `${e.kg.toFixed(2)} kg · ${e.value} coins${e.sold ? " · sold ✓" : ""}`,
      238, y + 11, 13.5, e.sold ? "#7d99a6" : "#cfe8f2");
  });
  if (todays.length > 9) text(g, `…and ${todays.length - 9} earlier`, 160, 234 + 9 * 40, 14, "#8fb2c2");

  // Right: sell + upgrades
  const rx = 640;
  button(rx, 196, 464, 54, creel().length
    ? `Sell whole creel — ${creelWorth()} coins (${creel().length} fish)`
    : "Creel empty — nothing to sell", sellAll, { primary: true, size: 18 });
  text(g, "UPGRADES", rx, 284, 15, "#8fb2c2", "left", 700);
  gearRow(rx, 322, "Rod", RODS, S.rod, "rod");
  gearRow(rx, 392, "Bait", BAITS, S.bait, "bait");
  gearRow(rx, 462, "Line", LINES, S.line, "line");
  text(g, `Lifetime: ${S.totalCaught} fish · heaviest ${S.bestKg.toFixed(1)} kg`,
    rx, 516, 15.5, "#9fc0ce");
  button(rx + 288, 548, 176, 50, "Close (ESC)", closeShop, { primary: true });
  button(160, 548, 220, 50, "Back to the dock", closeShop);
}

function drawDayEnd() {
  panel(g, 340, 140, 600, 420, "rgba(8,26,40,0.92)");
  text(g, S.dayWon ? "🏮 A fine day's fishing!" : "🌙 The lanterns are lit", W / 2, 198, 34, "#ffd9a0", "center", 800);
  const rows = [
    ["Fish caught today", `${S.caughtToday}`],
    ["Sold to the inn", `${S.earnedToday} coins`],
    ["Still in the creel", `${creelWorth()} coins (${creel().length} fish)`],
    ["Day's worth", `${dayWorth()} coins`],
    ["Inn goal", `${DAY_GOAL} coins — ${S.dayWon ? "met! 🎉" : "not quite…"}`],
    ["Coins in purse", `${S.coins}`],
  ];
  rows.forEach(([k, v], i) => {
    text(g, k, 440, 262 + i * 36, 19, "#b9d4de");
    text(g, v, 840, 262 + i * 36, 19, "#f4ead2", "right", 700);
  });
  button(430, 484, 200, 52, "Sell & shop (B)", openShop);
  button(650, 484, 200, 52, `Start day ${S.day + 1}`, () => { S.day++; startDay(); }, { primary: true });
}

function drawHelp() {
  panel(g, 300, 96, 680, 528, "rgba(8,26,40,0.95)");
  text(g, "How to fish Lanternfin Cove", W / 2, 142, 28, "#ffd9a0", "center", 800);
  const rows = [
    ["Aim", "Mouse up/down or ↑ ↓ keys; dotted arc previews the cast"],
    ["Cast", "Hold SPACE or mouse to charge power, release to throw"],
    ["Spot", "1 Reed Shallows · 2 Old Pier · 3 Deep Channel"],
    ["Bite", "Nibbles dip the bobber. A real bite drags it under with a"],
    ["", "splash and a chime — strike (SPACE / click) inside the window"],
    ["Fight", "Hold to reel, release while the fish runs. Tension in the"],
    ["", "red snaps the line; fully slack lets it shake free"],
    ["Shop", "B opens the creel log & tackle shop: sell fish, buy rod,"],
    ["", "bait (rarer fish, faster bites) and stronger line"],
    ["Day", `${DAY_CASTS} casts, dawn to lantern-night. Species change with`],
    ["", `the hour. Bring the inn ${DAY_GOAL} coins of fish to win the day`],
    ["Keys", "P pause · M mute · R restart day · H this help"],
  ];
  rows.forEach(([k, v], i) => {
    if (k) text(g, k, 356, 196 + i * 32, 17.5, "#ffd75e", "left", 700);
    text(g, v, 440, 196 + i * 32, 17, "#f4ead2");
  });
  button(540, 548, 200, 48, "Close (H)", () => { S.help = false; }, { primary: true });
}

function render() {
  S.zones = [];
  drawScene(g, phase(), S.t, S.spot, S.ripples, S.shadows);

  // Bobber + hooked fish under the line
  if (["waiting", "bite"].includes(S.mode)) {
    const dipped = S.mode === "bite" || (S.wait && S.wait.dipped > 0);
    drawBobber(g, S.bobber.x, S.bobber.y, S.t, dipped);
    if (S.mode === "bite") {
      const pulse = 1 + Math.sin(S.t * 16) * 0.18;
      text(g, "!", S.bobber.x, S.bobber.y - 64, 52 * pulse, "#ffd75e", "center", 900);
    }
  }
  if (S.mode === "flying") {
    const end = lineEnd();
    if (end) drawBobber(g, end.x, end.y, S.t, false);
  }

  drawAimGuide();
  const lean = S.mode === "reeling" ? S.hooked.tension * 0.8 : S.mode === "charging" ? -0.25 : 0.12;
  drawFisher(g, DOCK_X, WATER_Y - 26, S.t, lean, gripPoint());
  drawRodAndLine();
  drawParticles(g, S.particles);
  drawPowerMeter();

  if (S.mode !== "title") drawHud();
  drawSpotTabs();
  if (S.mode === "ready" || S.mode === "caught") {
    button(1046, 84, 200, 50, "🧺 Log & shop (B)", openShop, { size: 16.5 });
  }
  if (S.mode === "reeling") drawFightUi();
  if (S.mode === "title") drawTitle();
  if (S.mode === "caught") drawCaught();
  if (S.mode === "shop") drawShop();
  if (S.mode === "dayend") drawDayEnd();
  if (S.help) drawHelp();
  if (S.paused) {
    panel(g, 490, 290, 300, 130);
    text(g, "⏸ Paused", W / 2, 332, 32, "#ffd9a0", "center", 800);
    text(g, "P or ESC to resume", W / 2, 376, 17, "#cfe8f2", "center");
  }
  drawHint();
}

// ---------------------------------------------------------------- input
function pressAction() {
  ensureAudio();
  if (S.help || S.paused) return;
  if (S.mode === "title") { startDay(); return; }
  if (S.mode === "ready") beginCharge();
  else if (S.mode === "waiting" || S.mode === "bite") strike();
  else if (S.mode === "caught") { S.mode = "ready"; if (castsLeft() <= 0) endCast(); }
}
function releaseAction() {
  if (S.mode === "charging") releaseCast();
}

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === " ") { e.preventDefault(); S.holding = true; pressAction(); }
  else if (key === "arrowup") { e.preventDefault(); S.aim = Math.min(68, S.aim + 3); }
  else if (key === "arrowdown") { e.preventDefault(); S.aim = Math.max(18, S.aim - 3); }
  else if (["1", "2", "3"].includes(key) && S.mode === "ready") { S.spot = Number(key) - 1; sfx.click(); }
  else if (key === "b") { ensureAudio(); S.mode === "shop" ? closeShop() : openShop(); }
  else if (key === "h") S.help = !S.help;
  else if (key === "m") { ensureAudio(); toggleMute(); }
  else if (key === "p") S.paused = !S.paused;
  else if (key === "escape") {
    if (S.help) S.help = false;
    else if (S.mode === "shop") closeShop();
    else S.paused = !S.paused;
  } else if (key === "r" && S.mode !== "title") { startDay(); toast("Day restarted — fresh casts, same purse."); }
  else if (key === "enter" && S.mode === "title") { ensureAudio(); startDay(); }
});
window.addEventListener("keyup", (e) => {
  if (e.key === " ") { S.holding = false; releaseAction(); }
});

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}
canvas.addEventListener("mousemove", (e) => {
  S.mouse = canvasPos(e);
  if (S.mode === "ready" || S.mode === "charging") {
    const grip = gripPoint();
    const ang = Math.atan2(grip.y - S.mouse.y, Math.max(60, S.mouse.x - grip.x));
    S.aim = Math.max(18, Math.min(68, ang * 180 / Math.PI));
  }
});
canvas.addEventListener("mousedown", (e) => {
  const pos = canvasPos(e);
  S.mouse = pos;
  for (let i = S.zones.length - 1; i >= 0; i--) {
    const z = S.zones[i];
    if (pos.x >= z.x && pos.x <= z.x + z.w && pos.y >= z.y && pos.y <= z.y + z.h) {
      ensureAudio();
      z.action();
      return;
    }
  }
  S.holding = true;
  pressAction();
});
window.addEventListener("mouseup", () => {
  if (S.holding) { S.holding = false; releaseAction(); }
});
canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  const touch = e.touches[0];
  canvas.dispatchEvent(new MouseEvent("mousedown", { clientX: touch.clientX, clientY: touch.clientY }));
}, { passive: false });
canvas.addEventListener("touchend", (e) => {
  e.preventDefault();
  window.dispatchEvent(new MouseEvent("mouseup"));
}, { passive: false });

// ------------------------------------------------- staged screenshot scenes
function stageShot(name) {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  S.t = 12.4;
  if (name === "start") {
    S.castsUsed = 10;                       // dusk light behind the title
    S.mode = "title";
  } else if (name === "play") {
    S.castsUsed = 11;
    S.coins = 184;
    S.caughtToday = 3;
    S.totalCaught = 3;
    S.spot = 1;
    S.earnedToday = 150;
    S.log = [
      { sp: byId("perch"), kg: 0.82, value: 34, sold: true, day: 1 },
      { sp: byId("dace"), kg: 1.15, value: 55, sold: true, day: 1 },
      { sp: byId("mudcat"), kg: 1.1, value: 61, sold: true, day: 1 },
    ];
    S.bobber = { x: 880, y: WATER_Y + 62 };
    const sp = byId("pike");
    S.hooked = {
      sp, kg: 3.8, value: 334, dist: 0.46, tension: 0.68,
      surge: 0.6, nextSurge: 2, redTime: 0, slackTime: 0,
      fishX: 700, jump: 0.55, tickT: 0,
    };
    S.holding = false;
    S.mode = "reeling";
    splash(700, WATER_Y + 14, 18);
  } else if (name === "catch") {
    S.castsUsed = 4;
    S.coins = 126;
    S.caughtToday = 4;
    S.totalCaught = 4;
    const sp = byId("koi");
    S.lastCatch = { sp, kg: 2.41, value: 398, sold: false, day: 1 };
    S.log = [
      { sp: byId("perch"), kg: 0.82, value: 34, sold: false, day: 1 },
      { sp: byId("dace"), kg: 1.15, value: 55, sold: false, day: 1 },
      { sp: byId("mudcat"), kg: 2.6, value: 143, sold: false, day: 1 },
      S.lastCatch,
    ];
    S.mode = "caught";
  } else if (name === "shop") {
    S.castsUsed = 13;
    S.coins = 312;
    S.caughtToday = 6;
    S.totalCaught = 6;
    S.bestKg = 3.8;
    S.earnedToday = 423;
    S.rod = 1;
    S.log = [
      { sp: byId("perch"), kg: 0.82, value: 34, sold: true, day: 1 },
      { sp: byId("dace"), kg: 1.15, value: 55, sold: true, day: 1 },
      { sp: byId("pike"), kg: 3.8, value: 334, sold: true, day: 1 },
      { sp: byId("koi"), kg: 2.41, value: 398, sold: false, day: 1 },
      { sp: byId("trout"), kg: 1.87, value: 243, sold: false, day: 1 },
      { sp: byId("eel"), kg: 1.12, value: 108, sold: false, day: 1 },
    ];
    S.shopFrom = "ready";
    S.mode = "shop";
  }
}
if (shot) stageShot(shot);

// ------------------------------------------------------------------ loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!S.paused) update(shot ? dt * 0.25 : dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

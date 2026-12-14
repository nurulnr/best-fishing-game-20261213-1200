// Lanternfin Cove — all artwork is drawn in code on a 2D canvas.
// Layered gradients, parallax hills, a lantern-lit dock and hand-shaped
// fish give the cove its look without a single image file.

import { W, H, WATER_Y } from "./data.js";

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function panel(g, x, y, w, h, fill = "rgba(10,26,38,0.82)") {
  g.save();
  g.shadowColor = "rgba(0,0,0,0.45)";
  g.shadowBlur = 18;
  g.shadowOffsetY = 6;
  rr(g, x, y, w, h, 16);
  g.fillStyle = fill;
  g.fill();
  g.shadowColor = "transparent";
  g.strokeStyle = "rgba(255,214,150,0.55)";
  g.lineWidth = 1.6;
  g.stroke();
  g.restore();
}

export function text(g, str, x, y, size, color = "#f4ead2", align = "left", weight = 600, font = "Georgia, 'Times New Roman', serif") {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(str, x, y);
  g.restore();
}

// Small deterministic hash so decorations sit still between frames.
function hash(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function ridge(g, baseY, amp, color, seed, t, drift) {
  g.beginPath();
  g.moveTo(-40, WATER_Y + 4);
  for (let x = -40; x <= W + 40; x += 32) {
    const n = hash(seed + Math.floor((x + drift) / 32));
    const y = baseY - Math.abs(Math.sin((x + drift) * 0.004 + seed)) * amp - n * amp * 0.35;
    g.lineTo(x, y);
  }
  g.lineTo(W + 40, WATER_Y + 4);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

function pine(g, x, y, s, color) {
  g.fillStyle = color;
  g.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (26 - i * 6) * s;
    const top = y - (30 + i * 16) * s;
    g.beginPath();
    g.moveTo(x - wdt / 2, top + 22 * s);
    g.lineTo(x, top);
    g.lineTo(x + wdt / 2, top + 22 * s);
    g.closePath();
    g.fill();
  }
}

function lantern(g, x, y, glow, t, seed) {
  const flicker = 0.85 + 0.15 * Math.sin(t * 7 + seed * 9);
  if (glow > 0.03) {
    const halo = g.createRadialGradient(x, y, 2, x, y, 74 * flicker);
    halo.addColorStop(0, `rgba(255,196,96,${0.5 * glow * flicker})`);
    halo.addColorStop(1, "rgba(255,196,96,0)");
    g.fillStyle = halo;
    g.beginPath(); g.arc(x, y, 74 * flicker, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "#2a1d12";
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x, y - 8); g.stroke();
  rr(g, x - 8, y - 8, 16, 20, 5);
  g.fillStyle = glow > 0.1 ? "#ffca7a" : "#e8dcc0";
  g.fill();
  g.strokeStyle = "#4a3220";
  g.lineWidth = 1.6;
  g.stroke();
  g.beginPath(); g.arc(x, y + 2, 3.4, 0, Math.PI * 2);
  g.fillStyle = "#fff3d0";
  g.fill();
}

export function drawScene(g, phase, t, spotIndex, ripples, shadows) {
  // Sky
  const sky = g.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, phase.sky[0]);
  sky.addColorStop(0.62, phase.sky[1]);
  sky.addColorStop(1, phase.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in with the lanterns
  if (phase.glow > 0.2) {
    for (let i = 0; i < 90; i++) {
      const sx = hash(i * 3 + 1) * W;
      const sy = hash(i * 7 + 2) * 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      g.fillStyle = `rgba(240,246,255,${(phase.glow - 0.15) * tw})`;
      g.fillRect(sx, sy, 2, 2);
    }
  }

  // Sun or moon, with a halo
  const sunX = 1005;
  const halo = g.createRadialGradient(sunX, phase.sunY, 8, sunX, phase.sunY, 190);
  halo.addColorStop(0, "rgba(255,230,180,0.55)");
  halo.addColorStop(1, "rgba(255,230,180,0)");
  g.fillStyle = halo;
  g.fillRect(sunX - 200, phase.sunY - 200, 400, 400);
  g.beginPath(); g.arc(sunX, phase.sunY, 38, 0, Math.PI * 2);
  g.fillStyle = phase.sun;
  g.fill();
  if (phase.id === "night") {
    g.beginPath(); g.arc(sunX + 16, phase.sunY - 8, 32, 0, Math.PI * 2);
    g.fillStyle = phase.sky[0];
    g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1;
  }

  // Drifting clouds
  g.fillStyle = phase.id === "night" ? "rgba(30,46,80,0.8)" : "rgba(255,252,244,0.75)";
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i * 11) * 1500 + t * (4 + i * 1.6)) % 1500) - 120;
    const cy = 104 + hash(i * 13) * 130;
    const s = 0.7 + hash(i * 17) * 0.9;
    g.beginPath();
    g.ellipse(cx, cy, 58 * s, 15 * s, 0, 0, Math.PI * 2);
    g.ellipse(cx + 34 * s, cy + 5 * s, 42 * s, 12 * s, 0, 0, Math.PI * 2);
    g.ellipse(cx - 38 * s, cy + 6 * s, 38 * s, 11 * s, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Parallax hills and the pine shore
  ridge(g, WATER_Y - 96, 118, "rgba(46,84,104,0.55)", 3, t, 0);
  ridge(g, WATER_Y - 40, 74, "rgba(30,66,74,0.8)", 9, t, 60);
  g.fillStyle = "#1e463c";
  g.beginPath();
  g.moveTo(0, WATER_Y + 2);
  g.quadraticCurveTo(180, WATER_Y - 46, 420, WATER_Y - 8);
  g.lineTo(420, WATER_Y + 2);
  g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(W, WATER_Y + 2);
  g.quadraticCurveTo(1120, WATER_Y - 58, 940, WATER_Y - 10);
  g.lineTo(940, WATER_Y + 2);
  g.closePath(); g.fill();
  for (let i = 0; i < 15; i++) {
    const left = i < 8;
    const px = left ? 18 + i * 46 + hash(i) * 16 : 972 + (i - 8) * 42 + hash(i) * 14;
    const py = WATER_Y - 12 - hash(i * 5) * 26;
    pine(g, px, py, 0.75 + hash(i * 3) * 0.8, "#173a30");
  }

  // Water body
  const water = g.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, phase.water[0]);
  water.addColorStop(1, phase.water[1]);
  g.fillStyle = water;
  g.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 8 + hash(i * 19) * (H - WATER_Y - 26);
    const spread = 26 + (gy - WATER_Y) * 0.55;
    const gx = sunX + (hash(i * 23 + Math.floor(t * 2)) - 0.5) * 2 * spread;
    const len = 12 + hash(i * 29) * 34;
    g.strokeStyle = `rgba(255,232,190,${0.16 + 0.2 * hash(i * 31)})`;
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(gx - len / 2, gy); g.lineTo(gx + len / 2, gy); g.stroke();
  }

  // Underwater shadows cruising by — a hint of what lives below
  for (const sh of shadows) {
    g.save();
    g.globalAlpha = 0.16;
    g.translate(sh.x, sh.y);
    g.scale(sh.dir, 1);
    g.fillStyle = "#06222e";
    g.beginPath();
    g.ellipse(0, 0, sh.len / 2, sh.len * 0.16, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(-sh.len / 2, 0);
    g.lineTo(-sh.len / 2 - sh.len * 0.22, -sh.len * 0.16);
    g.lineTo(-sh.len / 2 - sh.len * 0.22, sh.len * 0.16);
    g.closePath(); g.fill();
    g.restore();
  }

  // Rolling wave lines
  for (let row = 0; row < 7; row++) {
    const wy = WATER_Y + 16 + row * 34;
    g.strokeStyle = `rgba(255,255,255,${0.13 - row * 0.012})`;
    g.lineWidth = 2;
    g.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = wy + Math.sin(x * 0.018 + t * 1.7 + row * 1.9) * 3.2;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }

  // Ripples from bobber, splashes and rises
  for (const r of ripples) {
    g.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 * (1 - r.age / r.life))})`;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(r.x, r.y, 6 + r.age * 46, (6 + r.age * 46) * 0.3, 0, 0, Math.PI * 2);
    g.stroke();
  }

  drawDock(g, phase, t, spotIndex);
}

function drawDock(g, phase, t, spotIndex) {
  const deckY = WATER_Y - 26;
  // Pilings
  g.fillStyle = "#4a3421";
  for (const px of [46, 150, 254, 330]) {
    g.fillRect(px, deckY, 15, 96);
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(px, WATER_Y + 18 + Math.sin(t * 2 + px) * 2, 15, 3);
    g.fillStyle = "#4a3421";
  }
  // Deck planks
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? "#7a5636" : "#86613d";
    g.fillRect(8 + i * 42, deckY, 40, 13);
  }
  g.fillStyle = "#5d4026";
  g.fillRect(8, deckY + 13, 378, 6);
  // Lantern posts along the dock
  for (const [lx, seed] of [[36, 1], [196, 2], [362, 3]]) {
    g.fillStyle = "#3c2a18";
    g.fillRect(lx - 3, deckY - 92, 6, 92);
    g.fillRect(lx - 3, deckY - 92, 26, 5);
    lantern(g, lx + 20, deckY - 74, Math.max(phase.glow, 0.12), t, seed);
  }
  // Bucket and creel beside the fisher
  g.fillStyle = "#8a4f2c";
  g.beginPath();
  g.moveTo(150, deckY); g.lineTo(156, deckY - 30); g.lineTo(188, deckY - 30); g.lineTo(194, deckY);
  g.closePath(); g.fill();
  g.strokeStyle = "#5d3418"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(154, deckY - 16); g.lineTo(190, deckY - 16); g.stroke();
  g.fillStyle = "#a8793f";
  rr(g, 96, deckY - 26, 44, 26, 5); g.fill();
  g.strokeStyle = "#7c5626";
  for (let i = 1; i < 4; i++) {
    g.beginPath(); g.moveTo(96 + i * 11, deckY - 26); g.lineTo(96 + i * 11, deckY); g.stroke();
  }
  // Reeds at the shallows edge; more of them when that spot is chosen
  const reedCount = spotIndex === 0 ? 26 : 12;
  g.strokeStyle = "#2e6b4a";
  g.lineWidth = 3;
  for (let i = 0; i < reedCount; i++) {
    const rx = 392 + hash(i * 7) * 130;
    const sway = Math.sin(t * 1.6 + i * 1.3) * 5;
    const rh = 44 + hash(i * 11) * 42;
    g.beginPath();
    g.moveTo(rx, WATER_Y + 16);
    g.quadraticCurveTo(rx + sway * 0.4, WATER_Y + 16 - rh * 0.6, rx + sway, WATER_Y + 16 - rh);
    g.stroke();
    if (i % 4 === 0) {
      g.fillStyle = "#6b4a2a";
      g.beginPath();
      g.ellipse(rx + sway, WATER_Y + 12 - rh, 4, 11, sway * 0.02, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Lily pads
  for (let i = 0; i < 7; i++) {
    const lx = 470 + hash(i * 13) * 640;
    const ly = WATER_Y + 30 + hash(i * 17) * 120;
    g.fillStyle = "rgba(46,122,78,0.85)";
    g.beginPath();
    g.ellipse(lx, ly, 20 + hash(i) * 14, 6.5, 0, 0.5, Math.PI * 2 - 0.5);
    g.lineTo(lx, ly);
    g.closePath(); g.fill();
    if (i % 3 === 0) {
      g.fillStyle = "#f2a7c3";
      g.beginPath(); g.arc(lx + 6, ly - 4, 4.5, 0, Math.PI * 2); g.fill();
    }
  }
}

// The fisher, drawn standing at the dock's end. lean bends the whole
// figure toward the water while a fish is on; armTo is where the hands
// grip the rod, so the rod and body always agree.
export function drawFisher(g, x, deckY, t, lean, armTo) {
  const bob = Math.sin(t * 2) * 1.4;
  const hipX = x + lean * 14;
  const hipY = deckY - 62 + bob;
  const shoulderX = hipX + 6 + lean * 16;
  const shoulderY = hipY - 52;
  g.lineCap = "round";
  // Legs and boots
  g.strokeStyle = "#33475e";
  g.lineWidth = 11;
  g.beginPath(); g.moveTo(hipX, hipY); g.lineTo(x - 14, deckY - 4); g.stroke();
  g.beginPath(); g.moveTo(hipX, hipY); g.lineTo(x + 20, deckY - 4); g.stroke();
  g.fillStyle = "#26313d";
  g.fillRect(x - 26, deckY - 8, 24, 8);
  g.fillRect(x + 10, deckY - 8, 26, 8);
  // Coat
  g.beginPath();
  g.moveTo(shoulderX - 17, shoulderY - 6);
  g.quadraticCurveTo(shoulderX + 20, shoulderY - 4, hipX + 16, hipY + 16);
  g.lineTo(hipX - 15, hipY + 16);
  g.quadraticCurveTo(shoulderX - 19, shoulderY + 22, shoulderX - 17, shoulderY - 6);
  g.closePath();
  g.fillStyle = "#c9552e";
  g.fill();
  g.fillStyle = "#a83f1f";
  g.fillRect(hipX - 15, hipY + 6, 31, 7);
  // Scarf fluttering
  g.strokeStyle = "#f2c14e";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(shoulderX - 4, shoulderY + 2);
  g.quadraticCurveTo(shoulderX - 30, shoulderY + 8 + Math.sin(t * 3.2) * 4,
                     shoulderX - 44, shoulderY + 20 + Math.sin(t * 3.2 + 1) * 6);
  g.stroke();
  // Head, hat
  const headX = shoulderX + 4;
  const headY = shoulderY - 24;
  g.beginPath(); g.arc(headX, headY, 15, 0, Math.PI * 2);
  g.fillStyle = "#e8b48c";
  g.fill();
  g.beginPath(); g.arc(headX + 7, headY - 1, 2.2, 0, Math.PI * 2);
  g.fillStyle = "#26313d"; g.fill();
  g.fillStyle = "#7a5636";
  g.beginPath(); g.ellipse(headX, headY - 11, 25, 6, -0.08, 0, Math.PI * 2); g.fill();
  rr(g, headX - 14, headY - 27, 28, 17, 6);
  g.fillStyle = "#8a653f"; g.fill();
  g.fillStyle = "#c9552e";
  g.fillRect(headX - 14, headY - 15, 28, 5);
  // Arms reaching to the rod grip
  g.strokeStyle = "#b34a26";
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(shoulderX + 8, shoulderY + 8);
  g.quadraticCurveTo(shoulderX + 34, shoulderY + 26, armTo.x, armTo.y);
  g.stroke();
  g.strokeStyle = "#c9552e";
  g.beginPath();
  g.moveTo(shoulderX + 4, shoulderY + 14);
  g.quadraticCurveTo(shoulderX + 26, shoulderY + 38, armTo.x - 16, armTo.y + 9);
  g.stroke();
  g.beginPath(); g.arc(armTo.x, armTo.y, 6, 0, Math.PI * 2);
  g.fillStyle = "#e8b48c"; g.fill();
}

// One fish, nose pointing +x, centred on (x, y). len is body length in px;
// wiggle bends the tail, flip mirrors it. Patterns differ per species so
// the catch card and the fight both read at a glance.
export function drawFish(g, x, y, len, sp, wiggle = 0, flip = 1, alpha = 1) {
  const hgt = len * (sp.pattern === "eel" ? 0.16 : 0.30);
  g.save();
  g.globalAlpha = alpha;
  g.translate(x, y);
  g.scale(flip, 1);
  const bend = Math.sin(wiggle) * len * 0.06;
  // Tail fin
  g.beginPath();
  g.moveTo(-len * 0.42, bend * 0.4);
  g.quadraticCurveTo(-len * 0.66, -hgt * 0.85 + bend, -len * 0.7, -hgt * 0.7 + bend);
  g.quadraticCurveTo(-len * 0.6, bend, -len * 0.7, hgt * 0.7 + bend);
  g.quadraticCurveTo(-len * 0.66, hgt * 0.85 + bend, -len * 0.42, bend * 0.4);
  g.closePath();
  g.fillStyle = sp.fin;
  g.fill();
  // Body
  const grad = g.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.72, sp.body);
  grad.addColorStop(1, sp.belly);
  g.beginPath();
  g.moveTo(len * 0.5, 0);
  g.quadraticCurveTo(len * 0.28, -hgt, -len * 0.18, -hgt * 0.82 + bend * 0.3);
  g.quadraticCurveTo(-len * 0.46, -hgt * 0.4 + bend * 0.4, -len * 0.46, bend * 0.4);
  g.quadraticCurveTo(-len * 0.46, hgt * 0.4 + bend * 0.4, -len * 0.18, hgt * 0.82 + bend * 0.3);
  g.quadraticCurveTo(len * 0.28, hgt, len * 0.5, 0);
  g.closePath();
  g.fillStyle = grad;
  g.fill();
  g.save();
  g.clip();
  drawPattern(g, len, hgt, sp, bend);
  g.restore();
  // Dorsal + pectoral fins
  g.beginPath();
  g.moveTo(-len * 0.05, -hgt * 0.78);
  g.quadraticCurveTo(len * 0.08, -hgt * 1.35, len * 0.24, -hgt * 0.72);
  g.closePath();
  g.fillStyle = sp.fin;
  g.globalAlpha = alpha * 0.9;
  g.fill();
  g.beginPath();
  g.moveTo(len * 0.16, hgt * 0.3);
  g.quadraticCurveTo(len * 0.02, hgt * 0.95, -len * 0.1, hgt * 0.55);
  g.closePath(); g.fill();
  g.globalAlpha = alpha;
  // Gill curve and eye
  g.strokeStyle = "rgba(20,40,50,0.35)";
  g.lineWidth = Math.max(1.4, len * 0.014);
  g.beginPath();
  g.arc(len * 0.3, 0, hgt * 0.72, -1.1, 1.1);
  g.stroke();
  g.beginPath(); g.arc(len * 0.36, -hgt * 0.22, Math.max(2.4, len * 0.035), 0, Math.PI * 2);
  g.fillStyle = "#16232c"; g.fill();
  g.beginPath(); g.arc(len * 0.375, -hgt * 0.27, Math.max(1, len * 0.013), 0, Math.PI * 2);
  g.fillStyle = "#ffffff"; g.fill();
  if (sp.pattern === "whiskers") {
    g.strokeStyle = sp.fin;
    g.lineWidth = Math.max(1.6, len * 0.016);
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(len * 0.48, s * hgt * 0.12);
      g.quadraticCurveTo(len * 0.66, s * hgt * 0.5, len * 0.6, s * hgt * 0.95);
      g.stroke();
    }
  }
  g.restore();
}

function drawPattern(g, len, hgt, sp, bend) {
  g.save();
  if (sp.pattern === "bars") {
    g.fillStyle = "rgba(90,45,10,0.4)";
    for (let i = 0; i < 4; i++) {
      const bx = len * (0.22 - i * 0.17);
      g.beginPath();
      g.ellipse(bx, bend * 0.3, len * 0.045, hgt * 0.95, 0.18, 0, Math.PI * 2);
      g.fill();
    }
  } else if (sp.pattern === "stripe") {
    g.fillStyle = "rgba(70,100,60,0.55)";
    g.fillRect(-len * 0.5, -hgt * 0.16 + bend * 0.3, len, hgt * 0.32);
  } else if (sp.pattern === "spots" || sp.pattern === "moonspots") {
    g.fillStyle = sp.pattern === "spots" ? "rgba(240,230,170,0.75)" : "rgba(250,252,255,0.85)";
    for (let i = 0; i < 16; i++) {
      const px = -len * 0.42 + hash(i * 3 + len) * len * 0.8;
      const py = (hash(i * 7 + len) - 0.5) * hgt * 1.3 + bend * 0.3;
      g.beginPath(); g.arc(px, py, len * 0.022 + hash(i) * len * 0.02, 0, Math.PI * 2); g.fill();
    }
  } else if (sp.pattern === "patches") {
    g.fillStyle = "rgba(255,244,220,0.9)";
    for (let i = 0; i < 5; i++) {
      const px = -len * 0.36 + hash(i * 5 + 2) * len * 0.72;
      const py = (hash(i * 9 + 1) - 0.5) * hgt * 1.1;
      g.beginPath();
      g.ellipse(px, py, len * 0.11, hgt * 0.42, hash(i) * 1.2, 0, Math.PI * 2);
      g.fill();
    }
  } else if (sp.pattern === "scales") {
    g.strokeStyle = "rgba(255,230,190,0.5)";
    g.lineWidth = 1.6;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const px = -len * 0.4 + i * len * 0.12 + (row % 2) * len * 0.06;
        const py = -hgt * 0.45 + row * hgt * 0.45 + bend * 0.3;
        g.beginPath(); g.arc(px, py, len * 0.055, 0.15, Math.PI - 0.15); g.stroke();
      }
    }
  } else if (sp.pattern === "plates") {
    g.fillStyle = "rgba(230,238,244,0.8)";
    for (let i = 0; i < 6; i++) {
      const px = len * (0.3 - i * 0.14);
      g.beginPath();
      g.moveTo(px, -hgt * 0.5 + bend * 0.3);
      g.lineTo(px - len * 0.045, bend * 0.3);
      g.lineTo(px, hgt * 0.5 + bend * 0.3);
      g.lineTo(px + len * 0.045, bend * 0.3);
      g.closePath(); g.fill();
    }
  } else if (sp.pattern === "crown") {
    g.fillStyle = "rgba(255,255,240,0.95)";
    for (let i = 0; i < 3; i++) {
      const px = len * (0.3 - i * 0.09);
      g.beginPath();
      g.moveTo(px - len * 0.03, -hgt * 0.55);
      g.lineTo(px, -hgt * 1.05);
      g.lineTo(px + len * 0.03, -hgt * 0.55);
      g.closePath(); g.fill();
    }
    g.strokeStyle = "rgba(255,250,220,0.8)";
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-len * 0.46, bend * 0.4);
    g.quadraticCurveTo(0, -hgt * 0.25, len * 0.48, 0);
    g.stroke();
  } else if (sp.pattern === "eel") {
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(-len * 0.5, -hgt * 0.3 + bend * 0.3, len, hgt * 0.28);
  }
  g.restore();
}

export function drawBobber(g, x, y, t, dipped) {
  const bobY = y + Math.sin(t * 2.6) * 2.4 + (dipped ? 7 : 0);
  g.save();
  g.translate(x, bobY);
  g.rotate(Math.sin(t * 2.6) * 0.14);
  g.beginPath(); g.arc(0, 0, 9, Math.PI, 0); g.closePath();
  g.fillStyle = "#d64533"; g.fill();
  g.beginPath(); g.arc(0, 0, 9, 0, Math.PI); g.closePath();
  g.fillStyle = "#f6efdd"; g.fill();
  g.fillRect(-1.6, -20, 3.2, 12);
  g.beginPath(); g.arc(0, -21, 3.4, 0, Math.PI * 2);
  g.fillStyle = "#f2c14e"; g.fill();
  g.restore();
  return bobY;
}

export function drawParticles(g, particles) {
  for (const p of particles) {
    g.save();
    g.globalAlpha = Math.max(0, 1 - p.age / p.life);
    g.fillStyle = p.color;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    g.restore();
  }
}

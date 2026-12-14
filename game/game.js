"use strict";
/* Dawnwater — a fishing day. One-file canvas game, no external assets. */

const W = 1440, H = 900;
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* Seeded RNG so screenshot states and decor are stable. */
let seed = (Math.random() * 2 ** 31) >>> 0;
function rnd() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

/* ---------------- data ---------------- */
/* rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
   kg: [min,max] weight, val: coins per kg, str: fight strength 1..10,
   stam: stamina seconds-ish, depth: preferred zone 0 shore,1 mid,2 deep */
const SPECIES = [
  { id:"perch",    name:"Golden Perch",   rarity:0, kg:[0.2,1.1],  val:26,  str:2, stam:5,  depth:0, body:"#d9a441", belly:"#f6e3ae", fin:"#b97f26", pat:"stripes" },
  { id:"roach",    name:"Silver Roach",   rarity:0, kg:[0.15,0.8], val:22,  str:1, stam:4,  depth:0, body:"#b9c6cc", belly:"#eef4f6", fin:"#8fa3ab", pat:"plain" },
  { id:"bream",    name:"Bronze Bream",   rarity:0, kg:[0.4,2.2],  val:24,  str:3, stam:7,  depth:1, body:"#a98a52", belly:"#e5d3a3", fin:"#7d6536", pat:"plain" },
  { id:"carp",     name:"Mirror Carp",    rarity:1, kg:[1.0,5.5],  val:34,  str:5, stam:11, depth:1, body:"#c08a3e", belly:"#f0d9a8", fin:"#8f6224", pat:"scales" },
  { id:"tench",    name:"Velvet Tench",   rarity:1, kg:[0.6,3.0],  val:38,  str:4, stam:9,  depth:0, body:"#5d7a45", belly:"#cfe0ae", fin:"#42592f", pat:"plain" },
  { id:"pike",     name:"River Pike",     rarity:1, kg:[1.2,6.5],  val:42,  str:6, stam:10, depth:1, body:"#6d8f57", belly:"#e3eecb", fin:"#4c6b3a", pat:"spots" },
  { id:"trout",    name:"Rainbow Trout",  rarity:2, kg:[0.5,3.4],  val:64,  str:5, stam:9,  depth:1, body:"#7fa8b8", belly:"#f6d9d2", fin:"#e08a7a", pat:"rainbow" },
  { id:"catfish",  name:"Mud Catfish",    rarity:2, kg:[2.0,11.0], val:46,  str:7, stam:15, depth:2, body:"#5c5a68", belly:"#c9c4b8", fin:"#3f3d4a", pat:"whiskers" },
  { id:"zander",   name:"Glass Zander",   rarity:2, kg:[0.8,4.6],  val:72,  str:6, stam:11, depth:2, body:"#93a88e", belly:"#eef0da", fin:"#67795f", pat:"stripes" },
  { id:"salmon",   name:"Dawn Salmon",    rarity:3, kg:[2.2,9.5],  val:105, str:8, stam:14, depth:2, body:"#c97b63", belly:"#f7e3d3", fin:"#9c5540", pat:"spots" },
  { id:"sturgeon", name:"Old Sturgeon",   rarity:3, kg:[6.0,24.0], val:88,  str:9, stam:20, depth:2, body:"#7d7f72", belly:"#e8e6d4", fin:"#585a4e", pat:"plates" },
  { id:"koi",      name:"Ember Koi",      rarity:3, kg:[1.0,4.2],  val:150, str:5, stam:10, depth:0, body:"#e8e2d4", belly:"#fff8ec", fin:"#e0642e", pat:"koi" },
  { id:"moonfish", name:"Moonfish",       rarity:4, kg:[0.8,2.6],  val:340, str:6, stam:12, depth:2, body:"#cfd8ea", belly:"#ffffff", fin:"#9fb4d8", pat:"glow" },
  { id:"leviathan",name:"The Leviathan",  rarity:4, kg:[18.0,42.0],val:210, str:10,stam:26, depth:2, body:"#3d5a66", belly:"#b8d4d0", fin:"#27414c", pat:"plates" },
];
const RARITY = ["Common","Uncommon","Rare","Epic","Legendary"];
const RARITY_CLASS = ["rarity-common","rarity-uncommon","rarity-rare","rarity-epic","rarity-legendary"];

const LOCATIONS = [
  { id:"millpond", name:"Millpond",     sub:"calm · perch & tench", cost:0,
    sky:[["#2c4a6e","#e8906a"],["#7fb2d9","#f7d9a8"]], water:["#2e6b7a","#173f52"], hill:"#33506b",
    table:{perch:26,roach:24,bream:18,tench:14,carp:10,koi:3,trout:3,pike:2} },
  { id:"river", name:"River Bend",      sub:"current · pike & trout", cost:350,
    sky:[["#274b63","#f0a05e"],["#86b8cf","#f9e2b0"]], water:["#2a7a72","#14424a"], hill:"#2c5548",
    table:{roach:10,bream:12,pike:20,trout:18,carp:12,zander:12,salmon:8,perch:8} },
  { id:"deeplake", name:"Deep Lake",    sub:"dark water · legends", cost:900,
    sky:[["#1e3454","#d97e5a"],["#6d9cc4","#f2cf9e"]], water:["#1d4e6e","#0d2c44"], hill:"#243d59",
    table:{bream:8,catfish:18,zander:18,salmon:16,sturgeon:14,moonfish:5,leviathan:3,carp:10,pike:8} },
];

const RODS = [
  { name:"Bamboo Rod",   cast:760,  reel:26, desc:"The old faithful. Short casts, slow reel." },
  { name:"Willow Rod",   cast:900,  reel:32, desc:"Longer reach into the mid water." },
  { name:"Carbon Rod",   cast:1040, reel:39, desc:"Light, stiff, casts to the deep edge." },
  { name:"Master Rod",   cast:1180, reel:47, desc:"Tournament carbon. The whole lake is yours." },
];
const ROD_COST = [0, 220, 560, 1200];
const LINES = [
  { name:"Twine Line",   cap:62,  desc:"Snaps if you bully it. Ease off on surges." },
  { name:"Braided Line", cap:76,  desc:"Forgiving under a hard run." },
  { name:"Steel Leader", cap:90,  desc:"Built for pike teeth and sturgeon." },
  { name:"Titan Line",   cap:104, desc:"Nearly unbreakable. Nearly." },
];
const LINE_COST = [0, 180, 480, 1000];
const BAITS = [
  { id:"worm",    name:"Worm",        price:2,  bite:1.0, rare:0,    icon:"🪱", desc:"Honest bait. Fish bite at the usual pace." },
  { id:"spinner", name:"Spinner Lure",price:9,  bite:0.72,rare:0.6,  icon:"✨", desc:"Flashy. Faster bites, better fish. Not consumed on a miss." },
  { id:"glow",    name:"Glow Bait",   price:22, bite:0.85,rare:1.6,  icon:"🌕", desc:"Phosphor paste. Rare fish cannot resist it." },
];
const GOAL_COINS = 2500;

/* ---------------- state ---------------- */
const S = {
  mode: "title",           // title|idle|charging|casting|waiting|bite|reeling|caught|dayend
  coins: 40, totalEarned: 0, day: 1, clock: 360, // minutes from midnight, 06:00
  loc: 0, unlocked: [true, false, false],
  rod: 0, line: 0, baitIdx: 0, bait: { worm: 12, spinner: 0, glow: 0 },
  collection: {},          // id -> {count, bestKg}
  today: [],               // {name, kg, coins, rarity}
  totalCaught: 0, bestKg: 0, goalDone: false, sound: true,
  aimX: 880, power: 0, powerDir: 1,
  bobber: null,            // {x,y,vx,vy,landX,perfect,state}
  waitT: 0, biteAt: 0, nibbleAt: 0, biteWindow: 0, hooked: null,
  fight: null,             // {sp, kg, dist, tension, stam, slackT, surgeT, surge}
  msg: "", toastT: 0, panel: null, time: 0,
  ripples: [], particles: [], shadows: [], birds: [],
};
function save() {
  try {
    localStorage.setItem("dawnwater-save", JSON.stringify({
      coins:S.coins, totalEarned:S.totalEarned, day:S.day, loc:S.loc, unlocked:S.unlocked,
      rod:S.rod, line:S.line, baitIdx:S.baitIdx, bait:S.bait, collection:S.collection,
      totalCaught:S.totalCaught, bestKg:S.bestKg, goalDone:S.goalDone, sound:S.sound,
    }));
  } catch (e) { /* storage unavailable: play session-only */ }
}
function load() {
  try {
    const raw = localStorage.getItem("dawnwater-save");
    if (!raw) return;
    const d = JSON.parse(raw);
    for (const k of ["coins","totalEarned","day","loc","unlocked","rod","line","baitIdx","bait",
                     "collection","totalCaught","bestKg","goalDone","sound"])
      if (d[k] !== undefined) S[k] = d[k];
  } catch (e) { /* fresh start */ }
}

/* ---------------- audio (tiny synth, no assets) ---------------- */
let AC = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === "suspended") AC.resume();
  return AC;
}
function tone(freq, dur, type, gain, slideTo) {
  if (!S.sound) return;
  const ac = audio(); if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || "sine"; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
function noiseBurst(dur, gain, freq) {
  if (!S.sound) return;
  const ac = audio(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 900;
  const g = ac.createGain(); g.gain.value = gain || 0.12;
  src.connect(f).connect(g).connect(ac.destination); src.start();
}
const sfx = {
  cast:  () => noiseBurst(0.35, 0.05, 1600),
  splash:() => noiseBurst(0.28, 0.14, 700),
  nibble:() => tone(620, 0.09, "sine", 0.04),
  bite:  () => { tone(880, 0.12, "triangle", 0.1); setTimeout(() => tone(1174, 0.16, "triangle", 0.1), 90); },
  hook:  () => noiseBurst(0.18, 0.12, 1100),
  reel:  () => tone(1900 + Math.random() * 500, 0.03, "square", 0.012),
  snap:  () => { tone(1400, 0.2, "sawtooth", 0.07, 300); noiseBurst(0.15, 0.1, 2400); },
  escape:() => tone(520, 0.3, "sine", 0.06, 240),
  coin:  () => { tone(1320, 0.09, "triangle", 0.07); setTimeout(() => tone(1760, 0.14, "triangle", 0.07), 70); },
  fanfare:() => [523,659,784,1046].forEach((f,i) => setTimeout(() => tone(f, 0.22, "triangle", 0.09), i * 110)),
};

/* ---------------- scene geometry ---------------- */
const HORIZON = 552;                 // water surface line
const DOCK_X = 318, DOCK_Y = 648;    // end of dock, angler feet
const ROD_BASE = { x: 292, y: 556 };
function rodTip(bend) {
  const a = -0.72 + (bend || 0) * 0.38;           // angle, bends toward water under load
  const len = 300;
  return { x: ROD_BASE.x + Math.cos(a) * len, y: ROD_BASE.y + Math.sin(a) * len };
}
function zoneOf(x) { return x < 720 ? 0 : x < 1060 ? 1 : 2; }
const ZONE_NAMES = ["shallows", "mid water", "deep water"];

function dayT() { return clamp((S.clock - 360) / (1200 - 360), 0, 1); } // 06:00..20:00
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(",")})`;
}
/* sky keyframes: dawn, morning, afternoon, dusk */
function skyColors() {
  const t = dayT(), loc = LOCATIONS[S.loc];
  const dawn = loc.sky[0], day = loc.sky[1];
  const dusk = ["#2a3358", "#e2703a"];
  if (t < 0.22) return [mixColor(dawn[0], day[0], t/0.22), mixColor(dawn[1], day[1], t/0.22)];
  if (t > 0.8)  return [mixColor(day[0], dusk[0], (t-0.8)/0.2), mixColor(day[1], dusk[1], (t-0.8)/0.2)];
  return day;
}

/* deterministic decor per location */
function decorRand(n) { let s = (S.loc + 1) * 7919 + n * 104729; s = Math.imul(s ^ (s >>> 15), 2246822519); return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }

function drawScene(dt) {
  const loc = LOCATIONS[S.loc];
  const [skyTop, skyBot] = skyColors();
  const t = S.time;

  /* sky */
  let g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, skyTop); g.addColorStop(1, skyBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON);

  /* sun on an arc */
  const dtDay = dayT();
  const sunX = lerp(240, 1240, dtDay), sunY = HORIZON - 60 - Math.sin(dtDay * Math.PI) * 330;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  sunGlow.addColorStop(0, "rgba(255,214,140,.85)");
  sunGlow.addColorStop(0.25, "rgba(255,180,90,.35)");
  sunGlow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = sunGlow; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = "#fff0c8";
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();

  /* clouds */
  ctx.fillStyle = "rgba(255,240,220,.5)";
  for (let i = 0; i < 7; i++) {
    const cx = ((decorRand(i) * 1600 + t * (4 + i)) % 1700) - 130;
    const cy = 60 + decorRand(i + 20) * 210, s = 0.7 + decorRand(i + 40) * 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46 * s, cy + 6 * s, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 50 * s, cy + 8 * s, 46 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* mountains + treeline */
  ctx.fillStyle = mixColor(loc.hill, "#16283c", 0.35);
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 90) {
    const peak = 120 + decorRand(x / 90 + 3) * 170;
    ctx.lineTo(x + 45, HORIZON - peak); ctx.lineTo(x + 90, HORIZON - 40 - decorRand(x / 90 + 9) * 60);
  }
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();

  ctx.fillStyle = mixColor(loc.hill, "#0d1d2c", 0.55);
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 26) {
    const h = 34 + decorRand(x / 26 + 60) * 58;
    ctx.lineTo(x + 13, HORIZON - h); ctx.lineTo(x + 26, HORIZON - 12);
  }
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill();

  /* water */
  g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, loc.water[0]); g.addColorStop(1, loc.water[1]);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);

  /* depth shading: darker to the right */
  g = ctx.createLinearGradient(420, 0, W, 0);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(2,10,24,.42)");
  ctx.fillStyle = g; ctx.fillRect(420, HORIZON, W - 420, H - HORIZON);

  /* sun glitter path */
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 46; i++) {
    const yy = HORIZON + 8 + (i / 46) * (H - HORIZON - 30);
    const spread = 26 + (yy - HORIZON) * 0.55;
    const xx = sunX + Math.sin(t * 1.7 + i * 2.3) * spread * 0.7 + (decorRand(i + 90) - 0.5) * spread;
    const wdt = 14 + decorRand(i + 120) * 44 * (0.4 + (yy - HORIZON) / 380);
    ctx.fillStyle = `rgba(255,196,110,${0.16 * (1 - (yy - HORIZON) / 420)})`;
    ctx.beginPath(); ctx.ellipse(xx, yy, wdt, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  /* gentle wave lines */
  ctx.strokeStyle = "rgba(210,235,245,.14)"; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const yy = HORIZON + 16 + i * 15 + Math.sin(t * 0.9 + i) * 2;
    const off = (t * (14 + i * 1.5) + decorRand(i + 150) * 300) % 340;
    ctx.beginPath();
    for (let x = -340 + off; x < W; x += 340) {
      ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + 60, yy - 4, x + 130, yy);
    }
    ctx.stroke();
  }

  /* fish shadows */
  for (const sh of S.shadows) {
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.scale(sh.dir, 1);
    ctx.fillStyle = "rgba(6,24,36,.5)";
    const wig = Math.sin(t * 6 + sh.ph) * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, sh.len / 2, sh.len * 0.16, wig * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-sh.len / 2, 0);
    ctx.lineTo(-sh.len / 2 - sh.len * 0.24, -sh.len * 0.16 + wig * 22);
    ctx.lineTo(-sh.len / 2 - sh.len * 0.24, sh.len * 0.16 + wig * 22);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* ripples */
  for (const rp of S.ripples) {
    ctx.strokeStyle = `rgba(220,242,250,${rp.a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }

  drawDockAndAngler(t);
  drawLineAndBobber(t);

  /* aim ring */
  if ((S.mode === "idle" || S.mode === "charging") && !S.panel) {
    const ax = S.aimX, ay = HORIZON + 26;
    const pulse = 1 + Math.sin(t * 4) * 0.07;
    ctx.strokeStyle = "rgba(255,217,122,.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ax, ay, 44 * pulse, 13 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,217,122,.4)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(ax, ay, 66 * pulse, 19 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,243,218,.95)";
    ctx.font = "600 15px 'Segoe UI', Arial"; ctx.textAlign = "center";
    ctx.fillText(ZONE_NAMES[zoneOf(ax)], ax, ay + 42);
    /* dotted guide from rod tip */
    const tip = rodTip(0.06);
    ctx.strokeStyle = "rgba(255,243,218,.28)"; ctx.setLineDash([3, 9]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + ax) / 2, Math.min(tip.y, ay) - 190, ax, ay);
    ctx.stroke(); ctx.setLineDash([]);
  }

  /* foreground reeds */
  ctx.strokeStyle = "rgba(16,42,34,.9)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = decorRand(i + 200) * W;
    if (x > 330 && x < 1250) continue;
    const h = 60 + decorRand(i + 230) * 110;
    const sway = Math.sin(t * 1.3 + i * 1.7) * 7;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - h * 0.6, x + sway, H - h); ctx.stroke();
  }

  /* particles */
  for (const p of S.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  /* vignette */
  g = ctx.createRadialGradient(W/2, H/2, H * 0.42, W/2, H/2, H * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(3,10,18,.38)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function drawDockAndAngler(t) {
  /* dock */
  ctx.fillStyle = "#4a3524";
  ctx.fillRect(0, DOCK_Y, DOCK_X + 26, 16);
  ctx.fillStyle = "#5d4330";
  for (let x = 6; x < DOCK_X + 20; x += 34) ctx.fillRect(x, DOCK_Y, 28, 16);
  ctx.fillStyle = "#3a2a1c";
  for (const px of [40, 150, 262, 330]) ctx.fillRect(px, DOCK_Y + 14, 14, 150);
  /* tackle box + bucket */
  ctx.fillStyle = "#8a4b2a"; ctx.fillRect(96, DOCK_Y - 30, 58, 30);
  ctx.fillStyle = "#a55d34"; ctx.fillRect(96, DOCK_Y - 38, 58, 10);
  ctx.fillStyle = "#7d8b94";
  ctx.beginPath(); ctx.moveTo(196, DOCK_Y - 34); ctx.lineTo(232, DOCK_Y - 34);
  ctx.lineTo(227, DOCK_Y); ctx.lineTo(201, DOCK_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(160,210,225,.8)";
  ctx.beginPath(); ctx.ellipse(214, DOCK_Y - 34, 18, 4, 0, 0, Math.PI * 2); ctx.fill();

  /* angler */
  const ax = 268, ay = DOCK_Y;
  const bob = Math.sin(t * 1.6) * 1.6;
  const bend = S.mode === "reeling" && S.fight ? clamp(S.fight.tension / 110, 0, 1) : 0.06;
  ctx.strokeStyle = "#22303e"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax, ay - 62 + bob); ctx.lineTo(ax - 8, ay); ctx.stroke();      // back leg
  ctx.beginPath(); ctx.moveTo(ax, ay - 62 + bob); ctx.lineTo(ax + 16, ay); ctx.stroke();     // front leg
  ctx.strokeStyle = "#c8552e"; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(ax, ay - 118 + bob); ctx.lineTo(ax + 4, ay - 60 + bob); ctx.stroke(); // torso
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(ax + 2, ay - 138 + bob, 17, 0, Math.PI * 2); ctx.fill();           // head
  ctx.fillStyle = "#e3c878";                                                                  // hat
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 148 + bob, 30, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 2, ay - 150 + bob, 17, Math.PI, 0); ctx.fill();
  /* arms to rod grip */
  ctx.strokeStyle = "#b34a28"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 108 + bob); ctx.lineTo(ROD_BASE.x - 6, ROD_BASE.y + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 102 + bob); ctx.lineTo(ROD_BASE.x + 22, ROD_BASE.y - 6); ctx.stroke();

  /* rod */
  const tip = rodTip(bend);
  const mid = { x: (ROD_BASE.x + tip.x) / 2 + 14, y: (ROD_BASE.y + tip.y) / 2 - 12 - bend * 26 };
  ctx.strokeStyle = "#2e2018"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(ROD_BASE.x - 34, ROD_BASE.y + 34);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ROD_BASE.x, ROD_BASE.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  /* reel */
  ctx.fillStyle = "#39434c";
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 8, ROD_BASE.y + 18, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c8d4dc"; ctx.lineWidth = 3;
  const spin = S.mode === "reeling" && inputHeld ? t * 22 : 0.6;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x + 8, ROD_BASE.y + 18);
  ctx.lineTo(ROD_BASE.x + 8 + Math.cos(spin) * 15, ROD_BASE.y + 18 + Math.sin(spin) * 15);
  ctx.stroke();
}

function drawLineAndBobber(t) {
  const bend = S.mode === "reeling" && S.fight ? clamp(S.fight.tension / 110, 0, 1) : 0.06;
  const tip = rodTip(bend);
  let end = null;
  if (S.bobber) end = { x: S.bobber.x, y: S.bobber.y };
  else if (S.mode === "reeling" && S.fight) end = { x: S.fight.x, y: S.fight.y };
  if (!end) return;
  const sag = S.mode === "reeling" ? 6 : 46;
  ctx.strokeStyle = "rgba(240,248,252,.75)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();

  if (S.bobber && S.mode !== "casting") {
    const b = S.bobber;
    const dip = b.dip || 0;
    ctx.fillStyle = "#e8e2d4";
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d84a35";
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(b.x - 1.5, b.y + dip - 20, 3, 12);
    if (S.mode === "bite") {
      ctx.fillStyle = "#ffd97a";
      ctx.font = "900 52px 'Segoe UI', Arial"; ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(60,30,0,.8)"; ctx.lineWidth = 6;
      const yy = b.y - 64 + Math.sin(t * 18) * 4;
      ctx.strokeText("!", b.x, yy); ctx.fillText("!", b.x, yy);
    }
  }
  if (S.mode === "reeling" && S.fight) {
    const f = S.fight;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(Math.sin(t * 9) * 0.35);
    drawFishShape(ctx, f.sp, f.len, false);
    ctx.restore();
  }
}

/* parametric fish, drawn facing +x, centered at origin */
function drawFishShape(c, sp, len, silhouette) {
  const hgt = len * (sp.id === "leviathan" || sp.id === "sturgeon" ? 0.30 : 0.38);
  const body = silhouette ? "#0a2233" : sp.body;
  const belly = silhouette ? "#0a2233" : sp.belly;
  const fin = silhouette ? "#0a2233" : sp.fin;
  /* tail */
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(-len * 0.42, 0);
  c.quadraticCurveTo(-len * 0.62, -hgt * 0.62, -len * 0.66, -hgt * 0.78);
  c.quadraticCurveTo(-len * 0.56, 0, -len * 0.66, hgt * 0.78);
  c.quadraticCurveTo(-len * 0.62, hgt * 0.62, -len * 0.42, 0);
  c.fill();
  /* dorsal fin */
  c.beginPath();
  c.moveTo(-len * 0.18, -hgt * 0.42);
  c.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.22, -hgt * 0.40);
  c.quadraticCurveTo(0, -hgt * 0.30, -len * 0.18, -hgt * 0.42);
  c.fill();
  /* body */
  const g = c.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, body); g.addColorStop(0.55, body); g.addColorStop(1, belly);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-len * 0.48, 0);
  c.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.30, -hgt * 0.34);
  c.quadraticCurveTo(len * 0.52, -hgt * 0.10, len * 0.52, 0);
  c.quadraticCurveTo(len * 0.52, hgt * 0.10, len * 0.30, hgt * 0.34);
  c.quadraticCurveTo(-len * 0.1, hgt * 0.58, -len * 0.48, 0);
  c.fill();
  if (!silhouette) {
    c.save();
    c.beginPath();
    c.moveTo(-len * 0.48, 0);
    c.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.30, -hgt * 0.34);
    c.quadraticCurveTo(len * 0.52, 0, len * 0.30, hgt * 0.34);
    c.quadraticCurveTo(-len * 0.1, hgt * 0.58, -len * 0.48, 0);
    c.clip();
    if (sp.pat === "stripes") {
      c.fillStyle = "rgba(30,40,30,.35)";
      for (let i = 0; i < 5; i++) c.fillRect(-len * 0.34 + i * len * 0.15, -hgt / 2, len * 0.055, hgt);
    } else if (sp.pat === "spots" || sp.pat === "scales") {
      c.fillStyle = "rgba(255,255,255,.28)";
      for (let i = 0; i < 26; i++) {
        const px = -len * 0.4 + ((i * 37) % 80) / 100 * len;
        const py = (((i * 53) % 70) / 100 - 0.35) * hgt;
        c.beginPath(); c.arc(px, py, len * 0.022, 0, Math.PI * 2); c.fill();
      }
    } else if (sp.pat === "rainbow") {
      const rg = c.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
      rg.addColorStop(0, "rgba(90,160,90,.0)"); rg.addColorStop(0.45, "rgba(232,110,140,.55)");
      rg.addColorStop(0.62, "rgba(240,190,90,.5)"); rg.addColorStop(1, "rgba(90,160,90,0)");
      c.fillStyle = rg; c.fillRect(-len / 2, -hgt / 2, len, hgt);
    } else if (sp.pat === "koi") {
      c.fillStyle = "#e0642e";
      for (const [px, py, pr] of [[-0.25,-0.1,0.16],[0.05,0.12,0.13],[0.3,-0.14,0.1],[-0.02,-0.22,0.09]]) {
        c.beginPath(); c.ellipse(px * len, py * hgt * 2, pr * len, pr * len * 0.6, 0.4, 0, Math.PI * 2); c.fill();
      }
    } else if (sp.pat === "plates") {
      c.fillStyle = "rgba(240,240,220,.5)";
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.ellipse(-len * 0.36 + i * len * 0.12, -hgt * 0.18, len * 0.035, hgt * 0.09, 0, 0, Math.PI * 2);
        c.fill();
      }
    } else if (sp.pat === "glow") {
      c.fillStyle = "rgba(190,220,255,.75)";
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.arc(-len * 0.36 + i * len * 0.095, Math.sin(i * 1.4) * hgt * 0.16, len * 0.02, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
    /* gill + eye + mouth */
    c.strokeStyle = "rgba(20,30,30,.4)"; c.lineWidth = Math.max(1.5, len * 0.012);
    c.beginPath(); c.arc(len * 0.26, 0, hgt * 0.34, -1.1, 1.1); c.stroke();
    c.fillStyle = "#14202a";
    c.beginPath(); c.arc(len * 0.38, -hgt * 0.12, Math.max(2, len * 0.028), 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff";
    c.beginPath(); c.arc(len * 0.39, -hgt * 0.14, Math.max(1, len * 0.01), 0, Math.PI * 2); c.fill();
    if (sp.pat === "whiskers") {
      c.strokeStyle = "rgba(230,230,220,.8)"; c.lineWidth = 2;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(len * 0.5, hgt * 0.08 * s);
        c.quadraticCurveTo(len * 0.66, hgt * 0.3 * s, len * 0.6, hgt * 0.55 * s); c.stroke();
      }
    }
    /* pectoral fin */
    c.fillStyle = fin;
    c.beginPath();
    c.moveTo(len * 0.16, hgt * 0.16);
    c.quadraticCurveTo(len * 0.02, hgt * 0.52, -len * 0.1, hgt * 0.5);
    c.quadraticCurveTo(len * 0.02, hgt * 0.28, len * 0.16, hgt * 0.16);
    c.fill();
  }
}

/* ---------------- helpers ---------------- */
let inputHeld = false;
function toast(text, secs) {
  const el = $("toast"); el.textContent = text; el.classList.add("show");
  S.toastT = secs || 2.6;
}
function fmtClock(mins) {
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60);
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}
function splash(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x, y, vx: rr(-90, 90), vy: rr(-210, -60),
      r: rr(1.6, 3.6), life: rr(0.5, 1), color: color || "rgba(215,240,250,.9)",
    });
  }
  S.ripples.push({ x, y: y + 4, r: 8, a: 0.55 });
}
function advanceClock(mins) { S.clock += mins; }

function currentBait() { return BAITS[S.baitIdx]; }
function ensureBait() {
  if (S.bait[currentBait().id] > 0) return true;
  const idx = BAITS.findIndex(b => S.bait[b.id] > 0);
  if (idx >= 0) { S.baitIdx = idx; return true; }
  if (S.coins >= BAITS[0].price) { toast("Out of bait — buy more in the shop (B)"); openPanel("shop"); return false; }
  S.bait.worm += 6;
  toast("The tackle shop slips you 6 worms. Go earn your keep!");
  return true;
}

function pickSpecies(zone, perfect) {
  const table = LOCATIONS[S.loc].table;
  const bait = currentBait();
  const goldenHour = S.clock < 480 || S.clock > 1080;
  let total = 0; const weights = [];
  for (const sp of SPECIES) {
    let w = table[sp.id] || 0;
    if (!w) { weights.push(0); continue; }
    const dz = Math.abs(sp.depth - zone);
    w *= dz === 0 ? 2.3 : dz === 1 ? 0.65 : 0.22;
    w *= 1 + bait.rare * sp.rarity * 0.55;
    if (perfect) w *= 1 + sp.rarity * 0.4;
    if (goldenHour) w *= 1 + sp.rarity * 0.22;
    weights.push(w); total += w;
  }
  let roll = rnd() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

/* ---------------- flow ---------------- */
function startGame() {
  $("title").classList.add("hidden");
  if (S.mode === "title") S.mode = "idle";
  updateHUD(); renderLocations();
}
function startCharge() {
  if (!ensureBait()) return;
  S.mode = "charging"; S.power = 0; S.powerDir = 1;
  $("power-wrap").classList.remove("hidden");
}
function releaseCast() {
  const p = S.power;
  $("power-wrap").classList.add("hidden");
  const perfect = p >= 0.72 && p <= 0.86;
  const maxX = 400 + RODS[S.rod].cast;
  let landX = perfect ? S.aimX
    : clamp(400 + (S.aimX - 400) * (0.35 + 0.85 * p), 430, Math.min(maxX, 1390));
  const bait = currentBait();
  if (bait.id !== "spinner") S.bait[bait.id] = Math.max(0, S.bait[bait.id] - 1);
  advanceClock(18);
  const tip = rodTip(0.06);
  S.bobber = { x: tip.x, y: tip.y, landX, perfect, t: 0, dur: 0.85, dip: 0,
               sx: tip.x, sy: tip.y };
  S.mode = "casting";
  sfx.cast();
  updateHUD();
}
function bobberLanded() {
  const b = S.bobber;
  b.x = b.landX; b.y = HORIZON + 26;
  splash(b.x, b.y, 16); sfx.splash();
  if (b.perfect) toast("Perfect cast! Fish are curious…");
  const bait = currentBait();
  const zone = zoneOf(b.landX);
  let wait = rr(2.4, 6.5) * bait.bite * (b.perfect ? 0.55 : 1) * (zone === 2 ? 1.15 : 1);
  S.biteAt = S.time + wait;
  S.nibbleAt = S.time + wait * rr(0.35, 0.7);
  S.mode = "waiting";
  /* curious shadows drift toward the bobber */
  S.shadows = [];
  const n = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    S.shadows.push({
      x: clamp(b.landX + rr(-320, 320), 420, 1380), y: HORIZON + rr(46, 120),
      len: rr(46, 110), dir: rnd() < 0.5 ? -1 : 1, ph: rr(0, 6), speed: rr(14, 30),
    });
  }
}
function startBite() {
  const zone = zoneOf(S.bobber.landX);
  S.hooked = pickSpecies(zone, S.bobber.perfect);
  S.biteWindow = clamp(1.05 - S.hooked.rarity * 0.11, 0.55, 1.05);
  S.mode = "bite";
  splash(S.bobber.x, S.bobber.y, 12); sfx.bite();
}
function hookFish() {
  const sp = S.hooked;
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(rnd(), 1.6);
  const distM = Math.max(6, (S.bobber.landX - 400) / 26);
  S.fight = {
    sp, kg, dist: distM, startDist: distM, landX: S.bobber.landX,
    tension: 18, stam: sp.stam, stamMax: sp.stam, slackT: 0,
    surgeT: rr(1.6, 3.2), surge: 0, x: S.bobber.x, y: HORIZON + 56,
    len: clamp(58 + Math.cbrt(kg) * 48, 62, 250), reelClickT: 0,
  };
  S.bobber = null; S.shadows = [];
  S.mode = "reeling";
  $("reel-wrap").classList.remove("hidden");
  splash(S.fight.x, S.fight.y, 22); sfx.hook();
  toast("Hooked! Hold to reel — mind the tension.");
}
function endFight(result) {
  const f = S.fight;
  $("reel-wrap").classList.add("hidden");
  advanceClock(12);
  if (result === "caught") {
    const coins = Math.max(2, Math.round(f.kg * f.sp.val * (1 + f.sp.rarity * 0.15)));
    S.coins += coins; S.totalEarned += coins; S.totalCaught++;
    S.bestKg = Math.max(S.bestKg, f.kg);
    const rec = S.collection[f.sp.id] || { count: 0, bestKg: 0 };
    const isNew = rec.count === 0;
    const isBest = f.kg > rec.bestKg;
    rec.count++; rec.bestKg = Math.max(rec.bestKg, f.kg);
    S.collection[f.sp.id] = rec;
    S.today.push({ name: f.sp.name, kg: f.kg, coins, rarity: f.sp.rarity });
    showCatchCard(f, coins, isNew, isBest);
    S.mode = "caught";
    if (f.sp.rarity >= 3) sfx.fanfare(); else sfx.coin();
    if (!S.goalDone && S.totalEarned >= GOAL_COINS) {
      S.goalDone = true;
      setTimeout(() => toast("★ Master Angler! 2,500 coins earned. The lake is yours.", 5), 600);
    }
  } else if (result === "snap") {
    if (currentBait().id === "spinner" && S.bait.spinner > 0) S.bait.spinner--;
    toast("The line snapped! The " + f.sp.name + " is gone.", 3.4);
    sfx.snap(); S.mode = "idle";
  } else {
    toast("It slipped the hook…", 2.8);
    sfx.escape(); S.mode = "idle";
  }
  S.fight = null; S.hooked = null;
  save(); updateHUD();
  if (S.mode === "idle") maybeDayEnd();
}
function maybeDayEnd() {
  if (S.clock < 1200) return;
  S.mode = "dayend";
  const earned = S.today.reduce((a, c) => a + c.coins, 0);
  const best = S.today.slice().sort((a, b) => b.kg - a.kg)[0];
  $("dayend-title").textContent = "Day " + S.day + " — dusk";
  $("dayend-body").innerHTML =
    `<p class="big-line">${S.today.length} fish · <b>${earned} coins</b> today</p>` +
    (best ? `<p>Best catch: <b>${best.name}</b> at ${best.kg.toFixed(1)} kg</p>` : `<p>No fish today. The lake keeps its secrets.</p>`) +
    `<p>Collection: <b>${Object.keys(S.collection).length} / ${SPECIES.length}</b> species · Total earned: <b>${S.totalEarned}</b> / ${GOAL_COINS}</p>` +
    (S.goalDone ? `<p>★ Master Angler — now hunt the legendary ones.</p>` : ``);
  $("dayend").classList.remove("hidden");
}
function nextDay() {
  $("dayend").classList.add("hidden");
  S.day++; S.clock = 360; S.today = []; S.mode = "idle";
  toast("Day " + S.day + " — first light on the " + LOCATIONS[S.loc].name + ".");
  save(); updateHUD();
}
function showCatchCard(f, coins, isNew, isBest) {
  $("catch-kicker").textContent = RARITY[f.sp.rarity].toUpperCase() + " CATCH";
  $("catch-kicker").className = "catch-kicker " + RARITY_CLASS[f.sp.rarity];
  $("catch-name").textContent = f.sp.name;
  const cm = Math.max(12, Math.round(27 * Math.cbrt(f.kg) * rr(0.94, 1.06)));
  $("catch-meta").textContent = f.kg.toFixed(2) + " kg · " + cm + " cm · " + LOCATIONS[S.loc].name;
  $("catch-value").textContent = "+" + coins + " coins";
  const trophy = f.kg > f.sp.kg[0] + (f.sp.kg[1] - f.sp.kg[0]) * 0.85;
  $("catch-note").textContent = isNew ? "New species for your log!" :
    trophy ? "A trophy-sized specimen!" : isBest ? "Your biggest " + f.sp.name + " yet!" : "";
  const c = $("catch-fish").getContext("2d");
  c.clearRect(0, 0, 360, 150);
  const g = c.createRadialGradient(180, 75, 10, 180, 75, 170);
  g.addColorStop(0, "rgba(94,200,216,.28)"); g.addColorStop(1, "rgba(94,200,216,0)");
  c.fillStyle = g; c.fillRect(0, 0, 360, 150);
  c.save(); c.translate(180, 78);
  drawFishShape(c, f.sp, clamp(120 + Math.cbrt(f.kg) * 52, 130, 300), false);
  c.restore();
  $("catch-card").classList.remove("hidden");
  splash(720, HORIZON + 40, 26, "rgba(255,217,122,.95)");
}

/* ---------------- update ---------------- */
function update(dt) {
  S.time += dt;
  if (S.toastT > 0) { S.toastT -= dt; if (S.toastT <= 0) $("toast").classList.remove("show"); }

  for (const rp of S.ripples) { rp.r += dt * 46; rp.a -= dt * 0.5; }
  S.ripples = S.ripples.filter(r => r.a > 0);
  for (const p of S.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt * 1.1;
  }
  S.particles = S.particles.filter(p => p.life > 0 && p.y < H + 10);
  for (const sh of S.shadows) {
    const target = S.bobber ? S.bobber.x : sh.x;
    const dx = target - sh.x;
    if (Math.abs(dx) > 60) sh.dir = dx > 0 ? 1 : -1;
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x < 410) { sh.x = 410; sh.dir = 1; }
    if (sh.x > 1390) { sh.x = 1390; sh.dir = -1; }
    sh.y += Math.sin(S.time * 1.4 + sh.ph) * 6 * dt;
  }
  if (S.mode === "idle" && rnd() < dt * 0.25)
    S.ripples.push({ x: rr(460, 1360), y: HORIZON + rr(20, 190), r: 6, a: 0.35 });

  switch (S.mode) {
    case "charging": {
      S.power += S.powerDir * dt * 0.85;
      if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
      if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
      $("power-fill").style.width = (S.power * 100).toFixed(1) + "%";
      break;
    }
    case "casting": {
      const b = S.bobber; b.t += dt;
      const k = clamp(b.t / b.dur, 0, 1);
      b.x = lerp(b.sx, b.landX, k);
      b.y = lerp(b.sy, HORIZON + 26, k) - Math.sin(k * Math.PI) * 210;
      if (k >= 1) bobberLanded();
      break;
    }
    case "waiting": {
      const b = S.bobber;
      b.dip = Math.sin(S.time * 2.2) * 2.2;
      if (S.time >= S.nibbleAt && S.nibbleAt > 0) {
        b.dip = 7; S.ripples.push({ x: b.x, y: b.y + 4, r: 7, a: 0.6 });
        sfx.nibble(); S.nibbleAt = S.time + rr(0.9, 2.0);
        if (S.nibbleAt > S.biteAt - 0.4) S.nibbleAt = 0;
      }
      if (S.time >= S.biteAt) startBite();
      break;
    }
    case "bite": {
      S.bobber.dip = 13 + Math.sin(S.time * 26) * 3;
      S.biteWindow -= dt;
      if (S.biteWindow <= 0) {
        toast("Too slow — it took the bait and left.", 2.8);
        sfx.escape();
        S.bobber = null; S.hooked = null; S.shadows = [];
        advanceClock(12); S.mode = "idle"; updateHUD(); maybeDayEnd();
      }
      break;
    }
    case "reeling": {
      const f = S.fight, cap = LINES[S.line].cap;
      const safeLo = cap * 0.34, safeHi = cap * 0.76;
      f.surgeT -= dt;
      if (f.surgeT <= 0) { f.surge = rr(0.7, 1.2); f.surgeT = rr(2.0, 3.8) * (11 - f.sp.str) / 7; }
      if (f.surge > 0) f.surge -= dt;
      const tired = f.stam <= 0;
      const surgeMul = f.surge > 0 ? 1 + f.sp.str * 0.16 : 1;
      if (inputHeld) {
        f.tension += (24 + f.sp.str * 3.4) * surgeMul * (tired ? 0.55 : 1) * dt;
        const reelRate = RODS[S.rod].reel / 26 * (tired ? 1.9 : 1) * (f.surge > 0 ? 0.35 : 1);
        f.dist -= reelRate * dt;
        f.reelClickT -= dt;
        if (f.reelClickT <= 0) { sfx.reel(); f.reelClickT = 0.09; }
      } else {
        f.tension -= 58 * dt;
        if (f.surge > 0) f.dist += (0.5 + f.sp.str * 0.14) * dt;
        f.stam = Math.min(f.stamMax, f.stam + dt * 0.35);
      }
      if (f.tension >= safeLo && f.tension <= safeHi)
        f.stam = Math.max(0, f.stam - dt * (0.8 + f.tension / cap));
      else if (inputHeld && f.tension > safeHi)
        f.stam = Math.max(0, f.stam - dt * 0.5);
      f.tension = clamp(f.tension, 0, cap + 6);
      f.dist = Math.min(f.dist, f.startDist * 1.25);
      if (f.tension < cap * 0.18) { f.slackT += dt; } else f.slackT = Math.max(0, f.slackT - dt * 2);
      const frac = clamp(f.dist / f.startDist, 0, 1.2);
      f.x = lerp(452, f.landX, frac);
      f.y = HORIZON + 56 + Math.sin(S.time * 7) * 5;
      if (rnd() < dt * 14) splash(f.x, f.y, 2);
      updateReelMeters(f, cap);
      if (f.tension >= cap) endFight("snap");
      else if (f.slackT > 1.6) endFight("escape");
      else if (f.dist <= 0) endFight("caught");
      break;
    }
  }
  updatePrompt();
}
function updateReelMeters(f, cap) {
  $("tension-fill").style.width = clamp(f.tension / cap * 100, 0, 100) + "%";
  $("dist-fill").style.width = clamp(f.dist / f.startDist * 100, 0, 100) + "%";
  $("dist-num").textContent = Math.max(0, f.dist).toFixed(1) + " m";
  $("stam-fill").style.width = clamp(f.stam / f.stamMax * 100, 0, 100) + "%";
  $("stam-num").textContent = f.stam <= 0 ? "tired!" : f.surge > 0 ? "surging!" : "fighting";
  $("tension-state").textContent =
    f.tension >= cap * 0.92 ? "SNAPPING!" :
    f.tension > cap * 0.76 ? "too tight" :
    f.tension >= cap * 0.34 ? "in the green" :
    f.tension < cap * 0.18 ? "too slack!" : "easy…";
}
function updatePrompt() {
  const el = $("prompt");
  const txt = {
    idle: `Aim with mouse · hold <span class="key">Space</span> or mouse to cast`,
    charging: `Release in the golden band for a perfect cast`,
    casting: ``,
    waiting: `Wait for the plunge… ignore the nibbles`,
    bite: `<span class="key">NOW!</span> Click or press Space to hook!`,
    reeling: inputHeld ? `Reeling… ease off before it snaps` : `Hold to reel — don't let it go slack`,
    caught: ``, dayend: ``, title: ``,
  }[S.mode] || "";
  if (el.innerHTML !== txt) el.innerHTML = txt;
}

/* ---------------- HUD & panels ---------------- */
function updateHUD() {
  $("hud-coins").textContent = S.coins;
  $("hud-day").textContent = S.day;
  $("hud-clock").textContent = fmtClock(Math.min(S.clock, 1200));
  const b = currentBait();
  $("hud-bait").textContent = b.name + " ×" + S.bait[b.id];
  $("hud-sub").textContent = LOCATIONS[S.loc].name + " · Day " + S.day +
    (S.goalDone ? " · ★ Master Angler" : "");
  $("goal-fill").style.width = clamp(S.totalEarned / GOAL_COINS * 100, 0, 100) + "%";
  $("btn-sound").textContent = S.sound ? "♪" : "✕";
}
function renderLocations() {
  const wrap = $("locations"); wrap.innerHTML = "";
  LOCATIONS.forEach((loc, i) => {
    const btn = document.createElement("button");
    btn.className = "loc" + (i === S.loc ? " active" : "") + (S.unlocked[i] ? "" : " locked");
    btn.innerHTML = `<strong>${i + 1} · ${loc.name}</strong><span>${S.unlocked[i] ? loc.sub : "locked · " + loc.cost + " coins"}</span>`;
    btn.onclick = () => selectLocation(i);
    wrap.appendChild(btn);
  });
}
function selectLocation(i) {
  if (S.mode !== "idle" && S.mode !== "title") { toast("Finish this cast first."); return; }
  if (!S.unlocked[i]) {
    if (S.coins >= LOCATIONS[i].cost) {
      S.coins -= LOCATIONS[i].cost; S.unlocked[i] = true;
      toast(LOCATIONS[i].name + " unlocked!"); sfx.coin();
    } else { toast("Need " + LOCATIONS[i].cost + " coins to unlock " + LOCATIONS[i].name + "."); return; }
  }
  S.loc = i; S.shadows = [];
  save(); updateHUD(); renderLocations();
}
function openPanel(name) {
  closePanels();
  S.panel = name;
  if (name === "shop") renderShop();
  if (name === "log") renderLog();
  $(name).classList.remove("hidden");
}
function closePanels() {
  for (const n of ["shop", "log", "help"]) $(n).classList.add("hidden");
  S.panel = null;
}
function pips(cur, max) { return "●".repeat(cur + 1) + "○".repeat(max - cur - 1); }
function renderShop() {
  $("shop-coins").textContent = S.coins + " coins";
  const wrap = $("shop-items"); wrap.innerHTML = "";
  const row = (icon, title, desc, btnText, disabled, fn, pip) => {
    const d = document.createElement("div"); d.className = "shop-row";
    d.innerHTML = `<div class="icon">${icon}</div><div class="info"><strong>${title}</strong>` +
      (pip ? ` <span class="pips">${pip}</span>` : "") + `<p>${desc}</p></div>`;
    const b = document.createElement("button");
    b.textContent = btnText; b.disabled = !!disabled; b.onclick = fn;
    d.appendChild(b); wrap.appendChild(d);
  };
  const nextRod = S.rod + 1;
  row("🎣", RODS[S.rod].name, RODS[S.rod].desc + (nextRod < RODS.length ? ` Next: ${RODS[nextRod].name} — ${RODS[nextRod].desc}` : " Top of the range."),
    nextRod < RODS.length ? "Upgrade · " + ROD_COST[nextRod] : "Maxed",
    nextRod >= RODS.length || S.coins < ROD_COST[nextRod],
    () => { S.coins -= ROD_COST[nextRod]; S.rod = nextRod; afterBuy("New rod: " + RODS[S.rod].name); },
    pips(S.rod, RODS.length));
  const nextLine = S.line + 1;
  row("🧵", LINES[S.line].name, LINES[S.line].desc + (nextLine < LINES.length ? ` Next: ${LINES[nextLine].name} — ${LINES[nextLine].desc}` : " Top of the range."),
    nextLine < LINES.length ? "Upgrade · " + LINE_COST[nextLine] : "Maxed",
    nextLine >= LINES.length || S.coins < LINE_COST[nextLine],
    () => { S.coins -= LINE_COST[nextLine]; S.line = nextLine; afterBuy("New line: " + LINES[S.line].name); },
    pips(S.line, LINES.length));
  BAITS.forEach((bait, i) => {
    const pack = bait.id === "worm" ? 10 : 5;
    const price = bait.price * pack;
    row(bait.icon, bait.name + " ×" + S.bait[bait.id],
      bait.desc + (i === S.baitIdx ? " <b>Equipped.</b>" : ""),
      "Buy " + pack + " · " + price, S.coins < price,
      () => { S.coins -= price; S.bait[bait.id] += pack; S.baitIdx = i; afterBuy(bait.name + " equipped."); });
  });
  LOCATIONS.forEach((loc, i) => {
    if (S.unlocked[i]) return;
    row("🗺️", loc.name, "A new spot: " + loc.sub + ".",
      "Unlock · " + loc.cost, S.coins < loc.cost,
      () => { selectLocation(i); renderShop(); });
  });
}
function afterBuy(msg) { toast(msg); sfx.coin(); save(); updateHUD(); renderShop(); }
function renderLog() {
  const caught = Object.keys(S.collection).length;
  $("log-summary").textContent = caught + " / " + SPECIES.length + " species";
  const wrap = $("collection"); wrap.innerHTML = "";
  for (const sp of SPECIES) {
    const rec = S.collection[sp.id];
    const d = document.createElement("div");
    d.className = "sp" + (rec ? "" : " unknown");
    const cv = document.createElement("canvas"); cv.width = 92; cv.height = 44;
    const c = cv.getContext("2d");
    c.save(); c.translate(46, 22);
    drawFishShape(c, sp, 76, !rec);
    c.restore();
    d.appendChild(cv);
    const info = document.createElement("div"); info.className = "sp-info";
    info.innerHTML = rec
      ? `<strong class="${RARITY_CLASS[sp.rarity]}">${sp.name}</strong><span>${RARITY[sp.rarity]} · ×${rec.count} · best ${rec.bestKg.toFixed(1)} kg</span>`
      : `<strong>???</strong><span>${RARITY[sp.rarity]} · ${ZONE_NAMES[sp.depth]}</span>`;
    d.appendChild(info); wrap.appendChild(d);
  }
  const tl = $("today-list"); tl.innerHTML = "";
  if (!S.today.length) tl.innerHTML = `<li class="empty">Nothing yet today. The water is waiting.</li>`;
  for (const c of S.today.slice().reverse()) {
    const li = document.createElement("li");
    li.innerHTML = `<span class="${RARITY_CLASS[c.rarity]}">${c.name}</span><span>${c.kg.toFixed(2)} kg</span><b>+${c.coins}</b>`;
    tl.appendChild(li);
  }
  $("alltime").innerHTML =
    `${S.totalCaught} fish caught · biggest ${S.bestKg.toFixed(1)} kg<br>` +
    `Total earned <b>${S.totalEarned}</b> / ${GOAL_COINS} coins` +
    (S.goalDone ? `<br>★ Master Angler` : ``);
}

/* ---------------- input ---------------- */
function press() {
  audio();
  if (S.panel) return;
  if (S.mode === "title") { startGame(); return; }
  if (S.mode === "idle") startCharge();
  else if (S.mode === "bite") hookFish();
}
function release() {
  if (S.mode === "charging") releaseCast();
}
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  return clamp((cx - r.left) / r.width * W, 430, 1380);
}
canvas.addEventListener("mousemove", (e) => { if (S.mode === "idle" || S.mode === "charging") S.aimX = toLogical(e); });
canvas.addEventListener("mousedown", (e) => { inputHeld = true; S.aimX = toLogical(e); press(); });
window.addEventListener("mouseup", () => { if (inputHeld) { inputHeld = false; release(); } });
canvas.addEventListener("touchstart", (e) => { e.preventDefault(); inputHeld = true; S.aimX = toLogical(e); press(); }, { passive: false });
canvas.addEventListener("touchmove", (e) => { e.preventDefault(); if (S.mode === "idle") S.aimX = toLogical(e); }, { passive: false });
canvas.addEventListener("touchend", (e) => { e.preventDefault(); inputHeld = false; release(); }, { passive: false });

window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " ") { e.preventDefault(); inputHeld = true; press(); }
  else if (k === "arrowleft") S.aimX = clamp(S.aimX - 46, 430, 1380);
  else if (k === "arrowright") S.aimX = clamp(S.aimX + 46, 430, 1380);
  else if (k === "1" || k === "2" || k === "3") selectLocation(Number(k) - 1);
  else if (k === "b") S.panel === "shop" ? closePanels() : openPanel("shop");
  else if (k === "l") S.panel === "log" ? closePanels() : openPanel("log");
  else if (k === "h") S.panel === "help" ? closePanels() : openPanel("help");
  else if (k === "m") { S.sound = !S.sound; save(); updateHUD(); }
  else if (k === "escape") closePanels();
  else if (k === "enter" && S.mode === "caught") dismissCatch();
  else if (k === "enter" && S.mode === "dayend") nextDay();
});
window.addEventListener("keyup", (e) => {
  if (e.key === " ") { inputHeld = false; release(); }
});
function dismissCatch() {
  $("catch-card").classList.add("hidden");
  if (S.mode === "caught") { S.mode = "idle"; maybeDayEnd(); }
}
$("catch-ok").onclick = dismissCatch;
$("dayend-ok").onclick = nextDay;
$("title-start").onclick = () => { audio(); startGame(); };
$("btn-shop").onclick = () => S.panel === "shop" ? closePanels() : openPanel("shop");
$("btn-log").onclick = () => S.panel === "log" ? closePanels() : openPanel("log");
$("btn-help").onclick = () => S.panel === "help" ? closePanels() : openPanel("help");
$("btn-sound").onclick = () => { S.sound = !S.sound; save(); updateHUD(); };
document.querySelectorAll("[data-close]").forEach(b => b.onclick = closePanels);

/* ---------------- screenshot / demo states ---------------- */
function shotState(name) {
  seed = 20261214;
  S.coins = 486; S.totalEarned = 1310; S.day = 3; S.clock = 452; // 07:32 dawn
  S.loc = 0; S.unlocked = [true, true, false];
  S.rod = 1; S.line = 1; S.bait = { worm: 9, spinner: 4, glow: 2 }; S.baitIdx = 1;
  S.collection = {
    perch:{count:14,bestKg:0.9}, roach:{count:11,bestKg:0.7}, bream:{count:8,bestKg:1.8},
    carp:{count:5,bestKg:4.2}, tench:{count:4,bestKg:2.1}, pike:{count:3,bestKg:4.8},
    trout:{count:2,bestKg:2.6}, koi:{count:1,bestKg:1.9},
  };
  S.today = [
    { name:"Golden Perch", kg:0.62, coins:16, rarity:0 },
    { name:"Mirror Carp", kg:3.41, coins:133, rarity:1 },
    { name:"Rainbow Trout", kg:1.87, coins:143, rarity:2 },
    { name:"Velvet Tench", kg:1.24, coins:54, rarity:1 },
  ];
  S.totalCaught = 48; S.bestKg = 4.8;
  $("title").classList.add("hidden");
  if (name === "title") {
    S.mode = "title"; S.clock = 408;
    $("title").classList.remove("hidden");
  } else if (name === "cast") {
    S.mode = "waiting"; S.aimX = 1040;
    S.bobber = { x: 1040, y: HORIZON + 26, landX: 1040, perfect: true, dip: 0 };
    S.biteAt = S.time + 999; S.nibbleAt = 0;
    S.shadows = [
      { x: 940, y: HORIZON + 74, len: 88, dir: 1, ph: 1, speed: 0 },
      { x: 1150, y: HORIZON + 108, len: 120, dir: -1, ph: 3, speed: 0 },
      { x: 820, y: HORIZON + 130, len: 64, dir: 1, ph: 5, speed: 0 },
    ];
    toast("Perfect cast! Fish are curious…", 999);
    $("prompt").innerHTML = "Wait for the plunge… ignore the nibbles";
  } else if (name === "reel") {
    const sp = SPECIES.find(s => s.id === "salmon");
    S.mode = "reeling";
    S.fight = {
      sp, kg: 6.4, dist: 13.5, startDist: 24, landX: 1064,
      tension: LINES[S.line].cap * 0.58, stam: 6.5, stamMax: sp.stam, slackT: 0,
      surgeT: 99, surge: 0, x: 800, y: HORIZON + 56,
      len: clamp(58 + Math.cbrt(6.4) * 48, 62, 250), reelClickT: 0,
    };
    S.fight.x = lerp(452, S.fight.landX, S.fight.dist / S.fight.startDist);
    $("reel-wrap").classList.remove("hidden");
    updateReelMeters(S.fight, LINES[S.line].cap);
    inputHeld = true;
    $("prompt").innerHTML = "Reeling… ease off before it snaps";
  } else if (name === "log") {
    S.mode = "idle"; openPanel("log");
  } else if (name === "shop") {
    S.mode = "idle"; openPanel("shop");
  } else if (name === "catch") {
    S.mode = "caught";
    const sp = SPECIES.find(s => s.id === "koi");
    showCatchCard({ sp, kg: 2.35 }, 406, true, true);
  } else {
    S.mode = "idle";
  }
  updateHUD(); renderLocations();
}

/* ---------------- boot + loop ---------------- */
load();
const shot = (location.hash.match(/shot=(\w+)/) || [])[1];
if (shot) shotState(shot);
else { $("title").classList.remove("hidden"); updateHUD(); renderLocations(); }

function updateVisuals(dt) {
  S.time += dt;
  for (const rp of S.ripples) { rp.r += dt * 46; rp.a -= dt * 0.5; }
  S.ripples = S.ripples.filter(r => r.a > 0);
  for (const p of S.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt * 1.1;
  }
  S.particles = S.particles.filter(p => p.life > 0 && p.y < H + 10);
  if (S.mode === "reeling" && S.fight && rnd() < dt * 10)
    splash(S.fight.x, S.fight.y, 2);
}
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (shot) updateVisuals(dt); else update(dt);
  drawScene(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* hooks for headless verification */
window.__game = {
  S, start: startGame, press, release,
  setHeld: (v) => { inputHeld = !!v; },
  setAim: (x) => { S.aimX = x; },
  snapshot: () => ({
    mode: S.mode, coins: S.coins, day: S.day, clock: S.clock,
    today: S.today.length, totalCaught: S.totalCaught,
    fight: S.fight ? { dist: +S.fight.dist.toFixed(2), tension: +S.fight.tension.toFixed(1), stam: +S.fight.stam.toFixed(1) } : null,
  }),
};

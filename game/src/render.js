// render.js — all art is drawn in code: gradient sky and water, the dock, the angler,
// a bent rod, a taut line, species-shaped fish, and the HUD / log / shop panels.
import { SPOTS, SPECIES, UPGRADES } from './species.js';

export const W = 1280;
export const H = 720;
const WATER_Y = 430;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const [a, b] = [p(c1), p(c2)];
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,6,30,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = `rgba(24,16,52,${alpha})`; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, size, color = '#fff7e6', align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawFish(ctx, x, y, len, species, flip = 1, bend = 0) {
  const h = len * (species.id === 'pike' || species.id === 'sturgeon' ? 0.24 : 0.36);
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip, 1); ctx.rotate(bend);
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.68, -h * 0.85, -len * 0.62, 0);
  ctx.quadraticCurveTo(-len * 0.68, h * 0.85, -len * 0.42, 0);
  ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, species.body); g.addColorStop(0.55, species.body); g.addColorStop(1, species.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.28, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.08, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.1, len * 0.28, h * 0.36);
  ctx.quadraticCurveTo(-len * 0.1, h * 0.62, -len * 0.48, 0);
  ctx.fill();
  // stripes / spots that name the species
  ctx.save(); ctx.clip();
  ctx.fillStyle = species.stripe; ctx.globalAlpha = 0.75;
  if (species.id === 'perch' || species.id === 'koi') {
    for (const sx of [-0.28, -0.05, 0.18]) { ctx.beginPath(); ctx.ellipse(len * sx, 0, len * 0.055, h * 0.55, 0.25, 0, 7); ctx.fill(); }
  } else if (species.id === 'trout' || species.id === 'sturgeon') {
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(len * (-0.35 + (i % 5) * 0.17), h * (i % 2 ? -0.18 : 0.14), len * 0.028, 0, 7); ctx.fill(); }
    if (species.id === 'trout') { ctx.fillRect(-len * 0.5, -h * 0.09, len, h * 0.18); }
  } else {
    ctx.beginPath(); ctx.ellipse(0, -h * 0.12, len * 0.46, h * 0.13, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath(); ctx.moveTo(-len * 0.12, -h * 0.42); ctx.quadraticCurveTo(len * 0.08, -h * 0.85, len * 0.24, -h * 0.36); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(len * 0.08, h * 0.18); ctx.quadraticCurveTo(len * 0.22, h * 0.62, len * 0.3, h * 0.2); ctx.closePath(); ctx.fill();
  // gill, eye, mouth — catfish get whiskers
  ctx.strokeStyle = 'rgba(20,20,40,0.35)'; ctx.lineWidth = Math.max(2, len * 0.012);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#17203a'; ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.12, Math.max(3, len * 0.032), 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(len * 0.41, -h * 0.15, Math.max(1.2, len * 0.012), 0, 7); ctx.fill();
  if (species.id === 'catfish') {
    ctx.strokeStyle = species.belly; ctx.lineWidth = Math.max(2, len * 0.014);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(len * 0.5, h * 0.08 * s); ctx.quadraticCurveTo(len * 0.72, h * 0.3 * s, len * 0.86, h * 0.12 * s); ctx.stroke(); }
  }
  ctx.restore();
}

function drawSkyAndLake(ctx, state, t) {
  const d = state.dayFrac;
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, mix('#7ec8e3', '#2b2358', d));
  sky.addColorStop(0.55, mix('#f7c873', '#7a3b69', d));
  sky.addColorStop(1, mix('#ffd9a0', '#ff8c5a', d));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WATER_Y);
  // sun sinking toward the horizon
  const sunX = lerp(980, 1080, d), sunY = lerp(120, 392, d);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)'); glow.addColorStop(0.25, 'rgba(255,183,94,0.55)'); glow.addColorStop(1, 'rgba(255,140,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sunX, sunY, 42, 0, 7); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,244,224,0.75)';
  for (const [cx, cy, s] of [[210, 92, 1], [520, 64, 0.7], [760, 128, 0.85], [1140, 70, 0.6]]) {
    const x = cx + Math.sin(t * 0.05 + cx) * 12;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.ellipse(x + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  // layered mountains + pine shore
  const ridge = (base, amp, color, seed) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * 14);
    ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  };
  ridge(360, 150, mix('#6d7fb8', '#3a2f63', d), 1.7);
  ridge(408, 95, mix('#3f6b5e', '#241d47', d), 4.2);
  ctx.fillStyle = mix('#2c5546', '#1b1638', d);
  for (let x = 18; x < W; x += 46) {
    const hgt = 44 + ((x * 37) % 40);
    ctx.beginPath(); ctx.moveTo(x, WATER_Y - 6); ctx.lineTo(x + 13, WATER_Y - 6 - hgt); ctx.lineTo(x + 26, WATER_Y - 6); ctx.closePath(); ctx.fill();
  }
  // water
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, mix('#4fb3bf', '#8a4a72', d));
  water.addColorStop(0.35, mix('#22708c', '#3d2c63', d));
  water.addColorStop(1, mix('#0d3a5c', '#171233', d));
  ctx.fillStyle = water; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path + ripples
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 12 + i * 6.2;
    const spread = 26 + i * 3.4;
    const x = sunX + Math.sin(t * 1.6 + i * 1.7) * spread * 0.55;
    ctx.strokeStyle = `rgba(255,${190 - i * 2},110,${0.5 - i * 0.008})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - spread * 0.32, y); ctx.lineTo(x + spread * 0.32, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,245,255,0.28)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + Math.sin(t * 0.8 + i) * 18) % W;
    const y = WATER_Y + 24 + ((i * 61) % 240);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 26, y - 4, x + 54, y); ctx.stroke();
  }
  // underwater fish shadows drifting at their spots
  for (let i = 0; i < 6; i++) {
    const sp = SPECIES[(i * 2 + 1) % SPECIES.length];
    const x = 560 + ((i * 149 + t * (9 + i * 2)) % 660);
    const y = 540 + (i % 3) * 52 + Math.sin(t + i * 2) * 7;
    ctx.save(); ctx.globalAlpha = 0.34;
    drawFish(ctx, x, y, 74 + (i % 3) * 22, sp, 1, Math.sin(t * 2 + i) * 0.06);
    ctx.restore();
  }
  // reeds left-of-centre, ember rocks right
  ctx.strokeStyle = '#2e7d5b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = 600 + i * 13, sway = Math.sin(t * 1.3 + i) * 7;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y + 66); ctx.quadraticCurveTo(x + sway, WATER_Y - 6, x + sway * 1.7, WATER_Y - 52 - (i % 4) * 12); ctx.stroke();
  }
  for (const [x, y, r] of [[1135, 452, 62], [1205, 470, 80], [1085, 478, 44]]) {
    ctx.fillStyle = '#4a3b5e'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.52, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,150,90,0.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.45, r * 0.16, -0.4, 0, 7); ctx.fill();
  }
}

function drawDockAndAngler(ctx, state, t) {
  // dock planks
  ctx.fillStyle = '#6b4630'; ctx.fillRect(0, 512, 430, 22);
  ctx.fillStyle = '#7d543a';
  for (let x = 6; x < 424; x += 54) ctx.fillRect(x, 512, 46, 22);
  ctx.fillStyle = '#54371f';
  for (const x of [40, 210, 392]) ctx.fillRect(x, 534, 18, 120);
  ctx.fillStyle = 'rgba(255,190,120,0.5)'; ctx.fillRect(0, 512, 430, 4);
  // lantern + bucket + tackle box
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(392, 512); ctx.lineTo(392, 428); ctx.quadraticCurveTo(392, 408, 414, 408); ctx.stroke();
  const lg = ctx.createRadialGradient(416, 430, 4, 416, 430, 62);
  lg.addColorStop(0, 'rgba(255,220,140,0.95)'); lg.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = lg; ctx.fillRect(350, 364, 132, 132);
  ctx.fillStyle = '#ffd166'; roundRect(ctx, 404, 416, 24, 30, 6); ctx.fill();
  ctx.fillStyle = '#2f6f8f'; ctx.beginPath(); ctx.moveTo(96, 512); ctx.lineTo(104, 472); ctx.lineTo(152, 472); ctx.lineTo(160, 512); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe9f5'; ctx.beginPath(); ctx.ellipse(128, 472, 24, 6, 0, 0, 7); ctx.fill();
  drawFish(ctx, 128, 464, 52, SPECIES[1], 1, -0.5);
  ctx.fillStyle = '#b84a39'; roundRect(ctx, 196, 482, 74, 30, 7); ctx.fill();
  ctx.fillStyle = '#8f3527'; ctx.fillRect(196, 494, 74, 5);

  // angler: seated, hat, jacket, boots — rod hand at (322, 402)
  const bob = Math.sin(t * 1.4) * 2;
  ctx.strokeStyle = '#2c3e5e'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(286, 486 + bob); ctx.lineTo(338, 492); ctx.lineTo(352, 530); ctx.stroke(); // front leg
  ctx.beginPath(); ctx.moveTo(272, 490 + bob); ctx.lineTo(312, 512); ctx.lineTo(318, 540); ctx.stroke(); // back leg
  ctx.fillStyle = '#3a2a1c';
  roundRect(ctx, 338, 524, 34, 14, 6); ctx.fill();
  roundRect(ctx, 304, 534, 34, 14, 6); ctx.fill();
  const jacket = ctx.createLinearGradient(240, 380, 320, 500);
  jacket.addColorStop(0, '#e8b13c'); jacket.addColorStop(1, '#c97e1e');
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(252, 492 + bob); ctx.quadraticCurveTo(238, 410 + bob, 268, 382 + bob);
  ctx.quadraticCurveTo(306, 374 + bob, 318, 414 + bob); ctx.quadraticCurveTo(322, 462 + bob, 306, 494 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8641a'; ctx.fillRect(258, 452 + bob, 52, 10);
  // head + hat
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(286, 352 + bob, 27, 0, 7); ctx.fill();
  ctx.fillStyle = '#5b4632'; ctx.beginPath(); ctx.arc(282, 338 + bob, 27, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#7a5a36'; ctx.beginPath(); ctx.ellipse(288, 330 + bob, 44, 10, -0.08, 0, 7); ctx.fill();
  ctx.fillStyle = '#8f6b3e'; ctx.beginPath(); ctx.ellipse(286, 320 + bob, 27, 15, -0.08, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c0392b'; ctx.fillRect(260, 326 + bob, 52, 7);
  ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(300, 352 + bob, 3.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b5764a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(298, 362 + bob, 8, 0.25, 1.5); ctx.stroke();
  // arms to the rod grip
  ctx.strokeStyle = '#d99a2b'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(300, 404 + bob); ctx.quadraticCurveTo(318, 420, 330, 408); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(292, 424 + bob); ctx.quadraticCurveTo(306, 442, 322, 430); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(331, 407, 9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(323, 431, 9, 0, 7); ctx.fill();
  return { grip: { x: 330, y: 408 }, bob };
}

function rodTip(state, grip) {
  const bend = state.phase === 'reeling' || state.fishPos ? 0.34 + state.tension * 0.3 : state.phase === 'charging' ? state.power * 0.22 : 0.08;
  return { x: grip.x + 250 - bend * 95, y: grip.y - 168 + bend * 128, bend };
}

function drawRodAndLine(ctx, state, grip, t) {
  const tip = rodTip(state, grip);
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 42, grip.y + 34);
  ctx.quadraticCurveTo(grip.x + 120, grip.y - 96, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(grip.x - 42, grip.y + 34);
  ctx.quadraticCurveTo(grip.x + 120, grip.y - 96, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#39415e'; ctx.beginPath(); ctx.arc(grip.x - 8, grip.y + 26, 15, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9d4ee'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(grip.x - 8, grip.y + 26, 9, 0, 7); ctx.stroke();

  const target = state.lineTarget; // {x,y} bobber or fish mouth
  if (target) {
    const taut = state.phase === 'reeling' || state.phase === 'bite' || Boolean(state.fishPos);
    ctx.strokeStyle = taut ? 'rgba(255,246,220,0.98)' : 'rgba(255,246,220,0.8)';
    ctx.lineWidth = taut ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    if (taut) ctx.lineTo(target.x, target.y);
    else ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) + 66, target.x, target.y);
    ctx.stroke();
  }
  return tip;
}

function drawBobberAndSplash(ctx, state, t) {
  if (!state.bobber) return;
  const { x, y } = state.bobber;
  for (let i = 0; i < 3; i++) {
    const r = 16 + ((t * 26 + i * 17) % 46);
    ctx.strokeStyle = `rgba(230,250,255,${0.55 - r / 110})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y + 4, r, r * 0.3, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 4); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 22, 5, 0, 7); ctx.fill();
  if (state.phase === 'bite') {
    text(ctx, 'BITE!', x, y - 58, 40, '#ffd166', 'center', 900);
    text(ctx, 'press SPACE / click to hook!', x, y - 26, 19, '#ffffff', 'center', 800);
  }
}

function drawSpotMarkers(ctx, state) {
  for (const spot of SPOTS) {
    const x = spot.x * W;
    const active = state.spot === spot.id;
    ctx.save();
    if (active) {
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(x, WATER_Y + 58, 92, 30, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    panel(ctx, x - 96, WATER_Y - 58, 192, 46, active ? 0.88 : 0.55);
    text(ctx, `${spot.key}  ${spot.name}`, x, WATER_Y - 42, 17, active ? '#ffd166' : '#e8e2ff', 'center', 800);
    text(ctx, spot.hint, x, WATER_Y - 22, 13.5, '#cfc8f2', 'center', 600);
    ctx.restore();
  }
}

function drawHud(ctx, state) {
  panel(ctx, 18, 16, 470, 74);
  text(ctx, 'EMBERFALL ANGLER', 38, 40, 27, '#ffd166', 'left', 900);
  text(ctx, 'One Golden Day — fill the log before dark', 38, 68, 16, '#e8e2ff', 'left', 600);
  // day clock
  panel(ctx, 504, 16, 250, 74);
  const mins = 6 * 60 + state.dayFrac * 13 * 60;
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(Math.floor(mins % 60)).padStart(2, '0');
  text(ctx, `☀ ${hh}:${mm}`, 629, 40, 26, '#fff7e6', 'center', 900);
  roundRect(ctx, 528, 62, 202, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  roundRect(ctx, 528, 62, 202 * Math.min(1, state.dayFrac), 12, 6);
  const dg = ctx.createLinearGradient(528, 0, 730, 0);
  dg.addColorStop(0, '#ffd166'); dg.addColorStop(1, '#ff7a45');
  ctx.fillStyle = dg; ctx.fill();
  // caught / coins / day worth
  panel(ctx, 770, 16, 492, 74);
  text(ctx, `🐟 CAUGHT  ${state.caughtCount}`, 792, 40, 24, '#a7f3d0', 'left', 900);
  text(ctx, `🪙 ${state.coins}`, 1010, 40, 24, '#ffd166', 'left', 900);
  text(ctx, `DAY WORTH  ${state.dayWorth} 🪙`, 792, 68, 17, '#e8e2ff', 'left', 700);
  text(ctx, `best ${state.bestKg ? state.bestKg.toFixed(1) + ' kg' : '—'}`, 1240, 68, 17, '#cfc8f2', 'right', 700);
}

function drawPrompt(ctx, state) {
  const lines = {
    idle: ['HOLD  SPACE / mouse  to charge your cast — release to throw', '1·2·3 choose spot   ·   S shop & log   ·   M sound'],
    charging: ['Release in the golden zone for a perfect cast!'],
    flying: ['…'],
    waiting: ['Watch the bobber… rare fish feed deeper and later'],
    bite: ['BITE!  SPACE / click NOW to hook it!'],
    reeling: ['HOLD to reel, ease off when the fish runs — keep tension in the green!'],
    caught: [''],
    shop: ['Click an upgrade to buy · S or ESC to fish again'],
    dayend: ['The lanterns are lit. Press R for a new golden day.'],
  }[state.phase] || [''];
  if (!lines[0]) return;
  panel(ctx, 290, 648, 700, lines.length > 1 ? 58 : 42, 0.78);
  text(ctx, lines[0], 640, lines.length > 1 ? 666 : 669, 20, '#fff7e6', 'center', 800);
  if (lines[1]) text(ctx, lines[1], 640, 690, 15, '#cfc8f2', 'center', 600);
}

function drawPowerMeter(ctx, state) {
  if (state.phase !== 'charging') return;
  const x = 430, y = 596, w = 420;
  panel(ctx, x - 16, y - 34, w + 32, 66, 0.85);
  text(ctx, 'CAST POWER', x + w / 2, y - 16, 16, '#ffd166', 'center', 900);
  roundRect(ctx, x, y, w, 20, 10); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.55)';
  ctx.fillRect(x + w * 0.68, y, w * 0.18, 20); // golden zone
  const pg = ctx.createLinearGradient(x, 0, x + w, 0);
  pg.addColorStop(0, '#57cc99'); pg.addColorStop(0.7, '#ffd166'); pg.addColorStop(1, '#ef476f');
  roundRect(ctx, x, y, Math.max(14, w * state.power), 20, 10); ctx.fillStyle = pg; ctx.fill();
  text(ctx, '▼ golden zone', x + w * 0.77, y - 16, 13, '#ffd166', 'center', 900);
}

function drawTensionMeter(ctx, state) {
  if (state.phase !== 'reeling' || state.hideTension) return;
  const x = 390, y = 556, w = 500;
  panel(ctx, x - 18, y - 62, w + 36, 118, 0.88);
  const fish = state.currentCatch;
  text(ctx, fish ? `🎣 ${fish.species.name} on the line!` : '🎣 Fish on!', x + w / 2, y - 40, 24, '#ffd166', 'center', 900);
  // tension bar with green zone (wider with silk line)
  const zone = state.greenZone; // [lo, hi]
  roundRect(ctx, x, y - 18, w, 24, 12); ctx.fillStyle = '#5c2333'; ctx.fill();
  ctx.fillStyle = '#2f9e63'; ctx.fillRect(x + w * zone[0], y - 18, w * (zone[1] - zone[0]), 24);
  ctx.fillStyle = 'rgba(255,209,102,0.8)'; ctx.fillRect(x + w * 0.9, y - 18, w * 0.1, 24);
  const tx = x + w * Math.min(1, state.tension);
  ctx.fillStyle = '#ffffff'; roundRect(ctx, tx - 5, y - 24, 10, 36, 5); ctx.fill();
  ctx.strokeStyle = '#17203a'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'slack', x + 4, y + 16, 13, '#cfc8f2', 'left', 700);
  text(ctx, 'GREEN = reeling in', x + w / 2, y + 16, 14, '#a7f3d0', 'center', 800);
  text(ctx, 'SNAP!', x + w - 4, y + 16, 13, '#ffb3c1', 'right', 800);
  // progress to the dock
  roundRect(ctx, x, y + 28, w, 14, 7); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  roundRect(ctx, x, y + 28, Math.max(12, w * state.reelProgress), 14, 7); ctx.fillStyle = '#57cc99'; ctx.fill();
  text(ctx, `to the dock ${Math.round(state.reelProgress * 100)}%`, x + w / 2, y + 35, 13, '#ffffff', 'center', 900);
}

function drawCatchBanner(ctx, state, t) {
  if (state.phase !== 'caught' || !state.lastCatch) return;
  const c = state.lastCatch;
  const pop = 1 + Math.sin(Math.min(1, state.phaseTime * 3) * Math.PI) * 0.05;
  ctx.save(); ctx.translate(640, 250); ctx.scale(pop, pop);
  panel(ctx, -300, -118, 600, 236, 0.92);
  text(ctx, '🎉 CAUGHT!', 0, -82, 34, '#ffd166', 'center', 900);
  drawFish(ctx, 0, -18, 300, c.species, 1, Math.sin(t * 6) * 0.05);
  text(ctx, `${c.species.name}  ·  ${c.kg.toFixed(1)} kg  ·  ${c.species.rarity}`, 0, 52, 26, '#fff7e6', 'center', 900);
  text(ctx, `+${c.coins} 🪙   ·   catch #${state.caughtCount} of the day`, 0, 86, 20, '#a7f3d0', 'center', 800);
  ctx.restore();
}

export function shopRowRect(i) { return { x: 300, y: 300 + i * 92, w: 680, h: 80 }; }

function drawShopAndLog(ctx, state) {
  ctx.fillStyle = 'rgba(12,8,32,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 210, 108, 860, 500, 0.95);
  text(ctx, '🧺  THE DAY SO FAR — LOG & TACKLE SHOP', 640, 146, 30, '#ffd166', 'center', 900);
  text(ctx, `caught ${state.caughtCount} fish · day worth ${state.dayWorth} 🪙 · purse ${state.coins} 🪙`, 640, 180, 20, '#e8e2ff', 'center', 700);
  // species log, two columns of icons with counts
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 336 + col * 212, y = 226 + row * 62;
    const n = state.log[sp.id] || 0;
    ctx.save(); if (!n) ctx.globalAlpha = 0.35;
    drawFish(ctx, x - 66, y, 68, sp, 1, 0);
    ctx.restore();
    text(ctx, n ? `${sp.name} ×${n}` : '???', x - 26, y - 8, 14.5, n ? '#fff7e6' : '#8f87b8', 'left', 800);
    text(ctx, sp.rarity, x - 26, y + 13, 12.5, '#cfc8f2', 'left', 600);
  });
  // upgrades
  UPGRADES.forEach((up, i) => {
    const r = shopRowRect(i);
    const lvl = state.gear[up.id];
    const price = lvl >= 3 ? null : up.prices[lvl];
    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = price !== null && state.coins >= price ? 'rgba(87,204,153,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `${up.name}  ${'★'.repeat(lvl)}${'☆'.repeat(3 - lvl)}`, r.x + 24, r.y + 26, 23, '#fff7e6', 'left', 900);
    text(ctx, up.desc, r.x + 24, r.y + 56, 16, '#cfc8f2', 'left', 600);
    text(ctx, price === null ? 'MAX' : `${price} 🪙  BUY`, r.x + r.w - 24, r.y + 40, 24, price !== null && state.coins >= price ? '#a7f3d0' : '#8f87b8', 'right', 900);
  });
  text(ctx, 'S / ESC — back to the water', 640, 584, 17, '#cfc8f2', 'center', 700);
}

function drawLogPanel(ctx, state) {
  // compact log pinned right — the cover shot's proof of the day
  panel(ctx, 952, 108, 310, 300, 0.86);
  text(ctx, '📖 CATCH LOG', 1107, 134, 22, '#ffd166', 'center', 900);
  SPECIES.forEach((sp, i) => {
    const y = 168 + i * 34;
    const n = state.log[sp.id] || 0;
    ctx.save(); if (!n) ctx.globalAlpha = 0.35;
    drawFish(ctx, 1012, y, 62, sp, 1, 0);
    ctx.restore();
    text(ctx, n ? sp.name : '???', 1056, y, 16, n ? '#fff7e6' : '#8f87b8', 'left', 800);
    text(ctx, n ? `×${n}` : '', 1244, y, 16, '#a7f3d0', 'right', 900);
  });
  text(ctx, `day worth ${state.dayWorth} 🪙`, 1107, 392, 18, '#ffd166', 'center', 900);
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,6,28,0.5)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 190, 600, 320, 0.95);
  text(ctx, '🌙  DAY’S END', 640, 238, 38, '#ffd166', 'center', 900);
  text(ctx, `You caught ${state.caughtCount} fish worth ${state.dayWorth} 🪙`, 640, 292, 24, '#fff7e6', 'center', 800);
  text(ctx, `species found ${Object.keys(state.log).filter((k) => state.log[k]).length} / ${SPECIES.length} · best ${state.bestKg.toFixed(1)} kg`, 640, 332, 20, '#e8e2ff', 'center', 700);
  text(ctx, state.dayWorth >= 400 ? 'A legendary day on Emberfall Lake!' : state.dayWorth >= 180 ? 'A fine golden day, angler.' : 'The lake keeps its secrets… try dusk at the rocks.', 640, 378, 19, '#a7f3d0', 'center', 700);
  text(ctx, 'Press R for a new day', 640, 448, 22, '#ffd166', 'center', 900);
}

export function draw(ctx, state, t) {
  ctx.clearRect(0, 0, W, H);
  drawSkyAndLake(ctx, state, t);
  if (state.showSpots && state.phase !== 'shop') drawSpotMarkers(ctx, state);
  const { grip } = drawDockAndAngler(ctx, state, t);
  drawRodAndLine(ctx, state, grip, t);
  drawBobberAndSplash(ctx, state, t);
  // the hooked / leaping fish at the end of the line
  if (state.fishPos && state.currentCatch) {
    const f = state.fishPos;
    ctx.save();
    if (f.under) ctx.globalAlpha = 0.85;
    drawFish(ctx, f.x, f.y, 120 + state.currentCatch.kg * 13, state.currentCatch.species, f.flip || -1, f.bend || 0);
    ctx.restore();
    if (!f.under) { // splash crown where it leaps
      ctx.strokeStyle = 'rgba(235,250,255,0.85)'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(f.x + i * 22, WATER_Y + 46);
        ctx.quadraticCurveTo(f.x + i * 30, WATER_Y + 6 - Math.abs(i) * -6, f.x + i * 38, WATER_Y + 44); ctx.stroke();
      }
    }
  }
  if (state.message && state.phase !== 'caught') {
    panel(ctx, 440, 104, 400, 46, 0.85);
    text(ctx, state.message, 640, 127, 21, '#ffd166', 'center', 900);
  }
  drawHud(ctx, state);
  if (state.showLog) drawLogPanel(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionMeter(ctx, state);
  drawCatchBanner(ctx, state, t);
  if (state.phase === 'shop') drawShopAndLog(ctx, state);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
  drawPrompt(ctx, state);
}

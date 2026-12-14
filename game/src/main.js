// main.js — Emberfall Angler: cast with timing, read the bite, reel against tension.
// One golden day (06:00–19:00) across three spots; gear bought with the catch changes
// the cast, the rarity you attract, and how forgiving the line is.
import { draw, W, H, shopRowRect } from './render.js';
import { SPOTS, SPECIES, UPGRADES, pickSpecies, rollCatch } from './species.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const DAY_SECONDS = 240; // a full day in four real minutes

const state = {
  phase: 'idle', phaseTime: 0, dayFrac: 0.18, spot: 'pool',
  power: 0, powerDir: 1, bobber: null, lineTarget: null, fishPos: null,
  currentCatch: null, lastCatch: null, tension: 0, reelProgress: 0,
  holding: false, waitTime: 0, biteWindow: 0, message: '', messageTime: 0,
  caughtCount: 0, coins: 25, dayWorth: 0, bestKg: 0, log: {},
  gear: { rod: 0, lure: 0, line: 0 }, showSpots: true, showLog: false,
  castFrom: null, castTo: null, perfect: false,
};
Object.defineProperty(state, 'greenZone', {
  get() { const w = 0.34 + state.gear.line * 0.07; return [0.42 - w / 2 + 0.17, 0.42 + w / 2 + 0.17]; },
});

function say(msg) { status.textContent = msg; }
function flash(msg, secs = 2.2) { state.message = msg; state.messageTime = secs; say(msg); }
function setPhase(phase) { state.phase = phase; state.phaseTime = 0; }

function spotX() { return SPOTS.find((s) => s.id === state.spot).x * W; }

function startCharge() {
  if (state.phase !== 'idle') return;
  state.power = 0; state.powerDir = 1; state.holding = true;
  setPhase('charging');
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  state.holding = false;
  state.perfect = state.power >= 0.68 && state.power <= 0.86;
  const reach = 0.35 + state.power * (0.75 + state.gear.rod * 0.08);
  const targetX = Math.min(1230, 430 + (spotX() - 430) * reach + (state.perfect ? 0 : (Math.random() - 0.5) * 60));
  state.castFrom = { x: 560, y: 250 };
  state.castTo = { x: targetX, y: 478 };
  state.bobber = null; state.lineTarget = { ...state.castFrom };
  sfx.cast();
  setPhase('flying');
}

function landCast() {
  state.bobber = { ...state.castTo };
  state.lineTarget = state.bobber;
  sfx.splash();
  const depthBonus = state.spot === 'pool' ? 1.6 : state.spot === 'rocks' ? 1.1 : 0;
  state.waitTime = (1.6 + Math.random() * 3.4 + depthBonus) * (state.perfect ? 0.55 : 1);
  flash(state.perfect ? '✨ Perfect cast! Something stirs…' : 'The bobber settles…');
  setPhase('waiting');
}

function startBite() {
  const species = pickSpecies(state.spot, state.dayFrac, state.gear.lure);
  state.currentCatch = rollCatch(species);
  state.biteWindow = 1.15 - Math.min(0.35, species.fight * 0.12);
  sfx.bite();
  say(`Bite! A ${species.name} is at the bait — hook it now!`);
  setPhase('bite');
}

function hookFish() {
  if (state.phase !== 'bite') return;
  state.tension = 0.45; state.reelProgress = 0.08;
  state.bobber = null;
  flash(`🎣 Hooked a ${state.currentCatch.species.name}!`);
  setPhase('reeling');
}

function fishEscapes(reason) {
  sfx.escaped();
  flash(reason === 'snap' ? '💥 The line snapped!' : 'The fish slipped the hook…');
  state.currentCatch = null; state.fishPos = null; state.lineTarget = null; state.bobber = null;
  setPhase('idle');
}

function landFish() {
  const c = state.currentCatch;
  state.lastCatch = c;
  state.caughtCount += 1;
  state.coins += c.coins;
  state.dayWorth += c.coins;
  state.bestKg = Math.max(state.bestKg, c.kg);
  state.log[c.species.id] = (state.log[c.species.id] || 0) + 1;
  state.currentCatch = null; state.fishPos = null; state.lineTarget = null;
  sfx.caught(); setTimeout(() => sfx.coin(), 350);
  say(`Caught a ${c.species.name}, ${c.kg} kilograms, worth ${c.coins} coins.`);
  setPhase('caught');
}

function buyUpgrade(i) {
  const up = UPGRADES[i];
  const lvl = state.gear[up.id];
  if (lvl >= 3) { flash('Already the finest gear on the lake.'); return; }
  const price = up.prices[lvl];
  if (state.coins < price) { flash(`Need ${price} 🪙 — catch a few more first.`); sfx.escaped(); return; }
  state.coins -= price;
  state.gear[up.id] += 1;
  sfx.coin();
  flash(`${up.name} upgraded to ${'★'.repeat(state.gear[up.id])}!`);
}

function newDay() {
  Object.assign(state, {
    dayFrac: 0.04, caughtCount: 0, coins: 25, dayWorth: 0, bestKg: 0, log: {},
    gear: { rod: 0, lure: 0, line: 0 }, bobber: null, lineTarget: null,
    fishPos: null, currentCatch: null, lastCatch: null, spot: 'pool',
  });
  flash('☀ A new golden day on Emberfall Lake!');
  setPhase('idle');
}

function update(dt, t) {
  state.phaseTime += dt;
  if (state.messageTime > 0) { state.messageTime -= dt; if (state.messageTime <= 0) state.message = ''; }
  if (!['shop', 'dayend'].includes(state.phase)) {
    state.dayFrac += dt / DAY_SECONDS;
    if (state.dayFrac >= 1) { state.dayFrac = 1; setPhase('dayend'); say('Day’s end.'); return; }
  }
  switch (state.phase) {
    case 'charging':
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    case 'flying': {
      const k = Math.min(1, state.phaseTime / 0.75);
      const { castFrom: a, castTo: b } = state;
      state.lineTarget = {
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 150,
      };
      if (k >= 1) landCast();
      break;
    }
    case 'waiting':
      state.bobber.y = 478 + Math.sin(t * 2.2) * 3;
      state.lineTarget = state.bobber;
      if (state.phaseTime >= state.waitTime) startBite();
      break;
    case 'bite':
      state.bobber.y = 486 + Math.sin(t * 14) * 5;
      state.lineTarget = state.bobber;
      if (state.phaseTime >= state.biteWindow) fishEscapes('missed');
      break;
    case 'reeling': {
      const fight = state.currentCatch.species.fight;
      const run = Math.max(0, Math.sin(t * (1.1 + fight * 0.35))) ** 2; // the fish runs in pulses
      const rodSoft = 1 - state.gear.rod * 0.12;
      if (state.holding) {
        state.tension += dt * (0.55 + run * 0.75 * fight) * rodSoft;
        if (Math.random() < dt * 9) sfx.reelTick();
      } else {
        state.tension -= dt * (0.5 - run * 0.22);
      }
      state.tension = Math.max(0, Math.min(1.05, state.tension));
      const [lo, hi] = state.greenZone;
      if (state.tension >= lo && state.tension <= hi) state.reelProgress += dt * 0.16;
      else if (state.tension < lo) state.reelProgress -= dt * 0.045;
      if (state.tension > 0.93 && Math.random() < dt * 6) sfx.strain();
      state.reelProgress = Math.max(0, Math.min(1, state.reelProgress));
      // fish position: from the cast point toward the dock, leaping when it runs
      const startX = state.castTo ? state.castTo.x : 900;
      const fx = startX + (470 - startX) * state.reelProgress;
      const leap = run > 0.72 ? Math.sin((run - 0.72) / 0.28 * Math.PI) * 95 : 0;
      state.fishPos = {
        x: fx, y: 520 - leap + Math.sin(t * 3) * 6,
        flip: -1, under: leap < 26, bend: Math.sin(t * 7) * 0.14,
      };
      state.lineTarget = { x: fx - 62, y: state.fishPos.y - 6 };
      if (state.tension >= 1) fishEscapes('snap');
      else if (state.reelProgress >= 1) landFish();
      else if (state.reelProgress <= 0 && state.phaseTime > 4) fishEscapes('slack');
      break;
    }
    case 'caught':
      if (state.phaseTime > 2.6) setPhase('idle');
      break;
    default:
      break;
  }
}

// ---- input: keyboard and mouse both drive the same one-button rhythm ----
function pressDown() {
  if (state.phase === 'idle') startCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'reeling') state.holding = true;
  else if (state.phase === 'caught') setPhase('idle');
}
function pressUp() {
  if (state.phase === 'charging') releaseCast();
  state.holding = false;
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); pressDown(); }
  else if (['1', '2', '3'].includes(k) && state.phase === 'idle') {
    state.spot = SPOTS[Number(k) - 1].id; sfx.click();
    flash(`${SPOTS[Number(k) - 1].name} — ${SPOTS[Number(k) - 1].hint}`);
  } else if (k === 's' || k === 'l') {
    if (state.phase === 'shop') setPhase('idle');
    else if (['idle', 'caught'].includes(state.phase)) { setPhase('shop'); sfx.click(); }
  } else if (k === 'escape' && state.phase === 'shop') setPhase('idle');
  else if (k === 'm') flash(isMuted() ? '🔊 Sound on' : '🔇 Sound off'), setMuted(!isMuted());
  else if (k === 'r' && state.phase === 'dayend') newDay();
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') pressUp(); });

function toGameCoords(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  return {
    x: (e.clientX - r.left - (r.width - W * scale) / 2) / scale,
    y: (e.clientY - r.top - (r.height - H * scale) / 2) / scale,
  };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = toGameCoords(e);
  if (state.phase === 'shop') {
    UPGRADES.forEach((_, i) => {
      const r = shopRowRect(i);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) buyUpgrade(i);
    });
    return;
  }
  if (state.phase === 'idle') {
    const spot = SPOTS.find((s) => Math.abs(p.x - s.x * W) < 100 && p.y > 350 && p.y < 560);
    if (spot && state.spot !== spot.id) { state.spot = spot.id; sfx.click(); flash(`${spot.name} — ${spot.hint}`); return; }
  }
  pressDown();
});
window.addEventListener('pointerup', pressUp);

// ---- seeded screenshot scenes (?shot=cover|reel|shop|cast): real renders of this code ----
function seedShot(name) {
  const seedLog = { minnow: 3, perch: 2, trout: 1, catfish: 1, pike: 0, koi: 0, sturgeon: 0 };
  Object.assign(state, {
    caughtCount: 7, coins: 96, dayWorth: 212, bestKg: 4.6, log: { ...seedLog },
    gear: { rod: 1, lure: 1, line: 1 }, dayFrac: 0.78, spot: 'rocks',
  });
  if (name === 'cover') {
    // the Ember Koi leaps at dusk, line taut, log pinned beside the water
    state.currentCatch = { species: SPECIES[5], kg: 5.9, coins: 148 };
    state.castTo = { x: 1010, y: 478 };
    state.fishPos = { x: 905, y: 392, flip: -1, under: false, bend: -0.18 };
    state.lineTarget = { x: 838, y: 386 };
    state.tension = 0.66; state.showLog = true; state.showSpots = false;
    flash('🎣 Ember Koi on the line!', 9999);
    setPhase('reeling'); state.hideTension = true; state.reelProgress = 0.42; state.holding = false;
    state.frozen = true;
  } else if (name === 'reel') {
    state.currentCatch = { species: SPECIES[4], kg: 4.6, coins: 82 };
    state.castTo = { x: 980, y: 478 };
    state.fishPos = { x: 1020, y: 500, flip: -1, under: true, bend: 0.1 };
    state.lineTarget = { x: 948, y: 494 };
    state.tension = 0.58; state.reelProgress = 0.57; state.showSpots = false;
    setPhase('reeling'); state.frozen = true;
  } else if (name === 'shop') {
    state.dayFrac = 0.55; setPhase('shop'); state.frozen = true;
  } else if (name === 'cast') {
    state.dayFrac = 0.3; state.spot = 'pool'; state.power = 0.77;
    setPhase('charging'); state.frozen = true;
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) seedShot(shot);
window.__emberfall = state; // lets a playtest read the phase it drove the game into

// ---- main loop: letterboxed 1280×720 ----
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = state.frozen ? 12.4 : now / 1000;
  if (!state.frozen) update(dt, t);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#160f2e'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(ctx, state, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
say('Emberfall Angler. Hold space or the mouse to charge a cast, release to throw.');

// species.js — the lake's fish, where they feed, and what a day of them is worth.
export const SPOTS = [
  { id: 'reeds', name: 'Whisper Reeds', key: '1', x: 0.52, hint: 'small fish, fast bites', depth: 'shallow' },
  { id: 'pool', name: 'Lantern Deep Pool', key: '2', x: 0.72, hint: 'heavy fish, slow pull', depth: 'deep' },
  { id: 'rocks', name: 'Ember Rocks', key: '3', x: 0.90, hint: 'rare fish at dusk', depth: 'rocky' },
];

export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', rarity: 'Common', spots: ['reeds'], kg: [0.2, 0.7], coins: 6, fight: 0.55, body: '#cfe8ef', belly: '#f4fbff', fin: '#7fb6c9', stripe: '#5d93a8' },
  { id: 'perch', name: 'Amber Perch', rarity: 'Common', spots: ['reeds', 'pool'], kg: [0.6, 1.8], coins: 14, fight: 0.8, body: '#f2a541', belly: '#ffe3ae', fin: '#c96f1e', stripe: '#8a4b16' },
  { id: 'trout', name: 'Rainbow Trout', rarity: 'Uncommon', spots: ['reeds', 'rocks'], kg: [0.9, 2.6], coins: 26, fight: 1.05, body: '#7fc7a5', belly: '#f6d8d8', fin: '#e58aa5', stripe: '#e56b8c' },
  { id: 'catfish', name: 'Moon Catfish', rarity: 'Uncommon', spots: ['pool'], kg: [2.2, 5.4], coins: 42, fight: 1.25, body: '#5b6fa6', belly: '#c9d4ee', fin: '#39497a', stripe: '#2c3a63' },
  { id: 'pike', name: 'Glass Pike', rarity: 'Rare', spots: ['pool', 'rocks'], kg: [2.8, 6.8], coins: 68, fight: 1.5, body: '#9fd8c9', belly: '#eafff6', fin: '#3f9d83', stripe: '#24755f' },
  { id: 'koi', name: 'Ember Koi', rarity: 'Epic', spots: ['rocks'], kg: [3.5, 8.2], coins: 130, fight: 1.7, body: '#ff7a45', belly: '#fff1d6', fin: '#d94f2b', stripe: '#fff6e8' },
  { id: 'sturgeon', name: 'Star Sturgeon', rarity: 'Legendary', spots: ['pool', 'rocks'], kg: [7.0, 14.0], coins: 240, fight: 2.0, body: '#8d7fd6', belly: '#e6defc', fin: '#5c4aa8', stripe: '#ffd166' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', desc: '+ cast power, softer tension', prices: [40, 90, 180] },
  { id: 'lure', name: 'Firefly Lure', desc: 'rarer fish notice you', prices: [35, 80, 160] },
  { id: 'line', name: 'Silk Line', desc: 'wider green tension zone', prices: [30, 75, 150] },
];

export function pickSpecies(spotId, dayFrac, lureLevel, rand = Math.random) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId));
  const dusk = dayFrac > 0.62 ? 1.8 : 1.0;
  const weights = pool.map((s) => {
    const base = { Common: 34, Uncommon: 20, Rare: 9, Epic: 3.2, Legendary: 1.1 }[s.rarity];
    const rareBoost = (s.rarity === 'Epic' || s.rarity === 'Legendary') ? dusk : 1;
    return base * rareBoost * (1 + lureLevel * (s.rarity === 'Common' ? -0.08 : 0.35));
  });
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[0];
}

export function rollCatch(species, rand = Math.random) {
  const kg = species.kg[0] + rand() * (species.kg[1] - species.kg[0]);
  const coins = Math.round(species.coins * (0.75 + kg / species.kg[1] * 0.7));
  return { species, kg: Math.round(kg * 10) / 10, coins, at: new Date() };
}

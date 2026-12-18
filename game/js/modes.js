// Six modes and eight rival stall-keepers, each rival with a readable style.
// The rival's intent is announced every night and honestly carried out (rival-ai.js),
// so the player can block the target lane, outbid it narrowly, or silence it.

export const MODES = [
  {
    id: 'duel', name: 'DUEL', icon: '🏮', nights: 6,
    blurb: 'Six nights, three lanes. Win lanes for Lantern Stars.',
    playerLife: 20, rivalLife: 20, rivalCoinBonus: 0,
  },
  {
    id: 'puzzle', name: 'PUZZLE HAND', icon: '🧩', nights: 3,
    blurb: 'Three nights, a fixed hand. Win 5+ lanes to solve it.',
    playerLife: 20, rivalLife: 20, rivalCoinBonus: 0, targetStars: 5,
  },
  {
    id: 'boss', name: 'BOSS RIVAL', icon: '👑', nights: 6,
    blurb: 'The market boss: more life, +1 coin every night.',
    playerLife: 18, rivalLife: 26, rivalCoinBonus: 1,
  },
  {
    id: 'campaign', name: 'CAMPAIGN MAP', icon: '🗺️', nights: 6,
    blurb: 'Nine market stops, one lantern lit per win. Final boss at stop 9.',
    playerLife: 20, rivalLife: 20, rivalCoinBonus: 0,
  },
  {
    id: 'tournament', name: 'LANTERN CUP', icon: '🏆', nights: 6,
    blurb: '8-rival bracket: play-in, quarter, semi, final. Win 4 duels.',
    playerLife: 20, rivalLife: 20, rivalCoinBonus: 0,
  },
  {
    id: 'daily', name: 'DAILY CHALLENGE', icon: '📅', nights: 6,
    blurb: 'Same seeded duel for everyone today. Reach 10 Lantern Stars.',
    playerLife: 20, rivalLife: 20, rivalCoinBonus: 0, targetStars: 10,
  },
];

export const RIVALS = [
  {
    id: 'sari', name: 'Sari Rempah', title: 'Spice Queen', colour: '#ff4d6d', icon: '🌶',
    style: 'combo', blurb: 'Hunts suit pairs and trios. Break her pairs.',
  },
  {
    id: 'bimo', name: 'Bimo Pelabuhan', title: 'Harbour Bully', colour: '#2ee6c8', icon: '⚓',
    style: 'assault', blurb: 'Slams one lane hard. Block where he points.',
  },
  {
    id: 'nara', name: 'Nara Panggung', title: 'Stage Trickster', colour: '#ffb02e', icon: '★',
    style: 'trick', blurb: 'Saves coins, then strikes late. Watch her hand.',
  },
  {
    id: 'dedi', name: 'Dedi Gerbang', title: 'Gate Guard', colour: '#ffd94d', icon: '⬢',
    style: 'guard', blurb: 'Defends the lane you are winning. Feint him.',
  },
  {
    id: 'laras', name: 'Laras Koin', title: 'Coin Banker', colour: '#ffe27a', icon: '◎',
    style: 'banker', blurb: 'Banks coins, then buys the whole row.',
  },
  {
    id: 'tania', name: 'Tania Layang', title: 'Kite Sniper', colour: '#7dd7ff', icon: '🪁',
    style: 'sniper', blurb: 'Snipes your weakest lane. Guard every row.',
  },
  {
    id: 'umar', name: 'Umar Arang', title: 'Charcoal Brute', colour: '#ff8a5c', icon: '🔥',
    style: 'brute', blurb: 'All assault, every night. Brace for impact.',
  },
  {
    id: 'putri', name: 'Putri Bulan', title: 'Moon Oracle', colour: '#c9a7ff', icon: '🌙',
    style: 'oracle', blurb: 'Reads combos, defends late. Unpredictable.',
  },
];

export const modeById = (id) => MODES.find((m) => m.id === id) || MODES[0];
export const rivalById = (id) => RIVALS.find((r) => r.id === id) || RIVALS[0];

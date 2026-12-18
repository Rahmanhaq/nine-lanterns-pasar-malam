// The nine-stop market campaign: a lantern-lit map across the pasar malam.
// Each stop is a real duel with its own rival, length and stakes; winning a
// stop lights its lantern and unlocks the next. Stop 9, the Ninth Lantern,
// is the final boss: seven nights against the Coin Banker with a fat purse.

export const CAMPAIGN_STOPS = [
  { id: 'paper-lane',   name: 'Paper Lane',     icon: '🏮', rivalId: 'sari',  nights: 4, playerLife: 20, rivalLife: 16, rivalCoinBonus: 0, blurb: 'First stall, soft light.' },
  { id: 'spice-alley',  name: 'Spice Alley',    icon: '🌶️', rivalId: 'sari',  nights: 5, playerLife: 20, rivalLife: 18, rivalCoinBonus: 0, blurb: 'Sari hunts her pairs.' },
  { id: 'harbour-steps',name: 'Harbour Steps',  icon: '⚓', rivalId: 'bimo',  nights: 5, playerLife: 20, rivalLife: 18, rivalCoinBonus: 0, blurb: 'Bimo slams one lane.' },
  { id: 'kite-roof',    name: 'Kite Roof',      icon: '🪁', rivalId: 'nara',  nights: 5, playerLife: 20, rivalLife: 19, rivalCoinBonus: 0, blurb: 'Nara saves, then strikes.' },
  { id: 'coin-arcade',  name: 'Coin Arcade',    icon: '🪙', rivalId: 'laras', nights: 6, playerLife: 20, rivalLife: 20, rivalCoinBonus: 0, blurb: 'Laras banks every coin.' },
  { id: 'gate-of-bells',name: 'Gate of Bells',  icon: '⬢', rivalId: 'dedi',  nights: 6, playerLife: 20, rivalLife: 21, rivalCoinBonus: 0, blurb: 'Dedi guards your best lane.' },
  { id: 'festival-sq',  name: 'Festival Square',icon: '🎆', rivalId: 'nara',  nights: 6, playerLife: 19, rivalLife: 22, rivalCoinBonus: 1, blurb: 'Festival crowds, rich rival.' },
  { id: 'dragon-row',   name: 'Dragon Row',     icon: '🐉', rivalId: 'bimo',  nights: 6, playerLife: 19, rivalLife: 24, rivalCoinBonus: 1, blurb: 'Dragon Chili country.' },
  { id: 'ninth-lantern',name: 'THE NINTH LANTERN', icon: '👑', rivalId: 'laras', nights: 7, playerLife: 18, rivalLife: 28, rivalCoinBonus: 1, blurb: 'Final boss. Light all nine.' },
];

export const stopByIndex = (i) =>
  CAMPAIGN_STOPS[Math.max(0, Math.min(CAMPAIGN_STOPS.length - 1, i | 0))];

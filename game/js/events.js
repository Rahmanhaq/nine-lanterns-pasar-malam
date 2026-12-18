// Market events: one is announced every night before anyone plays, so both
// stall-keepers plan around the same weather. Suit events add +2 power to every
// card of that suit in every lane; Coin Rush pays both sides; Festival Night
// makes every lane worth a bonus star. The banner is always on the table.

export const MARKET_EVENTS = [
  { id: 'calm',     icon: '🌙', name: 'Calm Night',      blurb: 'No event — pure stall-keeping.' },
  { id: 'kitewind', icon: '🪁', name: 'Kite Wind',       blurb: 'Kite cards +2 power tonight.', suit: 'kite' },
  { id: 'spicefair',icon: '🌶️', name: 'Spice Fair',      blurb: 'Spice cards +2 power tonight.', suit: 'spice' },
  { id: 'parade',   icon: '🏮', name: 'Lantern Parade',  blurb: 'Lantern cards +2 power tonight.', suit: 'lantern' },
  { id: 'coinrush', icon: '🪙', name: 'Coin Rush',       blurb: 'Both keepers +2 coins tonight.', coins: 2 },
  { id: 'festival', icon: '🎆', name: 'Festival Night',  blurb: 'Every lane won earns +1 bonus star.', bonusStar: true },
  { id: 'rain',     icon: '🌧️', name: 'Rain Shower',     blurb: 'Coin cards +2 power tonight.', suit: 'coin' },
];

/** Night 1 is always calm; later nights draw an event from the seeded rng. */
export function chooseMarketEvent(night, rng) {
  if (night <= 1) return MARKET_EVENTS[0];
  return MARKET_EVENTS[1 + Math.floor(rng() * (MARKET_EVENTS.length - 1))];
}

export const eventById = (id) => MARKET_EVENTS.find((e) => e.id === id) || MARKET_EVENTS[0];

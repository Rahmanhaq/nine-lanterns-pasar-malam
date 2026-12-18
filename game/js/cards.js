// The 48 unique cards (nine of them foil rares, power 7+: holographic, +1 power in a lane) of NINE LANTERNS: four suits of the night market, twelve cards each.
// Every card has a coin cost, a power value, a suit (shape + colour, never colour alone)
// and one of twelve effect kinds, written in three to five words for thumbnail reading.

export const SUITS = {
  lantern: { name: 'Lantern', colour: '#ffb02e', shape: 'lantern', tag: 'LNT' },
  spice:   { name: 'Spice',   colour: '#ff4d6d', shape: 'flame',   tag: 'SPC' },
  kite:    { name: 'Kite',    colour: '#2ee6c8', shape: 'kite',    tag: 'KIT' },
  coin:    { name: 'Coin',    colour: '#ffd94d', shape: 'coin',    tag: 'CON' },
};

// Twelve effect kinds. `label` is what the card face prints; engine.js applies the effect.
export const EFFECTS = {
  draw:     { label: 'Draw 1 card',        icon: '✦' },
  peek:     { label: 'Peek rival hand',    icon: '◉' },
  shield:   { label: 'Shield lane +3',     icon: '⬢' },
  steal:    { label: 'Steal 2 coins',      icon: '◎' },
  silence:  { label: 'Rival plays 1 less', icon: '✕' },
  echo:     { label: 'Double suit combo',  icon: '≋' },
  heal:     { label: 'Heal 2 life',        icon: '♥' },
  discount: { label: 'Next card −2',       icon: '⬇' },
  rally:    { label: 'Lane allies +1',     icon: '▲' },
  weaken:   { label: 'Rival lane −2',      icon: '▼' },
  push:     { label: 'Push rival card',    icon: '➜' },
  festival: { label: 'Win lane: +1 star',  icon: '★' },
};

// [name, cost, power, effect] per suit — costs 0..6, power roughly cost+1 with effect tax.
const ROSTER = {
  lantern: [
    ['Paper Glow', 0, 1, 'peek'], ['Oil Wick', 1, 2, 'draw'], ['Street Lamp', 1, 3, 'shield'],
    ['Festival Row', 2, 3, 'rally'], ['Sky Lantern', 2, 4, 'discount'], ['Gate Keeper', 3, 4, 'shield'],
    ['Nine Flames', 3, 5, 'echo'], ['Harbour Light', 4, 6, 'heal'], ['Grand Lantern', 6, 9, 'festival'],
    ['Ember Twins', 2, 2, 'echo'], ['Dawn Parade', 5, 7, 'rally'], ['Moon Festival', 5, 6, 'festival'],
  ],
  spice: [
    ['Chili Spark', 0, 2, 'weaken'], ['Ginger Kick', 1, 2, 'push'], ['Pepper Stall', 1, 3, 'steal'],
    ['Clove Smoke', 2, 3, 'silence'], ['Sambal Pot', 2, 4, 'weaken'], ['Nutmeg Queen', 3, 5, 'draw'],
    ['Fire Market', 3, 5, 'rally'], ['Volcano Soup', 4, 7, 'push'], ['Dragon Chili', 5, 8, 'silence'],
    ['Tamarind Twist', 2, 4, 'steal'], ['Smoke Signal', 1, 1, 'peek'], ['Pepper Storm', 6, 9, 'weaken'],
  ],
  kite: [
    ['Paper Kite', 0, 1, 'discount'], ['Sea Breeze', 1, 2, 'draw'], ['Tail Ribbons', 1, 2, 'peek'],
    ['Hill Flyer', 2, 4, 'push'], ['Storm Kite', 2, 3, 'weaken'], ['Moon Glider', 3, 5, 'echo'],
    ['Twin Kites', 3, 4, 'draw'], ['Cloud Runner', 4, 6, 'discount'], ['Sky Dragon', 6, 10, 'rally'],
    ['Harbour Gust', 2, 3, 'push'], ['Night Current', 4, 5, 'draw'], ['Comet Kite', 5, 8, 'echo'],
  ],
  coin: [
    ['Lucky Cent', 0, 1, 'steal'], ['Tip Jar', 1, 2, 'heal'], ['Night Cashier', 1, 3, 'discount'],
    ['Gold Scales', 2, 3, 'steal'], ['Market Toll', 2, 4, 'shield'], ['Coin Fountain', 3, 4, 'draw'],
    ['Vault Keeper', 3, 6, 'shield'], ['Golden Ticket', 4, 5, 'festival'], ['Treasure Chest', 5, 8, 'heal'],
    ['Bargain Bell', 1, 2, 'discount'], ['Festival Purse', 3, 5, 'steal'], ['Golden Parade', 6, 9, 'festival'],
  ],
};

export function buildCardPool() {
  const pool = [];
  for (const [suit, rows] of Object.entries(ROSTER)) {
    rows.forEach(([name, cost, power, effect], i) => {
      pool.push({ id: `${suit}-${i + 1}`, name, suit, cost, power, effect, foil: power >= 7 });
    });
  }
  return pool;
}

export const CARD_POOL = buildCardPool();
export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// The three market lanes and how a lane is scored, combos included.
// A combo is a named bonus a player can chase more than one way in the same lane.

export const LANES = [
  { id: 'market',  name: 'PASAR',     sub: 'Market Row',    colour: '#ff4d6d', icon: '⬢' },
  { id: 'harbour', name: 'PELABUHAN', sub: 'Harbour Row',   colour: '#2ee6c8', icon: '⚓' },
  { id: 'stage',   name: 'PANGGUNG',  sub: 'Festival Stage', colour: '#ffb02e', icon: '★' },
];

export const LANE_CAP = 4; // cards per side per lane

/**
 * Detect every combo in one side of a lane.
 * Returns [{name, bonus}] — pair of a suit +2, trio +5, three costs in a row +4,
 * all four suits (Market Rainbow) +6. Echo doubles suit-combo bonuses.
 */
export function detectCombos(cards, echo = false) {
  const combos = [];
  if (cards.length < 2) return combos;
  const bySuit = {};
  for (const c of cards) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
  const mult = echo ? 2 : 1;
  for (const [suit, n] of Object.entries(bySuit)) {
    if (n >= 3) combos.push({ name: `${suit} trio`, bonus: 5 * mult });
    else if (n === 2) combos.push({ name: `${suit} pair`, bonus: 2 * mult });
  }
  const costs = [...new Set(cards.map((c) => c.cost))].sort((a, b) => a - b);
  for (let i = 0; i + 2 < costs.length; i++) {
    if (costs[i + 1] === costs[i] + 1 && costs[i + 2] === costs[i] + 2) {
      combos.push({ name: 'cost run', bonus: 4 });
      break;
    }
  }
  if (Object.keys(bySuit).length === 4) combos.push({ name: 'Market Rainbow', bonus: 6 });
  return combos;
}

/**
 * Score one side of a lane: raw power + combo bonuses + lane modifiers
 * (shield / weaken / rally are tracked on the lane state by engine.js).
 */
export function scoreLane(cards, mods = {}, event = null) {
  const combos = detectCombos(cards, !!mods.echo);
  const base = cards.reduce((s, c) => s + c.power, 0);
  const comboBonus = combos.reduce((s, c) => s + c.bonus, 0);
  const rallyBonus = mods.rally ? Math.max(0, cards.length - 1) * mods.rally : 0;
  // Tonight's market event: +2 power to every card of the favoured suit.
  const eventBonus = event && event.suit
    ? cards.filter((c) => c.suit === event.suit).length * 2 : 0;
  // Foil rares shine: +1 power each while they sit in a lane.
  const foilBonus = cards.filter((c) => c.foil).length;
  const total = base + comboBonus + rallyBonus + eventBonus + foilBonus
    + (mods.shield || 0) - (mods.weaken || 0);
  return { base, combos, comboBonus, rallyBonus, eventBonus, foilBonus, total: Math.max(0, total) };
}

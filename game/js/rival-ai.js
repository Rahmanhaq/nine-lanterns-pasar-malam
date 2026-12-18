// Rival intent: announced at the start of every night, then honestly carried out.
// The label the player reads is the plan the rival actually plays — that is the
// counter-play the whole duel is built around.

import { LANES } from './lanes.js';

export const INTENT_LABELS = {
  assault: (lane) => `⚔ Assaults ${LANES[lane].name}`,
  combo:   (lane) => `≋ Hunts a combo in ${LANES[lane].name}`,
  save:    () => '◎ Saving coins — strikes later',
  defend:  (lane) => `⬢ Defends ${LANES[lane].name}`,
};

/** Pick tonight's intent from the rival's style, hand and the night number. */
export function chooseRivalIntent(state) {
  const { rival, night, rng } = state;
  const hand = state.rivalHand;
  let kind = 'assault';
  let lane = Math.floor(rng() * 3);
  if (rival.style === 'combo') {
    kind = 'combo';
    // Lane where her most common suit can pair up.
    const counts = {};
    for (const c of hand) counts[c.suit] = (counts[c.suit] || 0) + 1;
    const best = Math.max(0, ...Object.values(counts));
    lane = best >= 2 ? lane : Math.floor(rng() * 3);
  } else if (rival.style === 'trick') {
    kind = night >= state.mode.nights - 1 ? 'assault' : (night % 2 === 1 ? 'save' : 'defend');
  } else if (rival.style === 'assault') {
    kind = night % 3 === 0 ? 'defend' : 'assault';
  } else if (rival.style === 'guard') {
    // The Gate Guard almost always defends; every third night he sallies out.
    kind = night % 3 === 0 ? 'assault' : 'defend';
  } else if (rival.style === 'sniper') {
    kind = 'assault';
    const totals = state.lanes ? state.lanes.map((l) => l.player.reduce((t, c) => t + c.power, 0)) : [0, 0, 0];
    lane = totals.indexOf(Math.min(...totals));
  } else if (rival.style === 'brute') {
    kind = 'assault';
  } else if (rival.style === 'oracle') {
    kind = night % 3 === 0 ? 'defend' : 'combo';
  } else if (rival.style === 'banker') {
    // The Coin Banker saves on odd nights and spends the bank on even ones.
    kind = night >= state.mode.nights ? 'assault' : (night % 2 === 1 ? 'save' : 'assault');
  }
  return { kind, lane, label: INTENT_LABELS[kind](lane) };
}

/**
 * Order the rival's plays for tonight as [card, laneIndex] pairs, following
 * the announced intent. `laneTotals` are the player's current lane totals, so a
 * defending rival really does pile into the lane the player is winning.
 */
export function planRivalPlays(state, laneTotals) {
  const intent = state.intent;
  const hand = state.rivalHand.map((card, i) => ({ card, i }));
  const affordable = hand.filter(({ card }) => card.cost <= state.rivalCoins)
    .sort((a, b) => b.card.power - a.card.power);
  if (!affordable.length) return [];

  if (intent.kind === 'save' && state.night < state.mode.nights) {
    const cheap = affordable.filter(({ card }) => card.cost <= 2).slice(-1);
    return cheap.map(({ card }) => [card, intent.lane]);
  }
  if (intent.kind === 'combo') {
    // Most common suit first, all into the announced lane, then fill by power.
    const counts = {};
    for (const { card } of affordable) counts[card.suit] = (counts[card.suit] || 0) + 1;
    const suit = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
    const suited = affordable.filter(({ card }) => card.suit === suit);
    const rest = affordable.filter(({ card }) => card.suit !== suit);
    return [...suited.map(({ card }) => [card, intent.lane]),
            ...rest.map(({ card }, k) => [card, (intent.lane + 1 + k) % 3])];
  }
  if (intent.kind === 'defend') {
    const target = laneTotals.indexOf(Math.max(...laneTotals));
    return affordable.map(({ card }, k) => [card, k < 2 ? target : (target + k) % 3]);
  }
  // assault: strongest cards into the announced lane first.
  return affordable.map(({ card }, k) => [card, k < 3 ? intent.lane : (intent.lane + k) % 3]);
}

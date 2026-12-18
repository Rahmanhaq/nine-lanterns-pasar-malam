// Duel engine for NINE LANTERNS — pure rules, no DOM, so the whole game can be
// played headless in tests. Six nights; each night both stall-keepers spend coins
// into three lanes, then lanes are scored: the winner takes a Lantern Star and the
// margin (capped at 6) wounds the loser's life total.

import { CARD_POOL } from './cards.js';
import { LANES, LANE_CAP, scoreLane } from './lanes.js';
import { modeById, rivalById } from './modes.js';
import { chooseRivalIntent, planRivalPlays } from './rival-ai.js';
import { chooseMarketEvent } from './events.js';
import { stopByIndex } from './campaign.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledDeck(rng) {
  const deck = [...CARD_POOL];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const emptyLane = () => ({ player: [], rival: [], pMods: {}, rMods: {} });
export const coinsForNight = (night) => 2 + night; // rival: 3 coins night 1 … 8 night 6
// The player moves first and the rival answers a visible board, so the player
// gets one extra coin a night to keep the duel winnable by counter-play.
export const playerCoinsForNight = (night) => coinsForNight(night) + 1;

export function createGame({ modeId = 'duel', rivalId = 'sari', seed = 1, campaignStop = 0, tournamentStage = null } = {}) {
  const baseMode = modeById(modeId);
  const stop = baseMode.id === 'campaign' ? stopByIndex(campaignStop) : null;
  // A campaign stop overrides length, life totals, purse and rival.
  const mode = stop ? { ...baseMode, nights: stop.nights, playerLife: stop.playerLife,
    rivalLife: stop.rivalLife, rivalCoinBonus: stop.rivalCoinBonus }
    : baseMode.id === 'tournament' && tournamentStage !== null
      ? { ...baseMode, rivalLife: 18 + tournamentStage * 2,
          rivalCoinBonus: tournamentStage >= 2 ? 1 : 0 }
      : baseMode;
  const rival = rivalById(stop ? stop.rivalId : rivalId);
  const rng = makeRng(seed);
  const state = {
    mode, rival, rng, seed, stop, campaignStop: stop ? campaignStop : null, tournamentStage,
    night: 1, phase: 'player', // player | scored | over
    playerLife: mode.playerLife, rivalLife: mode.rivalLife,
    playerStars: 0, rivalStars: 0,
    playerCoins: playerCoinsForNight(1), rivalCoins: coinsForNight(1) + mode.rivalCoinBonus,
    playerDeck: shuffledDeck(rng), rivalDeck: shuffledDeck(rng),
    playerHand: [], rivalHand: [],
    lanes: [emptyLane(), emptyLane(), emptyLane()],
    discount: 0, rivalDiscount: 0, silenced: false, coinPenalty: 0, banked: 0,
    peeked: null, intent: null, event: null, suitsPlayedTonight: [],
    log: [], lastNight: null,
    stats: { lanesWon: 0, biggestCombo: 0, damageDealt: 0, trailed: false },
    badges: [], result: null,
  };
  dealOpeningHand(state);
  state.event = chooseMarketEvent(1, rng);
  state.intent = chooseRivalIntent(state);
  log(state, `Night 1 of ${mode.nights}. ${state.event.name}. ${rival.name} intends: ${state.intent.label}`);
  return state;
}

export function dealOpeningHand(state) {
  drawCards(state, 'player', 5);
  drawCards(state, 'rival', 5);
}

export function drawCards(state, side, n) {
  const deck = side === 'player' ? state.playerDeck : state.rivalDeck;
  const hand = side === 'player' ? state.playerHand : state.rivalHand;
  for (let i = 0; i < n && deck.length && hand.length < 8; i++) hand.push(deck.pop());
}

function log(state, text) { state.log.push(text); if (state.log.length > 40) state.log.shift(); }
function earn(state, id) { if (!state.badges.includes(id)) state.badges.push(id); }

export function laneTotals(state, laneIndex) {
  const lane = state.lanes[laneIndex];
  return {
    player: scoreLane(lane.player, lane.pMods, state.event),
    rival: scoreLane(lane.rival, lane.rMods, state.event),
  };
}

export function effectiveCost(state, side, card) {
  const discount = side === 'player' ? state.discount : state.rivalDiscount;
  return Math.max(0, card.cost - discount);
}

/** Play hand[handIndex] into a lane. Returns {ok} or {ok:false, reason}. */
export function playCard(state, side, handIndex, laneIndex) {
  if (state.phase === 'over') return { ok: false, reason: 'duel over' };
  const hand = side === 'player' ? state.playerHand : state.rivalHand;
  const card = hand[handIndex];
  if (!card) return { ok: false, reason: 'no such card' };
  const lane = state.lanes[laneIndex];
  if (!lane || lane[side].length >= LANE_CAP) return { ok: false, reason: 'lane full' };
  const cost = effectiveCost(state, side, card);
  const coins = side === 'player' ? state.playerCoins : state.rivalCoins;
  if (cost > coins) return { ok: false, reason: 'not enough coins' };

  hand.splice(handIndex, 1);
  lane[side].push(card);
  if (side === 'player') { state.playerCoins -= cost; state.discount = 0; }
  else { state.rivalCoins -= cost; state.rivalDiscount = 0; }
  log(state, `${side === 'player' ? 'You play' : state.rival.name + ' plays'} ${card.name} (${card.power}) → ${LANES[laneIndex].name}`);
  if (side === 'player' && card.foil) earn(state, 'foil');
  if (side === 'player' && !state.suitsPlayedTonight.includes(card.suit)) {
    state.suitsPlayedTonight.push(card.suit);
    if (state.suitsPlayedTonight.length === 4) earn(state, 'all-suits');
  }
  applyEffect(state, side, card, laneIndex);
  return { ok: true, card };
}

function applyEffect(state, side, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const own = side === 'player' ? lane.pMods : lane.rMods;
  const foe = side === 'player' ? lane.rMods : lane.pMods;
  const foeSide = side === 'player' ? 'rival' : 'player';
  switch (card.effect) {
    case 'draw': drawCards(state, side, 1); break;
    case 'peek':
      if (side === 'player' && state.rivalHand.length) {
        state.peeked = state.rivalHand[0].id; earn(state, 'peek');
        log(state, `You peek: ${state.rival.name} holds ${state.rivalHand[0].name}`);
      } break;
    case 'shield': own.shield = (own.shield || 0) + 3; break;
    case 'steal':
      if (side === 'player') { state.playerCoins += 2; state.rivalCoins = Math.max(0, state.rivalCoins - 1); }
      else state.rivalCoins += 2;
      break;
    case 'silence':
      if (side === 'player') { state.silenced = true; earn(state, 'silence'); }
      else state.coinPenalty += 2;
      break;
    case 'echo': own.echo = true; break;
    case 'heal':
      if (side === 'player') state.playerLife = Math.min(state.mode.playerLife, state.playerLife + 2);
      else state.rivalLife = Math.min(state.mode.rivalLife, state.rivalLife + 2);
      break;
    case 'discount':
      if (side === 'player') state.discount = 2; else state.rivalDiscount = 2;
      break;
    case 'rally': own.rally = (own.rally || 0) + 1; break;
    case 'weaken': foe.weaken = (foe.weaken || 0) + 2; break;
    case 'push': {
      const foeCards = lane[foeSide];
      if (foeCards.length) {
        const weakest = foeCards.reduce((a, b) => (b.power < a.power ? b : a));
        const dest = state.lanes.findIndex((l, i) => i !== laneIndex && l[foeSide].length < LANE_CAP);
        if (dest >= 0) {
          foeCards.splice(foeCards.indexOf(weakest), 1);
          state.lanes[dest][foeSide].push(weakest);
          log(state, `${weakest.name} is pushed to ${LANES[dest].name}`);
        }
      } break;
    }
    case 'festival': own.festival = true; break;
  }
}

/** Rival takes its turn, honestly following the announced intent. */
export function rivalTurn(state) {
  const totals = state.lanes.map((_, i) => laneTotals(state, i).player.total);
  const plan = planRivalPlays(state, totals);
  let budget = state.silenced ? Math.max(0, plan.length - 1) : plan.length;
  if (state.intent.kind === 'save') state.banked = 2;
  const played = [];
  for (const [planned, laneIndex] of plan) {
    if (budget <= 0) break;
    const idx = state.rivalHand.indexOf(planned);
    if (idx < 0) continue;
    const before = state.rivalCoins;
    const res = playCard(state, 'rival', idx, laneIndex);
    if (res.ok) { played.push(res.card); budget--; }
    else if (before === state.rivalCoins) continue;
  }
  return played;
}

/** Score all three lanes, award stars and damage, advance or end the duel. */
export function scoreNight(state) {
  const rows = state.lanes.map((lane, i) => {
    const t = laneTotals(state, i);
    const winner = t.player.total === t.rival.total ? 'tie'
      : t.player.total > t.rival.total ? 'player' : 'rival';
    const margin = Math.abs(t.player.total - t.rival.total);
    return { lane: i, player: t.player, rival: t.rival, winner, margin };
  });
  let playerWonLanes = 0;
  for (const row of rows) {
    const lane = state.lanes[row.lane];
    if (row.winner === 'player') {
      playerWonLanes++;
      state.playerStars += (lane.pMods.festival ? 2 : 1)
        + (state.event && state.event.bonusStar ? 1 : 0);
      if (state.event && state.event.bonusStar) earn(state, 'festival');
      const dmg = Math.min(6, row.margin);
      state.rivalLife -= dmg; state.stats.damageDealt += dmg;
      earn(state, 'first-star');
      if (row.margin >= 8) earn(state, 'big-margin');
      for (const c of row.player.combos) {
        state.stats.biggestCombo = Math.max(state.stats.biggestCombo, c.bonus);
        if (c.name.endsWith('pair')) earn(state, 'pair');
        if (c.name.endsWith('trio')) earn(state, 'trio');
        if (c.name === 'Market Rainbow') earn(state, 'rainbow');
        if (c.name === 'cost run') earn(state, 'cost-run');
      }
    } else if (row.winner === 'rival') {
      state.rivalStars += (lane.rMods.festival ? 2 : 1)
        + (state.event && state.event.bonusStar ? 1 : 0);
      state.playerLife -= Math.min(6, row.margin);
    }
    log(state, `${LANES[row.lane].name}: you ${row.player.total} — ${row.rival.total} ${state.rival.name}` +
      (row.winner === 'tie' ? ' (tie)' : ` (${row.winner === 'player' ? 'your' : 'rival'} star)`));
  }
  if (playerWonLanes === 3) earn(state, 'sweep');
  if (playerWonLanes > 0 && state.playerCoins >= 3) earn(state, 'thrifty');
  state.stats.lanesWon += playerWonLanes;
  if (state.playerStars < state.rivalStars) state.stats.trailed = true;
  state.lastNight = { night: state.night, rows };
  state.lanes = [emptyLane(), emptyLane(), emptyLane()];
  state.silenced = false; state.peeked = null; state.discount = 0; state.rivalDiscount = 0;

  if (state.playerLife <= 0 || state.rivalLife <= 0 || state.night >= state.mode.nights) {
    finishDuel(state);
  } else {
    state.night++;
    drawCards(state, 'player', 2);
    drawCards(state, 'rival', 2);
    state.event = chooseMarketEvent(state.night, state.rng);
    state.suitsPlayedTonight = [];
    const rush = state.event.coins || 0;
    state.playerCoins = Math.max(0, playerCoinsForNight(state.night) - state.coinPenalty) + rush;
    state.rivalCoins = coinsForNight(state.night) + state.mode.rivalCoinBonus + state.banked + rush;
    state.coinPenalty = 0; state.banked = 0;
    state.phase = 'player';
    state.intent = chooseRivalIntent(state);
    log(state, `Night ${state.night} of ${state.mode.nights}. ${state.event.name}: ${state.event.blurb} Intent: ${state.intent.label}`);
  }
  return rows;
}

export function finishDuel(state) {
  state.phase = 'over';
  let winner;
  if (state.mode.id === 'puzzle' || state.mode.id === 'daily') {
    winner = state.playerStars >= (state.mode.targetStars || 5) ? 'player' : 'rival';
  } else if (state.rivalLife <= 0 && state.playerLife > 0) winner = 'player';
  else if (state.playerLife <= 0) winner = 'rival';
  else if (state.playerStars !== state.rivalStars) winner = state.playerStars > state.rivalStars ? 'player' : 'rival';
  else winner = state.playerLife >= state.rivalLife ? 'player' : 'rival';
  state.result = { winner, playerStars: state.playerStars, rivalStars: state.rivalStars };
  if (winner === 'player') {
    if (state.playerLife >= 15) earn(state, 'untouched');
    if (state.stats.trailed) earn(state, 'comeback');
    if (state.mode.id === 'boss') earn(state, 'boss');
    if (state.mode.id === 'puzzle') earn(state, 'puzzle');
    if (state.mode.id === 'daily') earn(state, 'daily');
    if (state.mode.id === 'tournament') {
      earn(state, 'cup-run');
      if (state.tournamentStage === 1) earn(state, 'cup-qf');
      if (state.tournamentStage === 2) earn(state, 'cup-sf');
      if (state.tournamentStage === 3) earn(state, 'cup-champion');
    }
    if (state.mode.id === 'campaign') {
      earn(state, 'tour');
      if (state.campaignStop === 8) earn(state, 'nine-lit');
    }
  }
  log(state, winner === 'player' ? '🏮 You win the Pasar Malam Duel!' : `${state.rival.name} wins the duel.`);
  return state.result;
}

/** Player ends the turn: rival plays, then the night is scored. */
export function endPlayerTurn(state) {
  if (state.phase !== 'player') return null;
  const played = rivalTurn(state);
  const rows = scoreNight(state);
  return { played, rows };
}

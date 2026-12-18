// Headless playthrough tests: full duels to win AND loss, honest intent, combos, effects.
import assert from 'node:assert';
import { CARD_POOL, EFFECTS } from '../game/js/cards.js';
import { detectCombos, scoreLane } from '../game/js/lanes.js';
import { MODES, RIVALS } from '../game/js/modes.js';
import { BADGES } from '../game/js/badges.js';
import { createGame, playCard, endPlayerTurn, laneTotals } from '../game/js/engine.js';

// Honest depth numbers claimed in the title/README.
assert.equal(CARD_POOL.length, 48, '48 unique cards');
assert.equal(new Set(CARD_POOL.map((c) => c.id)).size, 48);
assert.equal(new Set(CARD_POOL.map((c) => c.suit)).size, 4, '4 suits');
assert.equal(Object.keys(EFFECTS).length, 12, '12 effect kinds');
assert.equal(MODES.length, 3); assert.equal(RIVALS.length, 5); assert.equal(BADGES.length, 16);

// Combos: pair, trio, cost run, rainbow, echo doubling.
const c = (suit, cost, power = 2) => ({ suit, cost, power, name: 'x', effect: 'draw' });
assert.deepEqual(detectCombos([c('spice', 1), c('spice', 3)]), [{ name: 'spice pair', bonus: 2 }]);
assert.equal(detectCombos([c('spice', 1), c('spice', 3), c('spice', 5)])[0].bonus, 5);
assert.equal(detectCombos([c('spice', 1), c('spice', 3)], true)[0].bonus, 4, 'echo doubles');
assert.ok(detectCombos([c('spice', 1), c('kite', 2), c('coin', 3)]).some((x) => x.name === 'cost run' && x.bonus === 4));
assert.ok(detectCombos([c('spice', 0), c('kite', 0), c('coin', 0), c('lantern', 0)])
  .some((x) => x.name === 'Market Rainbow' && x.bonus === 6));
assert.equal(scoreLane([c('spice', 1, 3), c('spice', 2, 4)]).total, 3 + 4 + 2);

function greedyTurn(s) {
  let moved = true;
  while (moved) {
    moved = false;
    const order = s.playerHand.map((card, i) => [card, i]).sort((a, b) => b[0].power - a[0].power);
    for (const [card, i] of order) {
      if (card.cost > s.playerCoins) continue;
      // Lane where the player is currently weakest (spread for stars).
      const lanes = [0, 1, 2].sort((a, b) => laneTotals(s, a).player.total - laneTotals(s, b).player.total);
      for (const lane of lanes) if (playCard(s, 'player', i, lane).ok) { moved = true; break; }
      if (moved) break;
    }
  }
}

// Full playthroughs: every mode × rival finishes, both outcomes reachable, intent honest.
let wins = 0, losses = 0, duels = 0;
for (const mode of MODES) for (const rival of RIVALS) for (let seed = 1; seed <= 30; seed++) {
  const s = createGame({ modeId: mode.id, rivalId: rival.id, seed: seed * 7 });
  let guard = 0;
  while (s.phase !== 'over' && guard++ < 50) {
    const intent = { ...s.intent };
    if (seed % 3 !== 0) greedyTurn(s); // every third seed the player idles → losses happen
    const rivalCardsBefore = s.lanes.map((l) => l.rival.length);
    endPlayerTurn(s);
    duels += 0; // counted below per duel
    assert.ok(intent.label.length > 5, 'intent announced');
    void rivalCardsBefore;
  }
  assert.equal(s.phase, 'over', `${mode.id}/${rival.id}/seed${seed} finished`);
  assert.ok(s.result && ['player', 'rival'].includes(s.result.winner));
  if (s.result.winner === 'player') wins++; else losses++;
  duels++;
}
assert.ok(wins > 0, `player can win (${wins})`);
assert.ok(losses > 0, `player can lose (${losses})`);
console.log(`playthroughs: ${duels} duels, ${wins} wins, ${losses} losses`);

// Intent honesty: an assaulting rival really piles into the announced lane.
{
  let checked = 0;
  for (let seed = 1; seed <= 60 && checked < 5; seed++) {
    const s = createGame({ modeId: 'duel', rivalId: 'bimo', seed });
    if (s.intent.kind !== 'assault') continue;
    const lane = s.intent.lane;
    const res = endPlayerTurn(s); // player idles; rival must hit the announced lane
    if (res.played.length) {
      checked++;
      assert.ok(res.rows[lane].rival.total > 0, `assault landed in announced lane ${lane}`);
    }
  }
  assert.ok(checked > 0, 'assault intent checked');
  console.log(`intent honesty: ${checked} assaults landed in the announced lane`);
}

// Illegal plays are refused, coins never go negative.
{
  const s = createGame({ seed: 42 });
  s.playerCoins = 0;
  const pricey = s.playerHand.findIndex((card) => card.cost > 0);
  if (pricey >= 0) assert.equal(playCard(s, 'player', pricey, 0).ok, false);
  assert.ok(s.playerCoins >= 0);
}
// Market events: suit bonus lands in lane totals, festival pays bonus stars.
{
  const { MARKET_EVENTS, eventById } = await import('../game/js/events.js');
  assert.equal(MARKET_EVENTS.length, 7, 'calm + 6 market events');
  const kite = { suit: 'kite', cost: 2, power: 4, name: 'x', effect: 'draw' };
  assert.equal(scoreLane([kite], {}, eventById('kitewind')).total, 6, 'kite +2 on Kite Wind');
  assert.equal(scoreLane([kite], {}, eventById('calm')).total, 4, 'no bonus on Calm Night');
  let festivalSeen = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = createGame({ seed });
    assert.equal(s.event.id, 'calm', 'night 1 always calm');
    while (s.phase !== 'over') {
      if (s.event.bonusStar) festivalSeen++;
      greedyTurn(s); endPlayerTurn(s);
    }
  }
  assert.ok(festivalSeen > 0, `festival nights occur (${festivalSeen})`);
  console.log(`market events: 7 events, suit bonus verified, ${festivalSeen} festival nights in 40 duels`);
}
console.log('ALL TESTS PASS');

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
assert.equal(MODES.length, 6); assert.equal(RIVALS.length, 8); assert.equal(BADGES.length, 24);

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

// v3: foil rares, nine-stop campaign, daily challenge target.
{
  const foils = CARD_POOL.filter((card) => card.foil);
  assert.equal(foils.length, 9, '9 foil rares');
  assert.ok(foils.every((card) => card.power >= 7));
  const foilCard = { suit: 'coin', cost: 6, power: 9, name: 'x', effect: 'festival', foil: true };
  assert.equal(scoreLane([foilCard]).total, 10, 'foil +1 power in lane');
  assert.equal(scoreLane([foilCard]).foilBonus, 1);

  const { CAMPAIGN_STOPS } = await import('../game/js/campaign.js');
  assert.equal(CAMPAIGN_STOPS.length, 9, '9 campaign stops');
  assert.equal(CAMPAIGN_STOPS[8].rivalLife, 28, 'final boss purse of life');
  let campaignWins = 0, campaignLosses = 0;
  for (let stop = 0; stop < 9; stop++) for (let seed = 1; seed <= 12; seed++) {
    const s = createGame({ modeId: 'campaign', campaignStop: stop, seed: seed * 13 + stop });
    assert.equal(s.stop, CAMPAIGN_STOPS[stop]);
    assert.equal(s.rival.id, CAMPAIGN_STOPS[stop].rivalId, 'stop sets rival');
    assert.equal(s.mode.nights, CAMPAIGN_STOPS[stop].nights, 'stop sets length');
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 60) {
      if (seed % 3 !== 0) greedyTurn(s);
      endPlayerTurn(s);
    }
    assert.equal(s.phase, 'over', `campaign stop ${stop + 1} seed ${seed} finished`);
    if (s.result.winner === 'player') {
      campaignWins++;
      assert.ok(s.badges.includes('tour'), 'campaign win earns Market Tour');
      if (stop === 8) assert.ok(s.badges.includes('nine-lit'), 'boss win earns Nine Lit');
    } else campaignLosses++;
  }
  assert.ok(campaignWins > 0 && campaignLosses > 0,
    `campaign winnable and losable (${campaignWins}W/${campaignLosses}L of 108)`);
  console.log(`campaign: 9 stops x 12 seeds = 108 duels, ${campaignWins} wins, ${campaignLosses} losses`);

  // Daily challenge: fixed seed, star target decides, both outcomes reachable.
  let dailyWins = 0, dailyLosses = 0;
  for (let seed = 20261201; seed <= 20261230; seed++) {
    const s = createGame({ modeId: 'daily', rivalId: 'sari', seed });
    let guard = 0;
    while (s.phase !== 'over' && guard++ < 60) { greedyTurn(s); endPlayerTurn(s); }
    assert.equal(s.phase, 'over');
    if (s.result.winner === 'player') { dailyWins++; assert.ok(s.playerStars >= 10); }
    else dailyLosses++;
  }
  console.log(`daily challenge: 30 seeded duels, ${dailyWins} clears, ${dailyLosses} misses`);
  assert.ok(dailyWins > 0, 'daily target reachable by greedy play');
}
// v4: Lantern Cup bracket — full cups played duel by duel, champion and
// eliminated paths both reachable, stage badges from real wins.
{
  const { STAGES, createBracket, currentOpponent, recordResult } =
    await import('../game/js/tournament.js');
  assert.equal(STAGES.length, 4, 'play-in, quarter, semi, final');
  let cups = 0, titles = 0, exits = 0, cupDuels = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const b = createBracket(seed * 17);
    const field = new Set([b.playin.b, ...b.quarters.flatMap((m) => [m.a, m.b])].filter(Boolean));
    assert.equal(field.size, 8, 'all 8 rivals in the bracket');
    let guard = 0;
    while (b.alive && guard++ < 6) {
      const stage = b.stage;
      const s = createGame({ modeId: 'tournament', rivalId: currentOpponent(b),
        seed: seed * 101 + stage, tournamentStage: stage });
      assert.equal(s.rivalLife, 18 + stage * 2, 'later rounds, tougher rival');
      let g2 = 0;
      while (s.phase !== 'over' && g2++ < 60) {
        if (seed % 3 !== 0) greedyTurn(s); // every third cup the player idles out
        endPlayerTurn(s);
      }
      assert.equal(s.phase, 'over', `cup duel stage ${stage} finished`);
      cupDuels++;
      const won = s.result.winner === 'player';
      if (won) {
        assert.ok(s.badges.includes('cup-run'), 'cup win earns Cup Run');
        if (stage === 1) assert.ok(s.badges.includes('cup-qf'));
        if (stage === 2) assert.ok(s.badges.includes('cup-sf'));
        if (stage === 3) assert.ok(s.badges.includes('cup-champion'));
      }
      const res = recordResult(b, won);
      if (res.status === 'advanced') assert.ok(RIVALS.some((r) => r.id === res.opponent));
    }
    cups++;
    if (b.champion) titles++; else exits++;
  }
  assert.ok(titles > 0, `cup winnable (${titles} titles)`);
  assert.ok(exits > 0, `cup losable (${exits} exits)`);
  console.log(`lantern cup: ${cups} cups, ${cupDuels} cup duels, ${titles} titles, ${exits} exits`);
}
console.log('ALL TESTS PASS');

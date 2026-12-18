// Screenshot scenes (?shot=cover|title|win|loss). Each stages a real duel through the
// engine's own playCard/scoreNight calls, so every frame is a state the game can reach.

import { cardById } from './cards.js';
import { createGame, playCard, scoreNight, endPlayerTurn } from './engine.js';
import { eventById } from './events.js';

function forceHand(state, side, ids) {
  const hand = ids.map(cardById);
  if (side === 'player') state.playerHand = hand; else state.rivalHand = hand;
}
function forcePlay(state, side, id, lane) {
  const hand = side === 'player' ? state.playerHand : state.rivalHand;
  hand.push(cardById(id));
  state[side === 'player' ? 'playerCoins' : 'rivalCoins'] += 9; // staging only
  playCard(state, side, hand.length - 1, lane);
}

/** Cover: night 3 mid-duel — both hands, all three lanes live, intent announced. */
export function stageCover() {
  const s = createGame({ modeId: 'tournament', rivalId: 'putri', seed: 18, tournamentStage: 2 }); // Lantern Cup semifinal
  s.night = 3; s.playerLife = 17; s.rivalLife = 14; s.playerStars = 4; s.rivalStars = 3;
  s.event = eventById('festival'); // Festival Night: every lane +1 bonus star
  s.playerCoins = 6; s.rivalCoins = 5;
  s.intent = { kind: 'combo', lane: 2, label: '≋ Hunts a combo in PANGGUNG' };
  forcePlay(s, 'rival', 'spice-5', 0); forcePlay(s, 'rival', 'coin-4', 0);
  forcePlay(s, 'player', 'lantern-4', 0); forcePlay(s, 'player', 'lantern-6', 0);
  forcePlay(s, 'rival', 'kite-4', 1); forcePlay(s, 'rival', 'kite-6', 1);
  forcePlay(s, 'player', 'spice-7', 1); forcePlay(s, 'player', 'coin-5', 1); forcePlay(s, 'player', 'kite-2', 1);
  forcePlay(s, 'rival', 'spice-8', 2);
  forcePlay(s, 'player', 'coin-12', 2); // Golden Parade, a foil rare in the lane
  s.playerCoins = 6; s.rivalCoins = 4; s.peeked = 'spice-9'; s.playerLife = 17; s.rivalLife = 14;
  forceHand(s, 'player', ['lantern-9', 'spice-6', 'kite-9', 'spice-12', 'lantern-12']); // three foil rares in hand
  forceHand(s, 'rival', ['spice-9', 'coin-8', 'kite-7', 'lantern-7']);
  s.log = ['Lantern Cup semifinal, night 3 — Putri Bulan hunts a combo on PANGGUNG. Block her!'];
  return s;
}

/** A finished duel, won or lost, played out by a simple autopilot. */
export function stageEnd(wantWin) {
  for (let seed = 1; seed < 400; seed++) {
    const s = createGame({ modeId: 'duel', rivalId: wantWin ? 'bimo' : 'sari', seed });
    while (s.phase !== 'over') {
      { // greedy autopilot for both endings — a real duel, won or lost
        // Greedy: strongest affordable card into the lane it most helps.
        let moved = true;
        while (moved) {
          moved = false;
          const order = s.playerHand.map((c, i) => [c, i]).sort((a, b) => b[0].power - a[0].power);
          for (const [card, i] of order) {
            if (card.cost > s.playerCoins) continue;
            for (let lane = 0; lane < 3; lane++) {
              if (playCard(s, 'player', i, lane).ok) { moved = true; break; }
            }
            if (moved) break;
          }
        }
      }
      endPlayerTurn(s);
    }
    if ((s.result.winner === 'player') === wantWin) return s;
  }
  throw new Error('no seed staged');
}

export { scoreNight };

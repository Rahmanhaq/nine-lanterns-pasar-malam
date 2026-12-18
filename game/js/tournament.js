// Lantern Cup: all 8 rivals plus you, single elimination. A play-in duel
// against the 8th seed opens the cup, then quarterfinal, semifinal, final —
// four real duels to lift it. The other matches simulate from the same seed,
// so the bracket on the title screen is honest about who advanced.

import { RIVALS } from './modes.js';

export const STAGES = ['PLAY-IN', 'QUARTERFINAL', 'SEMIFINAL', 'FINAL'];

function rngFrom(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fresh bracket: the 8 rivals shuffled by seed. */
export function createBracket(seed = 1) {
  const rng = rngFrom(seed);
  const field = RIVALS.map((r) => r.id);
  for (let i = field.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [field[i], field[j]] = [field[j], field[i]];
  }
  return {
    seed, stage: 0, alive: true, champion: false,
    playin: { a: 'you', b: field[7], winner: null },
    quarters: [
      { a: null, b: field[0], winner: null },
      { a: field[1], b: field[2], winner: null },
      { a: field[3], b: field[4], winner: null },
      { a: field[5], b: field[6], winner: null },
    ],
    semis: [
      { a: null, b: null, winner: null },
      { a: null, b: null, winner: null },
    ],
    final: { a: null, b: null, winner: null },
    log: [],
  };
}

const yourMatch = (b) =>
  b.stage === 0 ? b.playin : b.stage === 1 ? b.quarters[0] : b.stage === 2 ? b.semis[0] : b.final;

export const currentOpponent = (b) => {
  const m = yourMatch(b);
  return m.a === 'you' ? m.b : m.a;
};

function simMatch(b, match, rng) {
  if (match.winner || !match.a || !match.b) return match.winner;
  match.winner = rng() < 0.5 ? match.a : match.b;
  b.log.push(`${match.winner} advances`);
  return match.winner;
}

/**
 * Record your duel result and advance the bracket; other matches simulate.
 * Returns {status: 'advanced'|'champion'|'eliminated', opponent}.
 */
export function recordResult(b, won) {
  const rng = rngFrom(b.seed * 31 + b.stage * 7 + 5);
  const mine = yourMatch(b);
  mine.winner = won ? 'you' : currentOpponent(b);
  if (!won) { b.alive = false; return { status: 'eliminated' }; }
  if (b.stage === 0) {
    b.quarters[0].a = 'you';
    for (let i = 1; i < 4; i++) simMatch(b, b.quarters[i], rng);
  } else if (b.stage === 1) {
    b.semis[0].a = 'you'; b.semis[0].b = b.quarters[1].winner;
    b.semis[1].a = b.quarters[2].winner; b.semis[1].b = b.quarters[3].winner;
  } else if (b.stage === 2) {
    simMatch(b, b.semis[1], rng);
    b.final.a = 'you'; b.final.b = b.semis[1].winner;
  } else {
    b.alive = false; b.champion = true;
    return { status: 'champion' };
  }
  b.stage++;
  return { status: 'advanced', opponent: currentOpponent(b) };
}

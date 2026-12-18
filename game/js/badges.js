// Twenty-four badges. Each is earned by a real, checkable event during a duel;
// the engine records unlocks on the game state and the UI persists them.

export const BADGES = [
  { id: 'first-star',   icon: '★', name: 'First Star',      how: 'Win your first lane' },
  { id: 'sweep',        icon: '🏮', name: 'Clean Sweep',    how: 'Win all 3 lanes in one night' },
  { id: 'pair',         icon: '≋', name: 'Suit Pair',       how: 'Score a suit-pair combo' },
  { id: 'trio',         icon: '▲', name: 'Suit Trio',       how: 'Score a suit-trio combo' },
  { id: 'rainbow',      icon: '🌈', name: 'Market Rainbow',  how: 'All 4 suits in one lane' },
  { id: 'cost-run',     icon: '↗', name: 'Cost Run',        how: 'Three costs in a row' },
  { id: 'big-margin',   icon: '💥', name: 'Landslide',       how: 'Win a lane by 8 or more' },
  { id: 'peek',         icon: '◉', name: 'Mind Reader',     how: 'Peek at the rival hand' },
  { id: 'silence',      icon: '✕', name: 'Hush!',           how: 'Silence the rival for a night' },
  { id: 'comeback',     icon: '♥', name: 'Comeback',        how: 'Win after trailing in stars' },
  { id: 'boss',         icon: '👑', name: 'Boss Beaten',     how: 'Win Boss Rival mode' },
  { id: 'puzzle',       icon: '🧩', name: 'Puzzle Solved',   how: 'Solve the Puzzle Hand' },
  { id: 'festival',     icon: '🎆', name: 'Festival Star',   how: 'Win a lane on Festival Night' },
  { id: 'all-suits',    icon: '🌈', name: 'Four Suits',      how: 'Play all 4 suits in one night' },
  { id: 'thrifty',      icon: '◎', name: 'Thrifty Keeper',  how: 'Win a night with 3+ coins unspent' },
  { id: 'untouched',    icon: '🏮', name: 'Untouched',       how: 'Win a duel with 15+ life left' },
  { id: 'foil',         icon: '✦', name: 'Foil Flash',      how: 'Play a foil rare card' },
  { id: 'tour',         icon: '🗺️', name: 'Market Tour',     how: 'Win a campaign stop' },
  { id: 'nine-lit',     icon: '👑', name: 'Nine Lit',        how: 'Beat the Ninth Lantern boss' },
  { id: 'daily',        icon: '📅', name: 'Daily Star',      how: 'Clear the Daily Challenge' },
  { id: 'cup-qf',       icon: '🏆', name: 'Cup Quarter',     how: 'Win a Lantern Cup quarterfinal' },
  { id: 'cup-sf',       icon: '🏆', name: 'Cup Semifinal',   how: 'Win a Lantern Cup semifinal' },
  { id: 'cup-champion', icon: '👑', name: 'Lantern Champion', how: 'Lift the Lantern Cup' },
  { id: 'cup-run',      icon: '🔥', name: 'Cup Run',         how: 'Win any Lantern Cup duel' },
];

export const badgeById = (id) => BADGES.find((b) => b.id === id);

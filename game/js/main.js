// NINE LANTERNS — Pasar Malam Duel. Screen rendering and input.
// Title screen (mode + rival pick) → duel table (hands, lanes, intent, life/stars)
// → win/loss screen with duel statistics and badges. Click a card, click a lane;
// keys 1–8 select a card, Q/W/E play it into a lane, Enter ends the turn.

import { SUITS, EFFECTS, cardById } from './cards.js';
import { LANES } from './lanes.js';
import { MODES, RIVALS, rivalById } from './modes.js';
import { STAGES, createBracket, currentOpponent, recordResult } from './tournament.js';
import { BADGES, badgeById } from './badges.js';
import { createGame, playCard, endPlayerTurn, laneTotals, effectiveCost } from './engine.js';
import { stageCover, stageEnd } from './shots.js';
import { CAMPAIGN_STOPS } from './campaign.js';
import { sound } from './sound.js';

const SUIT_ICON = { lantern: '🏮', spice: '🌶️', kite: '🪁', coin: '🪙' };
const app = document.getElementById('app');
const status = document.getElementById('status');

let screen = 'title';           // title | play | over
let chosenMode = 'duel';
let chosenRival = 'sari';
let game = null;
let selected = -1;
let message = '';
let savedBadges = loadBadges();
let campaignUnlocked = loadNum('nine-lanterns-campaign', 0); // highest stop unlocked (0-8)
let chosenStop = Math.min(campaignUnlocked, 8);
let career = loadCareer();
let careerCounted = false;
let bracket = loadBracket();
let cupCounted = false;
function loadBracket() {
  try { const b = JSON.parse(localStorage.getItem('nine-lanterns-cup') || 'null');
    if (b && b.alive) return b; } catch { /* fresh cup */ }
  return createBracket(Math.floor(Math.random() * 1e9));
}
function saveBracket() { try { localStorage.setItem('nine-lanterns-cup', JSON.stringify(bracket)); } catch { /* offline */ } }
const entrantName = (id) => id === 'you' ? '★ YOU' : id ? `${rivalById(id).icon} ${rivalById(id).name}` : '— TBD —';

function loadNum(key, fallback) {
  try { const n = Number(localStorage.getItem(key)); return Number.isFinite(n) ? n : fallback; } catch { return fallback; }
}
function loadCareer() {
  try { return { duels: 0, wins: 0, lanes: 0, stars: 0, damage: 0, bestCombo: 0,
    ...JSON.parse(localStorage.getItem('nine-lanterns-career') || '{}') }; }
  catch { return { duels: 0, wins: 0, lanes: 0, stars: 0, damage: 0, bestCombo: 0 }; }
}
function recordCareer() {
  if (!game || careerCounted) return;
  careerCounted = true;
  career.duels++; if (game.result.winner === 'player') career.wins++;
  career.lanes += game.stats.lanesWon; career.stars += game.playerStars;
  career.damage += game.stats.damageDealt;
  career.bestCombo = Math.max(career.bestCombo, game.stats.biggestCombo);
  if (game.mode.id === 'campaign' && game.result.winner === 'player') {
    campaignUnlocked = Math.max(campaignUnlocked, Math.min(8, game.campaignStop + 1));
    chosenStop = campaignUnlocked;
    try { localStorage.setItem('nine-lanterns-campaign', String(campaignUnlocked)); } catch { /* offline */ }
  }
  try { localStorage.setItem('nine-lanterns-career', JSON.stringify(career)); } catch { /* offline */ }
}
const dailySeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

function loadBadges() {
  try { return JSON.parse(localStorage.getItem('nine-lanterns-badges') || '[]'); } catch { return []; }
}
function saveBadges() {
  savedBadges = [...new Set([...savedBadges, ...(game ? game.badges : [])])];
  try { localStorage.setItem('nine-lanterns-badges', JSON.stringify(savedBadges)); } catch { /* offline file */ }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const fx = EFFECTS[card.effect];
  return `<button class="card ${card.foil ? 'foil' : '' } ${opts.cls || ''}" style="--suit:${suit.colour};animation-delay:${(opts.i || 0) * 70}ms"
    ${opts.action ? `data-action="${opts.action}" data-index="${opts.i}"` : ''} aria-label="${esc(card.name)}">
    <span class="cost">${opts.cost ?? card.cost}</span>
    <span class="pw">${card.power}<small>POWER</small></span>
    <div class="suit-ico">${SUIT_ICON[card.suit]}</div>
    <div class="nm">${esc(card.name)}</div>
    <div class="suit-name">${suit.name.toUpperCase()}</div>
    ${card.foil ? '<div class="foil-tag">✦ FOIL RARE +1</div>' : ''}
    <div class="fx">${fx.icon} ${fx.label}</div>
  </button>`;
}

function miniHtml(card) {
  const suit = SUITS[card.suit];
  return `<div class="mini ${card.foil ? 'foil' : ''}" style="--suit:${suit.colour}">
    <span class="pw">${card.power}</span><span>${SUIT_ICON[card.suit]}</span>
    <span class="mini-text"><span class="nm">${card.foil ? '✦ ' : ''}${esc(card.name)}</span> <span class="fx">· ${EFFECTS[card.effect].label}</span></span>
    <span class="cost">${card.cost}</span></div>`;
}

function badgesRow(earned) {
  return `<div class="badges-row">${BADGES.map((b) =>
    `<span class="badge ${earned.includes(b.id) ? '' : 'locked'}" title="${esc(b.how)}">${b.icon} ${b.name}</span>`).join('')}</div>`;
}

function bracketHtml() {
  const match = (m, mine) => `<div class="cup-match ${mine ? 'mine' : ''} ${m.winner ? 'done' : ''}">
    <span class="${m.winner === m.a ? 'won' : ''}">${entrantName(m.a)}</span>
    <small>vs</small>
    <span class="${m.winner === m.b ? 'won' : ''}">${entrantName(m.b)}</span></div>`;
  const col = (title, matches) => `<div class="cup-col"><div class="cup-col-title">${title}</div>${matches}</div>`;
  return `<div class="campaign-map cup-bracket" aria-label="Lantern Cup bracket, eight rivals">
    <div class="map-title">🏆 LANTERN CUP BRACKET — 8 rivals, win 4 duels to lift the cup</div>
    <div class="cup-row">
      ${col('PLAY-IN', match(bracket.playin, bracket.stage === 0))}
      ${col('QUARTERFINALS', bracket.quarters.map((m, i) => match(m, bracket.stage === 1 && i === 0)).join(''))}
      ${col('SEMIFINALS', bracket.semis.map((m, i) => match(m, bracket.stage === 2 && i === 0)).join(''))}
      ${col('FINAL', match(bracket.final, bracket.stage === 3) +
        `<div class="cup-trophy">${bracket.champion ? '👑 CHAMPION!' : '🏆'}</div>`)}
    </div></div>`;
}

function renderTitle() {
  const fan = ['lantern-9', 'spice-9', 'kite-9', 'coin-8', 'lantern-7'].map((id, i) => cardHtml(cardById(id), { i })).join('');
  app.innerHTML = `<div class="screen">
    <div><div class="game-title">🏮 NINE LANTERNS</div><div class="subtitle">PASAR MALAM DUEL</div></div>
    <p class="tagline">48 cards (9 foil rares) · 4 suits · 3 lanes · 12 effects · 8 rivals · 6 modes · 9-stop campaign · 🏆 Lantern Cup bracket —
      outbid the rival stall-keeper, chase combos, read their intent before they strike.</p>
    <div class="fan">${fan}</div>
    <div class="pick-row">${MODES.map((m) => `
      <button class="pick ${chosenMode === m.id ? 'chosen' : ''}" data-action="mode" data-id="${m.id}">
        <span class="meta">${m.icon} ${m.nights} NIGHTS</span><br><b>${m.name}</b><p>${m.blurb}</p></button>`).join('')}
    </div>
    ${chosenMode === 'tournament' ? bracketHtml() : `
    <div class="campaign-map" aria-label="Campaign map, nine market stops">
      <div class="map-title">🗺️ CAMPAIGN MAP — light all nine lanterns</div>
      <div class="map-row">${CAMPAIGN_STOPS.map((st, i) => `
        <button class="map-node ${i === chosenStop ? 'chosen' : ''} ${i <= campaignUnlocked ? 'lit' : 'locked'} ${i === 8 ? 'boss-node' : ''}"
          data-action="stop" data-index="${i}" ${i > campaignUnlocked ? 'disabled' : ''} title="${esc(st.blurb)}">
          <span class="node-ico">${i <= campaignUnlocked ? st.icon : '🔒'}</span>
          <b>${i + 1}. ${esc(st.name)}</b><small>${st.nights} nights · ♥ ${st.rivalLife}</small>
        </button>${i < 8 ? '<span class="map-link">···</span>' : ''}`).join('')}
      </div>
    </div>`}
    <div class="pick-row rivals-row">${RIVALS.map((r) => `
      <button class="pick ${chosenRival === r.id ? 'chosen' : ''}" data-action="rival" data-id="${r.id}">
        <span class="meta" style="color:${r.colour}">${r.icon} ${r.title.toUpperCase()}</span><br>
        <b>${r.name}</b><p>${r.blurb}</p></button>`).join('')}
    </div>
    <button class="start-btn" data-action="start">▶ ${chosenMode === 'campaign' ? `START STOP ${chosenStop + 1}: ${CAMPAIGN_STOPS[chosenStop].name}` : chosenMode === 'tournament' ? `🏆 CUP ${STAGES[bracket.stage]} vs ${rivalById(currentOpponent(bracket)).name}` : chosenMode === 'daily' ? 'START DAILY CHALLENGE' : 'START DUEL'}</button>
    <div class="career-strip">📊 CAREER — ${career.duels} duels · ${career.wins} wins · ${career.lanes} lanes won ·
      ★ ${career.stars} stars · ${career.damage} damage · best combo +${career.bestCombo} ·
      campaign lanterns lit ${Math.min(9, campaignUnlocked + (campaignUnlocked >= 8 ? 1 : 0))}/9</div>
    ${badgesRow(savedBadges)}
  </div>`;
}

function renderPlay() {
  const s = game;
  const peekedCard = s.peeked ? cardById(s.peeked) : null;
  const rivalHand = s.rivalHand.map((c) =>
    peekedCard && c.id === peekedCard.id
      ? `<div class="revealed">${miniHtml(c)}<div class="lbl">👁 PEEKED</div></div>`
      : `<div class="card-back">🏮</div>`).join('');
  const lanes = LANES.map((lane, i) => {
    const t = laneTotals(s, i);
    const comboTags = [
      ...t.player.combos.map((c) => `<span class="combo-tag">≋ YOU: ${esc(c.name)} +${c.bonus}</span>`),
      ...t.rival.combos.map((c) => `<span class="combo-tag" style="background:#ff7d97">≋ RIVAL: ${esc(c.name)} +${c.bonus}</span>`),
      ...(t.player.foilBonus ? [`<span class="combo-tag foil-tag2">✦ YOU: foil +${t.player.foilBonus}</span>`] : []),
      ...(t.rival.foilBonus ? [`<span class="combo-tag foil-tag2">✦ RIVAL: foil +${t.rival.foilBonus}</span>`] : []),
    ].join(' ');
    return `<section class="lane ${selected >= 0 ? 'targetable' : ''}" style="--lane:${lane.colour}"
        data-action="lane" data-index="${i}" aria-label="${lane.name} lane">
      <div class="lane-head">
        <div class="lane-name">${lane.icon} ${lane.name}<small>${lane.sub.toUpperCase()}</small></div>
        <div class="lane-score"><span class="r ${t.rival.total > t.player.total ? 'win' : ''}">${t.rival.total}</span> : <span class="p ${t.player.total > t.rival.total ? 'win' : ''}">${t.player.total}</span></div>
      </div>
      <div class="side-lbl">${esc(s.rival.name.toUpperCase())} · ♥ ${s.rivalLife}</div>
      ${s.lanes[i].rival.map(miniHtml).join('') || '<div class="empty-slot">— rival has not played here —</div>'}
      ${comboTags ? `<div style="text-align:center">${comboTags}</div>` : ''}
      <div class="side-lbl" style="margin-top:auto">YOU · ♥ ${s.playerLife} ${selected >= 0 ? '· CLICK TO PLAY HERE' : ''}</div>
      ${s.lanes[i].player.map(miniHtml).join('') || '<div class="empty-slot">— play a card here —</div>'}
    </section>`;
  }).join('');
  const hand = s.playerHand.map((card, i) => {
    const cost = effectiveCost(s, 'player', card);
    return cardHtml(card, {
      i, cost, action: 'card',
      cls: `${selected === i ? 'selected' : ''} ${cost > s.playerCoins ? 'unaffordable' : ''}`,
    });
  }).join('');

  app.innerHTML = `
    <header class="hud">
      <div class="logo">🏮 NINE LANTERNS<small>PASAR MALAM DUEL</small></div>
      <div class="stat"><b>🌙 ${s.night}/${s.mode.nights}</b><span>NIGHT</span></div>
      <div class="stat stars"><b>★ ${s.playerStars} : ${s.rivalStars}</b><span>LANTERN STARS</span></div>
      <div class="stat life-p"><b>♥ ${s.playerLife}</b><span>YOUR LIFE</span></div>
      <div class="stat life-r"><b>♥ ${s.rivalLife}</b><span>RIVAL LIFE</span></div>
      <div class="spacer"></div>
      <div class="stat"><b style="color:#ffd94d">🪙 ${s.playerCoins}</b><span>COINS TO SPEND</span></div>
      <button class="end-turn" data-action="end">END TURN ▶</button>
    </header>
    <div class="rival-strip">
      <div class="rival-id"><div class="name">${s.rival.icon} ${esc(s.rival.name)}</div>
        <div class="title">${s.rival.title.toUpperCase()} · ★ ${s.rivalStars} · ♥ ${s.rivalLife}</div></div>
      <div class="intent">${esc(s.intent.label)}<small>RIVAL INTENT — COUNTER IT!</small></div>
      <div class="event-banner">${s.event.icon} ${esc(s.event.name.toUpperCase())}<small>${esc(s.event.blurb)}</small></div>
      <div class="rival-hand"><span class="lbl">RIVAL HAND<br>${s.rivalHand.length} CARDS</span>${rivalHand}</div>
    </div>
    <div class="lanes">${lanes}</div>
    <div class="hand-row">
      <div class="hand-info"><div class="coins">🪙 ${s.playerCoins}</div>
        <div class="hint"><b>YOUR HAND</b><br>Click a card, then a lane. Pair +2 · Trio +5 · Cost run +4 · Rainbow +6 · ✦ Foil +1.</div>
        ${s.stop ? `<div class="stop-banner">🗺️ STOP ${s.campaignStop + 1}/9<br><b>${esc(s.stop.name)}</b></div>` : ''}
        ${s.mode.id === 'daily' ? `<div class="stop-banner">📅 DAILY<br><b>Reach ★ 10</b></div>` : ''}
        ${s.mode.id === 'tournament' ? `<div class="stop-banner">🏆 LANTERN CUP<br><b>${STAGES[s.tournamentStage]}</b></div>` : ''}</div>
      <div class="hand">${hand || '<p class="tagline">No cards left — end the turn.</p>'}</div>
    </div>
    <div class="message">${esc(message)}</div>`;
  status.textContent = `Night ${s.night}, stars ${s.playerStars} to ${s.rivalStars}, your life ${s.playerLife}, rival intent ${s.intent.label}`;
}

function renderOver() {
  const s = game;
  const won = s.result.winner === 'player';
  const newBadges = s.badges.map(badgeById).filter(Boolean);
  app.innerHTML = `<div class="screen">
    <div class="lanterns-row">${won ? '🏮 ★ 🏮 ★ 🏮' : '🌧 🏮 🌧'}</div>
    <div class="end-title ${won ? 'win' : 'loss'}">${won ? '🏆 YOU WIN!' : '💔 YOU LOSE'}</div>
    <p class="tagline">${won
      ? `The nine lanterns burn for you — ${esc(s.rival.name)} packs up the stall.`
      : `${esc(s.rival.name)} takes the market tonight. Read the intent, block the lane, try again.`}</p>
    <div class="stats-grid">
      <div class="stat-card"><b>★ ${s.playerStars} : ${s.rivalStars}</b><span>LANTERN STARS</span></div>
      <div class="stat-card"><b>♥ ${Math.max(0, s.playerLife)} : ${Math.max(0, s.rivalLife)}</b><span>LIFE LEFT</span></div>
      <div class="stat-card"><b>${s.stats.lanesWon}</b><span>LANES WON</span></div>
      <div class="stat-card"><b>+${s.stats.biggestCombo}</b><span>BIGGEST COMBO</span></div>
      <div class="stat-card"><b>${s.stats.damageDealt}</b><span>DAMAGE DEALT</span></div>
    </div>
    ${newBadges.length ? `<p class="tagline"><b>Badges — earned ones lit:</b></p>${badgesRow(s.badges)}` : ''}
    <div class="career-strip">📊 CAREER — ${career.duels} duels · ${career.wins} wins · ${career.lanes} lanes ·
      ★ ${career.stars} stars · best combo +${career.bestCombo}${s.stop ? ` · campaign stop ${s.campaignStop + 1}/9 ${esc(s.stop.name)}` : ''}</div>
    <div style="display:flex;gap:14px">
      ${s.mode.id === 'campaign' && won && s.campaignStop < 8
        ? `<button class="start-btn" data-action="next-stop">🗺️ NEXT STOP ${s.campaignStop + 2}: ${CAMPAIGN_STOPS[s.campaignStop + 1].name} ▶</button>` : ''}
      ${s.mode.id === 'tournament' && bracket.alive
        ? `<button class="start-btn" data-action="next-cup">🏆 CUP ${STAGES[bracket.stage]} vs ${rivalById(currentOpponent(bracket)).name} ▶</button>` : ''}
      ${s.mode.id === 'tournament' && bracket.champion ? '<div class="cup-trophy big">👑 LANTERN CHAMPION!</div>' : ''}
      <button class="start-btn" data-action="rematch">↻ REMATCH</button>
      <button class="start-btn" data-action="title" style="filter:grayscale(.35)">TITLE</button>
    </div>
    <p class="tagline">${esc(s.log[s.log.length - 1] || '')}</p>
  </div>`;
}

function render() {
  if (screen === 'title') renderTitle();
  else if (screen === 'play') renderPlay();
  else renderOver();
}

function startDuel(seed) {
  careerCounted = false;
  if (seed === undefined) seed = chosenMode === 'daily' ? dailySeed() : Math.floor(Math.random() * 1e9);
  cupCounted = false;
  game = chosenMode === 'tournament'
    ? createGame({ modeId: 'tournament', rivalId: currentOpponent(bracket), seed,
        tournamentStage: bracket.stage })
    : createGame({ modeId: chosenMode, rivalId: chosenRival, seed, campaignStop: chosenStop });
  selected = -1; message = `Night 1 — ${game.rival.name} intends: ${game.intent.label}`;
  screen = 'play'; sound.deal(); render();
}

function doEndTurn() {
  const before = game.badges.length;
  const res = endPlayerTurn(game);
  selected = -1;
  if (!res) return;
  if (game.badges.length > before) sound.combo();
  if (game.phase === 'over') {
    if (game.mode.id === 'tournament' && !cupCounted) {
      cupCounted = true;
      recordResult(bracket, game.result.winner === 'player');
      if (!bracket.alive && !bracket.champion) bracket = createBracket(Math.floor(Math.random() * 1e9));
      saveBracket();
    }
    saveBadges(); recordCareer(); screen = 'over';
    if (game.result.winner === 'player') sound.win(); else sound.lose();
  } else {
    message = `Night ${game.night} — intent: ${game.intent.label}`;
    sound.deal();
  }
  render();
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'mode') { chosenMode = el.dataset.id; render(); }
  else if (action === 'rival') { chosenRival = el.dataset.id; render(); }
  else if (action === 'stop') { chosenStop = Number(el.dataset.index); chosenMode = 'campaign'; render(); }
  else if (action === 'next-stop') { chosenStop = Math.min(8, game.campaignStop + 1); chosenMode = 'campaign'; startDuel(); }
  else if (action === 'start' || action === 'rematch' || action === 'next-cup') { if (action === 'next-cup') chosenMode = 'tournament'; startDuel(); }
  else if (action === 'title') { screen = 'title'; render(); }
  else if (action === 'card') {
    const i = Number(el.dataset.index);
    selected = selected === i ? -1 : i;
    const card = game.playerHand[i];
    message = card ? `${card.name}: power ${card.power}, ${EFFECTS[card.effect].label}. Now click a lane.` : '';
    sound.coin(); render();
  } else if (action === 'lane') {
    if (selected < 0) { message = 'Pick a card from your hand first.'; render(); return; }
    const res = playCard(game, 'player', selected, Number(el.dataset.index));
    if (res.ok) { message = `${res.card.name} → ${LANES[Number(el.dataset.index)].name}. ${EFFECTS[res.card.effect].label}.`; selected = -1; sound.snap(); }
    else message = res.reason === 'not enough coins' ? 'Not enough coins for that card.' : `Cannot play there: ${res.reason}.`;
    render();
  } else if (action === 'end') doEndTurn();
});

document.addEventListener('keydown', (e) => {
  if (screen !== 'play') return;
  if (e.key >= '1' && e.key <= '8') {
    const i = Number(e.key) - 1;
    if (game.playerHand[i]) { selected = i; render(); }
  } else if ('qwe'.includes(e.key.toLowerCase()) && selected >= 0) {
    const lane = 'qwe'.indexOf(e.key.toLowerCase());
    const res = playCard(game, 'player', selected, lane);
    if (res.ok) { selected = -1; sound.snap(); }
    render();
  } else if (e.key === 'Enter') doEndTurn();
});

// Screenshot staging + first paint.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) document.body.classList.add('shot');
if (shot === 'cover') { game = stageCover(); screen = 'play'; message = '🏆 Lantern Cup SEMIFINAL — night 3, block the combo on PANGGUNG!'; }
else if (shot === 'win' || shot === 'loss') {
  game = stageEnd(shot === 'win'); screen = 'over';
  career = { duels: 15, wins: shot === 'win' ? 10 : 9, lanes: 65, stars: 94, damage: 141, bestCombo: 6 };
}
else if (shot === 'title') {
  screen = 'title'; chosenMode = 'tournament';
  campaignUnlocked = 6; chosenStop = 6;
  bracket = createBracket(18);
  recordResult(bracket, true); recordResult(bracket, true); // staged: you are in the semifinal
  career = { duels: 17, wins: 12, lanes: 74, stars: 106, damage: 158, bestCombo: 6 };
  savedBadges = ['first-star','sweep','pair','trio','rainbow','cost-run','big-margin','peek','festival','foil','tour','cup-run','cup-qf'];
}
else screen = 'title';
render();

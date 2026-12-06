#!/usr/bin/env node
// Life Path Simulator's side of Arena (nathandunn/arena, README "Game contract"). Arena's runner calls
//   node arena.js check|computer|play --in=job.json --out=result.json
// An entry is {name, strat}: a choice for every decision (engine.js DEC). No budget - same board, same start.
//   check:    every decision set to one of its choices?
//   computer: one of the preset player types (index cycles through them)
//   play:     a table of 2-6, played over many seeded games with the seats rotated (engine.playMatch);
//             places by average final score. A final plays more games and can't end level.
'use strict';
const fs = require('fs');
const path = require('path');
const E = require(path.join(__dirname, 'engine.js'));

const GAMES = 300, FINAL_GAMES = 1000;
const kind = process.argv[2];
const args = Object.fromEntries(process.argv.slice(3).filter(a => a.startsWith('--') && a.includes('='))
  .map(a => { const i = a.indexOf('='); return [a.slice(2, i), a.slice(i + 1)]; }));
const job = JSON.parse(fs.readFileSync(args.in, 'utf8'));
const describe = s => E.DEC.filter(d => s[d[0]] !== undefined && d[2].length > 1)
  .map(d => d[1] + ': ' + ((d[2].find(o => o[0] === s[d[0]]) || [])[1] || s[d[0]])).join(', ');

let res;
if (kind === 'check') {
  const e = job.entry || {};
  const problems = E.checkStrat(e.strat);
  res = {ok: problems.length === 0, spent: null, problems, about: problems.length ? '' : describe(e.strat)};
} else if (kind === 'computer') {
  const keys = Object.keys(E.TYPES), i = (job.args || {}).index || 0, k = keys[i % keys.length];
  const strat = {...Object.fromEntries(E.DEC.map(d => [d[0], d[2][0][0]])), ...E.TYPES[k][1]};
  const name = E.TYPES[k][0] + (i >= keys.length ? ' ' + (Math.floor(i / keys.length) + 1) : '');
  res = {name, entry: {name, strat}, spent: null, about: 'preset: ' + E.TYPES[k][0]};
} else if (kind === 'play') {
  const seats = job.seats || [], names = job.names || seats.map((_, i) => 'Player ' + (i + 1));
  if (seats.length < 2 || seats.length > 6) { console.error('Life Path seats 2-6, not ' + seats.length); process.exit(1); }
  for (const s of seats) if (E.checkStrat(s.strat).length) { console.error('a seat has no playable strategy'); process.exit(1); }
  const final = !!(job.args || {}).final;
  const m = E.playMatch(seats.map((s, i) => ({name: names[i], strat: s.strat})), job.match_seed || 1, final ? FINAL_GAMES : GAMES);
  let places = m.places;
  if (final && new Set(places).size !== places.length) {      // a final can't end level: seat order breaks a dead heat
    places = m.mean.map((x, i) => 1 + m.mean.filter((o, j) => o > x || (o === x && (m.wins[j] > m.wins[i] || (m.wins[j] === m.wins[i] && j < i)))).length);
  }
  const order = places.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => `${names[i]} ${m.mean[i]}k`);
  res = {scores: m.mean, places, wins: m.wins, summary: `${m.games} games, average final worth: ${order.join(', ')}`};
} else {
  console.error('no such command: ' + kind);
  process.exit(2);
}
fs.writeFileSync(args.out, JSON.stringify(res));

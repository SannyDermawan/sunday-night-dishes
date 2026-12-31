// Plain-code rules: chores, time, points. The AI never touches anything in this file.
'use strict';

const CHORES = {
  Dishes: ['Glasses', 'Plates', 'Cutlery', 'Frying pan'],
  Laundry: ['Shirts', 'Trousers', 'Towels', 'Socks'],
  'Living room': ['Pillows', 'Table', 'Shelves', 'Floor'],
  Bathroom: ['Mirror', 'Sink', 'Shower', 'Toilet'],
};
const COLORS = ['#d10a20', '#0b3cff', '#d96a00', '#7a22dd'];
const GHOST = 'Last week';
const MAX_PLAYERS = 4;
const FAST = 30; // quick trial: one minute lasts two seconds

// Names and quotes are data, never instructions: keep them short and plain.
function cleanName(s) {
  return String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 10);
}
function cleanQuote(s) {
  return String(s ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f<>`*]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

// seconds ahead of the usual pace (negative = behind)
function ahead(p) {
  if (p.end != null) return p.avg - p.end;
  if (p.ok.length) return Math.round(p.avg * p.ok.length / 4 - p.at);
  return 0;
}
// percent faster than usual, one decimal: (usual - finish) / usual
function speed(avg, end) {
  return Math.round((avg - end) / avg * 1000) / 10;
}

const median = a => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

// Usual time: the player's own number for the first matches; after three
// finished matches with the same chore, the median of the last three results.
function usualTime(history, chore, typed) {
  const h = history?.[chore] || [];
  if (h.length >= 3) return { avg: Math.round(median(h.slice(-3))), locked: true };
  return { avg: typed, locked: false };
}

// Rank everyone and hand out season points.
// players: [{name, avg, end|null, ok:[], ghost?}]
function standings(players) {
  const solo = players.some(p => p.ghost);
  const rows = players.map(p => ({ name: p.name, ghost: !!p.ghost, done: p.ok.length, finished: p.end != null, r: p.end != null ? speed(p.avg, p.end) : null }));
  rows.sort((a, b) => (b.finished - a.finished) || (a.finished ? b.r - a.r : b.done - a.done));
  const top = rows[0], second = rows[1];
  const tie = !!(second && top.finished && second.finished && top.r === second.r) || !top.finished;
  const winner = tie ? null : top;
  const points = {};
  if (solo) {
    const me = rows.find(r => !r.ghost);
    points[me.name] = winner && !winner.ghost ? 3 : 0;
  } else {
    rows.forEach((x, k) => { points[x.name] = winner ? Math.max(0, 3 - k - (k === rows.length - 1 ? 3 : 0)) : 1; });
    // players who did not finish and did the same number of parts share the lowest points of their group
    if (winner) for (const x of rows) if (!x.finished) {
      const group = rows.filter(y => !y.finished && y.done === x.done);
      points[x.name] = Math.min(...group.map(y => points[y.name]));
    }
  }
  const bottom = rows.filter(y => !rows.at(-1).finished && !y.finished && y.done === rows.at(-1).done);
  const last = !solo && rows.length > 1 && winner && bottom.length <= 1 ? rows[rows.length - 1] : null;
  return { rows, winner, tie, points, bins: last?.name ?? null };
}

module.exports = { CHORES, COLORS, GHOST, MAX_PLAYERS, FAST, cleanName, cleanQuote, ahead, speed, median, usualTime, standings };

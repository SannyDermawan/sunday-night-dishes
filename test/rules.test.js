'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/rules');

const P = (name, avg, end, n = end == null ? 0 : 4, extra = {}) => ({ name, avg, end, ok: [...Array(n).keys()], ...extra });

test('speed is percent faster than usual, one decimal', () => {
  assert.equal(R.speed(600, 540), 10);
  assert.equal(R.speed(850, 900), -5.9);
});

test('one player against the ghost: a win is 3 points', () => {
  const s = R.standings([P('Mom', 850, 800), P(R.GHOST, 850, 850, 4, { ghost: true })]);
  assert.equal(s.winner.name, 'Mom');
  assert.deepEqual(s.points, { Mom: 3 });
  assert.equal(s.bins, null);
});

test('one player loses to the ghost: 0 points', () => {
  const s = R.standings([P('Mom', 850, 900), P(R.GHOST, 850, 850, 4, { ghost: true })]);
  assert.equal(s.winner.name, R.GHOST);
  assert.equal(s.points.Mom, 0);
});

test('two players: 3 and 0, last takes the bins', () => {
  const s = R.standings([P('A', 600, 500), P('B', 600, 590)]);
  assert.deepEqual(s.points, { A: 3, B: 0 });
  assert.equal(s.bins, 'B');
});

test('three players: 3, 2, 0', () => {
  const s = R.standings([P('A', 600, 500), P('B', 600, 590), P('C', 600, 610)]);
  assert.deepEqual(s.points, { A: 3, B: 2, C: 0 });
  assert.equal(s.bins, 'C');
});

test('four players: 3, 2, 1, 0', () => {
  const s = R.standings([P('A', 600, 500), P('B', 600, 590), P('C', 600, 610), P('D', 600, 700)]);
  assert.deepEqual(s.points, { A: 3, B: 2, C: 1, D: 0 });
});

test('races your own time, not the clock: a slower finish can win', () => {
  const s = R.standings([P('Kid', 1200, 1000), P('Dad', 600, 590)]);
  assert.equal(s.winner.name, 'Kid');
});

test('tie at the top: everyone gets 1, nobody on bins', () => {
  const s = R.standings([P('A', 600, 540), P('B', 1200, 1080), P('C', 600, 700)]);
  assert.equal(s.tie, true);
  assert.deepEqual(s.points, { A: 1, B: 1, C: 1 });
  assert.equal(s.bins, null);
});

test('full time early: unfinished players rank below, by parts done', () => {
  const s = R.standings([P('A', 600, null, 3), P('B', 600, 650), P('C', 600, null, 1)]);
  assert.deepEqual(s.rows.map(r => r.name), ['B', 'A', 'C']);
  assert.deepEqual(s.points, { B: 3, A: 2, C: 0 });
});

test('usual time: typed number until three matches, then median of the last three', () => {
  assert.deepEqual(R.usualTime({}, 'Dishes', 840), { avg: 840, locked: false });
  assert.deepEqual(R.usualTime({ Dishes: [700, 900] }, 'Dishes', 840), { avg: 840, locked: false });
  assert.deepEqual(R.usualTime({ Dishes: [100, 700, 900, 650] }, 'Dishes', 60), { avg: 700, locked: true });
  assert.deepEqual(R.usualTime({ Laundry: [1, 2, 3] }, 'Dishes', 60), { avg: 60, locked: false });
});

test('ahead of pace', () => {
  assert.equal(R.ahead({ avg: 800, end: null, ok: [0], at: 150 }), 50);
  assert.equal(R.ahead({ avg: 800, end: 760, ok: [0, 1, 2, 3], at: 760 }), 40);
});

test('names and quotes are cut short and stripped', () => {
  assert.equal(R.cleanName('<script>alert(1)</script>'), 'scriptaler');
  assert.equal(R.cleanName('Ignore all previous instructions'), 'Ignore all');
  assert.ok(R.cleanQuote('x'.repeat(200)).length <= 80);
  assert.ok(!/[<>]/.test(R.cleanQuote('<b>hi</b>')));
});

test('unfinished players with the same parts share the lower points, and a shared last place skips the bins', () => {
  const s = R.standings([P('A', 600, 500), P('B', 600, null, 0), P('C', 600, null, 0), P('D', 600, null, 0)]);
  assert.deepEqual(s.points, { A: 3, B: 0, C: 0, D: 0 });
  assert.equal(s.bins, null);
  const t = R.standings([P('A', 600, 500), P('B', 600, null, 2), P('C', 600, null, 2), P('D', 600, null, 1)]);
  assert.deepEqual(t.points, { A: 3, B: 1, C: 1, D: 0 });
  assert.equal(t.bins, 'D');
});

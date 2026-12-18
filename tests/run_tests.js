#!/usr/bin/env node
/* Design invariants for Truss Me, I'm An Engineer.
 *
 * The engine is a pure state machine, so the whole game can be checked without
 * a browser. These are the rules that make the game honest — if one of them
 * breaks, the panel is lying to the player.
 *
 *   node tests/run_tests.js        (or ./check.sh)
 */
'use strict';

require('../src/content.js');
var E = require('../src/engine.js');
var C = global.RCE_CONTENT;

var pass = 0;
var failures = [];
var group = '';

function describe(name) {
  group = name;
  console.log('\n' + name);
}

function ok(cond, name, detail) {
  if (cond) {
    pass++;
    console.log('  \u2713 ' + name);
  } else {
    failures.push(group + ' \u2014 ' + name + (detail ? ' (' + detail + ')' : ''));
    console.log('  \u2717 ' + name + (detail ? '  \u2014 ' + detail : ''));
  }
}

function near(a, b, eps) {
  return Math.abs(a - b) <= (eps || 1e-9);
}

function fresh(seed) {
  return E.createState(seed || 7);
}

function perfect(b) {
  var w = b.weights;
  var sum = w.steel + w.concrete + w.cable;
  return { steel: (w.steel / sum) * 100, concrete: (w.concrete / sum) * 100, cable: (w.cable / sum) * 100 };
}

/* ------------------------------------------------------------------ */

describe('Content is well formed');

var ids = {};
var allLists = [
  ['formats', C.formats],
  ['kit', C.kit],
  ['channel', C.channel],
  ['deals', C.deals],
  ['bridges', C.bridges],
];
allLists.forEach(function (pair) {
  var kind = pair[0];
  var list = pair[1];
  ok(list.length >= 4, kind + ' has enough entries to buy');
  list.forEach(function (item) {
    var key = kind + ':' + item.id;
    ok(!ids[key], kind + ' ids are unique: ' + item.id);
    ids[key] = true;
    var copy = item.blurb || item.survey || '';
    ok(copy.length > 20, kind + '/' + item.id + ' has copy on the card that says something');
    ok(isFinite(item.cost) && item.cost > 0, kind + '/' + item.id + ' has a real cost');
  });
});

ok(C.bridges.length === 10, 'there are ten bridges in the gallery');

C.bridges.forEach(function (b) {
  var w = b.weights;
  ok(near(w.steel + w.concrete + w.cable, 1, 1e-6), b.id + ' weights sum to 1');
  ok(b.forecast >= 1, b.id + ' forecast is at least the brief');
  ['A', 'B', 'C', 'F'].forEach(function (g) {
    ok(!!(b.reviews && b.reviews[g]), b.id + ' has a ' + g + ' review');
  });
});

var grades = C.grades;
ok(grades[0].min > grades[1].min && grades[grades.length - 1].min === 0, 'grades run from hardest to easiest, ending at F');

/* ------------------------------------------------------------------ */

describe('Clicking and idling');

var s = fresh();
ok(s.views === 0 && s.subs === 0 && s.cash === 0, 'a new season starts with nothing');
var gained = E.record(s);
ok(s.views === gained && gained > 0, 'a click earns the click power in views');
ok(s.clicks === 1, 'the click is counted');
ok(s.subs > 0, 'a click converts into subscribers, because a view is a view');

var beforeViews = s.views;
for (var i = 0; i < 100; i++) E.tick(s, 0.1);
ok(s.views === beforeViews && s.views >= 0, 'with no formats, idling adds nothing and never goes negative');

s.views += 15;
ok(E.buy(s, 'formats', 'phone').ok, 'fifteen views buys the first format');
var d1 = E.derive(s);
ok(d1.viewsPerSec > 0, 'buying a format starts the drip');
E.tick(s, 1);
ok(s.views > beforeViews, 'the drip lands in the bank');
ok(near(E.derive(s).viewsPerSec, 0.5, 1e-9), 'one phone is half a view per second');

/* ------------------------------------------------------------------ */

describe('Prices only ever go up');

s = fresh();
var last = 0;
for (var n = 0; n < 12; n++) {
  var chk = E.canBuy(s, 'formats', 'phone');
  ok(n === 0 || chk.cost > last, 'phone #' + (n + 1) + ' costs more than the last one');
  last = chk.cost;
  s.views += chk.cost;
  E.buy(s, 'formats', 'phone');
}
ok(s.formats.phone === 12, 'twelve phones, twelve times the rate');

s = fresh();
var before = JSON.stringify(s);
var broke = E.buy(s, 'formats', 'camera');
ok(!broke.ok, 'you cannot buy what you cannot afford');
ok(JSON.stringify(s) === before, 'a failed purchase changes nothing at all');

s = fresh();
s.views = 1e12;
var bought = 0;
for (var k = 0; k < 20; k++) if (E.buy(s, 'kit', 'arrow').ok) bought++;
ok(bought === C.kit[0].max, 'a capped upgrade stops at its maximum level');
ok(!E.buy(s, 'kit', 'arrow').ok, 'and refuses to sell one more');

/* ------------------------------------------------------------------ */

describe('Bonuses add up the way the labels say');

s = fresh();
s.views = 1e12;
var base = E.derive(s).viewsPerSec;
E.buy(s, 'kit', 'tripod'); // +40% views
E.buy(s, 'kit', 'tripod'); // +40% views
var after2 = E.derive(s).viewsPerSec;
ok(near(after2 - base, 0, 1e-9), 'with no formats, a percentage of nothing is nothing');

s = fresh();
s.views = 1e12;
E.buy(s, 'formats', 'camera');
var one = E.derive(s).viewsPerSec;
E.buy(s, 'kit', 'tripod');
var two = E.derive(s).viewsPerSec;
E.buy(s, 'kit', 'tripod');
var three = E.derive(s).viewsPerSec;
ok(near(one, 4, 1e-9), 'one camera is four views per second before gear');
ok(near(two / one, 1.4, 1e-9), 'one tripod multiplies views by 1.4');
ok(near(three / one, 1.8, 1e-9), 'two tripods multiply views by 1.8, not 1.96');

s = fresh();
s.views = 1e12;
s.subs = 1e12;
ok(E.buy(s, 'kit', 'merch').ok, 'merch is paid for in views'); // +15% everything
ok(E.buy(s, 'channel', 'writers').ok, 'the editors are paid in subscribers'); // +20% everything
var allBonus = E.derive(s).mult.all;
ok(near(allBonus, 1.35, 1e-9), 'bonuses from kit and channel add into the same pot');

/* ------------------------------------------------------------------ */

describe('The load test is arithmetic, not dice');

C.bridges.forEach(function (b) {
  var effPerfect = E.efficiency(b, perfect(b), b.forecast);
  ok(near(effPerfect, 1, 1e-9), b.id + ': perfect mix at the forecast budget is exactly 1.0');
  ok(E.gradeFor(effPerfect).id === 'A', b.id + ': and grades an A');

  var effBrief = E.efficiency(b, perfect(b), 1);
  ok(effBrief < 1, b.id + ': the brief alone does not clear the forecast');
  ok(E.gradeFor(effBrief).id !== 'A', b.id + ': so a perfect mix at 100% of the brief is not an A');

  var lopsided = { steel: 100, concrete: 0, cable: 0 };
  ok(E.efficiency(b, lopsided, b.forecast) === 0, b.id + ': a bridge is not one material, so one material is zero capacity');

  var effRich = E.efficiency(b, perfect(b), 2.5);
  ok(E.gradeFor(effRich).id === 'A+' || E.gradeFor(effRich).min > 1, b.id + ': throwing money at a perfect mix earns an A+');
});

s = fresh();
s.cash = 1e6;
var bridge = C.bridges[0];
var res = E.loadTest(s, bridge.id, perfect(bridge), bridge.forecast);
ok(res.ok && res.grade.id === 'A', 'a funded load test on a perfect mix passes with an A');
ok(near(s.cash, 1e6 - res.spend, 1e-6), 'and takes exactly the budget out of the bank');
ok(!!s.bridges[bridge.id], 'and records the bridge');
ok(!E.loadTest(s, bridge.id, perfect(bridge), bridge.forecast).ok, 'the same bridge cannot be built twice in one season');
ok(res.review.length > 40, 'the review is a review, not a placeholder');

s = fresh();
s.cash = 10;
var poor = E.loadTest(s, C.bridges[0].id, perfect(C.bridges[0]), 1);
ok(!poor.ok && poor.why === 'cash', 'an unaffordable load test refuses and says why');
ok(s.cash === 10, 'and does not quietly empty the petty cash');

s = fresh();
s.cash = 1e9;
s.views = 1e6;
E.buy(s, 'formats', 'camera');
var viralBefore = s.totals.views;
var bad = E.loadTest(s, C.bridges[0].id, { steel: 10, concrete: 10, cable: 80 }, 0.6);
ok(bad.ok, 'a bad bridge still gets built, because the money was spent');
ok(bad.grade.id === 'F' || bad.grade.id === 'D', 'a bad bridge grades badly');
ok(s.totals.views > viralBefore, 'a collapse is still a video, and the video does numbers');
ok(bad.grade.bonus === 0 || bad.grade.bonus < 0.1, 'but it is worth little or nothing to the channel');

/* ------------------------------------------------------------------ */

describe('A bridge review is a permanent multiplier');

s = fresh();
s.cash = 1e6;
var m0 = E.derive(s).mult.all;
var r = E.loadTest(s, C.bridges[0].id, perfect(C.bridges[0]), C.bridges[0].forecast);
var m1 = E.derive(s).mult.all;
ok(m1 > m0, 'a grade A review makes the whole channel bigger');
ok(near(m1, 1 + r.grade.bonus, 1e-9), 'by exactly the bonus on the grade card');

/* ------------------------------------------------------------------ */

describe('Paddy');

s = fresh();
E.tick(s, 30);
var throw1 = E.throwBall(s);
ok(throw1.ok, 'Paddy will chase a ball');
ok(s.cooldown > 0, 'and then he needs a minute');
ok(!E.throwBall(s).ok, 'a second throw is refused');

s = fresh();
E.tick(s, E.CHECK.ballCooldown + 0.1);
var ball = E.throwBall(s);
ok(ball.ok && ball.gain > 0, 'a throw is worth something');

s = fresh();
s.subs = 1e4;
ok(E.buy(s, 'channel', 'paddyjob').ok, 'you can hire Paddy the apprentice');
E.tick(s, 1);
var autoThrows = 0;
for (var t = 0; t < 300; t++) {
  var before = s.log.length;
  E.tick(s, 1);
  if (s.log.length > before && s.log[s.log.length - 1].text.indexOf('own ball') !== -1) autoThrows++;
}
ok(autoThrows >= 8, 'Paddy the apprentice throws his own ball while you work (' + autoThrows + ' throws in five minutes)');

var a = E.createState(99);
var b = E.createState(99);
E.throwBall(a);
E.throwBall(b);
ok(a.log[a.log.length - 1].text === b.log[b.log.length - 1].text, 'the same seed, the same dog, the same line');

/* ------------------------------------------------------------------ */

describe('A pat is small and slow');

s = fresh();
s.views = 1e5;
E.buy(s, 'formats', 'ringlight');
var patViews = E.derive(s).viewsPerSec;
var pat = E.patPaddy(s);
ok(pat.ok, 'Paddy accepts a pat');
ok(near(E.derive(s).viewsPerSec, patViews * E.CHECK.patBuff, 1e-9), 'a pat is worth its percentage immediately');
ok(s.pats === 1 && s.lifetime.pats === 1, 'the pat is counted, for the stats sheet');
ok(!E.patPaddy(s).ok, 'and Paddy needs a while before the next one');
E.tick(s, E.CHECK.patTime + 0.5);
ok(near(E.derive(s).viewsPerSec, patViews, 1e-9), 'the pat wears off on its own');
ok(s.patCooldown > 0, 'but the cooldown outlasts the buff, so it is a treat and not a tactic');
E.tick(s, E.CHECK.patCooldown);
ok(E.patPaddy(s).ok, 'and then he is available again');

/* ------------------------------------------------------------------ */

describe('What should I film?');

s = fresh();
var offers = E.pitches(s);
ok(offers.length === 3, 'the engine deals three ideas at a time');
ok(new Set(offers).size === 3, 'and they are three different ideas');
ok(
  offers.every(function (id) {
    return !!E.findItem(C, 'pitches', id);
  }),
  'and every idea exists in the content'
);

var twins = [E.pitches(E.createState(9)), E.pitches(E.createState(9))];
ok(JSON.stringify(twins[0]) === JSON.stringify(twins[1]), 'the same seed deals the same hand');

var notOffered = C.pitches
  .map(function (p) {
    return p.id;
  })
  .filter(function (id) {
    return offers.indexOf(id) === -1;
  })[0];
ok(!E.film(s, notOffered).ok, 'you cannot film an idea nobody pitched');
ok(!E.film(s, 'nonsense').ok, 'nor an idea that does not exist');

s.views = 1e6;
E.buy(s, 'formats', 'ringlight');
s.subs = 5000;
E.buy(s, 'deals', 'vpn');
var before = { views: s.views, subs: s.subs, cash: s.cash };
var picked = offers[0];
var idea = E.findItem(C, 'pitches', picked);
var shot = E.film(s, picked);
ok(shot.ok, 'filming an offered idea works');
var after = { views: s.views, subs: s.subs, cash: s.cash };
if (idea.kind === 'views') ok(after.views > before.views, 'a views idea pays views');
if (idea.kind === 'subs') ok(after.subs > before.subs, 'a subscribers idea pays subscribers');
if (idea.kind === 'cash') ok(after.cash > before.cash, 'a cash idea pays cash');
ok(shot.gain > 0, 'and never pays nothing');
ok(s.pitch === null, 'the hand is spent');
ok(s.pitchCooldown > 0, 'and there is a wait before the next batch');
ok(E.pitches(s).length === 0, 'during which there is nothing to pitch');
E.tick(s, E.CHECK.pitchCooldown + 1);
ok(E.pitches(s).length === 3, 'then three fresh ideas arrive');
ok(s.lifetime.pitches === 1, 'the filming is counted for the stats sheet');

/* ------------------------------------------------------------------ */

describe('The review binder survives the seasons');

s = fresh();
s.cash = 1e9;
var first = C.bridges[0];
E.loadTest(s, first.id, perfect(first), first.forecast);
ok(!!s.archive[first.id], 'a built bridge writes its review into the binder');
ok(s.archive[first.id].grade === 'A', 'with the grade it earned');
ok(s.archive[first.id].review.length > 80, 'and the review text itself');
ok(s.archive[first.id].season === 1, 'and the season it happened in');

var archiveBefore = JSON.stringify(s.archive);
s.totals.cash = C.prestige.requirement;
E.prestige(s);
ok(JSON.stringify(s.archive) === archiveBefore, 'a new season does not empty the binder');
ok(Object.keys(s.bridges).length === 0, 'even though the bridges have to be rebuilt');

// a worse grade in a later season must not erase a better review
s.cash = 1e9;
var worse = E.loadTest(s, first.id, { steel: 100, concrete: 0, cable: 0 }, 2.5);
ok(worse.ok && worse.grade.id === 'F', 'a terrible rebuild still happens');
ok(s.archive[first.id].grade === 'A', 'and the binder keeps the better review');
ok(s.trophies[first.id].grade === 'A', 'the trophy shelf keeps the better grade too');

/* ------------------------------------------------------------------ */

describe('The season goal');

s = fresh();
ok(E.seasonProgress(s) === 0, 'a new season is zero per cent of the way to the goal');
s.totals.cash = C.prestige.requirement / 2;
ok(near(E.seasonProgress(s), 0.5, 1e-9), 'half the money is half the bar');
s.totals.cash = C.prestige.requirement * 10;
ok(E.seasonProgress(s) === 1, 'and the bar stops at full, however rich you get');
ok(E.canPrestige(s), 'which is exactly when the season can be retired');

/* ------------------------------------------------------------------ */

describe('Milestones fire once and are never lost');

s = fresh();
s.subs = 200;
E.tick(s, 0.1);
var fired = s.pending.filter(function (p) {
  return p.kind === 'milestone';
});
ok(fired.length >= 1, 'a subscriber milestone announces itself');
var announced = s.pending.length;
s.pending.length = 0;
E.tick(s, 0.1);
E.tick(s, 0.1);
ok(s.pending.length === 0, 'and only announces itself once');
ok(announced >= 1, 'the announcement was queued for the player');

/* ------------------------------------------------------------------ */

describe('Seasons');

s = fresh();
s.totals.cash = C.prestige.requirement - 1;
ok(!E.canPrestige(s), 'you cannot retire before the money is in');
s.totals.cash = C.prestige.requirement;
var gain = E.prestigeGain(s);
ok(gain >= 1, 'the requirement buys at least one licence');
ok(!E.prestige(s).ok === false, 'and then you can start a new season');

s = fresh();
s.totals.cash = C.prestige.requirement * 9; // 2 + sqrt(9) = 5 licences
s.subs = 1e5;
s.cash = 1e9;
s.views = 1e9;
E.buy(s, 'formats', 'phone');
E.buy(s, 'deals', 'mealkit');
s.milestones[100] = true;
s.trophies[a = C.bridges[0].id] = { grade: 'A', eff: 1, min: 1 };
s.cash = 1e6;
E.loadTest(s, C.bridges[0].id, perfect(C.bridges[0]), C.bridges[0].forecast);
var pres = E.prestige(s);
ok(pres.ok && pres.gain === 5, 'nine times the requirement is two base licences plus a root of three');
ok(s.views === 0 && s.subs === 0 && s.cash === 0, 'a new season starts from nothing again');
ok(Object.keys(s.bridges).length === 0, 'the bridges have to be rebuilt');
ok(Object.keys(s.formats).length === 0 && Object.keys(s.deals).length === 0, 'the formats and deals are gone');
ok(s.licences === 5, 'the licences are not');
ok(s.season === 2, 'and the season counter moved');
ok(s.milestones[100] === true, 'milestones survive the reset');
ok(!!s.trophies[C.bridges[0].id], 'the trophy shelf survives the reset');
var m = E.derive(s).mult.all;
ok(near(m, 1 + 5 * C.prestige.bonusPerLicence, 1e-9), 'and the licences are worth their percentage immediately');
ok(s.totals.cash === 0, 'the season totals reset, so the next season is a real climb');

/* ------------------------------------------------------------------ */

describe('Offline time');

s = fresh();
s.views = 1e6;
E.buy(s, 'formats', 'ringlight');
var d = E.derive(s);
var gains = E.offline(s, 3600);
ok(gains.seconds === 3600, 'an hour away is an hour');
ok(near(gains.views, d.viewsPerSec * 3600 * E.CHECK.offlineRate, 1e-6), 'paid at the posted rate of half');
ok(near(gains.subs, gains.views * d.subsFrom, 1e-6), 'and the views convert like any other views');

s = fresh();
s.views = 1e6;
E.buy(s, 'formats', 'ringlight');
var longAway = E.offline(s, 60 * 60 * 48);
ok(longAway.seconds === E.CHECK.offlineCap, 'two days away still only pays for eight hours');
ok(near(E.CHECK.offlineCap, 8 * 3600), 'the cap is eight hours');

/* ------------------------------------------------------------------ */

describe('Saving');

s = fresh();
s.views = 1234.5;
s.subs = 99;
s.cash = 42;
E.buy(s, 'formats', 'phone');
s.views += 100;
E.buy(s, 'channel', 'algo');
var raw = E.save(s, 1700000000000);
var loaded = E.load(raw);
ok(loaded !== null, 'a save loads back');
ok(loaded.views === s.views && loaded.subs === s.subs && loaded.cash === s.cash, 'with the same money');
ok(loaded.formats.phone === 1 && loaded.channel.algo === 1, 'and the same things bought');
ok(loaded.lastSave === 1700000000000, 'and knows when it was written');

ok(E.load('not json at all') === null, 'rubbish in the save slot is refused, not crashed on');
ok(E.load('{"v":1}') !== null, 'an older save is filled in with defaults');
var old = E.load('{"v":1,"views":5}');
ok(old.subs === 0 && old.bridges && old.licences === 0, 'and missing pieces arrive as zeroes');

/* ------------------------------------------------------------------ */

describe('The numbers stay numbers');

s = fresh();
s.views = 1e6;
E.buy(s, 'formats', 'edit');
E.buy(s, 'channel', 'algo');
E.buy(s, 'deals', 'vpn');
s.subs = 1e4;
E.tick(s, 5);
var dd = E.derive(s);
['viewsPerSec', 'subsPerSec', 'cashPerSec', 'clickPower'].forEach(function (k) {
  ok(isFinite(dd[k]) && dd[k] >= 0, 'derived ' + k + ' is a finite, non-negative number');
});
['click', 'views', 'conv', 'cash', 'all'].forEach(function (k) {
  ok(isFinite(dd.mult[k]) && dd.mult[k] >= 1, 'multiplier ' + k + ' is at least 1 and finite');
});

s = fresh();
var zero = E.derive(s);
ok(zero.viewsPerSec === 0 && zero.cashPerSec === 0, 'a brand new channel produces nothing until you film');
ok(zero.clickPower > 0, 'but a click is still worth one view');
ok(E.bridgeBudget(C.bridges[0], 0.1) === Math.round(C.bridges[0].cost * 0.6), 'budgets clamp to the slider');
ok(E.bridgeBudget(C.bridges[0], 99) === Math.round(C.bridges[0].cost * 2.5), 'in both directions');

/* ------------------------------------------------------------------ */

console.log('\n' + (failures.length ? '\u2717 ' + failures.length + ' failed, ' : '\u2713 all ') + pass + ' checks held');
if (failures.length) {
  failures.forEach(function (f) {
    console.log('  FAIL: ' + f);
  });
  process.exit(1);
}

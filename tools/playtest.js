#!/usr/bin/env node
/* Playtest: run whole seasons headlessly and print the pacing.
 *
 * The bot is deliberately dumb — one purchase every half second (cheapest
 * affordable first), clicking at 5/s for two minutes and never again, building
 * cheap bridges with a perfect material mix. If the pacing is sane with a dumb
 * player, a person who is enjoying the jokes will be fine.
 *
 *   node tools/playtest.js            # 45 minutes, pacing report
 *   node tools/playtest.js 120        # 120 minutes
 *   node tools/playtest.js 90 --curve # also print the growth curve
 */
'use strict';

require('../src/content.js');
var E = require('../src/engine.js');
var C = global.RCE_CONTENT;

function fmt(n) {
  if (!isFinite(n)) return String(n);
  if (n < 1000) return n < 10 ? n.toFixed(2) : Math.round(n).toString();
  var units = ['k', 'M', 'B', 'T', 'Qa', 'Qi'];
  var u = -1;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  return n.toFixed(n < 10 ? 2 : 1) + units[u];
}

function mins(s) {
  return (s / 60).toFixed(1) + 'm';
}

function perfectAlloc(bridge) {
  var w = bridge.weights;
  var sum = w.steel + w.concrete + w.cable;
  return {
    steel: (w.steel / sum) * 100,
    concrete: (w.concrete / sum) * 100,
    cable: (w.cable / sum) * 100,
  };
}

function cheapestBuyable(state, kinds) {
  var best = null;
  kinds.forEach(function (kind) {
    C[kind].forEach(function (item) {
      var chk = E.canBuy(state, kind, item.id);
      if (!chk.ok) return;
      if (!best || chk.cost < best.cost) best = { kind: kind, id: item.id, cost: chk.cost };
    });
  });
  return best;
}

function run(opts) {
  var state = E.createState(opts.seed || 42);
  var dt = 0.25;
  var target = (opts.minutes || 45) * 60;
  var clickFor = opts.clickFor === undefined ? 120 : opts.clickFor;
  var buyOrder = ['formats', 'kit', 'channel', 'deals'];
  var marks = {};
  var lines = [];
  var curve = [];
  var nextCurve = 0;
  var nextBuy = 0;
  var prestiges = 0;

  function mark(name) {
    if (marks[name] !== undefined) return;
    marks[name] = state.t;
    lines.push('  ' + mins(state.t).padStart(7) + '  ' + name);
  }

  while (state.t < target) {
    if (state.t < clickFor) for (var c = 0; c < 2; c++) E.record(state); // ~8 clicks/s
    E.tick(state, dt);

    if (state.t >= nextBuy) {
      nextBuy = state.t + 0.5;
      var pick = cheapestBuyable(state, buyOrder);
      if (pick) E.buy(state, pick.kind, pick.id);
    }

    C.bridges.forEach(function (b) {
      if (state.bridges[b.id]) return;
      if (state.cash < E.bridgeBudget(b, b.forecast)) return;
      var res = E.loadTest(state, b.id, perfectAlloc(b), b.forecast);
      if (res.ok) mark('bridge: ' + b.name + ' [' + res.grade.id + ']');
    });

    if (state.cooldown === 0) E.throwBall(state);

    if (Object.keys(state.formats).length) mark('first format');
    if (state.subs >= 40) mark('40 subs (first deal affordable)');
    if (state.cash > 0) mark('first cash');
    if (state.clicks > 0) mark('first click');
    if (state.subs >= 1000) mark('1k subs');
    if (state.subs >= 1e6) mark('1M subs');
    if (E.canPrestige(state)) mark('can prestige (' + E.prestigeGain(state) + ' licences)');
    if (C.milestones.every(function (m) { return state.milestones[m.subs]; })) mark('all milestones');

    if (state.t >= nextCurve) {
      nextCurve = state.t + 120;
      var d = E.derive(state);
      curve.push(
        '  ' + mins(state.t).padStart(7) +
          '  views ' + fmt(state.views).padStart(9) +
          '  ' + (fmt(d.viewsPerSec) + '/s').padStart(11) +
          '  subs ' + fmt(state.subs).padStart(9) +
          '  cash/s ' + fmt(d.cashPerSec).padStart(9) +
          '  built ' + Object.keys(state.bridges).length
      );
    }

    if (opts.prestigeAt && E.canPrestige(state)) {
      var gain = E.prestigeGain(state);
      E.prestige(state);
      prestiges++;
      lines.push('  ' + mins(state.t).padStart(7) + '  PRESTIGE for ' + gain + ' licences (season ' + state.season + ')');
      if (prestiges > 12) break;
    }
  }

  var d = E.derive(state);
  return {
    marks: marks,
    lines: lines,
    curve: curve,
    end: {
      t: state.t,
      subs: state.subs,
      cash: state.cash,
      viewsPerSec: d.viewsPerSec,
      cashPerSec: d.cashPerSec,
      built: Object.keys(state.bridges).length,
      licences: state.licences,
      clicks: state.clicks,
    },
  };
}

var argMinutes = process.argv[2] && !process.argv[2].startsWith('--') ? parseFloat(process.argv[2]) : 45;
var showCurve = process.argv.indexOf('--curve') !== -1;
var doPrestige = process.argv.indexOf('--prestige') !== -1;

var report = run({ minutes: argMinutes, prestigeAt: doPrestige });
console.log('Pacing (dumb bot, clicking only for the first two minutes):');
console.log(report.lines.join('\n'));
if (showCurve) {
  console.log('\nGrowth curve (every 2 minutes):');
  console.log(report.curve.join('\n'));
}
var e = report.end;
console.log('\nAt ' + mins(e.t) + ':  ' + fmt(e.viewsPerSec) + ' views/s,  ' + fmt(e.cashPerSec) + ' cash/s');
console.log('  subs ' + fmt(e.subs) + ',  bridges built ' + e.built + ',  licences ' + e.licences + ',  clicks ' + e.clicks);

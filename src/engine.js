/* Truss Me, I'm An Engineer — engine.
 *
 * No DOM, no clock, no storage: this file is the whole simulation as pure
 * functions over a plain state object. That is what makes it testable and what
 * lets tools/playtest.js run a whole season in a second.
 *
 * Currency ladder:
 *   views  --(formats, clicks)--> views/sec
 *   views/sec --(conversion)--> subscribers
 *   subscribers --(deals)--> cash/sec
 *   cash --(bridges)--> permanent multiplier, and a review
 *   everything --(prestige)--> engineer's licences
 */
(function (global) {
  'use strict';

  var C = function () {
    return global.RCE_CONTENT;
  };

  var SAVE_VERSION = 3;
  var CONV_BASE = 0.06; // subscribers per view earned
  var CLICK_SHARE = 0.01; // a click is worth this much of a second of production
  var BALL_COOLDOWN = 25; // seconds
  var BALL_SECONDS = 45; // seconds of production in one throw
  var PAT_COOLDOWN = 120; // seconds
  var PAT_BUFF = 1.15; // a pat is worth this much to the whole channel
  var PAT_TIME = 30; // seconds of pat
  var PITCH_COOLDOWN = 90; // seconds between batches of ideas
  var PITCH_OFFERS = 3;
  var OFFLINE_RATE = 0.5;
  var OFFLINE_CAP = 8 * 3600;
  var VIRAL_SECONDS = 240; // a collapse video does numbers

  /* ---------------------------------------------------------------- state */

  function createState(seed) {
    return {
      v: SAVE_VERSION,
      t: 0,
      views: 0,
      subs: 0,
      cash: 0,
      season: 1,
      licences: 0,
      rng: (seed || 1337) >>> 0,
      lifetime: { views: 0, subs: 0, cash: 0, bridges: 0, clicks: 0, balls: 0, pats: 0 },
      totals: { views: 0, subs: 0, cash: 0 },
      clicks: 0,
      formats: {},
      kit: {},
      channel: {},
      deals: {},
      bridges: {},
      trophies: {},
      milestones: {},
      cooldown: 0,
      buff: { mult: 1, time: 0 },
      pat: { mult: 1, time: 0 },
      patCooldown: 0,
      pats: 0,
      archive: {},
      pitch: null,
      pitchCooldown: 0,
      log: [],
      pending: [],
      flags: {},
      lastSave: 0,
    };
  }

  function rnd(state) {
    // deterministic LCG: same seed, same paddy, same everything
    state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
    return state.rng / 4294967296;
  }

  /* ------------------------------------------------------------ derived */

  function level(map, id) {
    return map[id] || 0;
  }

  /**
   * Bonuses of the same kind are ADDED, not multiplied. Stacking multipliers
   * across twenty upgrade levels is how a clicker explodes in two minutes:
   * 1.4^19 is 500x from gear that reads like small numbers on screen. Adding
   * them keeps the panel honest — "+40% each" means what it says — and leaves
   * the real growth to formats, deals and bridges.
   */
  function effectSum(list, state, key) {
    var bonus = 0;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item.mult || item.mult[key] === undefined) continue;
      var lv = level(state[mapNameFor(list)], item.id);
      if (lv > 0) bonus += (item.mult[key] - 1) * lv;
    }
    return 1 + bonus;
  }

  function mapNameFor(list) {
    var c = C();
    if (list === c.kit) return 'kit';
    if (list === c.channel) return 'channel';
    return 'formats';
  }

  function derive(state) {
    var c = C();
    var m = { click: 1, views: 1, conv: 1, cash: 1, all: 1 };
    var key, i;

    for (key in m) {
      if (key === 'all') continue;
      m[key] = 1 + (effectSum(c.kit, state, key) - 1) + (effectSum(c.channel, state, key) - 1);
    }
    m.all = 1 + (effectSum(c.kit, state, 'all') - 1) + (effectSum(c.channel, state, 'all') - 1);

    // bridges: each reviewed bridge is a permanent multiplier for the season
    var bridgeBonus = 0;
    for (i = 0; i < c.bridges.length; i++) {
      var b = c.bridges[i];
      var built = state.bridges[b.id];
      if (!built) continue;
      bridgeBonus += gradeFor(built.eff).bonus;
    }
    m.all *= 1 + bridgeBonus;
    m.all *= 1 + state.licences * c.prestige.bonusPerLicence;

    var formatRate = 0;
    for (i = 0; i < c.formats.length; i++) {
      var f = c.formats[i];
      formatRate += level(state.formats, f.id) * f.rate;
    }

    var buffMult = state.buff.time > 0 ? state.buff.mult : 1;
    var patMult = state.pat && state.pat.time > 0 ? state.pat.mult : 1;
    var viewsPerSec = formatRate * m.views * m.all * buffMult * patMult;
    // A click is a nudge, not an engine: 1 view, plus a slice of a second of
    // what the channel already produces. Clicking stays useful without
    // out-growing the formats, and it cannot compound on itself.
    var clickPower = (1 + viewsPerSec * CLICK_SHARE) * m.click * m.all;

    var dealRate = 0;
    for (i = 0; i < c.deals.length; i++) {
      var d = c.deals[i];
      dealRate += level(state.deals, d.id) * d.rate;
    }

    return {
      mult: m,
      viewsPerSec: viewsPerSec,
      subsPerSec: viewsPerSec * CONV_BASE * m.conv,
      clickPower: clickPower,
      cashPerSec: state.subs * dealRate * m.cash * m.all,
      dealRate: dealRate,
      subsFrom: CONV_BASE * m.conv,
      bridgeBonus: bridgeBonus,
      licenceBonus: state.licences * c.prestige.bonusPerLicence,
    };
  }

  /* -------------------------------------------------------------- prices */

  function priceOf(item, lv) {
    return item.cost * Math.pow(item.growth || 1.15, lv);
  }

  function canBuy(state, kind, id) {
    var c = C();
    var item = findItem(c, kind, id);
    if (!item) return { ok: false, why: 'no such thing' };
    var lv = level(state[kindMap(kind)], id);
    if (item.max && lv >= item.max) return { ok: false, why: 'maxed', cost: 0, item: item };
    var cost = priceOf(item, lv);
    var purse = kind === 'deals' || kind === 'channel' ? state.subs : state.views;
    return { ok: purse >= cost, why: purse >= cost ? '' : 'cost', cost: cost, item: item };
  }

  function kindMap(kind) {
    return kind; // formats/kit/channel/deals all live under their own key
  }

  function findItem(c, kind, id) {
    var list = c[kind];
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function buy(state, kind, id) {
    var chk = canBuy(state, kind, id);
    if (!chk.ok) return { ok: false, why: chk.why };
    var item = chk.item;
    if (kind === 'deals' || kind === 'channel') state.subs -= chk.cost;
    else state.views -= chk.cost;
    var map = state[kind];
    if (kind === 'formats') map[id] = level(map, id) + 1; // a format is a count
    else map[id] = level(map, id) + 1; // upgrades stack as levels too
    return { ok: true, item: item, cost: chk.cost };
  }

  /* --------------------------------------------------------------- loops */

  function addViews(state, amount) {
    state.views += amount;
    state.totals.views += amount;
    state.lifetime.views += amount;
  }

  function record(state) {
    var d = derive(state);
    addViews(state, d.clickPower);
    state.clicks++;
    state.lifetime.clicks++;
    // clicks convert to subscribers as well: a view is a view
    var newSubs = d.clickPower * d.subsFrom;
    state.subs += newSubs;
    state.totals.subs += newSubs;
    state.lifetime.subs += newSubs;
    return d.clickPower;
  }

  function tick(state, dt) {
    if (dt <= 0) return [];
    var c = C();
    var d = derive(state);
    var gainedViews = d.viewsPerSec * dt;
    addViews(state, gainedViews);
    var gainedSubs = gainedViews * d.subsFrom;
    state.subs += gainedSubs;
    state.totals.subs += gainedSubs;
    state.lifetime.subs += gainedSubs;
    var gainedCash = d.cashPerSec * dt;
    state.cash += gainedCash;
    state.totals.cash += gainedCash;
    state.lifetime.cash += gainedCash;

    state.t += dt;

    if (state.buff.time > 0) {
      state.buff.time = Math.max(0, state.buff.time - dt);
      if (state.buff.time === 0) state.buff.mult = 1;
    }
    if (state.pat.time > 0) {
      state.pat.time = Math.max(0, state.pat.time - dt);
      if (state.pat.time === 0) state.pat.mult = 1;
    }
    if (state.patCooldown > 0) state.patCooldown = Math.max(0, state.patCooldown - dt);
    if (state.pitchCooldown > 0) state.pitchCooldown = Math.max(0, state.pitchCooldown - dt);
    if (state.cooldown > 0) state.cooldown = Math.max(0, state.cooldown - dt);

    var events = checkMilestones(state);
    if (hasUpgrade(c.channel, state, 'paddyjob') && state.cooldown === 0) {
      // Paddy throws his own ball now; morale is therefore a growth model
      throwBall(state, true);
    }
    return events;
  }

  function hasUpgrade(list, state, id) {
    return level(state[mapNameFor(list)], id) > 0;
  }

  /* -------------------------------------------------------------- paddy */

  function throwBall(state, automatic) {
    if (state.cooldown > 0) return { ok: false, why: 'cooldown' };
    var c = C();
    var d = derive(state);
    var gain = d.viewsPerSec * BALL_SECONDS + d.clickPower * 20;
    addViews(state, gain);
    var newSubs = gain * d.subsFrom;
    state.subs += newSubs;
    state.totals.subs += newSubs;
    state.lifetime.subs += newSubs;
    state.cooldown = BALL_COOLDOWN;
    state.lifetime.balls = (state.lifetime.balls || 0) + 1;

    var line = pick(c.paddy.ballLines, state);
    if (rnd(state) < 0.25) {
      state.buff = { mult: 2, time: 20 };
      line = pick(c.paddy.found, state) + ' Double views for 20 seconds.';
    }
    if (!automatic) pushLog(state, line, 'paddy');
    else pushLog(state, 'Paddy threw his own ball. ' + line, 'paddy');
    return { ok: true, gain: gain, line: line };
  }

  /**
   * Three things you could film. The engine deals them with the seeded RNG so a
   * save and a test see the same offers as the player did.
   */
  function pitches(state) {
    var c = C();
    if (state.pitchCooldown > 0) return [];
    if (state.pitch && state.pitch.length) return state.pitch;
    var pool = c.pitches.slice();
    var hand = [];
    while (hand.length < PITCH_OFFERS && pool.length) {
      hand.push(pool.splice(Math.floor(rnd(state) * pool.length) % pool.length, 1)[0].id);
    }
    state.pitch = hand;
    return hand;
  }

  function pitchById(id) {
    return findItem(C(), 'pitches', id);
  }

  /**
   * Filming an idea pays about half a minute of whatever the pitch is about,
   * with a floor so the first one is never worth nothing.
   */
  function film(state, id) {
    var c = C();
    var idea = pitchById(id);
    if (!idea) return { ok: false, why: 'no such idea' };
    if (!state.pitch || state.pitch.indexOf(id) === -1) return { ok: false, why: 'not offered' };
    var d = derive(state);
    var gain = 0;
    if (idea.kind === 'views') {
      gain = d.viewsPerSec * 30 + d.clickPower * 25;
      addViews(state, gain);
      var subsBonus = gain * d.subsFrom;
      state.subs += subsBonus;
      state.totals.subs += subsBonus;
      state.lifetime.subs += subsBonus;
    } else if (idea.kind === 'subs') {
      gain = d.subsPerSec * 40 + 5;
      state.subs += gain;
      state.totals.subs += gain;
      state.lifetime.subs += gain;
    } else {
      gain = d.cashPerSec * 40 + 2;
      state.cash += gain;
      state.totals.cash += gain;
      state.lifetime.cash += gain;
    }
    state.pitch = null;
    state.pitchCooldown = PITCH_COOLDOWN;
    state.lifetime.pitches = (state.lifetime.pitches || 0) + 1;
    pushLog(state, 'You filmed: ' + idea.name + '. ' + c.pitchReplies[idea.kind], 'milestone');
    return { ok: true, idea: idea, gain: gain, kind: idea.kind };
  }

  /**
   * A pat is small and slow on purpose: a nudge for the channel, and the only
   * button in the game that exists purely because the dog is there.
   */
  function patPaddy(state) {
    if (state.patCooldown > 0) return { ok: false, why: 'cooldown' };
    var c = C();
    state.pat = { mult: PAT_BUFF, time: PAT_TIME };
    state.patCooldown = PAT_COOLDOWN;
    state.pats++;
    state.lifetime.pats = (state.lifetime.pats || 0) + 1;
    var line = pick(c.paddy.pats, state);
    pushLog(state, line, 'paddy');
    return { ok: true, line: line, mult: PAT_BUFF, time: PAT_TIME };
  }

  function pick(list, state) {
    return list[Math.floor(rnd(state) * list.length) % list.length];
  }

  /* ----------------------------------------------------------- bridges */

  function gradeFor(eff) {
    var grades = C().grades;
    for (var i = 0; i < grades.length; i++) {
      if (eff >= grades[i].min) return grades[i];
    }
    return grades[grades.length - 1];
  }

  function bridgeBudget(bridge, budgetMult) {
    var clamped = clamp(budgetMult, 0.6, 2.5);
    return Math.round(bridge.cost * clamped);
  }

  /**
   * The load test. Deterministic arithmetic, no dice:
   *   efficiency = budgetMult * PRODUCT (alloc_i / weight_i) ^ weight_i
   * Perfect mix at recommended budget is exactly 1.0. A bridge is not one
   * material, so starving one gives you almost nothing: the product falls off
   * a cliff.
   */
  function efficiency(bridge, alloc, budgetMult) {
    var keys = ['steel', 'concrete', 'cable'];
    var total = 0;
    var i;
    for (i = 0; i < keys.length; i++) total += Math.max(0, alloc[keys[i]] || 0);
    if (total <= 0) return 0;
    // The brief is not the requirement: traffic forecasts, wind and the fact
    // that lorries exist all push the target past the drawing.
    var eff = clamp(budgetMult, 0.6, 2.5) / (bridge.forecast || 1);
    for (i = 0; i < keys.length; i++) {
      var a = Math.max(0, alloc[keys[i]] || 0) / total;
      var w = bridge.weights[keys[i]];
      if (w <= 0) continue;
      if (a <= 0) return 0;
      eff *= Math.pow(a / w, w);
    }
    return eff;
  }

  function loadTest(state, bridgeId, alloc, budgetMult) {
    var c = C();
    var bridge = findItem(c, 'bridges', bridgeId);
    if (!bridge) return { ok: false, why: 'no such bridge' };
    if (state.bridges[bridgeId]) return { ok: false, why: 'already built this season' };
    var spend = bridgeBudget(bridge, budgetMult);
    if (state.cash < spend) return { ok: false, why: 'cash', need: spend - state.cash };

    var eff = efficiency(bridge, alloc, budgetMult);
    var grade = gradeFor(eff);
    state.cash -= spend;
    state.bridges[bridgeId] = {
      eff: eff,
      grade: grade.id,
      spend: spend,
      alloc: { steel: alloc.steel, concrete: alloc.concrete, cable: alloc.cable },
    };
    state.lifetime.bridges++;

    // the review is the thing you keep: a binder that survives every season
    var prev = state.archive[bridgeId];
    if (!prev || grade.min > (prev.min === undefined ? -1 : prev.min)) {
      state.archive[bridgeId] = {
        grade: grade.id,
        eff: eff,
        review: bridge.reviews[grade.id] || bridge.reviews[String(grade.id).charAt(0)] || bridge.reviews.C,
        season: state.season,
        min: grade.min,
      };
    }

    var trophy = state.trophies[bridgeId];
    if (!trophy || grade.min > (trophy.min === undefined ? -1 : trophy.min)) {
      state.trophies[bridgeId] = { grade: grade.id, eff: eff, min: grade.min };
    }

    // A collapse is still a video, and the video does numbers.
    var viral = 0;
    if (grade.id === 'F' || grade.id === 'D') {
      var d = derive(state);
      viral = d.viewsPerSec * VIRAL_SECONDS + d.clickPower * 50;
      addViews(state, viral);
    }
    pushLog(state, 'Load test: ' + bridge.name + ' \u2014 ' + grade.id + ' (' + grade.note + ')', 'bridge');
    return {
      ok: true,
      bridge: bridge,
      eff: eff,
      grade: grade,
      spend: spend,
      viral: viral,
      // A+ borrows the A review, D borrows the C review: same bridge, same
      // verdict, more or less disappointment.
      review:
        bridge.reviews[grade.id] ||
        bridge.reviews[String(grade.id).charAt(0)] ||
        bridge.reviews.C,
    };
  }

  /* ------------------------------------------------------------- prestige */

  /**
   * Retiring the season is worth at least a couple of licences, so a reset
   * always buys a visible head start, and it scales with the square root of the
   * money that went through the channel: four times the requirement is two
   * more licences, not four.
   */
  function prestigeGain(state) {
    var req = C().prestige.requirement;
    if (state.totals.cash < req) return 0;
    return 2 + Math.floor(Math.sqrt(state.totals.cash / req));
  }

  function seasonProgress(state) {
    var req = C().prestige.requirement;
    return Math.max(0, Math.min(1, state.totals.cash / req));
  }

  function canPrestige(state) {
    return prestigeGain(state) > 0;
  }

  function prestige(state) {
    if (!canPrestige(state)) return { ok: false, why: 'not yet' };
    var gain = prestigeGain(state);
    var c = C();
    state.licences += gain;
    state.season++;
    state.views = 0;
    state.subs = 0;
    state.cash = 0;
    state.totals = { views: 0, subs: 0, cash: 0 };
    state.formats = {};
    state.kit = {};
    state.channel = {};
    state.deals = {};
    state.bridges = {};
    state.cooldown = 0;
    state.buff = { mult: 1, time: 0 };
    state.pat = { mult: 1, time: 0 };
    state.patCooldown = 0;
    state.pitch = null;
    state.pitchCooldown = 0;
    pushLog(state, 'Season ' + state.season + '. ' + pick(c.prestige.lines, state), 'prestige');
    return { ok: true, gain: gain };
  }

  /* ---------------------------------------------------------- milestones */

  function checkMilestones(state) {
    var c = C();
    var fired = [];
    for (var i = 0; i < c.milestones.length; i++) {
      var m = c.milestones[i];
      if (state.milestones[m.subs]) continue;
      if (state.subs >= m.subs) {
        state.milestones[m.subs] = true;
        pushLog(state, m.name + ' \u2014 ' + m.text, 'milestone');
        state.pending.push({ kind: 'milestone', name: m.name, text: m.text });
        fired.push(m);
      }
    }
    return fired;
  }

  function pushLog(state, text, kind) {
    state.log.push({ t: state.t, text: text, kind: kind || 'info' });
    if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
  }

  /* ------------------------------------------------------------- offline */

  function offline(state, seconds) {
    var capped = Math.min(Math.max(0, seconds), OFFLINE_CAP);
    var d = derive(state);
    var dt = capped * OFFLINE_RATE;
    var gains = {
      seconds: capped,
      views: d.viewsPerSec * dt,
      subs: d.viewsPerSec * dt * d.subsFrom,
      cash: d.cashPerSec * dt,
    };
    addViews(state, gains.views);
    state.subs += gains.subs;
    state.totals.subs += gains.subs;
    state.lifetime.subs += gains.subs;
    state.cash += gains.cash;
    state.totals.cash += gains.cash;
    state.lifetime.cash += gains.cash;
    state.t += capped;
    return gains;
  }

  /* ---------------------------------------------------------------- save */

  function save(state, now) {
    state.lastSave = now || Date.now();
    return JSON.stringify(state);
  }

  function load(raw) {
    var state;
    try {
      state = JSON.parse(raw);
    } catch (e) {
      return null;
    }
    if (!state || typeof state !== 'object' || !state.v) return null;
    var fresh = createState();
    var key;
    for (key in fresh) {
      if (state[key] === undefined) state[key] = fresh[key];
    }
    // tolerate a state written before a currency existed
    state.totals = state.totals || { views: 0, subs: 0, cash: 0 };
    state.lifetime = state.lifetime || { views: 0, subs: 0, cash: 0, bridges: 0, clicks: 0, balls: 0, pats: 0 };
    state.buff = state.buff || { mult: 1, time: 0 };
    state.v = SAVE_VERSION;
    return state;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ----------------------------------------------------------------- api */

  var ENGINE = {
    SAVE_VERSION: SAVE_VERSION,
    CONV_BASE: CONV_BASE,
    BALL_COOLDOWN: BALL_COOLDOWN,
    PAT_COOLDOWN: PAT_COOLDOWN,
    OFFLINE_CAP: OFFLINE_CAP,
    OFFLINE_RATE: OFFLINE_RATE,
    createState: createState,
    derive: derive,
    record: record,
    tick: tick,
    buy: buy,
    canBuy: canBuy,
    priceOf: priceOf,
    throwBall: throwBall,
    patPaddy: patPaddy,
    pitches: pitches,
    film: film,
    bridgeBudget: bridgeBudget,
    efficiency: efficiency,
    gradeFor: gradeFor,
    loadTest: loadTest,
    canPrestige: canPrestige,
    seasonProgress: seasonProgress,
    prestigeGain: prestigeGain,
    prestige: prestige,
    offline: offline,
    save: save,
    load: load,
    findItem: findItem,
    pushLog: pushLog,
    CHECK: {
      // used by tests to assert the economy's shape
      convBase: CONV_BASE,
      clickShare: CLICK_SHARE,
      ballCooldown: BALL_COOLDOWN,
      patCooldown: PAT_COOLDOWN,
      patBuff: PAT_BUFF,
      patTime: PAT_TIME,
      pitchCooldown: PITCH_COOLDOWN,
      pitchOffers: PITCH_OFFERS,
      ballSeconds: BALL_SECONDS,
      viralSeconds: VIRAL_SECONDS,
      offlineCap: OFFLINE_CAP,
      offlineRate: OFFLINE_RATE,
    },
  };

  global.RCE_ENGINE = ENGINE;
  if (typeof module !== 'undefined' && module.exports) module.exports = ENGINE;
})(typeof globalThis !== 'undefined' ? globalThis : this);

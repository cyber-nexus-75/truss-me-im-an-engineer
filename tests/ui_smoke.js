#!/usr/bin/env node
/* UI smoke test: boot the real page in jsdom, press the real buttons.
 *
 * The engine tests prove the arithmetic. This proves the page wires it up:
 * the intro sheet, recording, buying, the tabs, the load-test sheet, the
 * review sheet, the gallery, the trophies and the season reset all work
 * through the DOM the player actually touches.
 *
 *   node tests/ui_smoke.js
 */
'use strict';

var fs = require('fs');
var path = require('path');

var jsdom;
try {
  jsdom = require('jsdom');
} catch (e) {
  console.log('jsdom is not installed. Run: npm install');
  process.exit(2);
}

var JSDOM = jsdom.JSDOM;
var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var scripts = ['src/content.js', 'src/engine.js', 'src/ui.js'].map(function (f) {
  return fs.readFileSync(path.join(root, f), 'utf8');
});

var pass = 0;
var failures = [];

function ok(cond, name, detail) {
  if (cond) {
    pass++;
    console.log('  \u2713 ' + name);
  } else {
    failures.push(name + (detail ? ' (' + detail + ')' : ''));
    console.log('  \u2717 ' + name + (detail ? '  \u2014 ' + detail : ''));
  }
}

function wait(ms) {
  return new Promise(function (r) {
    setTimeout(r, ms);
  });
}

/* Boot a page. `seed` is a save string put in localStorage first. */
async function boot(seed) {
  var dom = new JSDOM(html, {
    url: 'http://localhost/game/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  var win = dom.window;
  var errors = [];
  win.addEventListener('error', function (ev) {
    errors.push(ev.message);
  });
  win.onerror = function (m) {
    errors.push(String(m));
  };
  if (seed) win.localStorage.setItem('truss-me-engineer.save.v3', seed);
  scripts.forEach(function (src) {
    win.eval(src);
  });
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  await wait(320); // let a few animation frames run
  return { dom: dom, win: win, doc: win.document, errors: errors };
}

function text(doc, sel) {
  var el = doc.querySelector(sel);
  return el ? el.textContent.trim() : null;
}

function click(doc, sel) {
  var el = doc.querySelector(sel);
  if (!el) throw new Error('nothing to click at ' + sel);
  el.dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true }));
}

/* ------------------------------------------------------------------ */

(async function () {
  console.log('A cold start: intro sheet, recording, first format');

  var a = await boot(null);
  var doc = a.doc;

  ok(doc.querySelector('#modal').classList.contains('on'), 'the intro sheet is up on a cold start');
  ok(text(doc, '#sheet h3').indexOf('Truss Me') === 0, 'and it is titled after the channel');
  click(doc, '#sheet-ok');
  ok(!doc.querySelector('#modal').classList.contains('on'), 'the intro sheet closes');

  ok(text(doc, '#views') === '0', 'the counter starts at zero');
  var record = doc.querySelector('#record');
  ok(!!record, 'there is a Record button');

  // the space bar records; a space bar on a focused button belongs to the button
  var key = function (target) {
    target.dispatchEvent(new a.win.KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
  };
  key(doc.body);
  await wait(120);
  key(doc.body);
  await wait(120);
  key(doc.body);
  key(doc.body); // immediately after: the anti-autofire throttle eats this one
  await wait(250);
  ok(text(doc, '#views') === '3', 'the space bar makes three videos and not four (' + text(doc, '#views') + ')');
  await wait(120);
  key(doc.querySelector('#record'));
  await wait(250);
  ok(text(doc, '#views') === '3', 'a space on the button is left to the button (' + text(doc, '#views') + ')');

  for (var i = 0; i < 20; i++) click(doc, '#record');
  await wait(250); // the panel refreshes on its own clock
  var views = parseFloat(text(doc, '#views'));
  ok(views >= 15, 'twenty clicks puts views in the bank (' + text(doc, '#views') + ')');
  ok(text(doc, '#cpc') !== null, 'the panel shows what a click is worth');

  var firstRow = doc.querySelector('#shop .item');
  ok(!!firstRow, 'the Formats tab has goods in it');
  ok(!firstRow.disabled, 'and the first format is affordable after clicking');
  click(doc, '#shop .item');
  await wait(200);
  ok(text(doc, '#shop .item .count') === '\u00d71', 'buying it marks the card as owned');
  ok(parseFloat(text(doc, '#vps')) > 0, 'and views start arriving per second');

  await wait(400);
  ok(parseFloat(text(doc, '#views')) > 0, 'the drip keeps landing while the page runs');

  var pitches = doc.querySelectorAll('#pitches .pitch');
  ok(pitches.length === 3, 'three filming ideas are on the board');
  pitches[0].dispatchEvent(new a.win.MouseEvent('click', { bubbles: true }));
  await wait(250);
  ok(text(doc, '#pitch-hint') === 'thinking', 'filming one spends the hand');
  ok(doc.querySelectorAll('#pitches .pitch').length === 0, 'and the offers go away');
  ok(text(doc, '#feed').indexOf('You filmed') !== -1, 'the video is in the feed');

  ok(text(doc, '#feed').indexOf('June 2020') !== -1, 'the feed opens with the channel\u2019s first day');
  ok(text(doc, '#board').indexOf('subs') !== -1, 'the board lists the milestones ahead');
  ok(text(doc, '#gallery-count').indexOf('0 / 10') === 0, 'the bridge gallery starts empty');
  ok(doc.querySelector('#gallery svg'), 'but there is a drawing of a dog and a river');
  ok(text(doc, '#modal') !== undefined, 'no crash');

  click(doc, '#tabs button[data-tab="bridges"]');
  ok(doc.querySelectorAll('#shop .bridge-card').length === 10, 'the Bridges tab shows ten jobs');
  ok(text(doc, '#shop .bridge-card .survey').length > 20, 'each job has a site survey');
  ok(a.errors.length === 0, 'no uncaught errors on the cold path', a.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nA funded channel: the load test, the review, the gallery');

  var E = require('../src/engine.js');
  require('../src/content.js');
  var C = global.RCE_CONTENT;

  var seeded = E.createState(11);
  seeded.views = 5e6;
  seeded.subs = 1e5;
  seeded.cash = 1e7;
  seeded.milestones[100] = true;
  seeded.formats.ringlight = 4;
  seeded.lastSave = Date.now();
  var b = await boot(E.save(seeded));
  var bdoc = b.doc;

  ok(!bdoc.querySelector('#modal').classList.contains('on'), 'a save boots straight into the game');
  ok(text(bdoc, '#subs').length > 0, 'it remembers the subscribers');

  click(bdoc, '#tabs button[data-tab="bridges"]');
  var cards = bdoc.querySelectorAll('#shop .bridge-card');
  ok(cards.length === 10, 'ten jobs again after loading');

  var testable = null;
  for (var c = 0; c < cards.length; c++) {
    var btn = cards[c].querySelector('[data-test]');
    if (btn && !btn.disabled) {
      testable = { card: cards[c], btn: btn };
      break;
    }
  }
  ok(!!testable, 'at least one bridge is affordable with cash in the bank');

  testable.btn.dispatchEvent(new b.win.MouseEvent('click', { bubbles: true }));
  ok(bdoc.querySelector('#modal').classList.contains('on'), 'the load-test sheet opens');
  var steel = bdoc.querySelector('#alloc-steel');
  ok(!!steel, 'with a steel slider');
  ok(!!bdoc.querySelector('#budget'), 'and a budget slider');
  var before = text(bdoc, '#eff');
  steel.value = '90';
  steel.dispatchEvent(new b.win.Event('input', { bubbles: true }));
  var after = text(bdoc, '#eff');
  ok(before !== after, 'moving the steel slider moves the capacity (' + before + ' \u2192 ' + after + ')');
  var split = ['steel', 'concrete', 'cable'].reduce(function (acc, k) {
    return acc + parseInt(bdoc.querySelector('#val-' + k).textContent, 10);
  }, 0);
  ok(split === 100, 'the split always totals 100% (' + split + ')');
  ok(text(bdoc, '#sheet').indexOf('nothing holding it up') !== -1, 'the capacity bar says which side is which');
  var bdot = bdoc.querySelector('#bridge-dot');
  ok(!!bdot && bdot.classList.contains('on'), 'the Bridges tab shows a dot when a job is affordable');

  // set the perfect mix and a generous budget, then run it
  var bridge = null;
  for (var i2 = 0; i2 < C.bridges.length; i2++) {
    if (bdoc.querySelectorAll('#shop .bridge-card')[i2] === testable.card) bridge = C.bridges[i2];
  }
  ok(!!bridge, 'the card belongs to a bridge in the content');
  if (bridge) {
    var w = bridge.weights;
    var sum = w.steel + w.concrete + w.cable;
    var budget = bdoc.querySelector('#budget');
    budget.value = String(Math.round(bridge.forecast * 100));
    budget.dispatchEvent(new b.win.Event('input', { bubbles: true }));
    var surveyBtn = bdoc.querySelector('#sheet-survey');
    ok(!!surveyBtn, 'the sheet offers the survey mix as a starting point');
    surveyBtn.dispatchEvent(new b.win.MouseEvent('click', { bubbles: true }));
    var grade = text(bdoc, '#grade');
    ok(grade === 'A' || grade === 'A+', 'a survey-matched mix at the forecast budget grades A (' + grade + ')');

    var run = bdoc.querySelector('#sheet-run');
    ok(!run.disabled, 'the run button is live');
    run.dispatchEvent(new b.win.MouseEvent('click', { bubbles: true }));
    await wait(120);

    ok(bdoc.querySelector('#sheet .stamp'), 'the review sheet stamps the grade');
    ok(text(bdoc, '#sheet .review').length > 80, 'and prints a bridge review');
    var stampGrade = text(bdoc, '#sheet .stamp');
    ok(stampGrade === 'A' || stampGrade === 'A+', 'the stamp matches the load test');

    click(bdoc, '#sheet-ok');
    ok(!bdoc.querySelector('#modal').classList.contains('on'), 'publishing the review closes the sheet');
    ok(text(bdoc, '#gallery-count').indexOf('1 / 10') === 0, 'the gallery counts one bridge');
    ok(bdoc.querySelectorAll('#trophies .trophy').length === 1, 'and the trophy shelf has one trophy');
    var done = bdoc.querySelector('#shop .bridge-card.done');
    ok(!!done, 'the built bridge is marked done');
    ok(done.textContent.indexOf('built this season') !== -1, 'and says so on the card');
    ok(done.querySelector('[data-test]') === null, 'a built bridge cannot be load tested twice');
  }

  /* ---------------------------------------------------------------- */

  console.log('\nA finished gallery');

  var done = E.createState(5);
  C.bridges.forEach(function (b) {
    done.bridges[b.id] = { eff: 1.1, grade: 'A', spend: b.cost, alloc: { steel: 40, concrete: 40, cable: 20 } };
    done.trophies[b.id] = { grade: 'A', eff: 1.1, min: 1 };
  });
  done.lastSave = Date.now();
  var g = await boot(E.save(done));
  ok(text(g.doc, '#gallery-count').indexOf('10 / 10') === 0, 'ten bridges fills the gallery counter');
  var svg = g.doc.querySelector('#gallery svg');
  ok(!!svg, 'the gallery is a drawing');
  ok(svg.innerHTML.indexOf('120 120V44') !== -1, 'with towers, once there are enough bridges');
  ok(svg.innerHTML.indexOf('q190-40') !== -1, 'and a main cable');
  ok(g.doc.querySelectorAll('#trophies .trophy').length === 10, 'and ten trophies on the shelf');
  var doneCards = g.doc.querySelectorAll('#shop .bridge-card.done');
  click(g.doc, '#tabs button[data-tab="bridges"]');
  doneCards = g.doc.querySelectorAll('#shop .bridge-card.done');
  ok(doneCards.length === 10, 'every bridge card reads as done');
  ok(g.doc.querySelector('#shop .bridge-card').textContent.indexOf('Load test') === -1, 'and none of them offer another load test');
  ok(g.errors.length === 0, 'no uncaught errors with a finished gallery', g.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nThe binder, the help sheet and the stats sheet');

  var archived = E.createState(3);
  archived.cash = 1e9;
  archived.totals.cash = C.prestige.requirement / 4;
  archived.lifetime.balls = 4;
  archived.lifetime.pats = 2;
  archived.pats = 2;
  var b0 = C.bridges[0];
  E.loadTest(archived, b0.id, { steel: 50, concrete: 30, cable: 20 }, b0.forecast);
  archived.lastSave = Date.now();
  var ar = await boot(E.save(archived));
  var adoc = ar.doc;

  click(adoc, '#tabs button[data-tab="reviews"]');
  var rdot = adoc.querySelector('#review-dot');
  ok(!!rdot && rdot.classList.contains('on'), 'the Reviews tab flags a review you have not read');
  var binder = adoc.querySelectorAll('#shop .bridge-card');
  ok(binder.length === 1, 'the binder holds the one review so far');
  await wait(200);
  ok(!adoc.querySelector('#review-dot').classList.contains('on'), 'and the flag clears once you have read it');
  ok(binder[0].textContent.indexOf('season 1') !== -1, 'and says which season it came from');
  ok(binder[0].textContent.length > 120, 'and prints the review itself');

  ok(text(adoc, '#season-pct') === '25%', 'the header shows progress to the next season (' + text(adoc, '#season-pct') + ')');

  click(adoc, '#help');
  ok(adoc.querySelector('#modal').classList.contains('on'), 'the help sheet opens');
  ok(text(adoc, '#sheet').indexOf('Bridges') !== -1, 'and explains the bridges');
  ok(text(adoc, '#sheet').indexOf('Space') !== -1, 'and the keys');
  click(adoc, '#sheet-ok');

  click(adoc, '#stats');
  ok(adoc.querySelector('#modal').classList.contains('on'), 'the stats sheet opens');
  ok(text(adoc, '#sheet').indexOf('balls thrown') !== -1, 'with the ball count');
  ok(text(adoc, '#sheet').indexOf('pats given') !== -1, 'and the pat count');
  var box = adoc.querySelector('#save-box');
  ok(!!box && box.value.indexOf('"views"') !== -1, 'and the save, ready to copy');

  // import a doctored save through the sheet
  var spendable = JSON.parse(box.value);
  spendable.views = 777;
  box.value = JSON.stringify(spendable);
  click(adoc, '#sheet-import');
  await wait(200);
  ok(text(adoc, '#views') === '777', 'importing a save replaces the channel (' + text(adoc, '#views') + ')');

  adoc.querySelector('#pat').dispatchEvent(new ar.win.MouseEvent('click', { bubbles: true }));
  await wait(200);
  ok(adoc.querySelector('#pat').disabled, 'a pat puts the pat button on cooldown');
  ok(ar.errors.length === 0, 'no uncaught errors in the binder and sheets', ar.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nMilestones, ball and seasons');

  click(bdoc, '#ball');
  await wait(200);
  var ballLine = text(bdoc, '#paddy-line');
  ok(!!ballLine && ballLine.length > 10, 'Paddy gets a line when you throw the ball');
  ok(bdoc.querySelector('#ball').disabled, 'and the ball goes on cooldown');
  ok(text(bdoc, '#paddy-duty').length > 0, 'the panel says what Paddy is currently doing');

  var prestigeBtn = bdoc.querySelector('#prestige');
  var enabled = !prestigeBtn.disabled;
  var preState = JSON.parse(b.win.localStorage.getItem('truss-me-engineer.save.v3'));
  ok(!enabled || preState.totals.cash >= C.prestige.requirement, 'the season button only lights up when you have earned it');

  // make the season affordable and press it
  var rich = JSON.parse(b.win.localStorage.getItem('truss-me-engineer.save.v3'));
  rich.totals.cash = C.prestige.requirement * 4;
  var graded = C.bridges[0];
  rich.bridges[graded.id] = { eff: 1.12, grade: 'A', spend: graded.cost, alloc: { steel: 50, concrete: 30, cable: 20 } };
  rich.lastSave = Date.now();
  b.win.localStorage.setItem('truss-me-engineer.save.v3', JSON.stringify(rich));
  var c3 = await boot(JSON.stringify(rich));
  ok(!c3.doc.querySelector('#prestige').disabled, 'with the money earned, the season button is live');
  click(c3.doc, '#prestige');
  ok(c3.doc.querySelector('#modal').classList.contains('on'), 'it asks first');
  ok(text(c3.doc, '#sheet').indexOf('licence') !== -1, 'and explains the licences');
  click(c3.doc, '#sheet-do');
  await wait(150);
  ok(text(c3.doc, '#season') === '2', 'season two begins');
  ok(text(c3.doc, '#sheet').indexOf('wrapped') !== -1, 'and season one gets a report card');
  ok(text(c3.doc, '#sheet').indexOf(graded.name) !== -1, 'listing the bridge that went out');
  ok(text(c3.doc, '#sheet').indexOf('A') !== -1, 'with the grade it earned');
  click(c3.doc, '#sheet-ok');
  ok(!c3.doc.querySelector('#modal').classList.contains('on'), 'and the report closes onto a fresh season');
  ok(parseFloat(text(c3.doc, '#licences')) >= 1, 'with licences on the wall');
  ok(text(c3.doc, '#gallery-count').indexOf('0 / 10') === 0, 'and a gallery that has to be rebuilt');
  ok(c3.errors.length === 0, 'no uncaught errors on the prestige path', c3.errors.join('; '));

  console.log('\n' + (failures.length ? '\u2717 ' + failures.length + ' failed, ' : '\u2713 all ') + pass + ' checks held');
  if (failures.length) {
    failures.forEach(function (f) {
      console.log('  FAIL: ' + f);
    });
    process.exit(1);
  }
  process.exit(0);
})();

/* Truss Me, I'm An Engineer — the UI.
 *
 * The engine owns the numbers; this file owns the drawing office. Everything
 * here is presentation plus save/offline plumbing, so the game can be tested
 * headlessly without a DOM.
 */
(function () {
  'use strict';

  var E = window.RCE_ENGINE;
  var C = window.RCE_CONTENT;
  var KEY = 'truss-me-engineer.save.v' + E.SAVE_VERSION;
  var SUFFIX = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];

  var state = null;
  var tab = 'formats';
  var rows = []; // cached shop rows: {el, kind, id, costEl, item}
  var builtTab = null;
  var lastTs = 0;
  var renderAcc = 0;
  var saveAcc = 0;
  var tickerAcc = 0;
  var paddyLine = '';
  var galleryBuilt = -1;
  var pitchKey = '';
  var allocState = null;

  /* --------------------------------------------------------------- utils */

  function q(id) {
    return document.getElementById(id);
  }

  function fmt(n) {
    if (!isFinite(n)) return '\u221e';
    if (n < 0) return '-' + fmt(-n);
    if (n < 1000) return n < 10 ? trim(n.toFixed(1)) : Math.floor(n).toString();
    var i = 0;
    while (n >= 1000 && i < SUFFIX.length - 1) {
      n /= 1000;
      i++;
    }
    return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n).toString()) + SUFFIX[i];
  }

  function trim(s) {
    return s.replace(/\.0+$/, '');
  }

  function pct(x) {
    return (x * 100).toFixed(x < 10 ? 1 : 0) + '%';
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length) % list.length];
  }

  /* ---------------------------------------------------------------- boot */

  function boot() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      raw = null;
    }
    var loaded = raw ? E.load(raw) : null;

    if (loaded) {
      state = loaded;
      var away = Math.max(0, (Date.now() - (state.lastSave || Date.now())) / 1000);
      renderAll(true);
      if (away > 120) {
        var gains = E.offline(state, away);
        if (gains.views + gains.cash > 0) showAwaySheet(away, gains);
      }
    } else {
      state = E.createState(Math.floor(Math.random() * 1e9));
      E.pushLog(state, 'June 2020. A phone, a tripod, and a black Labrador called Paddy. Peace, love and bridges.', 'milestone');
      renderAll(true);
      showIntroSheet();
    }

    paddyLine = C.paddy.lines[0];
    wire();
    lastTs = 0;
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------- sheets */

  function openSheet(html) {
    q('sheet').innerHTML = html;
    q('modal').classList.add('on');
  }

  function closeSheet() {
    q('modal').classList.remove('on');
  }

  function showIntroSheet() {
    openSheet(
      '<header><h3>Truss Me, I&rsquo;m An Engineer</h3></header>' +
        '<div class="body">' +
        '<p>You have a phone, a tripod, and a black Labrador called <b>Paddy</b>. You are a real civil engineer. You are going to make videos about how things hold up.</p>' +
        '<div class="grid2">' +
        '<div><b>Record</b>views, one click at a time</div>' +
        '<div><b>Formats</b>views per second, forever</div>' +
        '<div><b>Subscribers</b>views convert into an audience</div>' +
        '<div><b>Sponsors</b>the audience pays the bills</div>' +
        '</div>' +
        '<p>The bills buy <b>bridges</b>. Every bridge gets a load test, a grade and a review, and a good review makes everything you do bigger. Build enough and start a <b>new season</b> with an Engineer&rsquo;s Licence to your name.</p>' +
        '<p style="color:#7fa3bf">Space bar records. Paddy throws the ball whether you ask or not. Peace, love and bridges.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Right, let&rsquo;s film</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  function showHelpSheet() {
    openSheet(
      '<header><h3>How this works</h3></header>' +
        '<div class="body">' +
        '<p><b>Record</b> to make views. <b>Formats</b> turn views into views per second. Those views become <b>subscribers</b>, subscribers become <b>sponsorship cash</b>, and cash becomes <b>bridges</b>.</p>' +
        '<p><b>Bridges</b> are the point. Pick a site, choose how the money is split between steel, concrete and cable, and decide how far over the brief to spend. The site survey says what the bridge wants; the traffic forecast is always above the brief, so matching the survey at 100% grades a B. The grade is arithmetic, not luck, and it is a permanent multiplier on everything this season.</p>' +
        '<div class="grid2">' +
        '<div><b>Space</b>record a video</div>' +
        '<div><b>B</b>throw the ball</div>' +
        '<div><b>P</b>pat Paddy</div>' +
        '<div><b>H</b>this sheet</div>' +
        '</div>' +
        '<p>A collapsed bridge is still a video and the video does numbers, but it earns you nothing permanent. Reviews are kept in the binder forever.</p>' +
        '<p>Retire the season any time after the goal in the top bar: you keep <b>Engineer\u2019s Licences</b> at +10% each, the milestones and the binder. Away from the game Paddy keeps filming at half rate for up to eight hours.</p>' +
        '<p style="color:#7fa3bf">Unofficial fan game, built for a real civil engineer. Not affiliated with the channel.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Got it</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  function showStatsSheet() {
    var d = E.derive(state);
    var mins = Math.floor(state.t / 60);
    var grades = Object.keys(state.trophies).map(function (k) {
      return state.trophies[k].grade;
    });
    var best = grades.sort()[0] || '-';
    openSheet(
      '<header><h3>Channel stats</h3></header>' +
        '<div class="body">' +
        '<div class="grid2">' +
        '<div>views, all time<b>' + fmt(state.lifetime.views) + '</b></div>' +
        '<div>subscribers, all time<b>' + fmt(state.lifetime.subs) + '</b></div>' +
        '<div>cash, all time<b>' + fmt(state.lifetime.cash) + '</b></div>' +
        '<div>videos recorded<b>' + state.lifetime.clicks + '</b></div>' +
        '<div>balls thrown<b>' + (state.lifetime.balls || 0) + '</b></div>' +
        '<div>pats given<b>' + (state.lifetime.pats || 0) + '</b></div>' +
        '<div>bridges reviewed<b>' + state.lifetime.bridges + '</b></div>' +
        '<div>best grade ever<b>' + best + '</b></div>' +
        '<div>seasons<b>' + state.season + '</b></div>' +
        '<div>licences<b>' + state.licences + '</b></div>' +
        '<div>time on the channel<b>' + (mins >= 60 ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm' : mins + 'm') + '</b></div>' +
        '<div>this season<b>' + fmt(d.viewsPerSec) + ' views/s</b></div>' +
        '</div>' +
        '<p class="kicker">Save</p>' +
        '<p style="color:#7fa3bf;font-size:11px">The game saves itself every ten seconds. Copy this if you want to move the channel somewhere else, or paste one in and reload.</p>' +
        '<textarea id="save-box" spellcheck="false" style="width:100%;height:90px;background:#061826;color:#cfe6fb;border:1px solid rgba(126,196,255,.3);font:inherit;font-size:10px;padding:8px"></textarea>' +
        '</div>' +
        '<div class="footer"><button id="sheet-wipe" style="border-color:rgba(255,107,107,.5);color:#ff6b6b">Delete this channel</button><button id="sheet-import">Import this save</button><button id="sheet-ok">Close</button></div>'
    );
    var box = q('save-box');
    box.value = E.save(state);
    q('sheet-ok').onclick = closeSheet;
    q('sheet-wipe').onclick = function () {
      if (!window.confirm('Start the channel again from nothing? Everything in this save goes.')) return;
      try {
        localStorage.removeItem(KEY);
      } catch (e) {
        /* nothing to remove */
      }
      state = E.createState(Math.floor(Math.random() * 1e9));
      E.pushLog(state, 'A new channel. A phone, a tripod, and a dog who has done this before.', 'milestone');
      galleryBuilt = -1;
      builtTab = null;
      closeSheet();
      renderAll(true);
      persist();
    };
    q('sheet-import').onclick = function () {
      var loaded = E.load(box.value);
      if (!loaded) {
        box.value = 'That is not a save. Nothing was imported.';
        return;
      }
      state = loaded;
      persist();
      closeSheet();
      galleryBuilt = -1;
      renderAll(true);
      toast('Save imported. The channel is where you left it.');
    };
  }

  function showAwaySheet(away, gains) {
    var mins = Math.round(away / 60);
    openSheet(
      '<header><h3>While you were out</h3></header>' +
        '<div class="body">' +
        '<p>' + C.hints.offline + '</p>' +
        '<div class="grid2">' +
        '<div>away<b>' + (mins >= 60 ? (mins / 60).toFixed(1) + ' h' : mins + ' min') + '</b></div>' +
        '<div>views<b>' + fmt(gains.views) + '</b></div>' +
        '<div>subscribers<b>' + fmt(gains.subs) + '</b></div>' +
        '<div>cash<b>' + fmt(gains.cash) + '</b></div>' +
        '</div>' +
        '<p style="color:#7fa3bf">Paid at half rate for up to eight hours. Anything longer and the footage degrades into a shot of a floor.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Back to work</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  /* --------------------------------------------------------------- loop */

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.5, (ts - lastTs) / 1000);
    lastTs = ts;
    if (dt > 0) E.tick(state, dt);

    renderAcc += dt;
    if (renderAcc > 0.12) {
      renderAcc = 0;
      render();
    }

    saveAcc += dt;
    if (saveAcc > 10) {
      saveAcc = 0;
      persist();
    }

    tickerAcc += dt;
    if (tickerAcc > 40) {
      tickerAcc = 0;
      if (state.log.length && Math.random() < 0.5) {
        E.pushLog(state, pick(C.ticker), 'info');
        renderFeed();
      }
    }

    requestAnimationFrame(loop);
  }

  function persist() {
    state.lastSave = Date.now();
    try {
      localStorage.setItem(KEY, E.save(state));
    } catch (e) {
      /* private mode, or a browser that hates file:// storage: the game still runs */
    }
  }

  /* ------------------------------------------------------------- render */

  function renderAll(first) {
    renderHeader();
    updateDots();
    renderRates();
    buildShop(tab, first);
    renderTrophies();
    renderGallery();
    renderBoard();
    renderFeed();
    renderPaddy();
    renderPitches();
  }

  function render() {
    renderHeader();
    renderRates();
    updateShop();
    renderGallery();
    renderBoard();
    renderPaddy();
    renderPitches();
    updateDots();
    drainPending();
  }

  function updateDots() {
    var bridgeDot = q('bridge-dot');
    var reviewDot = q('review-dot');
    if (bridgeDot) {
      var anyAffordable = C.bridges.some(function (b) {
        return !state.bridges[b.id] && state.cash >= E.bridgeBudget(b, b.forecast);
      });
      bridgeDot.classList.toggle('on', !!anyAffordable);
    }
    if (reviewDot) {
      reviewDot.classList.toggle('on', Object.keys(state.archive).length > (state.flags.seenReviews || 0));
    }
  }

  function markReviewsSeen() {
    state.flags.seenReviews = Object.keys(state.archive).length;
  }

  function renderHeader() {
    q('season').textContent = state.season;
    q('licences').textContent = state.licences;
    var prog = E.seasonProgress(state);
    q('season-pct').textContent = (prog * 100).toFixed(prog < 0.1 ? 1 : 0) + '%';
    var btn = q('prestige');
    btn.disabled = !E.canPrestige(state);
    btn.textContent = E.canPrestige(state)
      ? 'NEW SEASON (+' + E.prestigeGain(state) + ')'
      : 'NEW SEASON';
    var tags = [];
    if (state.buff.time > 0) tags.push('ball ' + Math.ceil(state.buff.time) + 's');
    if (state.pat.time > 0) tags.push('pat +15% ' + Math.ceil(state.pat.time) + 's');
    q('status').textContent = tags.length ? tags.join(' \u00b7 ') : 'rolling';
  }

  function renderRates() {
    var d = E.derive(state);
    q('views').textContent = fmt(state.views);
    q('vps').textContent = fmt(d.viewsPerSec);
    q('sps').textContent = fmt(d.subsPerSec);
    q('cps').textContent = fmt(d.cashPerSec);
    q('cpc').textContent = fmt(d.clickPower);
    q('mult').textContent = d.mult.all.toFixed(2) + '\u00d7';
    q('subs').textContent = fmt(state.subs);
  }

  function renderPaddy() {
    var ready = state.cooldown <= 0;
    var btn = q('ball');
    btn.disabled = !ready;
    btn.textContent = ready ? 'Throw the ball' : 'Ball in play \u00b7 ' + Math.ceil(state.cooldown) + 's';
    q('cooldown').style.width = ((1 - state.cooldown / E.BALL_COOLDOWN) * 100).toFixed(1) + '%';
    var patBtn = q('pat');
    if (patBtn) {
      var patReady = state.patCooldown <= 0;
      patBtn.disabled = !patReady;
      patBtn.textContent = patReady ? 'Pat Paddy' : 'Pat ready in ' + Math.ceil(state.patCooldown) + 's';
    }
    q('paddy-line').textContent = paddyLine;
    q('paddy-duty').textContent = state.channel.paddyjob ? 'chief morale officer' : 'resting';
  }

  /* --------------------------------------------------------------- shop */

  function billFor(kind) {
    return kind === 'channel' || kind === 'deals' ? 'subs' : 'views';
  }

  function fmtCost(n) {
    return fmt(n);
  }

  function effectText(item, kind) {
    if (item.effect === 'autoball') return 'Paddy throws his own ball, forever';
    if (kind === 'deals') return '+' + trim(String(item.rate)) + ' cash per subscriber, per second';
    if (kind === 'formats') return '+' + trim(String(item.rate)) + ' views/sec each';
    if (!item.mult) return '';
    var names = {
      click: 'per click',
      views: 'views',
      conv: 'sub conversion',
      cash: 'sponsorship cash',
      all: 'everything',
    };
    var out = [];
    for (var k in item.mult) out.push('+' + Math.round((item.mult[k] - 1) * 100) + '% ' + names[k]);
    return out.join('  \u00b7  ') + (item.max && item.max > 1 ? '  per level' : '');
  }

  function buildShop(name, force) {
    if (!force && builtTab === name) return;
    builtTab = name;
    rows = [];
    var host = q('shop');
    host.innerHTML = '';
    q('shop-hint').textContent =
      name === 'formats' ? 'paid in views' :
      name === 'kit' ? 'paid in views' :
      name === 'channel' ? 'paid in subscribers' :
      name === 'deals' ? 'paid in subscribers' :
      name === 'bridges' ? 'paid in cash' :
      'every bridge you have graded, kept';
    q('shop-title').firstChild.nodeValue = {
      formats: 'Formats ',
      kit: 'Kit ',
      channel: 'Channel ',
      deals: 'Sponsors ',
      bridges: 'Bridges ',
      reviews: 'The Review Binder ',
    }[name];

    if (name === 'reviews') {
      buildBinder(host);
      return;
    }

    if (name === 'bridges') {
      C.bridges.forEach(function (b, i) {
        host.appendChild(bridgeCard(b, i));
      });
      return;
    }

    var list = C[name];
    list.forEach(function (item) {
      var el = document.createElement('button');
      el.className = 'item';
      el.type = 'button';
      el.innerHTML =
        '<div class="name">' + item.name + '<span class="count"></span></div>' +
        '<div class="cost"></div>' +
        '<div class="blurb">' + item.blurb + '</div>' +
        '<div class="effect">' + effectText(item, name) + '</div>';
      el.onclick = function () {
        var res = E.buy(state, name, item.id);
        if (res.ok) {
          if (name === 'formats' && !state.flags.firstFormat) {
            state.flags.firstFormat = true;
            E.pushLog(state, C.hints.firstFormat, 'milestone');
            renderFeed();
          }
          renderAll(true);
        }
      };
      host.appendChild(el);
      rows.push({ el: el, kind: name, id: item.id, item: item, countEl: el.querySelector('.count'), costEl: el.querySelector('.cost') });
    });
  }

  function updateShop() {
    rows.forEach(function (row) {
      var chk = E.canBuy(state, row.kind, row.id);
      var lv = state[row.kind][row.id] || 0;
      row.countEl.textContent = lv > 0 ? '\u00d7' + lv : '';
      row.costEl.innerHTML = chk.item.max && lv >= chk.item.max
        ? 'maxed<small>' + billFor(row.kind) + '</small>'
        : fmtCost(chk.cost) + '<small>' + billFor(row.kind) + '</small>';
      row.el.classList.toggle('afford', !!chk.ok);
      row.el.classList.toggle('maxed', !!(row.item.max && lv >= row.item.max));
      row.el.disabled = !chk.ok;
    });
    if (tab === 'bridges') updateBridgeCards();
  }

  /* ------------------------------------------------------------ bridges */

  function bridgeCard(b) {
    var built = state.bridges[b.id];
    var trophy = state.trophies[b.id];
    var el = document.createElement('div');
    el.className = 'bridge-card' + (built ? ' done' : '');
    var cost = E.bridgeBudget(b, b.forecast);
    el.innerHTML =
      '<div class="title"><div class="name">' + (b.name) + '</div>' +
      (built
        ? '<div class="grade ' + built.grade + '">' + built.grade + '</div>'
        : '<div class="cost" data-cost>' + fmtCost(cost) + '</div>') +
      '</div>' +
      '<div class="span">' + b.span + ' \u00b7 traffic forecast +' + Math.round((b.forecast - 1) * 100) + '%</div>' +
      '<div class="survey">' + b.survey + '</div>' +
      '<div class="foot">' +
      '<div class="span">' + (built ? 'built this season \u00b7 efficiency ' + pct(built.eff) : 'wants: ' + wants(b)) + '</div>' +
      (built
        ? '<div class="span">' + (trophy ? 'best ever: ' + trophy.grade : '') + '</div>'
        : '<button data-test>Load test</button>') +
      '</div>';
    if (!built) {
      el.querySelector('[data-test]').onclick = function () {
        openBridgeTest(b);
      };
    } else {
      el.querySelector('.survey').textContent = b.reviews[built.grade] || b.reviews.C;
    }
    return el;
  }

  function buildBinder(host) {
    var ids = Object.keys(state.archive);
    if (!ids.length) {
      var empty = document.createElement('div');
      empty.className = 'item';
      empty.innerHTML =
        '<div class="name">Nothing in the binder yet</div>' +
        '<div class="blurb">Grade a bridge on camera and the review lives here forever. Seasons do not empty it.</div>';
      host.appendChild(empty);
      return;
    }
    C.bridges.forEach(function (b) {
      var entry = state.archive[b.id];
      if (!entry) return;
      var el = document.createElement('div');
      el.className = 'bridge-card done';
      el.innerHTML =
        '<div class="title"><div class="name">' + b.name + '</div>' +
        '<div class="grade ' + entry.grade + '">' + entry.grade + '</div></div>' +
        '<div class="span">' + b.span + ' \u00b7 season ' + entry.season + ' \u00b7 capacity ' + pct(entry.eff) + '</div>' +
        '<div class="survey" style="font-style:italic">' + entry.review + '</div>';
      host.appendChild(el);
    });
  }

  function wants(b) {
    var w = b.weights;
    return 'steel ' + Math.round(w.steel * 100) + ' \u00b7 concrete ' + Math.round(w.concrete * 100) + ' \u00b7 cable ' + Math.round(w.cable * 100);
  }

  function updateBridgeCards() {
    var host = q('shop');
    var built = Object.keys(state.bridges).length;
    if (host.childElementCount !== C.bridges.length) return;
    C.bridges.forEach(function (b, i) {
      var el = host.children[i];
      var done = state.bridges[b.id];
      if (done && !el.classList.contains('done')) {
        buildShop('bridges', true);
        return;
      }
      var costEl = el.querySelector('[data-cost]');
      if (costEl) {
        var cost = E.bridgeBudget(b, b.forecast);
        costEl.textContent = fmtCost(cost);
        el.classList.toggle('afford', state.cash >= cost);
        var btn = el.querySelector('[data-test]');
        if (btn) btn.disabled = state.cash < E.bridgeBudget(b, 1) * 0.6;
      }
    });
    q('gallery-count').textContent = built + ' / ' + C.bridges.length;
  }

  function openBridgeTest(b) {
    allocState = { steel: 33, concrete: 34, cable: 33, budget: Math.min(2.5, b.forecast + 0.1), bridge: b };
    var maxAffordable = Math.min(2.5, state.cash / b.cost);
    openSheet(
      '<header><h3>' + b.name + '</h3></header>' +
        '<div class="body">' +
        '<p class="kicker">' + b.span + ' \u00b7 traffic forecast +' + Math.round((b.forecast - 1) * 100) + '%</p>' +
        '<p>' + b.survey + '</p>' +
        '<p class="kicker">Material split</p>' +
        '<div class="alloc">' +
        matRow('steel', 'Steel') +
        matRow('concrete', 'Concrete') +
        matRow('cable', 'Cable') +
        '</div>' +
        '<button id="sheet-survey" style="margin-top:8px;font-size:10.5px;padding:5px 8px">Match the survey exactly</button>' +
        '<p class="kicker" style="margin-top:14px">Budget: <b id="budget-val"></b> of the brief</p>' +
        '<input type="range" id="budget" min="60" max="250" step="5" aria-label="Budget, per cent of the brief" style="width:100%;accent-color:#ffb703" />' +
        '<div class="readout">' +
        '<div>capacity <b id="eff"></b></div>' +
        '<div>grade <b id="grade"></b></div>' +
        '<div>spend <b id="spend"></b></div>' +
        '<div>permanent bonus <b id="bonus"></b></div>' +
        '</div>' +
        '<div class="meter" style="margin-top:8px"><i id="meter"></i><span class="mark" style="left:' + (100 / 2.5) + '%"></span></div>' +
        '<div class="readout" style="margin-top:4px"><div style="grid-column:1/-1;color:#7fa3bf">left: nothing holding it up \u00b7 line: it just passes \u00b7 right: showing off</div></div>' +
        '<p style="color:#7fa3bf;margin-top:12px">Everything in the bank: <b>' + fmt(state.cash) + '</b>. A bridge is not one material: starve a material and the capacity falls off a cliff, because the three multiply.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-cancel">Walk away</button><button id="sheet-run">Run the load test</button></div>'
    );

    ['steel', 'concrete', 'cable'].forEach(function (k) {
      q('alloc-' + k).addEventListener('input', function (ev) {
        setAlloc(k, parseInt(ev.target.value, 10));
      });
    });
    q('budget').value = Math.round(allocState.budget * 100);
    q('budget').addEventListener('input', function (ev) {
      allocState.budget = parseInt(ev.target.value, 10) / 100;
      updateTest();
    });
    q('sheet-survey').onclick = function () {
      // convenient, not clever: the site wanted this mix all along
      var w = b.weights;
      var sum = w.steel + w.concrete + w.cable;
      allocState.steel = (w.steel / sum) * 100;
      allocState.concrete = (w.concrete / sum) * 100;
      allocState.cable = 100 - allocState.steel - allocState.concrete;
      syncMatInputs();
      updateTest();
    };
    q('sheet-cancel').onclick = closeSheet;
    q('sheet-run').onclick = function () {
      var res = E.loadTest(state, b.id, allocState, allocState.budget);
      if (!res.ok) {
        E.pushLog(state, 'The load test was refused: ' + res.why, 'info');
        renderFeed();
        return;
      }
      closeSheet();
      renderAll(true);
      showReviewSheet(res);
    };
    // nudge the budget into "affordable" territory if the purse is small
    if (maxAffordable < allocState.budget) allocState.budget = Math.max(0.6, maxAffordable);
    q('budget').value = Math.round(allocState.budget * 100);
    syncMatInputs();
    updateTest();
  }

  function matRow(key, label) {
    return (
      '<div class="mat"><span>' + label + '</span>' +
      '<input id="alloc-' + key + '" type="range" min="0" max="100" step="1" aria-label="' + label + ' share of the budget, per cent" />' +
      '<span class="val" id="val-' + key + '"></span></div>'
    );
  }

  function syncMatInputs() {
    ['steel', 'concrete', 'cable'].forEach(function (k) {
      q('alloc-' + k).value = Math.round(allocState[k]);
      q('val-' + k).textContent = Math.round(allocState[k]) + '%';
    });
  }

  function setAlloc(changed, value) {
    var keys = ['steel', 'concrete', 'cable'];
    value = Math.max(0, Math.min(100, value));
    var others = keys.filter(function (k) {
      return k !== changed;
    });
    var rest = 100 - value;
    var otherSum = allocState[others[0]] + allocState[others[1]];
    allocState[changed] = value;
    if (otherSum <= 0.0001) {
      allocState[others[0]] = rest / 2;
      allocState[others[1]] = rest / 2;
    } else {
      allocState[others[0]] = (allocState[others[0]] / otherSum) * rest;
      allocState[others[1]] = (allocState[others[1]] / otherSum) * rest;
    }
    syncMatInputs();
    updateTest();
  }

  function updateTest() {
    var b = allocState.bridge;
    var eff = E.efficiency(b, allocState, allocState.budget);
    var grade = E.gradeFor(eff);
    var spend = E.bridgeBudget(b, allocState.budget);
    q('budget-val').textContent = Math.round(allocState.budget * 100) + '%';
    q('eff').textContent = pct(eff);
    q('grade').textContent = grade.id;
    q('grade').style.color = grade.id === 'F' ? '#ff6b6b' : grade.id === 'D' ? '#ffb703' : '#6ee7a8';
    q('spend').textContent = fmt(spend);
    q('bonus').textContent = '+' + Math.round(grade.bonus * 100) + '%';
    var meter = q('meter');
    meter.style.width = Math.min(100, (eff / 2.5) * 100) + '%';
    meter.className = grade.id === 'F' ? 'bad' : grade.id === 'D' ? 'warn' : '';
    var run = q('sheet-run');
    var afford = state.cash >= spend;
    run.disabled = !afford;
    run.textContent = afford ? 'Run the load test' : 'Not enough cash (' + fmt(spend - state.cash) + ' short)';
  }

  function showSeasonReport(report, gain) {
    var counts = {};
    report.grades.forEach(function (g) {
      counts[g.grade] = (counts[g.grade] || 0) + 1;
    });
    var tally = Object.keys(counts)
      .sort()
      .map(function (g) {
        return g + ' \u00d7' + counts[g];
      })
      .join(' \u00b7 ');
    openSheet(
      '<header><h3>Season ' + report.season + ', wrapped</h3></header>' +
        '<div class="body">' +
        '<p style="font-size:14px;color:#e5f3ff">' + pick(C.prestige.lines) + '</p>' +
        '<div class="grid2">' +
        '<div>bridges reviewed<b>' + report.grades.length + ' / ' + C.bridges.length + '</b></div>' +
        '<div>grades<b>' + (tally || 'none') + '</b></div>' +
        '<div>views<b>' + fmt(report.views) + '</b></div>' +
        '<div>subscribers<b>' + fmt(report.subs) + '</b></div>' +
        '<div>cash through the channel<b>' + fmt(report.cash) + '</b></div>' +
        '<div>licences gained<b>+' + gain + '</b></div>' +
        '</div>' +
        '<p class="kicker">The bridges, as they went out</p>' +
        (report.grades.length
          ? report.grades
              .map(function (g) {
                return '<div class="row ' + (g.grade === 'F' ? '' : 'bridge') + '" style="border-bottom:1px dotted rgba(126,196,255,.15);padding:4px 0;font-size:11px">' +
                  '<b>' + g.grade + '</b> \u00b7 ' + g.name + '</div>';
              })
              .join('')
          : '<p style="color:#7fa3bf">None. A season of formats and admin.</p>') +
        '<p style="color:#7fa3bf;margin-top:12px">Season ' + (report.season + 1) + ' starts with +' + gain + ' licences in the drawer, which is +' +
        Math.round(gain * C.prestige.bonusPerLicence * 100) + '% on everything you do.</p>' +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Back to work</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  function splitText(id) {
    var a = state.bridges[id] && state.bridges[id].alloc;
    if (!a) return '-';
    return Math.round(a.steel) + ' / ' + Math.round(a.concrete) + ' / ' + Math.round(a.cable);
  }

  function showReviewSheet(res) {
    var b = res.bridge;
    var g = res.grade;
    openSheet(
      '<header><h3>' + b.name + ' \u00b7 ' + g.id + '</h3></header>' +
        '<div class="body">' +
        '<div style="display:flex;gap:18px;align-items:center;margin-bottom:12px">' +
        '<div class="stamp ' + g.id + '">' + g.id + '</div>' +
        '<div><div class="kicker">' + b.span + '</div><div style="color:#cfe6fb">' + g.note + '</div></div>' +
        '</div>' +
        '<div class="grid2">' +
        '<div>capacity<b>' + pct(res.eff) + '</b></div>' +
        '<div>spent<b>' + fmt(res.spend) + '</b></div>' +
        '<div>permanent bonus<b>+' + Math.round(g.bonus * 100) + '%</b></div>' +
        '<div>split<b>' + splitText(b.id) + '</b></div>' +
        '</div>' +
        '<p class="kicker">Bridge review</p>' +
        '<p class="review">' + res.review + '</p>' +
        (res.viral > 0
          ? '<p style="color:#ffb703">The collapse video did ' + fmt(res.viral) + ' views. The comments are delighted. You are not.</p>'
          : '') +
        '</div>' +
        '<div class="footer"><button id="sheet-ok">Publish the review</button></div>'
    );
    q('sheet-ok').onclick = closeSheet;
  }

  /* ------------------------------------------------------------- gallery */

  function renderGallery() {
    var built = Object.keys(state.bridges).length;
    if (built === galleryBuilt) return;
    galleryBuilt = built;
    q('gallery').innerHTML = bridgeSVG(built);
    q('gallery-count').textContent = built + ' / ' + C.bridges.length;
  }

  function bridgeSVG(built) {
    var piers = Math.min(6, built);
    var truss = built >= 2;
    var towers = built >= 4;
    var arch = built >= 6;
    var cables = built >= 8;
    var s = '<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg">';
    s += '<defs><pattern id="hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">' +
      '<line x1="0" y1="0" x2="0" y2="8" stroke="rgba(126,196,255,.25)" stroke-width="1"/></pattern></defs>';
    // ground and water
    s += '<path d="M0 158h420" stroke="rgba(126,196,255,.5)" stroke-width="1.2"/>';
    s += '<rect x="40" y="158" width="340" height="26" fill="url(#hatch)" opacity=".5"/>';
    for (var w = 0; w < 9; w++) {
      var x = 46 + w * 38;
      s += '<path d="M' + x + ' 170q8-5 16 0" stroke="rgba(126,196,255,.35)" fill="none" stroke-width="1"/>';
    }
    // abutments
    s += '<path d="M16 158V120h34v38M370 158V120h34v38" stroke="#dbeeff" fill="none" stroke-width="1.4"/>';
    // deck
    s += '<path d="M16 120h388" stroke="#dbeeff" stroke-width="2.4"/>';
    s += '<path d="M16 126h388" stroke="rgba(219,238,255,.45)" stroke-width="1"/>';
    // piers
    for (var p = 0; p < piers; p++) {
      var px = 60 + p * 50;
      s += '<path d="M' + px + ' 126v32M' + (px - 5) + ' 158h10" stroke="rgba(219,238,255,.8)" stroke-width="1.6"/>';
    }
    if (truss) {
      s += '<path d="M40 120L70 96L100 120L130 96L160 120L190 96L220 120L250 96L280 120L310 96L340 120L370 96L400 120" fill="none" stroke="#ffb703" stroke-width="1.3" opacity=".85"/>';
      s += '<path d="M40 120h360" stroke="rgba(255,183,3,.4)" stroke-width="1"/>';
    }
    if (towers) {
      s += '<path d="M120 120V44M300 120V44" stroke="#dbeeff" stroke-width="2"/>';
      s += '<path d="M120 44h180" stroke="rgba(219,238,255,.4)" stroke-width="1"/>';
      s += '<path d="M120 58L20 120M120 58L160 120M120 58L200 120M300 58L180 120M300 58L260 120M300 58L400 120" stroke="rgba(219,238,255,.55)" stroke-width=".9"/>';
    }
    if (arch) {
      s += '<path d="M60 126q150-70 300 0" fill="none" stroke="rgba(110,231,168,.75)" stroke-width="1.6"/>';
    }
    if (cables) {
      s += '<path d="M20 100q190-40 380 0" fill="none" stroke="rgba(246,214,74,.8)" stroke-width="1.2"/>';
      s += '<path d="M70 111v-9M130 103v-9M190 98v-9M250 98v-9M310 103v-9M370 111v-9" stroke="rgba(246,214,74,.7)" stroke-width="1"/>';
    }
    // a lorry, somewhere, always
    if (built >= 1) {
      s += '<path d="M232 118h20v-9h-20zM252 118h8v-7h-8z" fill="rgba(219,238,255,.5)" stroke="rgba(219,238,255,.8)" stroke-width=".8"/>' +
        '<circle cx="238" cy="118" r="1.8" fill="#0a2438" stroke="#dbeeff" stroke-width=".8"/>' +
        '<circle cx="256" cy="118" r="1.8" fill="#0a2438" stroke="#dbeeff" stroke-width=".8"/>';
    }
    // Paddy, supervising from the abutment
    s += '<g stroke="#f6d64a" fill="none" stroke-width="1.3" stroke-linecap="round">' +
      '<path d="M32 150c4 0 7-2 7-5s-2-4-6-4h-3l-2-4h-3l1 4h-3z"/>' +
      '<path d="M29 150v4m9-4v4"/>' +
      '<path d="M25 137q-2 3 1 3"/>' +
      '</g>';
    if (built === 0) {
      s += '<text x="210" y="188" text-anchor="middle" fill="rgba(126,196,255,.6)" font-size="9" font-family="monospace" letter-spacing="2">NOTHING BUILT YET</text>';
    }
    s += '</svg>';
    return s;
  }

  function renderTrophies() {
    var host = q('trophies');
    var keys = Object.keys(state.trophies);
    if (!keys.length) {
      host.innerHTML = '<span class="trophy">no bridges reviewed yet</span>';
      return;
    }
    host.innerHTML = keys
      .map(function (id) {
        var t = state.trophies[id];
        var b = E.findItem(C, 'bridges', id);
        return '<span class="trophy ' + t.grade + '">' + (b ? b.name : id) + ' <b>' + t.grade + '</b></span>';
      })
      .join('');
  }

  /* ---------------------------------------------------------------- feed */

  var PITCH_LABEL = {
    views: '+30s of views',
    subs: '+40s of subscribers',
    cash: '+40s of sponsorship',
  };

  function renderPitches() {
    var host = q('pitches');
    if (!host) return;
    var offers = E.pitches(state);
    var key = offers.length ? offers.join(',') : 'cooling:' + Math.ceil(state.pitchCooldown);
    if (key === pitchKey) return;
    pitchKey = key;
    if (!offers.length) {
      host.innerHTML =
        '<div class="item"><div class="blurb">Nothing pitched yet. The next batch of ideas arrives in ' +
        Math.ceil(state.pitchCooldown) + ' seconds, and Paddy is not helping.</div></div>';
      q('pitch-hint').textContent = 'thinking';
      return;
    }
    q('pitch-hint').textContent = 'pick one';
    host.innerHTML = '';
    offers.forEach(function (id) {
      var idea = E.findItem(C, 'pitches', id);
      if (!idea) return;
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'item pitch afford';
      el.innerHTML =
        '<div class="name">' + idea.name + '</div>' +
        '<div class="cost">' + (PITCH_LABEL[idea.kind] || '') + '</div>' +
        '<div class="blurb">' + idea.blurb + '</div>';
      el.onclick = function () {
        var res = E.film(state, id);
        if (!res.ok) return;
        E.pushLog(state, 'You filmed: ' + res.idea.name + '.', 'milestone');
        toast(res.idea.name + ' \u2014 published');
        renderAll(true);
      };
      host.appendChild(el);
    });
  }

  function renderFeed() {
    var host = q('feed');
    var out = [];
    for (var i = state.log.length - 1; i >= 0 && out.length < 16; i--) {
      var row = state.log[i];
      out.push('<div class="row ' + row.kind + '">' + row.text + '</div>');
    }
    host.innerHTML = out.join('') || '<div class="row">Nothing has happened yet. That is about to change.</div>';
    host.scrollTop = 0;
  }

  function renderBoard() {
    var host = q('board');
    var out = [];
    C.milestones.forEach(function (m) {
      var done = !!state.milestones[m.subs];
      out.push(
        '<div class="row ' + (done ? 'milestone' : '') + '" style="opacity:' + (done ? 1 : 0.45) + '">' +
          '<b>' + fmt(m.subs) + ' subs</b> \u00b7 ' + m.name +
          (done ? '<br><span>' + m.text + '</span>' : '') +
          '</div>'
      );
    });
    var built = Object.keys(state.bridges).length;
    out.push('<div class="row bridge"><b>' + built + ' / ' + C.bridges.length + '</b> bridges reviewed this season</div>');
    host.innerHTML = out.join('');
  }

  function drainPending() {
    if (!state.pending.length) return;
    state.pending.splice(0, state.pending.length).forEach(function (p) {
      toast(p.name + ' \u2014 ' + p.text);
      renderBoard();
      renderFeed();
    });
  }

  function toast(text) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    q('toasts').appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 7000);
  }

  /* --------------------------------------------------------------- wire */

  function wire() {
    q('record').onclick = function () {
      E.record(state);
      var v = q('views');
      v.style.color = '#fff6cf';
      v.style.transform = 'scale(1.02)';
      setTimeout(function () {
        v.style.color = '';
        v.style.transform = '';
      }, 80);
    };

    q('pat').onclick = function () {
      var res = E.patPaddy(state);
      if (res.ok) {
        paddyLine = res.line;
        renderFeed();
      }
    };

    q('help').onclick = showHelpSheet;
    q('stats').onclick = showStatsSheet;

    q('ball').onclick = function () {
      var res = E.throwBall(state);
      if (res.ok) {
        paddyLine = res.line;
        renderFeed();
      }
    };

    q('tabs').querySelectorAll('button').forEach(function (btn) {
      btn.onclick = function () {
        tab = btn.dataset.tab;
        q('tabs')
          .querySelectorAll('button')
          .forEach(function (b) {
            b.classList.toggle('on', b === btn);
          });
        if (tab === 'reviews') markReviewsSeen();
        buildShop(tab);
      };
    });

    q('prestige').onclick = function () {
      if (!E.canPrestige(state)) return;
      var gain = E.prestigeGain(state);
      openSheet(
        '<header><h3>Start a new season</h3></header>' +
          '<div class="body">' +
          '<p>' + C.prestige.blurb + '</p>' +
          '<div class="grid2">' +
          '<div>licences now<b>' + state.licences + '</b></div>' +
          '<div>licences gained<b>+' + gain + '</b></div>' +
          '<div>bonus per licence<b>+' + Math.round(C.prestige.bonusPerLicence * 100) + '%</b></div>' +
          '<div>season<b>' + (state.season + 1) + '</b></div>' +
          '</div>' +
          '<p style="color:#7fa3bf">Views, subscribers, cash, formats, kit, sponsors and every bridge this season are gone. Subscriber milestones and trophies stay on the shelf.</p>' +
          '</div>' +
          '<div class="footer"><button id="sheet-cancel">Not yet</button><button id="sheet-do">Start season ' + (state.season + 1) + '</button></div>'
      );
      q('sheet-cancel').onclick = closeSheet;
      q('sheet-do').onclick = function () {
        // the report card is written before the reset, because after it the
        // only thing left in the world is a phone and a tripod again
        var report = {
          season: state.season,
          grades: C.bridges
            .filter(function (b) {
              return state.bridges[b.id];
            })
            .map(function (b) {
              return { name: b.name, grade: state.bridges[b.id].grade };
            }),
          views: state.totals.views,
          subs: state.totals.subs,
          cash: state.totals.cash,
          peak: E.derive(state).viewsPerSec,
        };
        var res = E.prestige(state);
        persist();
        galleryBuilt = -1;
        renderAll(true);
        showSeasonReport(report, res.gain);
      };
    };

    q('modal').addEventListener('click', function (ev) {
      if (ev.target === q('modal')) closeSheet();
    });

    document.addEventListener('keydown', function (ev) {
      var onButton = ev.target && ev.target.tagName === 'BUTTON';
      var sheetOpen = q('modal').classList.contains('on');
      if (ev.code === 'Space') {
        if (onButton) return; // the button will handle its own space bar
        ev.preventDefault();
        if (sheetOpen) return; // a sheet is a conversation, not a click target
        // a fast typist is still one person: throttle to something human
        if (!wire._space || Date.now() - wire._space > 90) {
          wire._space = Date.now();
          E.record(state);
        }
      }
      if (ev.key === 'b' || ev.key === 'B') {
        var res = E.throwBall(state);
        if (res.ok) paddyLine = res.line;
      }
      if (ev.key === 'p' || ev.key === 'P') {
        var pat = E.patPaddy(state);
        if (pat.ok) paddyLine = pat.line;
      }
      if (ev.key === 'h' || ev.key === 'H') {
        if (sheetOpen) closeSheet();
        else showHelpSheet();
      }
      if (ev.key === 'Escape') closeSheet();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        persist();
      } else {
        var away = Math.max(0, (Date.now() - (state.lastSave || Date.now())) / 1000);
        lastTs = 0;
        if (away > 120) {
          var gains = E.offline(state, away);
          if (gains.views + gains.cash > 0) showAwaySheet(away, gains);
          renderAll(true);
        }
      }
    });

    window.addEventListener('beforeunload', persist);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();

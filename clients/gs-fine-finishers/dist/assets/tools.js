/* GS trade tools: production board, ballpark estimator, quote-form prefill.
   ALL NUMBERS BELOW ARE SAMPLES FOR THE PROTOTYPE. Andy replaces them.
   Live version: GS_BOARD is read from a Google Sheet Andy updates on Mondays (one row per week:
   capacity and booked), and GS_RATES comes from his price sheet. Nothing here calls a paid service. */
window.GS_BOARD = {
  updated: 'Mon, Nov 30, 2026',
  installWeek: '2027-02-15',          // [DATE TBD] new machine
  leadWeeks: { production: 4, custom: 6 }, // [SAMPLE] weeks from approved drawings
  // Each week: Monday date, kitchen capacity, kitchens booked. Before the install the shop
  // finishes one kitchen every two weeks (0.5 a week); after it, two a day (10 a week).
  weeks: [
    ['2026-12-07', .5, .5], ['2026-12-14', .5, .5], ['2026-12-21', 0, 0, 'Holiday'], ['2026-12-28', 0, 0, 'Holiday'],
    ['2027-01-04', .5, .5], ['2027-01-11', .5, .5], ['2027-01-18', .5, .5], ['2027-01-25', .5, .5],
    ['2027-02-01', .5, .5], ['2027-02-08', .5, .5], ['2027-02-15', 0, 0, 'Install'], ['2027-02-22', 5, 5],
    ['2027-03-01', 10, 10], ['2027-03-08', 10, 9], ['2027-03-15', 10, 7], ['2027-03-22', 10, 6],
    ['2027-03-29', 10, 4], ['2027-04-05', 10, 3], ['2027-04-12', 10, 2], ['2027-04-19', 10, 1],
    ['2027-04-26', 10, 0], ['2027-05-03', 10, 0], ['2027-05-10', 10, 0], ['2027-05-17', 10, 0]
  ]
};
window.GS_RATES = {   // [SAMPLE RATES] for the prototype only
  perFoot: { production: 300, custom: 475 },
  type: { kitchen: 1, vanity: .8, builtin: 1.1, laundry: .9 }, // vanity: base cabinets only, priced per foot of width
  tall: { production: 1100, custom: 1600 },
  island: { none: 0, small: { production: 3500, custom: 5000 }, large: { production: 5500, custom: 8000 } },
  finish: { painted: 1, stained: 1.08, clear: 1.05, twotone: 1.12 },
  extras: { rollouts: .06, glass: .04, assembled: .08 }, panels: 900,
  delivery: { pickup: 0, trivalley: 250, eastbay: 400, southbay: 600, farther: null },
  spread: [.88, 1.15]
};

(function () {
  var B = window.GS_BOARD, R = window.GS_RATES;
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function d(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function fmt(s, long) { var x = d(s); return MON[x.getMonth()] + ' ' + x.getDate() + (long ? ', ' + x.getFullYear() : ''); }
  function open(w) { return Math.max(0, w[1] - w[2]); }
  function firstOpen(from) {
    for (var i = 0; i < B.weeks.length; i++) { var w = B.weeks[i]; if (d(w[0]) >= from && open(w) >= 1) return w; }
    return null;
  }
  function slotsText(w) {
    if (w[3]) return w[3] === 'Install' ? 'New machine install' : 'Shop closed';
    var o = open(w);
    if (w[1] < 1) return o > 0 ? 'Half a kitchen open' : 'Full';
    return o === 0 ? 'Full' : o + ' of ' + w[1] + ' open';
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ---------- Production board ---------- */
  document.querySelectorAll('[data-board]').forEach(function (el) {
    var mini = el.getAttribute('data-board') === 'mini';
    var max = 10, nextW = firstOpen(new Date());
    var cols = B.weeks.map(function (w) {
      var cap = w[1], bk = w[2], h = cap / max * 100, f = cap ? bk / cap * 100 : 0;
      var cls = w[3] ? (w[3] === 'Install' ? 'wk install' : 'wk closed') : (open(w) >= 1 ? 'wk has-open' : 'wk');
      return '<button type="button" class="' + cls + '" data-w="' + w[0] + '" aria-label="Week of ' + fmt(w[0], 1) + ': ' + slotsText(w) + '">' +
        '<span class="cap" style="height:' + Math.max(h, w[3] ? 100 : 2.5) + '%"><span class="bk" style="height:' + f + '%"></span></span>' +
        '<span class="wl">' + (mini ? '' : fmt(w[0])) + '</span></button>';
    }).join('');
    var spring = B.weeks.filter(function (w) { return w[0] >= '2027-03-01' && w[0] < '2027-06-01'; });
    var held = spring.reduce(function (a, w) { return a + w[2]; }, 0), tot = spring.reduce(function (a, w) { return a + w[1]; }, 0);
    el.innerHTML =
      (mini ? '' : '<div class="board-stats">' +
        '<div><span class="k">NEXT OPEN SHIP WEEK</span><b>' + (nextW ? 'Week of ' + fmt(nextW[0]) : 'Call us') + '</b><span>' + (nextW ? slotsText(nextW) : '') + '</span></div>' +
        '<div><span class="k">SPRING 2027 SLOTS HELD</span><b>' + held + ' of ' + tot + '</b><span>March through May kitchens</span></div>' +
        '<div><span class="k">LEAD TIME</span><b>' + B.leadWeeks.production + ' / ' + B.leadWeeks.custom + ' wks</b><span>Production / custom, from approved drawings</span></div>' +
        '<div><span class="k">UPDATED</span><b>' + B.updated.replace(/^\w+, /, '') + '</b><span>By Andy, every Monday</span></div></div>') +
      '<div class="board-chart" role="group" aria-label="Kitchen slots by week"><span class="board-y">10 kitchens a week</span><div class="board-cols">' + cols + '</div>' +
      '<div class="board-note"><span>The jump is the new machine: one kitchen every two weeks becomes two kitchens a day.</span></div></div>' +
      '<div class="board-key"><span><i class="kb"></i>Booked</span><span><i class="ko"></i>Open</span><span><i class="ki"></i>Install or closed</span></div>' +
      (mini ? '' : '<div class="board-pick" aria-live="polite"><p>Pick a week to see what is open.</p></div>');
    var pick = el.querySelector('.board-pick');
    el.querySelectorAll('.wk').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!pick) { location.href = 'production-board.html#board'; return; }
        el.querySelectorAll('.wk.sel').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel');
        var w = B.weeks.filter(function (x) { return x[0] === b.getAttribute('data-w'); })[0];
        pick.innerHTML = '<p><b>Week of ' + fmt(w[0], 1) + '</b> ' + slotsText(w) + '</p>' +
          (open(w) >= 1 ? '<a class="btn" href="trade-partner.html?week=' + w[0] + '#kit-form">Hold this week</a>' :
            (w[3] ? '' : '<a class="tlink" href="trade-partner.html?week=' + w[0] + '#kit-form">Join the waitlist for this week</a>'));
      });
    });
    var rows = el.parentNode.querySelector('[data-board-rows]');
    if (rows) rows.innerHTML = B.weeks.filter(function (w) { return !w[3]; }).map(function (w) {
      var o = open(w);
      return '<tr><td>Week of ' + fmt(w[0], 1) + '</td><td><span class="st ' + (o >= 1 ? 'st-open' : 'st-full') + '">' + slotsText(w) + '</span></td><td>' +
        (o >= 1 ? '<a class="tlink" href="trade-partner.html?week=' + w[0] + '#kit-form">Hold</a>' : '') + '</td></tr>';
    }).join('');
  });

  /* ---------- Ballpark estimator ---------- */
  var est = document.querySelector('form.estimator');
  if (est) {
    var out = document.querySelector('.est-result'), bar = document.querySelector('.est-bar');
    var money = function (n) { return '$' + (Math.round(n / 100) * 100).toLocaleString('en-US'); };
    var val = function (n) { var x = est.querySelector('[name="' + n + '"]:checked'); return x ? x.value : est.elements[n].value; };
    var LABEL = { kitchen: 'Kitchen', vanity: 'Vanity', builtin: 'Built-in or pantry', laundry: 'Laundry or mudroom',
      painted: 'painted', stained: 'stained', clear: 'clear-coated natural wood', twotone: 'two-tone',
      production: 'Production line', custom: 'Custom line', none: 'no island', small: 'island up to 8 ft', large: 'island over 8 ft',
      pickup: 'pickup at the shop', trivalley: 'delivery to the Tri-Valley', eastbay: 'delivery to the East Bay', southbay: 'delivery to the South Bay, Peninsula or SF', farther: 'delivery farther out' };
    /* Questions change with the project: a vanity is base cabinets only, so it asks for width,
       calls tall cabinets linen towers and skips the island, uppers and appliance panels. */
    var TYPEQ = {
      kitchen: { feet: 'Linear feet of base and upper cabinets', hint: 'Not sure? A small kitchen runs about 20 ft, an average one 30, a large one 45 or more.', min: 8, max: 70, def: 30, tall: 'Tall cabinets: pantry, oven or fridge surround', tallDef: 2, island: 1, panels: 1, glass: 1 },
      vanity: { feet: 'Vanity width', hint: 'A single vanity is about 3 ft wide, a double about 5 to 6 ft. Add the widths if there are several.', min: 2, max: 16, def: 6, tall: 'Linen towers', tallDef: 0, island: 0, panels: 0, glass: 0 },
      builtin: { feet: 'Linear feet of cabinets', hint: 'Measure along the wall. A pantry wall is often 6 to 10 ft, a media wall 10 to 16.', min: 2, max: 40, def: 10, tall: 'Full-height sections', tallDef: 2, island: 0, panels: 0, glass: 1 },
      laundry: { feet: 'Linear feet of base and upper cabinets', hint: 'A laundry wall is often 6 to 10 ft, a mudroom bench wall 8 to 12.', min: 2, max: 30, def: 8, tall: 'Tall cabinets: broom or storage', tallDef: 1, island: 0, panels: 0, glass: 0 }
    };
    var lastType = null;
    function setType(t) {
      var c = TYPEQ[t], f = est.elements.feet;
      est.querySelector('.feet-l').textContent = c.feet;
      est.querySelector('.feet-hint').textContent = c.hint;
      est.querySelector('.tall-l').textContent = c.tall;
      f.min = c.min; f.max = c.max; f.value = c.def; est.elements.tall.value = c.tallDef;
      est.querySelector('.q-island').hidden = !c.island;
      if (!c.island) est.querySelector('[name=island][value=none]').checked = true;
      else if (lastType) est.querySelector('[name=island][value=small]').checked = true;
      [['panels', c.panels], ['glass', c.glass]].forEach(function (x) {
        est.querySelector('.q-' + x[0]).hidden = !x[1]; if (!x[1]) est.elements[x[0]].checked = false;
      });
      var n = 0;
      est.querySelectorAll('.est-q').forEach(function (q) { if (!q.hidden) { n++; var sp = q.querySelector('legend > span, .legend > span'); if (sp) sp.textContent = (n < 10 ? '0' : '') + n; } });
      lastType = t;
    }
    function calc() {
      if (val('type') !== lastType) setType(val('type'));
      var line = val('line'), type = val('type'), ft = +est.elements.feet.value, tall = +est.elements.tall.value,
        isl = val('island'), fin = val('finish'), del = val('delivery');
      est.querySelector('.feet-out').textContent = ft + ' ft';
      est.querySelector('.tall-out').textContent = tall;
      var lines = [], base = ft * R.perFoot[line] * R.type[type];
      lines.push([(type === 'vanity' ? ft + ' ft of vanity, ' : ft + ' ft of cabinets, ') + LABEL[line].toLowerCase(), base]);
      if (tall) lines.push([tall + ' ' + (type === 'vanity' ? 'linen tower' : 'tall cabinet') + (tall > 1 ? 's' : ''), tall * R.tall[line]]);
      if (isl !== 'none') lines.push([LABEL[isl].replace(/^./, function (c) { return c.toUpperCase(); }), R.island[isl][line]]);
      var sub = lines.reduce(function (a, l) { return a + l[1]; }, 0);
      var fm = R.finish[fin]; if (fm !== 1) lines.push(['Finish: ' + LABEL[fin], sub * (fm - 1)]);
      sub = sub * fm;
      ['rollouts', 'glass', 'assembled'].forEach(function (k) {
        if (est.elements[k].checked) { var add = sub * R.extras[k]; lines.push([{ rollouts: 'Roll-out shelves', glass: 'Glass-front doors', assembled: 'Assembled boxes' }[k], add]); }
      });
      var total = lines.reduce(function (a, l) { return a + l[1]; }, 0);
      if (est.elements.panels.checked) { lines.push(['Appliance panels', R.panels]); total += R.panels; }
      var dv = R.delivery[del];
      if (dv) { lines.push(['Delivery', dv]); total += dv; }
      var lo = total * R.spread[0], hi = total * R.spread[1];
      var lead = B.leadWeeks[line] + (ft > 40 ? 1 : 0);
      var from = new Date(); from.setDate(from.getDate() + lead * 7);
      var w = firstOpen(from);
      var ship = w ? 'Week of ' + fmt(w[0], 1) : 'Call for a date';
      out.querySelector('.range').textContent = money(lo) + ' to ' + money(hi);
      out.querySelector('.ship').textContent = ship;
      out.querySelector('.ship-why').textContent = lead + ' weeks from approved drawings, then the first open week on the production board.';
      out.querySelector('.est-lines').innerHTML = lines.map(function (l) { return '<li><span>' + esc(l[0]) + '</span><span>' + money(l[1]) + '</span></li>'; }).join('') +
        (dv === null ? '<li><span>Delivery farther out</span><span>Quoted</span></li>' : '');
      var summary = 'Ballpark: ' + LABEL[type] + ', ' + ft + ' ft' + (type === 'vanity' ? ' wide' : '') + ', ' + tall + (type === 'vanity' ? ' linen towers' : ' tall') + (isl !== 'none' ? ', ' + LABEL[isl] : '') + ', ' + LABEL[line] + ', ' + LABEL[fin] + ', ' + LABEL[del] +
        '. Estimate ' + money(lo) + ' to ' + money(hi) + ', earliest ship ' + ship + '.';
      out.querySelector('.go').href = 'trade-partner.html?est=' + encodeURIComponent(summary) + (w ? '&week=' + w[0] : '') + '#kit-form';
      if (bar) { bar.querySelector('b').textContent = money(lo) + ' to ' + money(hi); bar.querySelector('span').textContent = ship; }
    }
    est.addEventListener('input', calc); est.addEventListener('change', calc);
    est.addEventListener('submit', function (e) { e.preventDefault(); });
    est.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = est.elements[b.getAttribute('data-for')], n = Math.min(+t.max, Math.max(+t.min, +t.value + +b.getAttribute('data-step')));
        t.value = n; calc();
      });
    });
    calc();
  }

  /* ---------- Quote form prefill from the board or the estimator ---------- */
  var job = document.getElementById('job');
  if (job && location.search) {
    var q = new URLSearchParams(location.search), bits = [];
    if (q.get('est')) bits.push(q.get('est'));
    if (q.get('week') && !q.get('est')) bits.push('I would like to hold the week of ' + fmt(q.get('week'), 1) + ' on the production board.');
    if (bits.length) {
      job.value = bits.join('\n');
      var note = document.createElement('p'); note.className = 'prefill-note';
      note.textContent = q.get('est') ? 'Your ballpark is filled in below. Add drawings for an exact quote.' : 'Your requested week is filled in below.';
      var form = job.closest('form'); form.insertBefore(note, form.firstChild);
    }
  }
})();

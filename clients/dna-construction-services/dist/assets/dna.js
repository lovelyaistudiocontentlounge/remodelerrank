/* DNA Construction Services prototype: small, dependency-free behavior.
   Reveal on scroll, the on-site meter, the process line, the booking calendar,
   the project form's fit check, the preview note and the Ask Dave helper. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* Reveal (also starts the meter and the process line) */
  var rv = document.querySelectorAll('.rv, .meter, .steps');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* Hero drawing: each line gets its own length so it pencils in */
  document.querySelectorAll('.plan .ln').forEach(function (p) {
    if (p.getTotalLength) p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1);
  });

  /* Booking calendar. SAMPLE numbers: Dave keeps 2 or 3 jobs going at once.
     Live version: Dave texts a month to update it, or it reads one line from a shared sheet. */
  var CAL = window.DNA_CAL || { perMonth: 3, months: [
    { m: 'Dec', y: '2026', booked: 3 }, { m: 'Jan', y: '2027', booked: 3 }, { m: 'Feb', y: '2027', booked: 3 },
    { m: 'Mar', y: '2027', booked: 1 }, { m: 'Apr', y: '2027', booked: 1 }, { m: 'May', y: '2027', booked: 0 } ] };
  document.querySelectorAll('[data-cal]').forEach(function (el) {
    var firstOpen = null;
    el.innerHTML = CAL.months.map(function (x) {
      var open = x.booked < CAL.perMonth; if (open && !firstOpen) firstOpen = x;
      var s = ''; for (var i = 0; i < CAL.perMonth; i++) s += '<i' + (i < x.booked ? ' class="f"' : '') + '></i>';
      return '<div class="mo' + (open ? ' open' : '') + '"><b>' + x.m + '</b><small>' + (open ? (CAL.perMonth - x.booked) + ' open' : 'Full') + '</small><div class="slots">' + s + '</div></div>';
    }).join('');
    var lbl = document.querySelectorAll('[data-next-open]');
    lbl.forEach(function (n) { n.textContent = firstOpen ? firstOpen.m + ' ' + firstOpen.y : 'later in 2027'; });
  });

  /* Start a project: fit check + prefill from ?type= */
  var form = document.querySelector('form.start');
  if (form) {
    var q = new URLSearchParams(location.search).get('type');
    if (q) { var r = form.querySelector('input[name="type"][value="' + q + '"]'); if (r) r.checked = true; }
    var fit = form.querySelector('.fit');
    var MIN = { kitchen: 2, bath: 1, addition: 3, other: 1 }; // index into budget options below which we flag
    function check() {
      var t = (form.querySelector('input[name="type"]:checked') || {}).value;
      var b = form.querySelector('input[name="budget"]:checked');
      var w = (form.querySelector('input[name="when"]:checked') || {}).value;
      if (!t || !b) { fit.className = 'fit'; return; }
      var bi = +b.getAttribute('data-i');
      if (bi < (MIN[t] || 0)) {
        fit.className = 'fit show warn';
        fit.innerHTML = '<b>Heads up:</b> most ' + ({ kitchen: 'kitchens', bath: 'bathrooms', addition: 'room additions', other: 'projects' })[t] + ' we build land above that range. Send it anyway and Dave will tell you honestly whether it is a fit, or who to call instead.';
      } else {
        fit.className = 'fit show';
        fit.innerHTML = '<b>Looks like a fit.</b> ' + (w === 'asap' ? 'We are booked about three months out, so the next start is around <b data-next-open></b>.' : 'Dave will call or text you within <span class="ask">[1 BUSINESS DAY]</span> to set up a walkthrough.');
        var n = fit.querySelector('[data-next-open]'); if (n) n.textContent = document.querySelector('[data-next-open]') ? document.querySelector('[data-next-open]').textContent : 'spring';
      }
    }
    form.addEventListener('change', check); check();
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (!form.reportValidity()) return;
      form.hidden = true; var d = document.querySelector('.done'); d.classList.add('show'); d.setAttribute('tabindex', '-1'); d.focus();
    });
  }

  /* Preview note: shows once, reopens from the corner, toggles section job labels */
  var dlg = document.querySelector('.preview-note'), openBtn = document.querySelector('[data-preview-open]');
  if (dlg && dlg.showModal) {
    var tog = dlg.querySelector('[data-jobs-toggle]');
    var jobs = function (on) { document.body.classList.toggle('show-jobs', on); tog.checked = on; store.set('dna-jobs', on ? '1' : '0'); };
    document.querySelectorAll('[data-job]').forEach(function (s) {
      var tag = document.createElement('div'); tag.className = 'job-tag';
      tag.innerHTML = (s.hasAttribute('data-optional') ? '<i>OPTIONAL</i>' : '') + '<b>JOB</b>' + s.getAttribute('data-job');
      if (getComputedStyle(s).position === 'static') s.style.position = 'relative';
      s.insertBefore(tag, s.firstChild);
    });
    tog.addEventListener('change', function () { jobs(tog.checked); });
    openBtn.addEventListener('click', function () { dlg.showModal(); });
    var ack = store.get('dna-seen') === '1';
    dlg.querySelector('[data-preview-close]').addEventListener('click', function () { ack = true; store.set('dna-seen', '1'); dlg.close(); });
    dlg.addEventListener('cancel', function (e) { if (!ack) e.preventDefault(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg && ack) dlg.close(); });
    jobs(store.get('dna-jobs') !== '0' || /[?&]jobs=1/.test(location.search));
    if (!ack || /[?&]note=1/.test(location.search)) dlg.showModal();
  }
})();

/* Ask Dave: matches a question to the site's own FAQs (assets/answers.js), so it never says
   anything the site does not say. Unmatched questions become an email to Dave.
   Prototype: nothing is sent. */
(function () {
  var orb = document.querySelector('.ask-orb'), panel = document.getElementById('ask-panel');
  if (!orb || !panel) return;
  var log = panel.querySelector('.ask-log'), form = panel.querySelector('.ask-form'), input = form.q;
  var A = window.DNA_ANSWERS || [];
  var STOP = 'a an and are as at be but by can do does for from how i if in is it me my of on or our so that the their them there they this to was we what when where which who will with you your us get have has any'.split(' ');
  var SYN = { much: 'cost', price: 'cost', pricing: 'cost', expensive: 'cost', budget: 'cost', estimate: 'cost', bid: 'cost', cheap: 'cost', cheapest: 'cost',
    long: 'take', weeks: 'take', months: 'take', start: 'booked', schedule: 'booked', soon: 'booked', available: 'booked',
    permit: 'permits', city: 'permits', inspection: 'permits', designer: 'design', plans: 'design', drawings: 'design', choose: 'selection', pick: 'selection', selections: 'selection',
    insured: 'insurance', comp: 'insurance', licensed: 'license', kitchens: 'kitchen', bathroom: 'bath', bathrooms: 'bath', baths: 'bath', addition: 'additions', adu: 'additions', there: 'site', onsite: 'site', who: 'site' };
  function toks(s) { return (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter(function (w) { return STOP.indexOf(w) < 0 && w.length > 1; }).map(function (w) { return SYN[w] || w.replace(/s$/, ''); }); }
  A.forEach(function (x) { x._q = toks(x.q); x._a = toks(x.a); });
  function best(q) {
    var t = toks(q), top = null, score = 0;
    A.forEach(function (x) { var s = 0; t.forEach(function (w) { if (x._q.indexOf(w) > -1) s += 3; else if (x._a.indexOf(w) > -1) s += 1; }); s /= Math.sqrt(x._q.length + 2); if (s > score) { score = s; top = x; } });
    return score >= 0.9 ? top : null;
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark(s) { return esc(s).replace(/\[([^\]]+)\]/g, '<span class="ask">[$1]</span>'); }
  function add(cls, html) { var d = document.createElement('div'); d.className = 'msg ' + cls; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  var SUGGEST = ['What does a kitchen remodel cost?', 'How far out are you booked?', 'Will you be on my job?', 'Do you help with design and selections?', 'Do you pull permits?'];
  function ask(q) {
    add('me', esc(q)); var ty = add('bot typing', '<i></i><i></i><i></i>');
    setTimeout(function () {
      ty.remove(); var hit = best(q);
      if (hit) {
        var d = add('bot', '<p class="mq">' + esc(hit.q) + '</p><p>' + mark(hit.a) + '</p><p class="src">From <a href="' + hit.page + '">' + esc(hit.title) + '</a>. <button type="button" class="linky">Not what you asked?</button></p>');
        d.querySelector('.linky').onclick = function () { this.parentNode.remove(); mail(q, 'Send it to Dave and he will answer it himself.'); };
      } else mail(q, 'Good question, and not one the site covers yet. Leave your email and it goes straight to Dave.');
    }, 600);
  }
  function mail(q, lead) {
    var d = add('bot', '<p>' + lead + '</p><form class="ask-mail"><input type="email" required placeholder="Your email" aria-label="Your email"><button type="submit">Send to Dave</button></form>');
    var f = d.querySelector('form'); f.querySelector('input').focus();
    f.addEventListener('submit', function (e) { e.preventDefault(); var em = f.elements[0].value.trim(); f.remove();
      add('bot', '<p>Sent. Dave will reply to <b>' + esc(em) + '</b>. Planning a project? The <a href="start-a-project.html">project form</a> is the fastest way to a walkthrough.</p><p class="src">Preview: nothing is actually sent yet.</p>'); });
  }
  var started = false;
  function open(v) {
    panel.hidden = !v; orb.setAttribute('aria-expanded', v);
    if (v) {
      if (!started) { started = true; add('bot', '<p>Hi, this is DNA Construction. Ask about cost, timing, permits or how a remodel works with us.</p>');
        var c = add('chips', SUGGEST.filter(function (s) { return A.some(function (x) { return x.q === s; }); }).map(function (s) { return '<button type="button">' + esc(s) + '</button>'; }).join(''));
        c.addEventListener('click', function (e) { if (e.target.tagName === 'BUTTON') { c.remove(); ask(e.target.textContent); } }); }
      setTimeout(function () { input.focus(); }, 50);
    } else orb.focus();
  }
  orb.addEventListener('click', function () { open(panel.hidden); });
  panel.querySelector('.ask-x').addEventListener('click', function () { open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) open(false); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value.trim(); if (!q) return; input.value = ''; ask(q); });
})();

/* Six worries: the sticky photo follows the worry in the middle of the screen */
(function () {
  var stage = document.querySelector('.w-stage'); if (!stage) return;
  var pics = stage.querySelectorAll('img[data-w]'), count = stage.querySelector('.w-count b'), items = document.querySelectorAll('.worry[data-w]');
  function show(i) {
    pics.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-w') === String(i)); });
    items.forEach(function (w) { w.classList.toggle('active', w.getAttribute('data-w') === String(i)); });
    if (count) count.textContent = ('0' + (+i + 1)).slice(-2);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) show(e.target.getAttribute('data-w')); }); }, { rootMargin: '-45% 0px -45% 0px' });
    items.forEach(function (w) { io.observe(w); });
  }
  show(0);
})();

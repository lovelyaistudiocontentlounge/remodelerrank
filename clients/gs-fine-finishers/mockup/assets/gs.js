/* GS Fine Finishers prototype: small, dependency-free behavior. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Reveal on scroll */
  var rv = document.querySelectorAll('.rv');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* Count-up numbers (only plain integers marked data-count) */
  var nums = document.querySelectorAll('[data-count]');
  function run(el) {
    var to = parseInt(el.getAttribute('data-count'), 10), t0 = null, dur = 1100;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!reduce && 'IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(e.target); io2.unobserve(e.target); } });
    }, { threshold: .6 });
    nums.forEach(function (n) { n.textContent = '0'; io2.observe(n); });
  }

  /* Door gallery filters */
  var filt = document.querySelector('.filters');
  if (filt) {
    var sels = filt.querySelectorAll('select'), doors = document.querySelectorAll('.door'),
        count = document.querySelector('.count'), empty = document.querySelector('.empty');
    function apply() {
      var shown = 0;
      doors.forEach(function (d) {
        var ok = true;
        sels.forEach(function (s) {
          if (s.value && (' ' + d.getAttribute('data-' + s.name) + ' ').indexOf(' ' + s.value + ' ') < 0) ok = false;
        });
        d.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = shown + (shown === 1 ? ' door shown' : ' doors shown');
      if (empty) empty.classList.toggle('show', shown === 0);
    }
    sels.forEach(function (s) { s.addEventListener('change', apply); });
    var clear = filt.querySelector('button');
    if (clear) clear.addEventListener('click', function () { sels.forEach(function (s) { s.value = ''; }); apply(); });
    apply();
  }

  /* Sample request carried from the gallery into the form */
  var want = document.getElementById('samples');
  if (want) {
    var q = new URLSearchParams(location.search).get('sample');
    if (q) want.value = q;
  }

  /* Trade form: prototype only, nothing is sent */
  var form = document.querySelector('form.trade');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      form.hidden = true;
      var done = document.querySelector('.done');
      done.classList.add('show');
      done.setAttribute('tabindex', '-1');
      done.focus();
    });
  }

  /* Copy the spec line */
  var cb = document.querySelector('.copybtn');
  if (cb) cb.addEventListener('click', function () {
    var txt = document.querySelector('.specline').innerText;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () {
      cb.textContent = 'Copied';
      setTimeout(function () { cb.textContent = 'Copy the spec lines'; }, 1800);
    }, function () { cb.textContent = 'Select the text above to copy'; });
  });
})();

/* Band parallax: the photo drifts slower than the page */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var bands = [].slice.call(document.querySelectorAll('.band'));
  if (!bands.length) return;
  var ticking = false;
  function upd() {
    var vh = window.innerHeight;
    bands.forEach(function (b) {
      var r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
      b.style.setProperty('--py', (p * -14).toFixed(2) + '%');
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
})();

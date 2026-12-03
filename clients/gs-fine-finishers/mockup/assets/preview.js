/* Preview note for the client review: shows once per browser, reopens from the corner button,
   and toggles a label on every section that names its job. Prototype only. */
(function () {
  var dlg = document.querySelector('.preview-note'), openBtn = document.querySelector('[data-preview-open]');
  if (!dlg || !dlg.showModal) return;
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var tog = dlg.querySelector('[data-jobs-toggle]');
  function jobs(on) {
    document.body.classList.toggle('show-jobs', on); tog.checked = on; store.set('gs-preview-jobs', on ? '1' : '0');
    openBtn.textContent = on ? 'About this preview (section labels on)' : 'About this preview';
  }
  document.querySelectorAll('[data-job]').forEach(function (s) {
    var tag = document.createElement('div'); tag.className = 'job-tag';
    tag.innerHTML = (s.hasAttribute('data-optional') ? '<i>OPTIONAL</i>' : '') + '<b>JOB</b> ' + s.getAttribute('data-job').replace(/^Optional feature\. /, '');
    if (getComputedStyle(s).position === 'static') s.style.position = 'relative';
    s.insertBefore(tag, s.firstChild);
  });
  tog.addEventListener('change', function () { jobs(tog.checked); });
  openBtn.addEventListener('click', function () { dlg.showModal(); });
  var ack = store.get('gs-preview-seen') === '1';
  dlg.querySelector('[data-preview-close]').addEventListener('click', function () { ack = true; store.set('gs-preview-seen', '1'); dlg.close(); });
  // First visit: they must click Start looking (no Escape, no clicking outside). Later visits can close it freely.
  dlg.addEventListener('cancel', function (e) { if (!ack) e.preventDefault(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg && ack) dlg.close(); });
  dlg.addEventListener('close', function () { if (!ack) setTimeout(function () { dlg.showModal(); }, 0); });
  jobs(store.get('gs-preview-jobs') === '1' || /[?&]jobs=1/.test(location.search));
  if (store.get('gs-preview-seen') !== '1' || /[?&]note=1/.test(location.search)) dlg.showModal();
})();

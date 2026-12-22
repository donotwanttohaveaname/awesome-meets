(function () {
  var AM = window.AM || {};
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var token = params.get('j') || '';

  var isLocal = ['localhost', '127.0.0.1', '[::1]'].indexOf(location.hostname) > -1;
  var preview = isLocal ? params.get('preview') : '';
  if (token === 'preview') preview = 'demo';

  var states = ['jnAsk', 'jnDone', 'jnError'];
  function show(id) {
    states.forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }

  function call(payload) {
    if (preview) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          if (preview === 'offline') return reject(new Error('offline'));
          if (preview === 'bad') return resolve({ ok: false, error: 'bad_link' });
          if (payload.step === 'yes' && (preview === 'keep' || preview === 'yes')) return resolve({ ok: true, already: preview });
          resolve({ ok: true });
        }, preview === 'slow' ? 6000 : 1000);
      });
    }

    function attempt(n) {
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 20000);
      return fetch(AM.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ january: payload }), signal: ctrl.signal, keepalive: true })
        .then(function (r) { return r.json(); })
        .finally(function () { clearTimeout(timer); })
        .catch(function (err) {
          if (n >= 3) throw err;
          return new Promise(function (resolve) { setTimeout(resolve, 1500 * n); }).then(function () { return attempt(n + 1); });
        });
    }
    return attempt(1);
  }

  var demo = preview === 'demo' ? ' (This is the preview: nothing was saved.)' : '';
  var last = 'yes';
  function save(step) {
    last = step;
    var lead = $('jnDoneLead'), retry = $('jnRetry'), undo = $('jnUndo');
    retry.hidden = true; undo.hidden = true;
    $('jnDoneTitle').textContent = step === 'yes' ? 'You\'re in for January 🧡' : 'Undone';
    lead.textContent = 'Saving…';
    show('jnDone');
    call({ token: token, step: step }).then(function (res) {
      if (res && res.error === 'bad_link') { show('jnError'); return; }
      if (!res || !res.ok) throw new Error((res && res.error) || 'server');
      if (step === 'undo') { lead.textContent = 'You\'re not on the January list. Changed your mind again? Just reply to my email.'; return; }
      if (res.already === 'keep') {
        $('jnDoneTitle').textContent = 'You\'re already in 🧡';
        lead.textContent = 'You said "keep me in" when you signed up, so you\'re in for January too. Nothing more to do.' + demo;
        return;
      }
      if (res.already === 'yes') $('jnDoneTitle').textContent = 'You\'re already in 🧡';
      lead.textContent = 'I\'ll match you with someone new and email you by Monday 11 January.' + demo;
      undo.hidden = false;
    }).catch(function () {
      lead.textContent = 'That didn\'t save. Please try again, or reply to my email instead.';
      retry.hidden = false;
    });
  }
  $('jnYes').addEventListener('click', function () { save('yes'); });
  $('jnUndo').addEventListener('click', function () { save('undo'); });
  $('jnRetry').addEventListener('click', function () { save(last); });

  if (!preview && (!/^j[A-Za-z0-9_-]{22}$/.test(token) || !AM.endpoint)) show('jnError');
  else show('jnAsk');
})();

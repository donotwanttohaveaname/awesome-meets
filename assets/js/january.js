/* Awesome Meets: the "Count me in for January" page (january/index.html). Anna, 30 Nov 2026.

   People land here from the white button in their December email:
       /january/?j=<personal link code>
   The code is a signature the backend made from the address ('j' + 22 characters). It holds no name and no address.
   Opening the page saves NOTHING: a mail scanner that follows links must not be able to sign anyone up.
   The button sends { january: { token, step } } to the same Apps Script web app as the forms (AM.endpoint in config.js):
       step 'yes'   in for the January round (a row in the tab "January yes (December email)")
       step 'undo'  not any more (the row gets an "Undone at" time; no row is deleted)
   The answer can say already: 'keep' (they ticked "keep me in" when they signed up) or already: 'yes' (said yes before).

   Like the leave page, nothing here waits for Google: the answer shows at once and is saved in the background, with up
   to three tries. Only if saving fails does the page say so and offer "Try again".

   A PREVIEW email (sent to Anna only) links to /january/?j=preview: the same page, and its button saves nothing.

   Check the look without sending anything, on this computer only:
       http://localhost:<port>/january/?preview=ask   (also: keep, yes, slow, bad, offline) */
(function () {
  var AM = window.AM || {};
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var token = params.get('j') || '';

  var isLocal = ['localhost', '127.0.0.1', '[::1]'].indexOf(location.hostname) > -1;
  var preview = isLocal ? params.get('preview') : '';
  if (token === 'preview') preview = 'demo';   // the link in a preview email: show everything, save nothing

  var states = ['jnAsk', 'jnDone', 'jnError'];
  function show(id) {
    states.forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }

  // ---- talking to the backend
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
    // Saying yes twice is harmless (the backend notices), so try up to three times.
    // keepalive: the request finishes even if the person closes the page right away.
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

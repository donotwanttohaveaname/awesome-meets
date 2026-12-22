(function () {
  var AM = window.AM || {};
  var form = document.getElementById('amForm');
  if (!form || !AM.state || AM.state() !== 'open') return;

  var ENDPOINT = AM.endpoint;
  var HELSINKI = 'Helsinki region', TAMPERE = 'Tampere', OTHER = 'Other';
  var ABROAD = 'Not in Finland';

  var FINLAND = 'Finland', SWEDEN = 'Sweden', BELGIUM = 'Belgium', ICELAND = 'Iceland', ESTONIA = 'Estonia', DENMARK = 'Denmark', NORWAY = 'Norway', ELSEWHERE = 'Elsewhere';
  var LISTS = {}; LISTS[FINLAND] = 'city'; LISTS[SWEDEN] = 'citySE'; LISTS[BELGIUM] = 'cityBE'; LISTS[ICELAND] = 'cityIS'; LISTS[ESTONIA] = 'cityEE'; LISTS[DENMARK] = 'cityDK'; LISTS[NORWAY] = 'cityNO';
  var HUBS = {}; HUBS[SWEDEN] = ['Stockholm']; HUBS[BELGIUM] = ['Ghent', 'Antwerp', 'Brussels']; HUBS[ICELAND] = ['Reykjavík']; HUBS[ESTONIA] = ['Tallinn']; HUBS[DENMARK] = ['Copenhagen']; HUBS[NORWAY] = ['Oslo'];
  var OPTIONS = {
    jobFunction: ['Founder / CEO', 'Marketing', 'Sales and business development', 'Product', 'Customer success and support', 'Communications and PR', 'HR and people', 'Design and creative', 'Engineering and IT', 'Data and analytics', 'Operations', 'Finance', 'Consulting', 'Other'],
    industry: ['B2B SaaS', 'B2B services', 'E-commerce and retail', 'Consumer brands', 'Finance and insurance', 'Health', 'Public sector and non-profit', 'Media and entertainment', 'Gaming', 'Industrial and manufacturing', 'Travel and hospitality', 'Agency', 'Other'],
    seniority: ['Junior', ['Mid', 'Mid-level'], 'Senior', 'Lead', 'Head of / Director', 'C-level / VP', 'Founder'],
    where: [[FINLAND, 'Finland 🇫🇮'], [SWEDEN, 'Sweden 🇸🇪'], [BELGIUM, 'Belgium 🇧🇪'], [ICELAND, 'Iceland 🇮🇸'], [ESTONIA, 'Estonia 🇪🇪'], [DENMARK, 'Denmark 🇩🇰'], [NORWAY, 'Norway 🇳🇴'], [ELSEWHERE, 'Somewhere else 🌍']],
    city: [[HELSINKI, 'Helsinki region (Helsinki, Espoo, Vantaa)'], 'Tampere', 'Turku', 'Oulu', 'Jyväskylä', 'Kuopio', 'Lahti', 'Pori', 'Joensuu', 'Lappeenranta', 'Vaasa', [OTHER, 'Somewhere else in Finland']],
    citySE: ['Stockholm', [OTHER, 'Somewhere else in Sweden']],
    cityBE: ['Ghent', 'Antwerp', 'Brussels', [OTHER, 'Somewhere else in Belgium']],
    cityIS: ['Reykjavík', [OTHER, 'Somewhere else in Iceland']],
    cityEE: ['Tallinn', [OTHER, 'Somewhere else in Estonia']],
    cityDK: ['Copenhagen', [OTHER, 'Somewhere else in Denmark']],
    cityNO: ['Oslo', [OTHER, 'Somewhere else in Norway']],
    travelSE: ['Yes', 'No'],
    travelIS: ['Yes', 'No'],
    travelEE: ['Yes', 'No'],
    travelDK: ['Yes', 'No'],
    travelNO: ['Yes', 'No'],
    travelBE: HUBS[BELGIUM],
    areas: ['Helsinki center', 'Ruoholahti and Jätkäsaari', 'Espoo Keilaniemi', 'Vantaa Tikkurila', 'Pasila', 'Hakaniemi', 'Sörnäinen', 'Kalasatama'],
    travelHelsinki: ['Yes', 'No'],
    travelTampere: ['Yes', 'No'],
    format: [['One-to-one', 'One-to-one: one person, just the two of you'], ['In a trio', 'In a trio: two people, three of you together'], 'Either is fine'],
    activities: ['Have lunch', 'After-work coffee', 'Walk and talk'].concat((AM.round && AM.round.extraActivities) || []),
    meetingCriteria: [
      'I would prefer to meet people in my industry',
      'I would prefer to meet people outside my industry',
      'I would prefer to meet people in my job function',
      'I would prefer to meet people around my seniority (one level up or down)',
      'No criteria, match me with anyone as long as they\'re awesome'
    ]
  };
  var NO_CRITERIA = 'No criteria, match me with anyone as long as they\'re awesome';
  var OPPOSITES = [['I would prefer to meet people in my industry', 'I would prefer to meet people outside my industry']];

  var steps = [].slice.call(form.querySelectorAll('.am-step'));
  var current = 0;
  var statusEl = document.getElementById('amStatus');

  var ROUND = (AM.round && AM.round.key) || 'round';
  var DRAFT = 'amDraft:' + ROUND, PENDING = 'amPending:' + ROUND;
  var NOT_KEPT = { am_hp: 1, agreeData: 1 };
  function keep(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function kept(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  var draft = kept(DRAFT);

  var startedAt = (draft && draft.startedAt) || AM.loadedAt || Date.now();

  [].forEach.call(form.querySelectorAll('[data-options]'), function (box) {
    var name = box.getAttribute('data-options');
    var type = box.getAttribute('data-type');
    OPTIONS[name].forEach(function (option) {
      var value = Array.isArray(option) ? option[0] : option, text = Array.isArray(option) ? option[1] : option;
      var label = document.createElement('label');
      label.className = 'am-option';
      var input = document.createElement('input');
      input.type = type; input.name = name; input.value = value;
      label.appendChild(input);
      label.appendChild(document.createTextNode(' ' + text));
      box.appendChild(label);
    });
  });

  var industryOther = document.getElementById('industryOther');
  (function () {
    var box = form.querySelector('[data-q="industryOther"]'), list = form.querySelector('[data-options="industry"]');
    if (box && list) list.appendChild(box);
  })();
  function syncIndustry() { var box = q('industryOther'); if (box) box.hidden = checked('industry')[0] !== 'Other'; }

  function checked(name) {
    return [].slice.call(form.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }
  function value(id) { return (document.getElementById(id).value || '').trim(); }
  function q(name) { return form.querySelector('[data-q="' + name + '"]'); }
  function setError(name, bad) { var n = q(name); if (n) n.classList.toggle('has-error', bad); return bad; }

  var NOT_ALONE = (AM.round && AM.round.notAlone) || [];
  function activitiesBad() {
    var a = checked('activities'), err = q('activities') && q('activities').querySelector('.am-error');
    var alone = a.length > 0 && a.every(function (x) { return NOT_ALONE.indexOf(x) > -1; });
    if (err) err.textContent = alone ? 'Please pick one more: a ' + a[0].toLowerCase() + ' can\'t be your only\u00a0choice.' : 'Pick at least\u00a0one.';
    return !a.length || alone;
  }
  if (NOT_ALONE.length && q('activities')) {
    var actHint = q('activities').querySelector('.form__hint');
    if (actHint) actHint.textContent = 'Pick everything that sounds good. A ' + NOT_ALONE[0].toLowerCase() + ' goes with at least one other\u00a0option.';
  }

  function testRun() { return value('fullName') === '1' && value('email') === '1' && value('linkedin') === '1'; }
  function passes(n) {
    if (!testRun()) return checks[n]();
    [].forEach.call(steps[n - 1].querySelectorAll('.has-error'), function (el) { el.classList.remove('has-error'); });
    return true;
  }

  function where() { return checked('where')[0] || ''; }
  var cityNoteEl = q('cityNote') && q('cityNote').querySelector('.am-note'), CITY_NOTE_FI = cityNoteEl ? cityNoteEl.textContent : '';
  function rollingWhere(country) { return HUBS[country] ? 'in ' + country : 'beyond Finland'; }
  function pick() { var list = LISTS[where()]; return list ? (checked(list)[0] || '') : ''; }

  function city() { var w = where(); return w === FINLAND ? pick() : (w === ELSEWHERE || (w && pick()) ? ABROAD : ''); }
  function typesCity() { return where() === ELSEWHERE || pick() === OTHER; }
  function cityName() { return typesCity() ? value('cityOther') : (where() === FINLAND ? '' : pick()); }
  function countryName() { var w = where(); return w === ELSEWHERE ? value('country') : (HUBS[w] ? w : ''); }
  function needsHelsinki() { return where() === FINLAND && pick() !== '' && pick() !== HELSINKI; }
  function needsTampere() { return needsHelsinki() && pick() !== TAMPERE; }
  function needsStockholm() { return where() === SWEDEN && pick() === OTHER; }
  function needsReykjavik() { return where() === ICELAND && pick() === OTHER; }
  function needsTallinn() { return where() === ESTONIA && pick() === OTHER; }
  function needsCopenhagen() { return where() === DENMARK && pick() === OTHER; }
  function needsOslo() { return where() === NORWAY && pick() === OTHER; }
  function otherHubs() {
    if (where() !== BELGIUM || !pick()) return [];
    var own = cityName().toLowerCase();
    return HUBS[BELGIUM].filter(function (h) { return h.toLowerCase() !== own; });
  }
  function travel() {
    if (needsStockholm()) return checked('travelSE')[0] === 'Yes' ? HUBS[SWEDEN].slice() : [];
    if (needsReykjavik()) return checked('travelIS')[0] === 'Yes' ? HUBS[ICELAND].slice() : [];
    if (needsTallinn()) return checked('travelEE')[0] === 'Yes' ? HUBS[ESTONIA].slice() : [];
    if (needsCopenhagen()) return checked('travelDK')[0] === 'Yes' ? HUBS[DENMARK].slice() : [];
    if (needsOslo()) return checked('travelNO')[0] === 'Yes' ? HUBS[NORWAY].slice() : [];
    var hubs = otherHubs();
    return checked('travelBE').filter(function (h) { return hubs.indexOf(h) > -1; });
  }
  function syncCity() {
    var w = where();
    q('city').hidden = w !== FINLAND;
    q('citySE').hidden = w !== SWEDEN;
    q('cityBE').hidden = w !== BELGIUM;
    if (q('cityIS')) q('cityIS').hidden = w !== ICELAND;
    if (q('cityEE')) q('cityEE').hidden = w !== ESTONIA;
    if (q('cityDK')) q('cityDK').hidden = w !== DENMARK;
    if (q('cityNO')) q('cityNO').hidden = w !== NORWAY;
    q('areas').hidden = city() !== HELSINKI;
    q('cityNote').hidden = city() === '' || city() === HELSINKI;

    if (cityNoteEl) cityNoteEl.textContent = w === FINLAND || !w ? CITY_NOTE_FI
      : 'I\u2019m only just rolling Awesome Meets out ' + rollingWhere(w) + ', so a match isn\u2019t guaranteed yet. You\u2019ll stay in my database until I can find you a proper match\u00a0nearby.';
    q('cityOther').hidden = !typesCity();
    q('country').hidden = w !== ELSEWHERE;
    q('travelHelsinki').hidden = !needsHelsinki();
    q('travelTampere').hidden = !needsTampere();
    q('travelSE').hidden = !needsStockholm();
    if (q('travelIS')) q('travelIS').hidden = !needsReykjavik();
    if (q('travelEE')) q('travelEE').hidden = !needsTallinn();
    if (q('travelDK')) q('travelDK').hidden = !needsCopenhagen();
    if (q('travelNO')) q('travelNO').hidden = !needsOslo();
    var hubs = otherHubs();
    q('travelBE').hidden = !hubs.length;
    [].forEach.call(form.querySelectorAll('input[name="travelBE"]'), function (i) {
      var on = hubs.indexOf(i.value) > -1;
      i.parentNode.hidden = !on;
      if (!on) i.checked = false;
    });
  }

  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'where' || t.name === 'city' || t.name === 'citySE' || t.name === 'cityBE' || t.name === 'cityIS' || t.name === 'cityEE' || t.name === 'cityDK' || t.name === 'cityNO') {

      if (t.name === 'where') ['cityOther', 'country'].forEach(function (id) { document.getElementById(id).value = ''; });
      syncCity();
      ['where', 'city', 'citySE', 'cityBE', 'cityIS', 'cityEE', 'cityDK', 'cityNO'].forEach(function (n) { setError(n, false); });
    }
    if (t.name === 'industry') syncIndustry();
    if (t.name && t.type === 'radio') setError(t.name, false);
    if (t.name === 'activities') setError('activities', activitiesBad());
    if (t.name === 'areas') setError('areas', !checked('areas').length);
    if (t.name === 'meetingCriteria' && t.checked) {
      var boxes = [].slice.call(form.querySelectorAll('input[name="meetingCriteria"]'));
      if (t.value === NO_CRITERIA) boxes.forEach(function (b) { if (b !== t) b.checked = false; });
      else boxes.forEach(function (b) { if (b.value === NO_CRITERIA) b.checked = false; });
      OPPOSITES.forEach(function (pair) {
        var i = pair.indexOf(t.value);
        if (i > -1) boxes.forEach(function (b) { if (b.value === pair[1 - i]) b.checked = false; });
      });
    }
  });

  function saveDraft() {
    var fields = {};
    [].forEach.call(form.elements, function (el) {
      if (!el.name || NOT_KEPT[el.name] || el.type === 'button' || el.type === 'submit') return;
      if (el.type === 'checkbox' || el.type === 'radio') { fields[el.name] = fields[el.name] || []; if (el.checked) fields[el.name].push(el.value); }
      else fields[el.name] = el.value;
    });
    keep(DRAFT, { startedAt: startedAt, step: current, fields: fields });
  }
  function restoreDraft() {
    if (!draft || !draft.fields) return 0;
    [].forEach.call(form.elements, function (el) {
      if (!el.name || NOT_KEPT[el.name] || !(el.name in draft.fields) || el.type === 'button' || el.type === 'submit') return;
      var v = draft.fields[el.name];
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = v.indexOf(el.value) > -1;
      else el.value = v;
    });

    if (!('where' in draft.fields) && checked('city').length) {
      var fi = form.querySelector('input[name="where"][value="' + FINLAND + '"]');
      if (fi) fi.checked = true;
    }
    syncCity();
    syncIndustry();
    return Math.min(Math.max(0, draft.step | 0), steps.length - 1);
  }
  form.addEventListener('input', saveDraft);
  form.addEventListener('change', saveDraft);

  var checks = {
    1: function () {
      var bad = false;
      bad = setError('fullName', value('fullName').length < 2) || bad;
      bad = setError('email', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value('email'))) || bad;
      bad = setError('linkedin', !/linkedin\.com\/.+/i.test(value('linkedin'))) || bad;
      return !bad;
    },
    2: function () {
      var bad = false;
      bad = setError('jobFunction', !checked('jobFunction').length) || bad;
      bad = setError('industry', !checked('industry').length) || bad;
      bad = setError('seniority', !checked('seniority').length) || bad;
      return !bad;
    },
    3: function () {
      var w = where();
      var bad = setError('where', !w);
      bad = setError('city', w === FINLAND && !pick()) || bad;
      bad = setError('citySE', w === SWEDEN && !pick()) || bad;
      bad = setError('cityBE', w === BELGIUM && !pick()) || bad;
      bad = setError('cityIS', w === ICELAND && !pick()) || bad;
      bad = setError('cityEE', w === ESTONIA && !pick()) || bad;
      bad = setError('cityDK', w === DENMARK && !pick()) || bad;
      bad = setError('cityNO', w === NORWAY && !pick()) || bad;
      bad = setError('areas', city() === HELSINKI && !checked('areas').length) || bad;
      bad = setError('cityOther', typesCity() && value('cityOther').length < 2) || bad;
      bad = setError('country', w === ELSEWHERE && value('country').length < 2) || bad;
      bad = setError('travelHelsinki', needsHelsinki() && !checked('travelHelsinki').length) || bad;
      bad = setError('travelTampere', needsTampere() && !checked('travelTampere').length) || bad;
      bad = setError('travelSE', needsStockholm() && !checked('travelSE').length) || bad;
      bad = setError('travelIS', needsReykjavik() && !checked('travelIS').length) || bad;
      bad = setError('travelEE', needsTallinn() && !checked('travelEE').length) || bad;
      bad = setError('travelDK', needsCopenhagen() && !checked('travelDK').length) || bad;
      bad = setError('travelNO', needsOslo() && !checked('travelNO').length) || bad;
      bad = setError('format', !checked('format').length) || bad;
      bad = setError('activities', activitiesBad()) || bad;
      return !bad;
    },
    4: function () {

      var asked = form.querySelectorAll('input[type="radio"][name="keepIn"]').length > 0;
      var bad = setError('keepIn', asked && !checked('keepIn').length);
      return !(setError('agreeData', !document.getElementById('agreeData').checked) || bad);
    }
  };

  var back = document.getElementById('amBack'), next = document.getElementById('amNext'), submit = document.getElementById('amSubmit');
  function show(i, scroll) {
    steps[current].classList.remove('is-active');
    current = i;
    steps[current].classList.add('is-active');
    back.hidden = current === 0;
    next.hidden = current === steps.length - 1;
    submit.hidden = current !== steps.length - 1;
    document.getElementById('amProgress').style.width = ((current + 1) / steps.length * 100) + '%';
    document.getElementById('amProgressLabel').textContent = 'Step ' + (current + 1) + ' of ' + steps.length;
    statusEl.textContent = '';
    saveDraft();
    if (scroll) form.closest('.am-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function pointAtError() {
    statusEl.textContent = 'One of the answers above still needs you.';
    var bad = steps[current].querySelector('.has-error');
    if (!bad) return;
    bad.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var field = bad.querySelector('input[type="text"], input[type="email"], input[type="url"], textarea');
    if (field) { try { field.focus({ preventScroll: true }); } catch (e) { field.focus(); } }
  }
  next.addEventListener('click', function () { if (passes(current + 1)) show(current + 1, true); else pointAtError(); });
  back.addEventListener('click', function () { show(current - 1, true); });

  var startStep = restoreDraft();
  for (var s = 1; s <= startStep; s++) if (!passes(s)) { startStep = s - 1; break; }
  show(startStep, false);

  var done = document.getElementById('amDone'), doneTitle = document.getElementById('amDoneTitle'), doneOk = document.getElementById('amDoneOk');
  var saveState = document.getElementById('amSaveState'), retry = document.getElementById('amRetry');
  var lastPayload = null;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    statusEl.textContent = '';
    if (testRun()) {
      keep(DRAFT, null);
      form.hidden = true;
      done.hidden = false;
      doneTitle.textContent = 'You\'re in! 🧡';
      doneOk.hidden = false;
      showDonePromise(city(), countryName());
      retry.hidden = true;
      saveState.textContent = 'Test run: nothing was saved.';
      done.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    for (var n = 1; n <= steps.length; n++) {
      if (!checks[n]()) { if (n - 1 !== current) show(n - 1, false); pointAtError(); return; }
    }
    var payload = {
      round: (AM.round && AM.round.key) || '',
      website: value('amHp'),
      startedAt: startedAt,
      fullName: value('fullName'),
      email: value('email'),
      linkedin: value('linkedin'),
      jobFunction: checked('jobFunction')[0],
      jobTitle: value('jobTitle'),
      company: value('company'),
      industry: checked('industry')[0],
      industryOther: industryOther && checked('industry')[0] === 'Other' ? industryOther.value.trim() : '',
      seniority: checked('seniority')[0],
      city: city(),
      cityOther: cityName(),
      country: countryName(),
      areas: city() === HELSINKI ? checked('areas') : [],
      travelHelsinki: needsHelsinki() ? checked('travelHelsinki')[0] : '',
      travelTampere: needsTampere() ? checked('travelTampere')[0] : '',
      travel: travel(),
      format: checked('format')[0],
      activities: checked('activities'),
      meetingCriteria: checked('meetingCriteria'),
      feedback: value('feedback'),
      referredBy: document.getElementById('referredBy') ? value('referredBy') : '',
      keepIn: checked('keepIn')[0] === 'yes',
      agreeData: true,
      consentVersion: AM.consentVersion
    };
    if (!ENDPOINT) {
      statusEl.style.color = 'var(--gray-700)';
      statusEl.textContent = 'Test mode, nothing was sent: ' + JSON.stringify(payload);
      return;
    }
    keep(PENDING, payload);
    startSaving(payload);
  });

  function showDonePromise(where, country) {
    var sure = document.getElementById('amDoneMatch'), maybe = document.getElementById('amDoneAway'), fresh = document.getElementById('amDoneNew');
    if (!sure || !maybe) return;
    var away = !!where && where !== HELSINKI, abroad = where === ABROAD && !!fresh;
    sure.hidden = away;
    maybe.hidden = !away || abroad;
    if (fresh) {
      fresh.hidden = !abroad;
      var place = document.getElementById('amDoneWhere');
      if (place) place.textContent = rollingWhere(country);
    }
  }
  function startSaving(payload) {
    lastPayload = payload;
    form.hidden = true;
    done.hidden = false;
    doneTitle.textContent = 'You\'re in! 🧡';
    doneOk.hidden = false;
    showDonePromise(payload.city, payload.country);
    retry.hidden = true;
    saveState.textContent = 'Saving your answers…';
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    send(payload, 1);
  }
  function saved() {
    keep(PENDING, null);
    keep(DRAFT, null);
    saveState.textContent = 'Your answers are saved.';
  }
  function notSaved() {
    doneTitle.textContent = 'Almost there';
    doneOk.hidden = true;
    saveState.textContent = 'Your answers didn\'t save, so you\'re not in yet. Check your connection and try again, or email ' + (AM.contactEmail || 'anna@awesomemarketers.fi') + '.';
    retry.hidden = false;
  }
  function closed() {
    keep(PENDING, null);
    keep(DRAFT, null);
    doneTitle.textContent = 'You just missed the cut-off';
    doneOk.hidden = true;
    saveState.textContent = 'Sorry, ' + ((AM.round && AM.round.label) || 'this round') + ' closed a moment ago. Refresh this page to sign up for the next round.';
  }
  function rejected(error) {
    keep(PENDING, null);
    done.hidden = true;
    form.hidden = false;
    statusEl.style.color = '';
    statusEl.textContent = 'Some answers could not be accepted (' + error + '). Please check them and try again.';
  }
  retry.addEventListener('click', function () { startSaving(kept(PENDING) || lastPayload); });

  function send(payload, attempt) {
    var opts = { method: 'POST', body: JSON.stringify(payload), keepalive: true };
    var timer = null;
    if (window.AbortController) {
      var ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, 15000);
    }
    if (attempt === 3) opts.mode = 'no-cors';
    fetch(ENDPOINT, opts)
      .then(function (r) { return attempt === 3 ? { ok: true } : r.json(); })
      .then(function (res) {
        clearTimeout(timer);
        if (res.ok) return saved();
        if (res.error === 'server') throw new Error('server');
        if (res.error === 'closed') return closed();
        rejected(res.error);
      })
      .catch(function () {
        clearTimeout(timer);
        if (attempt < 3) setTimeout(function () { send(payload, attempt + 1); }, 1500 * attempt);
        else notSaved();
      });
  }

  var pending = kept(PENDING);
  if (pending) startSaving(pending);
})();

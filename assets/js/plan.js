(function () {
  var AM = window.AM || {};
  var $ = function (id) { return document.getElementById(id); };
  var params = new URLSearchParams(location.search);
  var token = params.get('g') || '';
  var isLocal = ['localhost', '127.0.0.1', '[::1]'].indexOf(location.hostname) > -1;
  var preview = isLocal ? params.get('preview') : '';

  var TIMES = ['11AM', '12PM', '1PM', '3PM', '4PM', '5PM', '6PM'];
  var LUNCH = 3;
  var MIN_DAYS = 4, MIN_SLOTS = 6;

  var LAST_DAY = /^d(\d+|test)-/.test(token) ? '2026-12-18' : '2026-11-30';
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  var states = ['plForm', 'plDone', 'plError', 'plAgree', 'plPairs'];
  var wantAgreed = params.get('a') === 'agreed';
  var wantPairs = params.get('a') === 'pairs';
  function confirming() { return !$('plAgree').hidden || !$('plPairs').hidden; }
  function pairsChosen() { return !!(st && st.pairs && st.pairs.chosen); }
  function show(id) {
    states.forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function isDefault(by) { return by === 'default'; }
  function and(list, word) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' ' + (word || 'and') + ' ' + list[list.length - 1]; }

  function today() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Helsinki', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function addDays(ymd, n) { var d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dayOf(ymd) { return new Date(ymd + 'T12:00:00Z'); }
  function dayLabel(ymd) { var d = dayOf(ymd); return WD[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].slice(0, 3); }
  var DAYS = [];
  function buildDays() {
    DAYS = [];
    for (var d = addDays(today(), 1); d <= LAST_DAY; d = addDays(d, 1)) { var w = dayOf(d).getUTCDay(); if (w > 0 && w < 6) DAYS.push(d); }
  }
  buildDays();

  function call(payload) {
    if (preview) return fake(payload);
    function attempt(n) {
      var ctrl = new AbortController();
      var timer = setTimeout(function () { ctrl.abort(); }, 20000);
      return fetch(AM.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ planner: payload }), signal: ctrl.signal, keepalive: payload.step !== 'load' })
        .then(function (r) { return r.json(); })
        .finally(function () { clearTimeout(timer); })
        .catch(function (err) {
          if (n >= 3) throw err;
          return new Promise(function (resolve) { setTimeout(resolve, 1500 * n); }).then(function () { return attempt(n + 1); });
        });
    }
    return attempt(1);
  }

  var st = null;
  var picked = {};
  var dirty = false;

  function weekTitle(days) {
    var a = dayOf(days[0]), b = dayOf(days[days.length - 1]);
    if (a.getUTCDate() === b.getUTCDate()) return b.getUTCDate() + ' ' + MONTHS[b.getUTCMonth()];
    return a.getUTCDate() + (a.getUTCMonth() === b.getUTCMonth() ? '' : ' ' + MONTHS[a.getUTCMonth()]) + ' to ' + b.getUTCDate() + ' ' + MONTHS[b.getUTCMonth()];
  }
  function drawDays() {
    var box = $('plDays'), weeks = [];
    box.textContent = '';
    DAYS.forEach(function (day) {
      var monday = addDays(day, 1 - dayOf(day).getUTCDay()), w = weeks[weeks.length - 1];
      if (!w || w.monday !== monday) weeks.push(w = { monday: monday, days: [] });
      w.days.push(day);
    });
    weeks.forEach(function (w) {
      var sec = el('section', 'pl-week'), title = weekTitle(w.days);
      sec.appendChild(el('h3', 'pl-week__title', title));

      var all = [0, 1, 2, 3, 4].map(function (n) { return addDays(w.monday, n); });
      var grid = el('div', 'pl-grid');
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', title);
      grid.appendChild(el('span', 'pl-grid__corner'));
      all.forEach(function (day) {
        var d = dayOf(day), head = el('span', 'pl-grid__day' + (w.days.indexOf(day) < 0 ? ' is-off' : ''));
        head.appendChild(el('b', '', WD[d.getUTCDay()]));
        head.appendChild(el('span', '', String(d.getUTCDate())));
        grid.appendChild(head);
      });
      TIMES.forEach(function (t, ti) {
        var gap = ti === LUNCH ? ' is-gap' : '';
        grid.appendChild(el('span', 'pl-grid__time' + gap, t));
        all.forEach(function (day) {
          if (w.days.indexOf(day) < 0) { grid.appendChild(el('span', 'pl-off' + gap)); return; }
          var slot = day + ' ' + t, label = el('label', 'plan-slot' + gap), input = el('input');
          input.type = 'checkbox'; input.value = slot; input.checked = !!picked[slot];
          input.setAttribute('aria-label', dayLabel(day) + ', ' + t);
          label.appendChild(input); label.appendChild(el('span', 'pl-cell'));
          grid.appendChild(label);
        });
      });
      sec.appendChild(grid);
      box.appendChild(sec);
    });
    count();
  }

  function syncInputs() {
    Array.prototype.forEach.call(document.querySelectorAll('#plDays input, #plBest input'), function (i) { i.checked = !!picked[i.value]; });
    Array.prototype.forEach.call(document.querySelectorAll('#plBest .pl-tile__say'), function (say) {
      say.textContent = picked[say.previousSibling.value] ? 'You\'re free then' : 'This works for me';
    });
  }
  function onPick(e) {
    if (!e.target || e.target.type !== 'checkbox') return;
    if (e.target.checked) picked[e.target.value] = true; else delete picked[e.target.value];
    dirty = true;
    syncInputs();
    count();
  }
  $('plDays').addEventListener('change', onPick);
  $('plBest').addEventListener('change', onPick);
  $('plClear').addEventListener('click', function () {
    picked = {};
    dirty = true;
    syncInputs();
    count();
  });

  function mySlots() { return Object.keys(picked).filter(function (s) { return DAYS.indexOf(s.split(' ')[0]) > -1; }); }
  function lastOne() { var o = others(); return o.length > 0 && o.every(function (p) { return p.answered; }); }
  function sharedPicks() {
    if (!lastOne()) return [];
    var o = others();
    return mySlots().filter(function (s) { return o.every(function (p) { return p.times.indexOf(s) > -1; }); });
  }

  function fewOn() { return !!(st && st.few) && $('plFew').checked; }
  function count() {
    var slots = mySlots(), days = {};
    slots.forEach(function (s) { days[s.split(' ')[0]] = 1; });
    var nd = Object.keys(days).length, needD = Math.max(0, MIN_DAYS - nd), needS = Math.max(0, MIN_SLOTS - slots.length);
    var full = (!needD && !needS) || (fewOn() && slots.length > 0), shared = full ? [] : sharedPicks(), c = $('plCount');
    if (full) c.textContent = slots.length + (slots.length === 1 ? ' time' : ' times') + ' on ' + nd + (nd === 1 ? ' day' : ' days') + (needD || needS ? ', all you can make' : '');
    else if (shared.length) c.textContent = shared.length === 1 ? dayLabel(shared[0].split(' ')[0]) + ' at ' + shared[0].split(' ')[1] + ' works for everyone' : shared.length + ' times work for everyone';
    else {
      var bits = [];
      if (needD) bits.push(needD + ' more day' + (needD === 1 ? '' : 's'));
      if (needS) bits.push(needS + ' more time' + (needS === 1 ? '' : 's'));
      c.textContent = slots.length ? and(bits) + ' to go' : fewOn() ? 'Pick the times you can make' : (lastOne() && bestSlots().length && !noneOfThese ? 'Tap a time above, or pick ' : 'Pick ') + MIN_DAYS + ' days and ' + MIN_SLOTS + ' times';
    }
    c.classList.toggle('is-ready', full || shared.length > 0);
    $('plSave').disabled = !(full || shared.length);
    $('plSave').textContent = full || shared.length ? 'Save my answers' : 'Save';
  }

  function others() { return st ? st.people.filter(function (p) { return !p.me; }) : []; }

  function tie(text) { return String(text || '').replace(/ (\S+)$/, '\u00a0$1'); }
  function initials(name) {
    var w = String(name || '').replace(/\(.*?\)/g, ' ').trim().split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase();
  }
  function drawGroup() {
    var o = others();
    $('plTest').hidden = !st.test;
    $('plFewBox').hidden = !st.few;
    var box = $('plPeople');
    box.textContent = '';
    o.forEach(function (p, i) {
      var card = el('article', 'pl-person');
      card.appendChild(el('span', 'pl-person__face pl-person__face--' + i, initials(p.name)));
      var txt = el('div', 'pl-person__txt');
      txt.appendChild(el('h2', 'pl-person__name', p.name));
      if (p.work) txt.appendChild(el('p', 'pl-person__work', tie(p.work)));
      var links = el('p', 'pl-person__links');
      if (p.linkedin) {
        var a = el('a', '', 'LinkedIn');
        a.href = p.linkedin; a.target = '_blank'; a.rel = 'noopener noreferrer';
        links.appendChild(a);
      }
      if (p.email) {
        var m = el('a', '', p.email);
        m.href = 'mailto:' + p.email;
        links.appendChild(m);
      }
      if (p.phone) {
        var tel = el('a', 'plan-person__tel', p.phone);
        tel.href = 'tel:' + p.phone.replace(/[^0-9+]/g, '');
        links.appendChild(tel);
      }
      if (links.childNodes.length) txt.appendChild(links);
      card.appendChild(txt);
      box.appendChild(card);
    });
    $('plMeta').hidden = true;
  }

  function firstName(p) { return p.first; }
  function answeredOthers() { return others().filter(function (p) { return p.answered; }); }
  function bestSlots() {
    var a = answeredOthers(), out = [];
    if (!a.length) return out;
    DAYS.forEach(function (day) {
      TIMES.forEach(function (t) { var s = day + ' ' + t; if (a.every(function (p) { return p.times.indexOf(s) > -1; })) out.push(s); });
    });
    return out;
  }

  var BEST_MAX = 12, bestDrawn = '', noneOfThese = false;
  function drawHead() {
    var o = others(), a = answeredOthers(), best = bestSlots(), last = lastOne(), names = a.map(firstName);
    $('plTitle').textContent = best.length ? tie(and(names) + (a.length > 1 ? ' can both make ' : ' can make ') + (best.length > 1 ? 'these' : 'this') + '. Can you?') : 'Hi ' + st.me.first + '!';

    function meeting(box) {
      box.textContent = '';
      if (!o.length) {
        box.appendChild(document.createTextNode(tie('The last day to keep your original match has passed. Pick your times anyway: if they fit someone who\'s still free in December, I\'ll match you and email you.')));
        return;
      }
      box.appendChild(document.createTextNode('You\'re meeting '));
      o.forEach(function (p, i) {
        if (i) box.appendChild(document.createTextNode(' and '));
        box.appendChild(el('strong', '', p.first));
      });

      box.appendChild(document.createTextNode(tie(st.activity ? ' for ' + st.activity.replace(/-/g, '\u2011') + (st.areas ? ', in ' + st.areas : '') + '.' : '.')));
    }
    var lead = $('plLead'), due = st.deadline && o.length ? ' Please answer by ' + st.deadline + '.' : '';
    if (best.length) {
      lead.textContent = tie('Hi ' + st.me.first + '! ' + (last ? 'One tap on a time that suits you is enough.' : 'Tap each time that suits you, then add a few more below.') + due);
      meeting($('plWho'));
      $('plWho').hidden = false;
    } else {
      meeting(lead);
      if (due) lead.appendChild(document.createTextNode(tie(due)));
      $('plWho').hidden = true;
    }

    var shown = best.slice(0, BEST_MAX), drawn = shown.join('|') + '#' + names.join(',');
    if (drawn !== bestDrawn) {
      bestDrawn = drawn;
      var box = $('plBest');
      box.textContent = '';
      shown.forEach(function (s) {
        var day = s.split(' ')[0], t = s.split(' ')[1], d = dayOf(day);
        var tile = el('article', 'pl-tile'), top = el('div', 'pl-tile__top'), date = el('div', 'pl-tile__date'), when = el('div', 'pl-tile__when');
        date.appendChild(el('small', '', MONTHS[d.getUTCMonth()].slice(0, 3)));
        date.appendChild(el('b', '', String(d.getUTCDate())));
        when.appendChild(el('h2', 'pl-tile__day', WDL[d.getUTCDay()] + ' at ' + t));
        var who = el('p', 'pl-tile__who');
        a.forEach(function (p) { who.appendChild(el('i', 'pl-tile__face pl-tile__face--' + o.indexOf(p), initials(p.name).charAt(0))); });
        who.appendChild(document.createTextNode(a.length === 2 ? 'both free' : a.length > 2 ? 'all free' : a[0].first + ' is free'));
        when.appendChild(who);
        top.appendChild(date); top.appendChild(when);
        var yes = el('label', 'pl-tile__yes'), input = el('input');
        input.type = 'checkbox'; input.value = s;
        input.setAttribute('aria-label', WDL[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' at ' + t + ' works for me');
        yes.appendChild(input); yes.appendChild(el('span', 'pl-tile__say'));
        tile.appendChild(top); tile.appendChild(yes);
        box.appendChild(tile);
      });
      box.hidden = !shown.length;
    }
    var more = best.length - shown.length;
    $('plBestMore').hidden = more < 1;
    if (more > 0) $('plBestMore').textContent = tie(more + (more === 1 ? ' more time suits ' : ' more times suit ') + (a.length > 1 ? 'both of them' : names[0]) + ': the orange squares in the calendar below.');

    $('plNoneWrap').hidden = !best.length;
    $('plWhenTitle').textContent = !best.length ? 'When are you free?' : noneOfThese ? 'Pick the times that suit you' : last ? 'Or pick other times' : 'Add more times';
    $('plWhenHint').textContent = tie((best.length && last && !noneOfThese ? 'If none of those suits you, pick' : 'Pick') + ' at least 4 different days and 6 times in total.' +
      (st.few ? ' Can\'t make that many? Tick the box under the calendar.' : '') +
      (best.length && noneOfThese ? ' When you save, I\'ll email ' + and(names) + ' your times.' :
        a.length ? ' The darker the square, the more of your group is free then.' : st.few ? '' : ' The more you pick, the easier it is to find a time that suits everyone.'));
    syncInputs();
    count();
  }

  $('plNone').addEventListener('click', function () {
    noneOfThese = true;
    drawHead();
    count();
    document.querySelector('.pl-when').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function drawDots() {
    var o = others(), a = answeredOthers(), key = $('plKey');
    key.textContent = '';
    function swatch(kind, text) {
      var item = el('span', 'plan-key__item');
      item.appendChild(el('b', 'plan-key__sw plan-key__sw--' + kind));
      item.appendChild(document.createTextNode(text));
      key.appendChild(item);
    }
    if (a.length) {
      swatch('none', 'nobody yet');
      if (a.length > 1) { swatch('some', and(a.map(firstName), 'or')); swatch('all', a.length === 2 ? 'both of them' : 'all of them'); }
      else swatch('all', a[0].first + ' is free');
      swatch('mine', 'your times');
    }
    o.forEach(function (p) { if (!p.answered) key.appendChild(el('span', 'plan-key__item plan-key__wait', p.first + ' hasn\'t answered yet')); });
    key.hidden = !key.childNodes.length;
    Array.prototype.forEach.call($('plDays').querySelectorAll('.plan-slot'), function (label) {
      var input = label.querySelector('input'), slot = input.value, t = slot.split(' ')[1];
      var names = a.filter(function (p) { return p.times.indexOf(slot) > -1; }).map(firstName);
      var free = names.length ? and(names) + (names.length > 1 ? ' are' : ' is') + ' free' : '';
      label.title = free;
      input.setAttribute('aria-label', dayLabel(slot.split(' ')[0]) + ', ' + t + (free ? ', ' + free : ''));
      label.classList.toggle('is-all', a.length > 0 && names.length === a.length);
      label.classList.toggle('is-some', names.length > 0 && names.length < a.length);
    });
    drawHead();
  }

  function chosenWorks() { return Array.prototype.map.call($('plOffer').querySelectorAll('input:checked'), function (i) { return i.value; }); }
  function drawPlaces(keep) {
    var works = keep ? chosenWorks() : (st.mine ? st.mine.works : []);
    var box = $('plOffer');
    box.textContent = '';
    st.offer.forEach(function (o) {
      var label = el('label', 'am-option plan-offer'), input = el('input');
      input.type = 'checkbox'; input.value = o.name; input.checked = works.indexOf(o.name) > -1;
      label.appendChild(input);
      var span = el('span', '', tie(o.name));
      span.appendChild(el('small', 'plan-offer__by', isDefault(o.by) ? 'one of the standard places' : o.by + '\'s suggestion'));
      label.appendChild(span);
      box.appendChild(label);
    });
    box.hidden = !st.offer.length;
    if (!keep && st.mine) {
      $('plPlace1').value = st.mine.places[0] || '';
      $('plPlace2').value = st.mine.places[1] || '';
      $('plAny').checked = !!st.mine.any;
      $('plPhone').value = st.mine.phone || '';
    }
    $('plPhoneHint').textContent = 'Totally optional. If you add it, only ' + (others().length ? and(others().map(function (p) { return p.first; })) + ' ' + (others().length > 1 ? 'see' : 'sees') : 'the people you\'re matched with see') + ' it, so you can reach each other on the day.';
    var o = others(), hint = $('plWhereHint'), area = st.areas ? ' You ' + (st.size === 3 ? 'all ' : st.size === 2 ? 'both ' : '') + 'picked ' + st.areas + '.' : '';
    $('plAnyBox').hidden = !!st.needPlace;
    if (st.needPlace) {
      $('plAny').checked = false;
      hint.textContent = and(o.map(function (p) { return p.first; })) + (o.length > 1 ? ' are' : ' is') + ' happy with any place, so it\'s up to you: suggest a spot you like.' + area;
    } else {
      hint.textContent = (st.offer.length ? 'Tap a place that works for you, suggest one or two of your own, or tick "Any place works for me".' : 'Suggest one or two places, or tick "Any place works for me".') + area;
    }
    anyState();
    drawJan(keep);
  }

  function drawJan(keep) {
    var j = st.jan, has = typeof j === 'string';
    $('plJanBox').hidden = !has || j === 'keep';
    $('plJanIn').hidden = j !== 'keep';
    if (has && !keep) $('plJan').checked = j === 'yes';
  }
  function anyState() {
    var any = $('plAny').checked;
    ['plPlace1', 'plPlace2'].forEach(function (id) { $(id).disabled = any; });
    Array.prototype.forEach.call($('plOffer').querySelectorAll('input'), function (i) { i.disabled = any; if (any) i.checked = false; });
    $('plNew').classList.toggle('is-off', any);
  }
  $('plAny').addEventListener('change', function () { dirty = true; if (this.checked) { $('plPlace1').value = ''; $('plPlace2').value = ''; } anyState(); $('plPlaceErr').hidden = true; });
  $('plOffer').addEventListener('change', function () { dirty = true; $('plPlaceErr').hidden = true; });
  ['plPlace1', 'plPlace2'].forEach(function (id) { $(id).addEventListener('input', function () { dirty = true; $('plPlaceErr').hidden = true; }); });
  $('plPhone').addEventListener('input', function () { dirty = true; $('plPhoneErr').hidden = true; $('plPhoneQ').classList.remove('has-error'); });
  $('plJan').addEventListener('change', function () { dirty = true; });
  $('plFew').addEventListener('change', function () { dirty = true; count(); });

  function phoneOk(v) { var d = v.replace(/\D/g, '').length; return !v || (v.length <= 24 && /^\+?[0-9 ()\-]+$/.test(v) && d >= 6 && d <= 15); }
  function phoneError() {
    var e = $('plPhoneErr');
    e.textContent = 'That number doesn\'t look quite right. Mind checking it? Or leave it empty: it\'s optional.';
    e.hidden = false;
    $('plPhoneQ').classList.add('has-error');
    $('plPhoneQ').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function placeError(text) {
    var e = $('plPlaceErr');
    e.textContent = text;
    e.hidden = false;
    $('plWhere').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function apostrophes(names) { return and(names.map(function (n) { return n + '\'s'; })); }

  function clashWithMe() {
    var s = st.status;
    return !!(st.mine && st.mine.answered && ((s.clash && s.state === 'open') || (s.state === 'none' && st.size === 2 && typeof st.jan === 'string')));
  }
  function drawNote() {
    var n = $('plNote'), s = st.status;
    if (clashWithMe()) {
      var names = answeredOthers().map(firstName);
      n.textContent = tie('Your times and ' + apostrophes(names) + ' don\'t overlap yet. Could you add a few more? ' +
        (names.length === 1 ? names[0] + '\'s are' : 'Theirs are') + ' the tiles just below and the orange squares in the calendar.');
      n.hidden = false;
    } else if (s.state === 'none') {
      n.textContent = (st.size === 3 ? 'You\'ve all' : 'You\'ve both') + ' answered, but no time fits ' + (st.size === 3 ? 'all three of you' : 'you both') + ' yet. Could you add a few more?' +
        (s.near && s.near.length ? ' Closest: ' + s.near.map(function (x) { return x.when + ' (' + x.who.join(' and ') + ')'; }).join(', ') + '.' : '');
      n.hidden = false;
    } else n.hidden = true;
  }

  function fillMine() {
    picked = {};
    if (st.mine) st.mine.times.forEach(function (s) { picked[s] = true; });
    $('plFew').checked = !!(st.mine && st.mine.few);
    syncInputs();
    count();
  }

  function outcome() {
    var s = st.status, set = $('plSet'), lead = $('plDoneLead');
    var janLine = payload && payload.january === true && st.jan === 'yes' ? ' You\'re in for January too.' : '';
    $('plRate').hidden = rated || !!st.rated || !(st.mine && st.mine.answered);
    set.hidden = true; set.textContent = '';
    $('plChange').hidden = true; $('plReopen').hidden = true; $('plResend').hidden = true;
    var trio = st.size === 3;
    if (s.state === 'set') {
      $('plDoneTitle').textContent = s.two || s.fresh ? 'It\'s set 🧡' : 'You all decided on a time to meet 🧡';
      lead.textContent = 'I\'ve emailed ' + (trio ? 'all of you' : 'you both') + ' the details.' + janLine;
      set.appendChild(el('p', '', '🗓️ ')).appendChild(el('strong', '', s.when));
      var place = el('p', '', '📍 ');
      if (s.place) {
        place.appendChild(el('strong', '', s.place));
        place.appendChild(document.createTextNode(' (' + (isDefault(s.by) ? 'one of the standard places' : s.by + '\'s suggestion') + ')'));
      } else place.appendChild(document.createTextNode('No place yet: reply all to the email and agree on a spot.'));
      set.appendChild(place);
      set.hidden = false;

    } else if (s.state === 'agreed') {
      $('plDoneTitle').textContent = 'Lovely, you\'ve already agreed 🧡';
      lead.textContent = (s.by && s.by !== st.me.first ? s.by + ' let me know your group has agreed on a day. ' : '') + 'Enjoy your meetup!';
      $('plReopen').textContent = 'Open the planner again';
      $('plReopen').hidden = false;
    } else if (pairsChosen()) {
      $('plDoneTitle').textContent = 'Pairs it is 🧡';
      lead.textContent = tie('Thank you! I\'ll set up the pairs and email you the details soon.');
    } else if (clashWithMe()) {
      var names = answeredOthers().map(firstName), told = st.notified && st.notified.length ? st.notified : [];
      $('plDoneTitle').textContent = 'Saved, but no match yet';
      lead.textContent = tie('Your times and ' + apostrophes(names) + ' don\'t overlap yet.' +
        (told.length ? ' I\'ve emailed ' + and(told) + ' to add a few more.' : '') + ' Could you add a few too?');
      $('plChange').textContent = 'Add more times';
      $('plChange').hidden = false;
    } else if (s.state === 'none') {
      $('plDoneTitle').textContent = 'No time fits everyone yet';
      lead.textContent = (trio ? 'You\'ve all' : 'You\'ve both') + ' answered, but there isn\'t a time that works for ' + (trio ? 'all three of you' : 'you both') + '. Could you add a few more times?' +
        (s.near && s.near.length ? ' Closest: ' + s.near.map(function (x) { return x.when + ' (' + x.who.join(' and ') + ')'; }).join(', ') + '.' : '');
      $('plChange').textContent = 'Add more times';
      $('plChange').hidden = false;
    } else {
      $('plDoneTitle').textContent = 'Your answers are in 🧡';

      lead.textContent = st.solo ? tie('If your times fit someone who\'s still free in December, I\'ll match you and email you.' + janLine)
        : (s.waiting && s.waiting.length ? 'Waiting for ' + and(s.waiting) + '. ' : '') + 'As soon as everyone has answered, I\'ll email ' + (trio ? 'you all' : 'you both') + ' the time and the place.' + janLine;
      $('plChange').textContent = 'Change my answers';
      $('plChange').hidden = false;
    }
  }
  function toForm() {
    show('plForm');
    drawGroup(); drawDots(); drawPlaces(false); drawNote(); fillMine();
    dirty = false;
  }
  $('plChange').addEventListener('click', toForm);

  var linkBad = false;
  function badLink() { linkBad = true; show('plError'); }
  function take(res) {
    if (res && res.error === 'bad_link') { badLink(); return false; }
    if (!res || !res.people) return false;
    st = res;
    if (/^\d{4}-\d{2}-\d{2}$/.test(res.lastDay || '') && res.lastDay !== LAST_DAY) { LAST_DAY = res.lastDay; buildDays(); drawDays(); }
    return true;
  }

  var LOADING = 'Loading your group…', LOADING_NOTE = 'It\'s a bit slow, sometimes up to half a minute, so please be patient\u00a0:)';
  var slowTimer = null;
  function setLoading(on) {
    $('plForm').classList.toggle('is-loading', on);
    $('plFormEl').inert = on;
    $('plLoading').hidden = !on;
    $('plLoadingNote').hidden = !on;
    $('plLoadingText').textContent = LOADING_NOTE;
    clearTimeout(slowTimer);
    if (on) slowTimer = setTimeout(function () {
      if ($('plForm').classList.contains('is-loading') && $('plReloadWrap').hidden) $('plLoadingText').textContent = 'Still loading… Thank you for being patient\u00a0:) Please keep this page\u00a0open.';
    }, 12000);
  }
  function loadFailed() {
    clearTimeout(slowTimer);
    $('plLoading').hidden = true;
    $('plLoadingNote').hidden = true;
    $('plLead').textContent = 'Your group didn\'t load. Please try again, or reply to my email.';
    $('plReloadWrap').hidden = false;
  }
  $('plReload').addEventListener('click', function () {
    $('plReloadWrap').hidden = true;
    $('plLead').textContent = LOADING;
    setLoading(true);
    load(true);
  });

  function load(first) {
    return call({ token: token, step: 'load' }).then(function (res) {
      if (!take(res)) { if (first && !linkBad) loadFailed(); return; }
      if (first) setLoading(false);
      var closed = st.status.state === 'set' || st.status.state === 'agreed';
      if (first) {
        if (closed && confirming()) { show('plDone'); outcome(); return; }
        if (!$('plPairs').hidden) {
          if (pairsChosen()) { show('plDone'); outcome(); return; }
          if (!st.pairs) { toForm(); return; }
          $('plPairsLead').textContent = tie('Tap below and I\'ll set it up: you and ' + st.pairs.pal + ' meet on one of the days you both picked, and ' + st.pairs.pal + ' and ' + st.pairs.other + ' meet on one of theirs.');
        }
        if (confirming()) { drawGroup(); drawDots(); drawPlaces(dirty); drawNote(); if (!dirty) fillMine(); return; }
        var again = st.mine && st.mine.answered && (st.status.state === 'none' || clashWithMe());
        if (closed || (st.mine && st.mine.answered && !again)) { show('plDone'); outcome(); }
        else { drawGroup(); drawDots(); drawPlaces(dirty); drawNote(); if (!dirty) fillMine(); }
        return;
      }
      if (!$('plForm').hidden) {
        if (closed) { show('plDone'); outcome(); return; }
        drawDots(); drawPlaces(true); drawNote();
        if (!dirty) fillMine();
      } else if (!$('plDone').hidden && !saving) outcome();
    }).catch(function () {
      if (first) loadFailed();
    });
  }
  var polls = 0;
  setInterval(function () {
    if (linkBad || !st || document.visibilityState !== 'visible' || polls >= 40) return;
    polls++;
    load(false);
  }, 30000);

  var saving = false, payload = null;
  function save() {
    var lead = $('plDoneLead');
    saving = true;
    $('plResend').hidden = true; $('plChange').hidden = true; $('plReopen').hidden = true; $('plSet').hidden = true; $('plRate').hidden = true;
    $('plDoneTitle').textContent = 'Thank you 🧡';
    lead.textContent = 'Saving your answers…';
    $('plWait').hidden = false;
    call(payload).then(function (res) {
      saving = false;
      $('plWait').hidden = true;
      if (res && res.error === 'bad_link') return badLink();
      if (res && res.people) st = res;
      if (res && res.ok) return outcome();
      if (res && res.error === 'need_place') { toForm(); restore(); return placeError(and(others().map(function (p) { return p.first; })) + ' picked "Any place", so please suggest one.'); }
      if (res && res.error === 'already_set') return outcome();
      if (res && res.error === 'place') { toForm(); restore(); return placeError('Suggest a place, tap one, or tick "Any place works for me".'); }
      if (res && res.error === 'phone') { toForm(); restore(); return phoneError(); }
      if (res && res.error === 'times') { toForm(); restore(); $('plCount').textContent = 'Some of those times have gone: please pick at least 4 days and 6 times again.'; return; }
      throw new Error((res && res.error) || 'server');
    }).catch(function () {
      saving = false;
      $('plWait').hidden = true;
      lead.textContent = 'That didn\'t save. Please try again, or reply to my email instead.';
      $('plResend').hidden = false;
    });
  }

  function restore() {
    picked = {};
    payload.times.forEach(function (s) { picked[s] = true; });
    syncInputs();
    $('plPlace1').value = payload.places[0] || ''; $('plPlace2').value = payload.places[1] || '';
    $('plAny').checked = payload.any && !st.needPlace;
    $('plPhone').value = payload.phone || '';
    if (typeof payload.january === 'boolean') $('plJan').checked = payload.january;
    $('plFew').checked = payload.few === true;
    Array.prototype.forEach.call($('plOffer').querySelectorAll('input'), function (i) { i.checked = payload.works.indexOf(i.value) > -1; });
    anyState(); count();
  }
  $('plResend').addEventListener('click', save);

  $('plFormEl').addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('plSave').disabled) return;
    var places = [$('plPlace1').value.trim(), $('plPlace2').value.trim()].filter(Boolean);
    var any = $('plAny').checked && !$('plAnyBox').hidden, works = any ? [] : chosenWorks();
    if (!any && !places.length && !works.length) {
      return placeError(st && st.needPlace ? 'Please suggest a place: the others are happy with any.' : 'Suggest a place, tap one, or tick "Any place works for me".');
    }
    var phone = $('plPhone').value.replace(/\s+/g, ' ').trim();
    if (!phoneOk(phone)) return phoneError();
    payload = { token: token, step: 'save', times: mySlots(), places: any ? [] : places, works: works, any: any, phone: phone };
    if (!$('plJanBox').hidden) payload.january = $('plJan').checked;
    if (st && st.few) payload.few = $('plFew').checked;
    show('plDone');
    save();
  });

  var rated = false, stars = '';
  for (var n = 1; n <= 5; n++) {
    var lab = el('label', 'plan-star'), inp = el('input');
    inp.type = 'radio'; inp.name = 'stars'; inp.value = String(n);
    inp.setAttribute('aria-label', n + (n === 1 ? ' star' : ' stars'));
    var star = el('span');
    star.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';
    lab.appendChild(inp); lab.appendChild(star);
    $('plStars').appendChild(lab);
  }
  function rateReady() { $('plRateSend').disabled = !stars && !$('plRateText').value.trim(); }
  $('plStars').addEventListener('change', function (e) {
    stars = e.target.value;
    Array.prototype.forEach.call($('plStars').querySelectorAll('.plan-star'), function (l, i) { l.classList.toggle('is-on', i < Number(stars)); });
    rateReady();
  });
  $('plRateText').addEventListener('input', rateReady);
  $('plRate').addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('plRateSend').disabled) return;
    rated = true;
    $('plRate').hidden = true;
    $('plRateDone').hidden = false;
    call({ token: token, step: 'rate', stars: stars, text: $('plRateText').value }).catch(function () {});
  });

  function simple(step, question) {
    if (question && !window.confirm(question)) return;
    show('plDone');
    $('plDoneTitle').textContent = step === 'agreed' || step === 'pairs' ? 'Thank you 🧡' : 'Opening the planner again…';
    $('plDoneLead').textContent = 'One moment…';
    $('plSet').hidden = true; $('plChange').hidden = true; $('plReopen').hidden = true; $('plResend').hidden = true; $('plRate').hidden = true;
    $('plWait').hidden = false;
    call({ token: token, step: step }).then(function (res) {
      $('plWait').hidden = true;
      if (!take(res)) throw new Error('server');
      if (st.status.state === 'set' || st.status.state === 'agreed' || (step === 'pairs' && pairsChosen())) outcome(); else toForm();
    }).catch(function () {
      $('plWait').hidden = true;
      $('plDoneLead').textContent = 'That didn\'t go through. Please try again, or reply to my email instead.';
    });
  }
  $('plAgreed').addEventListener('click', function () {
    simple('agreed', 'Let Anna know your group has already agreed on a day? The planner closes for everyone in your group.');
  });
  $('plAgreeYes').addEventListener('click', function () { simple('agreed', null); });
  $('plAgreeNo').addEventListener('click', function () { if (st) toForm(); else show('plForm'); });
  $('plPairsYes').addEventListener('click', function () { simple('pairs', null); });
  $('plPairsNo').addEventListener('click', function () { if (st) toForm(); else show('plForm'); });

  $('plReopen').addEventListener('click', function () { simple('reopen', 'Open the planner again for your group?'); });

  var fakeSaved = null, fakePairs = false;
  function fake(p) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (preview === 'offline') return reject(new Error('offline'));
        if (preview === 'bad') return resolve({ ok: false, error: 'bad_link' });
        var trio = preview !== 'pair', d1 = DAYS[0], d2 = DAYS[1], d3 = DAYS[2], d4 = DAYS[3], d5 = DAYS[4], d6 = DAYS[5] || DAYS[4];
        var isla = preview === 'trio' || preview === 'first' || preview === 'far' || preview === 'clash' ? false : true;
        var s = {
          ok: true, test: false, size: trio ? 3 : 2, me: { first: 'Olivia', idx: 0 },
          people: [{ first: 'Olivia', name: 'Olivia Bennett', me: true, answered: false, times: [], any: false },
            { first: 'George', name: 'George Hartley', work: 'Growth Lead at Northwind', linkedin: 'https://www.linkedin.com/', email: 'george@example.com', phone: '+358 40 123 4567', answered: preview !== 'first' && preview !== 'far', times: preview === 'first' || preview === 'far' ? [] : [d1 + ' 5PM', d1 + ' 6PM', d2 + ' 12PM', d3 + ' 5PM', d4 + ' 4PM', d4 + ' 5PM', d5 + ' 11AM'], any: preview === 'need' }]
            .concat(trio ? [{ first: 'Isla', name: 'Isla Morgan', work: 'Content Marketing Manager at Example Oy', linkedin: 'https://www.linkedin.com/', email: 'isla@example.com', answered: isla, times: !isla ? [] : [d1 + ' 5PM', d3 + ' 5PM', d4 + ' 5PM', d4 + ' 6PM', d5 + ' 12PM', d5 + ' 1PM'], any: preview === 'need' }] : []),
          mine: null, activity: 'an after-work coffee', areas: preview === 'need' ? 'Espoo Keilaniemi' : preview === 'far' ? 'Tampere' : 'Helsinki centre', few: preview === 'far', deadline: /^d/.test(token) ? 'Monday 7 December' : '', jan: /^d/.test(token) ? (preview === 'keep' ? 'keep' : '') : undefined,
          offer: preview === 'need' || preview === 'far' ? [] : (/^d\d+-/.test(token) ? [{ name: 'Mall of Tripla, 4th floor, next to Jungle Juice Bar', by: 'default' }] : []).concat([{ name: 'Kamppi, 5th floor', by: 'default' }]).concat(preview === 'trio' ? [] : [{ name: 'Café Regatta', by: 'George' }]),
          defaultPlace: preview === 'need' || preview === 'far' ? '' : 'Kamppi, 5th floor', needPlace: preview === 'need',
          status: { state: 'open', waiting: trio && !isla ? ['Isla'] : [], near: [] }
        };
        if (preview === 'clash') {
          var mineT = [d1 + ' 11AM', d2 + ' 3PM', d2 + ' 4PM', d3 + ' 1PM', d4 + ' 12PM', d6 + ' 3PM'];
          s.people[0].answered = true; s.people[0].times = mineT;
          s.mine = { times: mineT, places: [], works: ['Kamppi, 5th floor'], any: false, answered: true, phone: '' };
          s.status.clash = ['Olivia', 'George'];
        }
        if (preview === 'set') s.status = { state: 'set', when: 'Thursday 3 December at 5PM', place: 'Kamppi, 5th floor', by: 'default' };
        if (preview === 'agreed') s.status = { state: 'agreed', by: 'George' };
        if (preview === 'fresh') s.status = { state: 'set', when: 'Monday 14 December at 6PM', place: 'Kamppi, 5th floor', by: 'default', fresh: true };
        if (preview === 'solo') { s.size = 1; s.people = s.people.slice(0, 1); s.solo = true; s.offer = [{ name: 'Kamppi, 5th floor', by: 'default' }]; }
        if (preview === 'none') s.status = { state: 'none', waiting: [], near: [{ when: dayLabel(d1) + ', 5PM', who: ['George', 'Isla'] }] };
        if (preview === 'none' && wantPairs) s.pairs = { chosen: fakePairs, pal: 'George', other: 'Isla' };
        if (p.step === 'pairs' && s.pairs) { fakePairs = true; s.pairs.chosen = true; }
        if (p.step === 'save') {
          fakeSaved = p;
          if (p.january === true && s.jan === '') s.jan = 'yes';
          s.saved = true;
          s.mine = { times: p.times, places: p.places, works: p.works, any: p.any, answered: true, phone: p.phone || '', few: p.few === true };
          s.people[0].answered = true; s.people[0].times = p.times;
          if (preview === 'pair') s.status = { state: 'set', when: 'Thursday 3 December at 5PM', place: p.works[0] || p.places[0] || 'Kamppi, 5th floor', by: p.works[0] ? 'George' : (p.places[0] ? 'Olivia' : 'default') };

          var ao = s.people.slice(1).filter(function (x) { return x.answered; });
          var fits = p.times.filter(function (t) { return ao.every(function (x) { return x.times.indexOf(t) > -1; }); });
          if (s.people.length > 1 && ao.length === s.people.length - 1 && fits.length && preview !== 'pair') {
            var fd = dayOf(fits[0].split(' ')[0]);
            s.status = { state: 'set', when: WDL[fd.getUTCDay()] + ' ' + fd.getUTCDate() + ' ' + MONTHS[fd.getUTCMonth()] + ' at ' + fits[0].split(' ')[1], place: p.works[0] || p.places[0] || 'Kamppi, 5th floor', by: p.works[0] ? 'default' : 'Olivia' };
          } else if (ao.length && ao.length < s.people.length - 1 && !fits.length) {
            s.status.clash = ['Olivia'].concat(ao.map(function (x) { return x.first; }));
            if (preview !== 'clash') s.notified = ao.map(function (x) { return x.first; });
          }
        } else if (fakeSaved) s.mine = { times: fakeSaved.times, places: fakeSaved.places, works: fakeSaved.works, any: fakeSaved.any, answered: true };
        if (p.step === 'reopen') s.status = { state: 'open', waiting: ['Olivia'], near: [] };
        if (p.step === 'agreed') s.status = { state: 'agreed', by: 'Olivia' };
        resolve(s);
      }, preview === 'slow' ? 6000 : 900);
    });
  }

  if (!preview && (!token || !AM.endpoint)) return badLink();
  show(wantAgreed ? 'plAgree' : wantPairs ? 'plPairs' : 'plForm');
  drawDays();
  setLoading(true);
  load(true);
})();

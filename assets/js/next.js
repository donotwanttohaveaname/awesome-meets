(function () {
  var AM = window.AM || {};
  var round = AM.round || {};
  var next = AM.nextRound || null;
  var open = !!(AM.state && AM.state() === 'open');
  var doc = document.documentElement;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function all(sel) { return [].slice.call(document.querySelectorAll(sel)); }

  function short(s) { return String(s || '').split(' ').map(function (w) { return /^\d/.test(w) ? w : w.slice(0, 3); }).join(' '); }
  var extra = (round.extraActivities || []).map(function (a) { return a.toLowerCase(); });
  var cut = String(round.closesShort || '').split(', ');
  var text = !open ? {} : {
    roundShort: round.closesShort ? (round.label ? round.label + ' round: sign up by ' : 'Sign up by ') + round.closesShort : '',
    signBy: round.closesShort ? (round.label ? round.label + ' round: sign up by' : 'Sign up by') : '',
    closesAt: round.closesShort || '',
    closesDay: cut[0] || '',
    matchedByShort: short(round.matchedByLong),
    meetWindow: round.meetWindow || '',
    cutoffLead: round.label ? (cut[1] ? cut[1] + ': the' : 'The') + ' cut-off for ' + round.label + '.' : '',
    cutoffText: 'I check every sign-up, then match everyone who’s in.' + (next ? ' Sign up after this and you’re in for\u00a0' + next.label + '.' : ' There’s a new round every\u00a0month.'),
    meetHow: 'You pick the day and the place together: lunch, an after-work coffee' + (extra.length ? ', a walk or a ' + extra[0].replace(' ', '\u00a0') + '.' : ' or a\u00a0walk.')
  };
  all('[data-nx]').forEach(function (n) { var v = text[n.getAttribute('data-nx')]; if (v) n.textContent = v; });

  var reply = document.getElementById('reply'), title = document.getElementById('replyTitle');
  var bars = all('.nx-bar[data-answer]');
  var flood = null, busy = false;

  function setAnswer(a) {
    doc.setAttribute('data-answer', a);
    title.textContent = title.getAttribute('data-' + a) || title.getAttribute('data-default');
    bars.forEach(function (b) {
      var on = b.getAttribute('data-answer') === a;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    track();
  }
  function toReply() {
    var head = document.querySelector('.nx-header');
    var sticky = head && getComputedStyle(head).position === 'sticky' ? head.offsetHeight : 0;
    window.scrollTo({ top: reply.getBoundingClientRect().top + window.scrollY - sticky, behavior: 'instant' });
    title.focus({ preventScroll: true });
  }
  function arrive() {
    reply._arrived = true;
    reply.classList.remove('nx-wait');
    reply.classList.remove('is-arriving');
    void reply.offsetWidth;
    reply.classList.add('is-arriving');
  }

  bars.forEach(function (bar) {
    bar.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (busy) return;
      setAnswer(bar.getAttribute('data-answer'));
      if (calm) { toReply(); return; }
      busy = true;

      var box = bar.getBoundingClientRect();
      var x = e.clientX || box.left + box.width / 2, y = e.clientY || box.top + box.height / 2;
      if (!flood) { flood = document.createElement('div'); flood.className = 'nx-flood'; flood.setAttribute('aria-hidden', 'true'); document.body.appendChild(flood); }
      flood.className = 'nx-flood';
      flood.style.setProperty('--x', x + 'px');
      flood.style.setProperty('--y', y + 'px');
      setTimeout(function () {
        flood.classList.add('is-on');
        setTimeout(function () {
          toReply();
          arrive();
          flood.classList.add('is-out');
          setTimeout(function () { flood.className = 'nx-flood'; busy = false; }, 260);
        }, 380);
      }, 220);
    });
  });

  var ask = document.getElementById('top'), head = document.querySelector('.nx-header');
  var theme = document.querySelector('meta[name="theme-color"]');
  var screens = all('.nx-ask, .nx-view'), lastTheme = '';
  function track() {
    if (!ask || !head) return;
    var sticky = getComputedStyle(head).position === 'sticky';
    var past = ask.getBoundingClientRect().bottom <= head.offsetHeight + 4;
    doc.classList.toggle('nx-past', past);
    if (!theme) return;
    var colour = '';
    if (sticky) colour = past ? '#FFFDFB' : '#FFD166';
    else {
      colour = '#FFD166';
      for (var i = 0; i < screens.length; i++) {
        var r = screens[i].getBoundingClientRect();
        if (r.top <= 1 && r.bottom > 1) { colour = getComputedStyle(screens[i]).backgroundColor; break; }
      }
      if (window.scrollY > 10 && screens.length && screens[screens.length - 1].getBoundingClientRect().bottom <= 1) colour = '#FFFFFF';
    }
    if (colour !== lastTheme) { theme.setAttribute('content', colour); lastTheme = colour; }
  }
  window.addEventListener('scroll', track, { passive: true });
  window.addEventListener('resize', track);
  track();

  var chat = document.querySelector('.nx-chat');

  var dock = document.getElementById('nxDock');
  if (dock && 'IntersectionObserver' in window) {
    dock.hidden = false;
    var seen = 0;
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen += e.isIntersecting ? 1 : (e.target._in ? -1 : 0); e.target._in = e.isIntersecting; });
      dock.classList.toggle('is-up', seen === 0);
    }, { threshold: 0.05 });
    all('#top, .nx-ticket, #where, .site-footer').forEach(function (n) { watch.observe(n); });
  }

  var canWatch = 'IntersectionObserver' in window, canChange = 'MutationObserver' in window, canMove = !calm && !!document.body.animate;

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C9.2 16.6 3.5 13.9 3.5 8.9 3.5 6.2 5.6 4.3 8 4.3c1.7 0 3.1.9 4 2.4.9-1.5 2.3-2.4 4-2.4 2.4 0 4.5 1.9 4.5 4.6 0 5-5.7 7.7-8.5 11.6z"/></svg>';
  var sky = null, heartColours = ['#FF8C42', '#FF5FA2', '#D11E6E', '#FF8C42'];
  function hearts(x, y, n, wide) {
    if (!canMove) return;
    if (!sky) { sky = document.createElement('div'); sky.className = 'nx-sky'; sky.setAttribute('aria-hidden', 'true'); document.body.appendChild(sky); }
    for (var i = 0; i < n; i++) (function (i) {
      var h = document.createElement('i'), size = 14 + Math.random() * 18;
      h.innerHTML = HEART;
      h.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + size + 'px;height:' + size + 'px;color:' + heartColours[i % heartColours.length];
      sky.appendChild(h);
      var angle = (-90 + (Math.random() - .5) * (wide || 110)) * Math.PI / 180, far = 70 + Math.random() * (wide ? 190 : 90);
      var dx = Math.cos(angle) * far, dy = Math.sin(angle) * far, turn = (Math.random() - .5) * 70;
      var run = h.animate([
        { transform: 'translate(-50%, -50%) scale(.2) rotate(0deg)', opacity: 0 },
        { transform: 'translate(calc(-50% + ' + (dx * .7).toFixed(1) + 'px), calc(-50% + ' + (dy * .7).toFixed(1) + 'px)) scale(1) rotate(' + (turn * .6).toFixed(1) + 'deg)', opacity: 1, offset: .3 },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + (dy - 26).toFixed(1) + 'px)) scale(.7) rotate(' + turn.toFixed(1) + 'deg)', opacity: 0 }
      ], { duration: 900 + Math.random() * 500, delay: i * 22, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'both' });
      run.onfinish = run.oncancel = function () { if (h.parentNode) h.parentNode.removeChild(h); };
    })(i);
  }
  function heartsFrom(el, n, wide) { var r = el.getBoundingClientRect(); hearts(r.left + r.width / 2, r.top + r.height / 2, n, wide); }

  all('.nx-msg').forEach(function (msg) {
    var who = msg.querySelector('.nx-who strong');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'nx-love';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Love this message' + (who ? ' from ' + who.textContent : ''));
    b.innerHTML = HEART;
    msg.appendChild(b);
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (!on) return;
      heartsFrom(b, 7);
      var bubble = msg.querySelector('blockquote, .nx-photo');
      if (bubble && canMove) bubble.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.2, 1.2, .4, 1)' });
    });
  });

  var happy = document.querySelector('.nx-why__last mark');
  if (happy) happy.addEventListener('click', function (e) { hearts(e.clientX, e.clientY, 9); });

  if (chat && canMove && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var aim = { x: 0, y: 0 }, now = { x: 0, y: 0 }, drifting = 0;
    var drift = function () {
      now.x += (aim.x - now.x) * .09;
      now.y += (aim.y - now.y) * .09;
      chat.style.setProperty('--mx', now.x.toFixed(3));
      chat.style.setProperty('--my', now.y.toFixed(3));
      drifting = Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) > .002 ? requestAnimationFrame(drift) : 0;
    };
    chat.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = chat.getBoundingClientRect();
      aim.x = (e.clientX - r.left) / r.width * 2 - 1;
      aim.y = (e.clientY - r.top) / r.height * 2 - 1;
      if (!drifting) drifting = requestAnimationFrame(drift);
    });
    chat.addEventListener('pointerleave', function () { aim.x = 0; aim.y = 0; if (!drifting) drifting = requestAnimationFrame(drift); });

    all('.nx-board .nx-msg').forEach(function (msg) {
      var hold = null, back = null;
      msg.addEventListener('dragstart', function (e) { e.preventDefault(); });
      msg.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.nx-love')) return;
        var at = (getComputedStyle(msg).translate || '').split(' ');
        hold = { x: e.clientX, y: e.clientY, ox: parseFloat(at[0]) || 0, oy: parseFloat(at[1]) || 0, moved: false };
        try { msg.setPointerCapture(e.pointerId); } catch (err) {}
      });
      msg.addEventListener('pointermove', function (e) {
        if (!hold) return;
        var dx = e.clientX - hold.x, dy = e.clientY - hold.y;
        if (!hold.moved) {
          if (Math.abs(dx) + Math.abs(dy) < 5) return;
          hold.moved = true;
          if (back) back.cancel();
          msg.classList.add('is-held');
        }
        msg.style.translate = (hold.ox + dx).toFixed(1) + 'px ' + (hold.oy + dy).toFixed(1) + 'px';
        msg.style.rotate = Math.max(-10, Math.min(10, dx * .045)).toFixed(2) + 'deg';
      });
      var drop = function () {
        if (!hold) return;
        var moved = hold.moved;
        hold = null;
        if (!moved) return;
        var from = msg.style.translate;
        msg.classList.remove('is-held');
        msg.style.translate = '';
        msg.style.rotate = '';
        back = msg.animate([{ translate: from, offset: 0 }], { duration: 720, easing: 'cubic-bezier(.3, 1.6, .45, 1)' });
      };
      msg.addEventListener('pointerup', drop);
      msg.addEventListener('pointercancel', drop);
    });
  }

  (function () {
    var box = document.getElementById('odds'), go = document.getElementById('oddsGo'), out = document.getElementById('oddsOut');
    if (!box || !go || !out) return;
    var items = [].slice.call(box.querySelectorAll('.nx-odds__all li')), word = out.firstElementChild, label = document.getElementById('oddsLabel'), say = document.getElementById('oddsSay');
    var tones = ['var(--pink)', 'var(--orange)', 'var(--pink)', 'var(--orange)'], leans = ['-2deg', '1.4deg', '-1.4deg', '.6deg'];
    var left = [], busy = false, first = true;
    var show = function (i) {
      word.innerHTML = items[i].innerHTML;
      out.classList.toggle('is-long', items[i].textContent.length > 20);
      box.style.setProperty('--tone', tones[i]);
      out.style.setProperty('--lean', leans[i]);
    };
    var again = function (c) { out.classList.remove('is-spin', 'is-hit'); void out.offsetWidth; out.classList.add(c); };
    var land = function (i) {
      show(i);
      again('is-hit');
      items.forEach(function (li) { li.classList.remove('is-new'); });
      items[i].classList.add('is-got', 'is-new');
      go.classList.remove('is-busy');
      go.classList.add('is-met');
      label.innerHTML = left.length ? 'Meet someone&nbsp;else' : 'Go&nbsp;again';
      say.textContent = 'It might lead to ' + items[i].textContent.replace(/\u00a0/g, ' ') + '.';
      heartsFrom(word, left.length ? 4 : 10);
      busy = false;
    };
    box.classList.add('is-on');
    go.hidden = false;
    go.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      if (!left.length) {
        items.forEach(function (li) { li.classList.remove('is-got', 'is-new'); });
        left = [0, 1, 2, 3];
      }

      var i = left.splice(first ? 2 : Math.floor(Math.random() * left.length), 1)[0], n = 0;
      first = false;
      go.classList.remove('is-met');
      go.classList.add('is-busy');
      if (calm) { land(i); return; }
      (function spin() {
        if (n++ > 7) { land(i); return; }
        show((i + n) % 4);
        again('is-spin');
        setTimeout(spin, 60 + n * 12);
      })();
    });
  })();

  var where = document.getElementById('where');
  if (where && canWatch && !calm) new IntersectionObserver(function (es) { where.classList.toggle('is-live', es[0].isIntersecting); }, { threshold: .3 }).observe(where);

  if (document.documentElement.getAttribute('data-am-state') !== 'open') all('.nx-places a').forEach(function (a) { a.setAttribute('href', '#reply'); });
  all('.nx-places li').forEach(function (li) {
    var last = 0;
    li.addEventListener('pointerenter', function () {
      var t = Date.now(), pair = li.querySelector('.nx-pair');
      if (t - last < 1500 || !pair) return;
      last = t;
      heartsFrom(pair, 3);
    });
  });

  function countUp(el) {
    var m = /^(\d+)(.*)$/.exec(el.textContent);
    if (!m || !canMove) return;
    var to = +m[1], num = document.createElement('span');
    num.className = 'nx-num';
    num.textContent = m[1];
    el.textContent = '';
    el.appendChild(num);
    el.appendChild(document.createTextNode(m[2]));
    num.style.width = num.getBoundingClientRect().width + 'px';
    num.textContent = '0';
    var ended = false;
    var end = function () { ended = true; num.textContent = m[1]; num.style.width = ''; };
    setTimeout(function () {
      var t0 = 0;
      requestAnimationFrame(function tick(t) {
        if (ended) return;
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / 1100);
        num.textContent = Math.round(to * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick); else end();
      });
    }, 300);
    setTimeout(end, 2000);
  }

  function arriveOn(nodes, onGo) {
    if (calm || !canWatch || !nodes.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.remove('nx-wait');
        e.target.classList.add('nx-go');
        if (onGo) onGo(e.target);
      });
    }, { rootMargin: '0px 0px -18% 0px' });
    nodes.forEach(function (n) {
      if (n.getBoundingClientRect().top < window.innerHeight * .92) return;
      n.classList.add('nx-wait');
      io.observe(n);
    });
  }
  arriveOn(all('.nx-view'), function (scene) {
    if (scene === reply) { scene.classList.remove('nx-go'); if (!reply._arrived) arrive(); }
    if (scene.id === 'said') all('.nx-answer strong').forEach(countUp);
  });
  arriveOn(all('.nx .prose > h2'));

  if (canWatch && !calm) {
    var pieces = all('.nx-board .nx-msg').filter(function (m) { return m.getBoundingClientRect().top > window.innerHeight * .92; });
    if (pieces.length) {
      var stick = new IntersectionObserver(function (entries) {
        var k = 0;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          stick.unobserve(e.target);
          e.target.style.setProperty('--wait', (k++ * .11).toFixed(2) + 's');
          e.target.classList.remove('nx-off');
          e.target.classList.add('nx-on');
        });
      }, { rootMargin: '0px 0px -10% 0px' });
      pieces.forEach(function (m) { m.classList.add('nx-off'); stick.observe(m); });
    }
  }

  var how = document.getElementById('how');
  if (how && canWatch && !calm) new IntersectionObserver(function (es) { how.classList.toggle('is-live', es[0].isIntersecting); }, { threshold: .3 }).observe(how);

  var askBars = all('.nx-ask .nx-bar');
  if (askBars.length && canMove) {
    var nudges = 0, nudgeTimer = 0;
    var stopNudge = function () { nudges = 9; clearTimeout(nudgeTimer); };
    var nudge = function () {
      if (nudges >= 3 || doc.hasAttribute('data-answer') || window.scrollY > 40) return;
      nudges++;
      askBars.forEach(function (b, i) {
        var arrow = b.querySelector('svg');
        if (arrow) arrow.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(0)' }], { duration: 620, delay: i * 130, easing: 'cubic-bezier(.3, 0, .2, 1)' });
      });
      nudgeTimer = setTimeout(nudge, 5200);
    };
    nudgeTimer = setTimeout(nudge, 3600);
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stopNudge, { once: true, passive: true }); });
    askBars.forEach(function (b) { b.addEventListener('pointerenter', stopNudge, { once: true }); });
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!canMove || !t || !t.matches || !t.matches('input[type="radio"], input[type="checkbox"]') || !t.checked) return;
    var face = t.closest('.am-chip') ? t.nextElementSibling : t.closest('.am-option');
    if (face) face.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1.03)', offset: .55 }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2, .9, .3, 1)' });
    if (face && t.name === 'keepIn' && t.value === 'yes') heartsFrom(face, 7);
  });
  var amForm = document.getElementById('amForm'), amSteps = all('.am-step');
  function activeStep() { var at = -1; amSteps.forEach(function (s, i) { if (s.classList.contains('is-active')) at = i; }); return at; }

  var way = all('.nx-way ol > li');
  function syncWay() {
    var box = document.getElementById('amDone'), sent = !!(box && !box.hidden), at = activeStep();
    document.body.classList.toggle('nx-later', at > 0 || sent);
    document.body.classList.toggle('nx-sent', sent);
    way.forEach(function (li, i) {
      var b = li.querySelector('button');
      li.setAttribute('data-state', sent || i < at ? 'done' : (i === at ? 'now' : 'next'));
      b.disabled = sent || i >= at;
      if (i === at && !sent) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }
  way.forEach(function (li, i) {
    li.querySelector('button').addEventListener('click', function () {
      var back = document.getElementById('amBack');
      for (var n = activeStep() - i; back && n > 0; n--) back.click();
    });
  });
  if (amForm && amSteps.length) {
    var lastStep = activeStep();
    syncWay();
    if (canChange) new MutationObserver(function () {
      var at = activeStep();
      if (at < 0 || at === lastStep) return;
      var from = at > lastStep ? 30 : -30;
      lastStep = at;
      syncWay();

      if (window.matchMedia('(min-width: 901px)').matches) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      if (canMove) amSteps[at].animate([{ opacity: 0, transform: 'translateX(' + from + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }).observe(amForm, { attributes: true, attributeFilter: ['class'], subtree: true });
  }

  var amDone = document.getElementById('amDone');
  if (amDone && canChange) new MutationObserver(function () {
    var ok = document.getElementById('amDoneOk');
    syncWay();
    if (amDone.hidden) { amDone._cheered = false; return; }
    if (amDone._cheered || !ok || ok.hidden) return;
    amDone._cheered = true;
    setTimeout(function () { heartsFrom(document.getElementById('amDoneTitle') || amDone, 22, 320); }, 450);
  }).observe(amDone, { attributes: true, attributeFilter: ['hidden'] });
  if (canChange) all('.js-waitlist, .js-citylist').forEach(function (w) {
    new MutationObserver(function () {
      if (!w.classList.contains('is-done') || w._cheered) return;
      w._cheered = true;
      heartsFrom(w.querySelector('.nx-form__done, .am-wait__done') || w, 14, 200);
    }).observe(w, { attributes: true, attributeFilter: ['class'] });
  });
})();

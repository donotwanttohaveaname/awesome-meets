(function () {
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  var now = new Date();
  var today = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cards = all('.ev').filter(function (c) {
    if (c.hasAttribute('data-keep') || c.getAttribute('data-end') >= today) return true;
    all('a[href="#' + c.id + '"]').forEach(function (a) { var li = a.closest('li'); if (li) li.hidden = true; });
    c.remove();
    return false;
  });
  var pick = document.querySelector('.ev-pick');
  if (pick && !pick.hasAttribute('data-keep') && pick.getAttribute('data-end') < today) pick.hidden = true;
  var months = all('.ev-month');

  var bar = document.getElementById('filter'), count = document.getElementById('count');
  var where = '', only = {};
  function shown() { return cards.filter(function (c) { return !c.hidden; }); }
  function draw() {
    cards.forEach(function (c) {
      c.hidden = !!(where && c.getAttribute('data-where') !== where) || !!(only.free && !c.hasAttribute('data-free')) || !!(only.english && !c.hasAttribute('data-english')) || !!(only.trip && !c.hasAttribute('data-trip'));
    });
    months.forEach(function (m) { m.hidden = !all('.ev', m).some(function (c) { return !c.hidden; }); });
    var n = shown().length;
    if (count) count.textContent = n === 1 ? '1 event' : n ? n + ' events' : 'Nothing fits all of that. Try one filter less.';
  }
  if (bar) {
    bar.hidden = false;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-where')) {
        where = b.getAttribute('data-where');
        all('[data-where]', bar).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      } else {
        var k = b.getAttribute('data-only');
        only[k] = !only[k];
        b.setAttribute('aria-pressed', String(only[k]));
      }
      draw();
    });
  }
  draw();

  var dice = document.getElementById('dice'), last = null;
  if (dice && cards.length > 1) {
    dice.hidden = false;
    dice.addEventListener('click', function () {
      var from = shown().length ? shown() : cards;
      var pool = from.length > 1 ? from.filter(function (c) { return c !== last; }) : from;
      if (last) last.classList.remove('is-picked');
      last = pool[Math.floor(Math.random() * pool.length)];
      last.hidden = false;
      last.closest('.ev-month').hidden = false;
      last.classList.add('is-picked');
      last.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
      last.setAttribute('tabindex', '-1');
      last.focus({ preventScroll: true });
    });
  }

  function esc(t) { return String(t).replace(/([\\;,])/g, '\\$1'); }
  function plus(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + 1)).toISOString().slice(0, 10).replace(/-/g, ''); }
  all('[data-cal]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      var c = b.closest('[data-start]'), s = c.getAttribute('data-start');
      var file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Awesome Meets//Events//EN', 'BEGIN:VEVENT',
        'UID:' + s + '-' + c.getAttribute('data-name').replace(/\W+/g, '').toLowerCase() + '@awesomemeets.com',
        'DTSTAMP:' + now.toISOString().replace(/[-:]|\.\d+/g, ''),
        'DTSTART;VALUE=DATE:' + s.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + plus(c.getAttribute('data-end')),
        'SUMMARY:' + esc(c.getAttribute('data-name')), 'LOCATION:' + esc(c.getAttribute('data-place')),
        'DESCRIPTION:' + esc('Check the event page for times and changes: ' + c.getAttribute('data-url')),
        'URL:' + c.getAttribute('data-url'), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }));
      a.download = c.getAttribute('data-name').replace(/[^\wäöåÄÖÅ]+/g, '-').replace(/^-|-$/g, '') + '.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  });
})();

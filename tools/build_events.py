#!/usr/bin/env python3
import datetime
import html
import json
import pathlib
import re
import sys
from zoneinfo import ZoneInfo
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import build_pages as shell
DATA = json.loads((ROOT / 'tools/events.json').read_text(encoding='utf-8'))
TODAY = sys.argv[sys.argv.index('--today') + 1] if '--today' in sys.argv else datetime.datetime.now(ZoneInfo('Europe/Helsinki')).date().isoformat()
SITE = shell.SITE
MONTHS = 'January February March April May June July August September October November December'.split()
DAYS = 'Mon Tue Wed Thu Fri Sat Sun'.split()
HOME = ('Helsinki', 'Espoo', 'Vantaa', 'Helsinki region')
e = html.escape
AUTHOR = {'@type': 'Person', 'name': 'Anna Pogrebniak', 'url': 'https://www.linkedin.com/in/annapogrebniak/', 'jobTitle': 'Founder of The Awesome Marketers', 'sameAs': ['https://fractionalb2bsaasmarketing.com/']}
CITY_PAGES = ['Helsinki', 'Espoo', 'Tampere', 'Turku', 'Oulu', 'Jyväskylä', 'Lahti']
LANDS = {'Iceland': {'code': 'IS', 'city': 'Reykjavík', 'page': 'networking-reykjavik', 'seen': 60, 'near': ['Reykjavík', 'Kópavogur', 'Garðabær', 'Hafnarfjörður']}, 'Estonia': {'code': 'EE', 'city': 'Tallinn', 'page': 'networking-tallinn', 'seen': 120, 'near': ['Tallinn', 'Tartu']}, 'Sweden': {'code': 'SE', 'city': 'Stockholm', 'page': 'networking-stockholm', 'seen': 160, 'near': ['Stockholm', 'Solna', 'Bro', 'Kista', 'Nacka', 'Sundbyberg']}, 'Denmark': {'code': 'DK', 'city': 'Copenhagen', 'page': 'networking-copenhagen', 'seen': 130, 'near': ['Copenhagen', 'Frederiksberg', 'Brøndby', 'Gentofte', 'Hellerup', 'Kastrup', 'Lillerød', 'Kongens Lyngby', 'Lyngby', 'Ballerup', 'Hvidovre']}, 'Norway': {'code': 'NO', 'city': 'Oslo', 'page': 'networking-oslo', 'seen': 110, 'near': ['Oslo', 'Asker', 'Fornebu', 'Gardermoen', 'Kløfta', 'Lillestrøm', 'Lysaker', 'Bærum']}, 'Belgium': {'code': 'BE', 'city': 'Ghent', 'page': 'networking-ghent', 'seen': 220, 'new': 'Belgium'}, 'Netherlands': {'code': 'NL', 'city': 'Amsterdam', 'page': '', 'seen': 250, 'new': 'the Netherlands'}, 'Ireland': {'code': 'IE', 'city': 'Dublin', 'page': '', 'seen': 125, 'new': 'Ireland'}, 'United Kingdom': {'code': 'GB', 'city': 'London', 'page': '', 'seen': 250, 'new': 'London', 'said': 'London'}, 'Germany': {'code': 'DE', 'city': 'Berlin', 'page': '', 'seen': 180, 'new': 'Berlin', 'said': 'Berlin', 'near': ['Berlin', 'Potsdam', 'Berlin-Brandenburg'], 'all': 400}, 'France': {'code': 'FR', 'city': 'Paris', 'page': '', 'seen': 190, 'new': 'France'}, 'Spain': {'code': 'ES', 'city': 'Madrid', 'page': '', 'seen': 190, 'new': 'Spain'}, 'Poland': {'code': 'PL', 'city': 'Warsaw', 'page': '', 'seen': 170, 'new': 'Poland'}, 'Portugal': {'code': 'PT', 'city': 'Lisbon', 'page': '', 'seen': 110, 'new': 'Portugal'}, 'Italy': {'code': 'IT', 'city': 'Milan', 'page': '', 'seen': 190, 'new': 'Italy'}, 'Austria': {'code': 'AT', 'city': 'Vienna', 'page': '', 'seen': 130, 'new': 'Austria'}, 'Czech Republic': {'code': 'CZ', 'city': 'Prague', 'page': '', 'seen': 150, 'new': 'the Czech Republic'}, 'Greece': {'code': 'GR', 'city': 'Athens', 'page': '', 'seen': 100, 'new': 'Greece'}, 'Romania': {'code': 'RO', 'city': 'Bucharest', 'page': '', 'seen': 100, 'new': 'Romania'}, 'Hungary': {'code': 'HU', 'city': 'Budapest', 'page': '', 'seen': 60, 'new': 'Hungary'}}
THE = {'Netherlands': 'the Netherlands', 'United Kingdom': 'the United Kingdom', 'Czech Republic': 'the Czech Republic'}

def the(name):
    return THE.get(name, name)

def d(iso):
    return datetime.date.fromisoformat(iso)

def day(iso, year=False):
    x = d(iso)
    return '%d %s%s' % (x.day, MONTHS[x.month - 1], ' %d' % x.year if year else '')

def when(ev):
    a, b = (d(ev['start']), d(ev['end']))
    if a == b:
        return day(ev['start'])
    return '%d to %s' % (a.day, day(ev['end'])) if a.month == b.month else '%s to %s' % (day(ev['start']), day(ev['end']))

def ahead():
    out = []
    for ev in DATA['events']:
        ev = dict(ev)
        if ev.get('dates'):
            left = [x for x in ev['dates'] if x >= TODAY]
            if not left:
                continue
            ev['start'] = ev['end'] = left[0]
            ev['later'] = left[1:]
        if ev['end'] >= TODAY:
            out.append(ev)
    return sorted(out, key=lambda x: (x['start'], x['name']))

def language(ev):
    if ev.get('lang'):
        return 'In ' + ev['lang']
    return 'Event page in ' + ev['page_lang'] if ev.get('page_lang') else ''

def join(items, last='and'):
    return items[0] if len(items) == 1 else ', '.join(items[:-1]) + ' %s ' % last + items[-1]

def tile(ev):
    a, b = (d(ev['start']), d(ev['end']))
    across = a.month != b.month
    span = str(a.day) if a == b or across else '%d-%d' % (a.day, b.day)
    week = 'to %d %s' % (b.day, MONTHS[b.month - 1][:3]) if across else DAYS[a.weekday()] if a == b else '%s to %s' % (DAYS[a.weekday()], DAYS[b.weekday()])
    return '<p class="ev-tile%s" aria-hidden="true"><span>%s</span><b>%s</b><span>%s</span></p>' % (' ev-tile--wide' if a != b and (not across) else '', MONTHS[a.month - 1][:3], span, week)
PRICE_SAME = {'': 'See the event page', 'Not shown, check the event page': 'See the event page', 'Not shown, check the sign-up page': 'See the event page', 'Not shown, ask who can come': 'See the event page', 'You register with the organiser': 'See the event page', 'Tickets are on the event page': 'See the event page', 'Paid, the price isn’t on the page': 'Paid, see the event page', 'Paid, the page doesn’t show how much': 'Paid, see the event page', 'Paid, see the ticket shop': 'Paid, see the event page', 'Not published yet': 'Not on sale yet', '2027 prices aren’t out': 'Not on sale yet', '2027 fees aren’t out': 'Not on sale yet', 'Tickets aren’t out yet': 'Not on sale yet', 'Tickets aren’t on sale yet': 'Not on sale yet', 'Seats for 2027 aren’t announced yet': 'Not on sale yet', 'Tallinn prices aren’t out': 'Not on sale yet', 'Not published, you can register your interest': 'Not on sale yet, you can register your interest', 'Paid, the price isn’t out yet': 'Paid, not on sale yet', 'Not on sale yet, there’s a waiting list': 'Not on sale yet, there’s a waiting list', 'No fee on the sign-up page': 'Free, sign up first', 'No fee on the sign-up page. You pay your own lunch': 'Free, sign up first. You pay for your own lunch', 'You pay your own skates and drinks': 'You pay for your own skates and drinks', 'About $287 when we checked': 'About $287', 'Was €169 as an early bird, students €59': 'Students €59, others see the event page', 'Free in 2026, not announced for 2027': 'Free in 2026', 'Each event has its own': 'Each host decides', 'Not shown. You apply, and each place is confirmed': 'You apply, and the organiser confirms each place', 'Not shown, cheaper until 29 January': 'Paid, cheaper until 29 January', 'Free, you apply on Luma': 'Free, by application', 'Free, the host approves each guest': 'Free, by application', 'Free, the hosts approve each ticket': 'Free, by application', 'Free, apply for a place': 'Free, by application', 'Free, but a no-show costs €50': 'Free, but €50 if you don’t show up', 'Free for professionals who register': 'Free for professionals who sign up', 'Free for professionals, sign up first': 'Free for professionals who sign up', 'DKK 0 to 950': 'Free to DKK 950', 'About DKK 6,025': 'DKK 6,025', 'From €1,295, check the page': 'From €1,295', 'Early bird until 5 February': 'Paid, cheaper until 5 February', 'Early bird until 16 April': 'Paid, cheaper until 16 April', '2027 prices aren’t out. It was €200 to €250 in 2026': 'Not on sale yet. It was €200 to €250 in 2026', '2027 prices aren’t out. You apply for a pass': 'Not on sale yet. You apply for a pass', 'You need an industry accreditation, 2027 prices aren’t out': 'You need an industry accreditation. Not on sale yet', 'The fair is free if you sign up, the conference isn’t': 'The fair is free if you sign up. The conference is paid'}

def price(text):
    text = PRICE_SAME.get(text or '', text or '')
    text = re.sub('\\b([\\d,]+(?: to [\\d,]+)?) ISK\\b', 'ISK \\1', text)
    text = text.replace('until the end of 2026', 'until 31 December 2026')

    def gone(m):
        mo = MONTHS.index(m.group(2)) + 1
        year = int(m.group(3)) if m.group(3) else 2026 if mo >= 10 else 2027
        return '%d-%02d-%02d' % (year, mo, int(m.group(1))) < TODAY
    date = '(\\d{1,2}) (%s)(?: (\\d{4}))?' % '|'.join(MONTHS)
    parts, out, drop_then = ([x.strip() for x in text.split(', ')], [], False)
    for i, part in enumerate(parts):
        if drop_then and part.startswith('then '):
            part = part[5:]
            if '+ VAT' in parts[i - 1] and 'VAT' not in part:
                part += ' + VAT'
        drop_then = False
        m = re.search('(?:until|by) ' + date, part)
        if m and gone(m):
            drop_then = True
            continue
        out.append(part)
    text = ', '.join(out)
    if not text:
        return 'Paid, see the event page'
    return text[0].upper() + text[1:]

def facts(ev):
    rows = [('When', '<time datetime="%s">%s</time>%s' % (ev['start'], when(ev), ', ' + e(ev['time'][0].lower() + ev['time'][1:]) if ev.get('time') else '')), ('Where', e((ev['venue'] + ', ' if ev.get('venue') else '') + ev['city']))]
    if ev.get('people'):
        rows.append(('People', e(ev['people'])))
    rows.append(('Price', e(price(ev.get('price')))))
    if language(ev):
        rows.append(('Language', e(language(ev))))
    if ev.get('later'):
        rows.append(('Also on', e(join([day(x) for x in ev['later']]))))
    return '<dl class="ev-facts">%s</dl>' % ''.join(('<div><dt>%s</dt><dd>%s</dd></div>' % r for r in rows))

def links(ev):
    n = e(ev['name'])
    return '<p class="ev-links"><a class="ev-go" href="%s" target="_blank" rel="noopener">Event page<span class="ev-sr"> of %s</span></a><button class="ev-cal" type="button" data-cal hidden>Add to calendar<span class="ev-sr">: %s</span></button></p>' % (e(ev['url']), n, n)
TRIP = None

def trip(ev):
    return bool(TRIP) and TRIP in ev.get('pages', [])

def attrs(ev):
    english = 'English' in (ev.get('lang') or ev.get('page_lang') or '')
    return 'data-start="%s" data-end="%s" data-where="%s"%s%s data-name="%s" data-place="%s" data-url="%s"' % (ev['start'], ev['end'], 'helsinki' if ev['city'] in HOME else country(ev).lower(), ' data-free' if ev.get('free') else '', (' data-english' if english else '') + (' data-trip' if trip(ev) else ''), e(ev['name']), e((ev['venue'] + ', ' if ev.get('venue') else '') + ev['city']), e(ev['url']))

def card(ev, star=False, level=3):
    return '      <article class="ev%s" id="%s" %s>\n        %s\n        <div class="ev-body">\n          <h%d>%s</h%d>%s\n          <p class="ev-text">%s</p>\n          %s\n          %s\n        </div>\n      </article>\n' % (' ev--star' if star else '', ev['id'], attrs(ev), tile(ev), level, e(ev['name']), level, '\n          <p class="ev-trip">Worth a trip</p>' if trip(ev) else '', e(ev['text']), facts(ev), links(ev))

def schema_item(ev, n, url):
    return {'@type': 'ListItem', 'position': n, 'name': ev['name'], 'url': url + '#' + ev['id']}
ALSO = {'marketing-sales-events-helsinki-finland': '        <p class="ev-how">If you work in marketing: <a href="https://themarketingsalary.com/finland/">The Marketing Salary</a> shows what open marketing job ads in Finland ask for and what they pay, next to 30 other European&nbsp;countries.</p>\n'}

def questions(g, everything):
    still, out = ({x['id'] for x in everything}, [])
    for x in g['faq']:
        left = [(t, ids) for t, ids in x['a'] if all((i in still for i in ids))]
        if left and (any((ids for t, ids in left)) or not any((ids for t, ids in x['a']))):
            out.append((x['q'], ' '.join((t for t, ids in left))))
    return out

def lower(t):
    return t[0].lower() + t[1:] if t[:2] not in ('VI',) else t

def number(t):
    m = re.search('\\d[\\d,]*', t or '')
    return int(m.group(0).replace(',', '')) if m else 0

def size(t):
    n = '{:,}'.format(number(t))
    return n + '+' if '+' in t.split(' ')[0] or t.startswith('Over') else n

def biggest(evs):
    c = [x for x in evs if x.get('people') and number(x['people']) >= 500]
    return max(c, key=lambda x: number(x['people'])) if c else None

def country(x):
    return x.get('country', 'Finland')

def bars(text, g, europe=False):
    if country(g) == 'Finland' and (not europe):
        title = 'Sign up for the next&nbsp;round'
        small = ('%s Sign up by <span data-am="closesLong">the cut-off date</span> and your match arrives by <span data-am="matchedByLong">the match&nbsp;date</span>.' if g.get('place') == 'Helsinki' else '%s Sign up by <span data-am="closesLong">the cut-off date</span> and I’ll email you by <span data-am="matchedByLong">the match&nbsp;date</span>. In the Helsinki region a match is&nbsp;guaranteed.') % text
    else:
        title = 'Join the&nbsp;community'
        small = '%s I can’t say yet when someone else near you will join, but once they do, I’ll happily match&nbsp;you.' % text
    return '      <div class="nx-bars">\n        <a class="nx-bar nx-bar--tall" href="../../join/" data-show="open" hidden>\n          <span><b>%s</b><small>%s</small></span>\n          %s\n        </a>\n        <a class="nx-bar nx-bar--tall" href="../../#reply" data-show="waitlist">\n          <span><b>Join the waitlist for <span data-am="label">the next round</span></b><small>%s</small></span>\n          %s\n        </a>\n      </div>' % (title, small, shell.ARROW, text, shell.ARROW)

def write(path, text):
    f = ROOT / path / 'index.html'
    f.parent.mkdir(parents=True, exist_ok=True)
    old = f.read_text(encoding='utf-8') if f.exists() else ''
    if old != text:
        f.write_text(text, encoding='utf-8')
        print('written', path)

def deep(text, levels):
    return text if levels == 1 else re.sub('(href|src)="\\.\\./', '\\1="../../', text)

def with_assets(head):
    v = re.search('next\\.css\\?v=([0-9.]+)', head).group(1)
    return re.sub('(<link rel="stylesheet" href="((?:\\.\\./)+)assets/css/next\\.css\\?v=[0-9.]+">)', '\\1\\n  <link rel="stylesheet" href="\\2assets/css/events.css?v=%s">' % v, head)

def foot(levels):
    f = deep(shell.FOOT, levels)
    v = re.search('next\\.js\\?v=([0-9.]+)', f).group(1)
    up = '../' * levels
    return re.sub('(<script src="(?:\\.\\./)+assets/js/next\\.js\\?v=[0-9.]+"></script>)', '\\1\\n<script src="%sassets/js/events.js?v=%s"></script>' % (up, v), f)

def filters(g, evs):
    english = sum((1 for x in evs if 'English' in (x.get('lang') or x.get('page_lang') or '')))
    b = lambda g, v, t, on=False: '<button type="button" data-%s="%s" aria-pressed="%s">%s</button>' % (g, v, 'true' if on else 'false', t)
    return '  <div class="ev-filter" id="filter" hidden>\n    <div class="nx-wrap ev-filter__in">\n%s      <div role="group" aria-label="Only show">%s</div>\n      <p role="status" id="count"></p>\n    </div>\n  </div>\n' % ('' if town(g) else '      <div role="group" aria-label="Where">%s</div>\n' % (b('where', '', 'All of Finland', True) + b('where', 'helsinki', 'Helsinki region') + b('where', 'finland', 'Outside Helsinki')), ('' if all((x.get('free') for x in evs)) else b('only', 'free', 'Free')) + (b('only', 'english', 'English event page') if 0 < english < len(evs) else '') + (b('only', 'trip', 'Worth a trip') if g.get('trip') else ''))

def again(evs, m):
    return [(x, t) for x in evs for t in x.get('later', []) if t[:7] == m]

def months_of(evs):
    return sorted({x['start'][:7] for x in evs} | {t[:7] for x in evs for t in x.get('later', [])})

def short(ev):
    return ev['name'].split(', ')[0]

def count(n, noun):
    return '%d %s%s' % (n, noun, '' if n == 1 else 's')

def by_month(g, evs):
    out = []
    for m in months_of(evs):
        here, back = ([x for x in evs if x['start'][:7] == m], again(evs, m))
        name, n = (MONTHS[int(m[5:]) - 1], len(here) + len(back))
        home = sum((1 for x in here + [x for x, t in back] if x['city'] in HOME))
        where = ', all in the Helsinki region' if home == n and n > 1 else ', in the Helsinki region' if home == n else ', %d of them in the Helsinki region' % home if home else ', outside the Helsinki region'
        lead = '<p class="ev-lead">%s in %s in %s %s%s.</p>' % (count(n, g['noun']), the(place(g)), name, m[:4], '' if town(g) else where)
        more = '      <p class="ev-again">Back again this month: %s.</p>\n' % join(['<a href="#%s">%s</a> on %s' % (x['id'], e(short(x)), day(t)) for x, t in back]) if back else ''
        out.append('  <section class="ev-month" id="%s" aria-labelledby="%sT">\n    <div class="nx-wrap ev-month__in">\n      <div class="ev-month__side"><h2 id="%sT">%s <span>%s</span></h2>%s</div>\n      <div class="ev-list">\n%s%s      </div>\n    </div>\n  </section>\n' % (name.lower(), name.lower(), name.lower(), name, m[:4], lead, ''.join((card(x, x['id'] in g['stars']) for x in here)), more))
    return ''.join(out)

def year(g, evs):
    cells = ''
    for i, name in enumerate(MONTHS, 1):
        m = '%d-%02d' % (DATA['year'], i)
        here = [x for x in evs if x['start'][:7] == m] + [x for x, t in again(evs, m)]
        if not here:
            cells += '        <li class="ev-mo ev-mo--0"><b>%s</b><span>%s</span></li>\n' % (name, 'Over for this year' if m < TODAY[:7] else 'Nothing yet')
            continue
        rank = {x: n for n, x in enumerate(g['picks'] + g['stars'])}
        top = min(here, key=lambda x: (rank.get(x['id'], 99), -number(x.get('people') or '')))
        cells += '        <li class="ev-mo ev-mo--%d"><a href="#%s"><b>%s</b><strong>%s</strong><span>%s</span></a></li>\n' % (3 if len(here) >= 6 else 2 if len(here) >= 3 else 1, name.lower(), name, count(len(here), 'event'), e(short(top)))
    return '  <section class="ev-year" id="calendar" aria-labelledby="calTitle">\n    <div class="nx-wrap">\n      <h2 id="calTitle">%ss in %s, month by&nbsp;month</h2>\n      <ol class="ev-mos">\n%s      </ol>\n    </div>\n  </section>\n\n' % (g['noun'][0].upper() + g['noun'][1:], the(place(g)), cells)

def anna(g):
    return '  <section class="ev-said" aria-labelledby="pitchTitle">\n    <div class="nx-wrap">\n      <figure>\n        <img src="../../assets/img/meetup-anna.jpg" width="1400" height="1050" loading="lazy" decoding="async" alt="Anna Pogrebniak and another woman smiling at a café table, a glass of mint tea between them.">\n        <div>\n          <h2 id="pitchTitle">When did you last meet someone who isn’t a&nbsp;colleague?</h2>\n          <p class="ev-said__what"><strong>Awesome&nbsp;Meets</strong> is monthly <span class="ev-keep">one-to-one</span> networking. %s for a proper conversation over lunch, coffee or a&nbsp;walk.</p>\n%s\n        </div>\n      </figure>\n    </div>\n  </section>\n\n' % ('Every month I introduce you to someone new' if country(g) == 'Finland' else 'Tell me what you do and who you’d like to meet, and I introduce you to someone new near you', bars('It takes a couple of minutes.', g))

def member(g):
    r = shell.DATA['reviews'][g['review']]
    who = shell.DATA['people'][r['who']]
    return '  <section class="ev-said ev-said--member" aria-label="What someone said after an Awesome Meet">\n    <div class="nx-wrap">\n      <figure>\n        <blockquote><p>“%s”</p></blockquote>\n        <figcaption>%s, %s, after meeting a match from Awesome&nbsp;Meets</figcaption>\n      </figure>\n    </div>\n  </section>\n\n' % (r['text'], who['name'], who['role'])

def spot(g, ev, word=' in '):
    if country(g) != 'Finland' and ev['city'] == (place(g) if 'new' in LANDS[country(g)] or whole(g) else LANDS[country(g)]['city']):
        return ''
    return word + e(ev['city'].replace('Helsinki region', 'the Helsinki region'))

def brief(g, evs):
    home = [x for x in evs if x['city'] in HOME]
    free = [x for x in evs if x.get('free')]
    top = biggest(evs)
    per = {m: len([x for x in evs if x['start'][:7] == m]) + len(again(evs, m)) for m in months_of(evs)}
    busy = max(per, key=per.get)
    said = ['%s %s %s with a confirmed date still ahead in %d%s.' % ('The Helsinki region' if place(g) == 'Helsinki' else the(place(g))[0].upper() + the(place(g))[1:], 'have' if ' and ' in place(g) else 'has', count(len(evs), g['noun']), DATA['year'], '' if town(g) else ', and %d of them are in the Helsinki region' % len(home))]
    if top:
        said.append('The biggest is %s%s on %s: %s.' % (e(short(top)), spot(g, top) if country(g) != 'Finland' else ' in ' + top['city'], when(top).replace(' ', '&nbsp;'), e(lower(top['people']))))
    if 1 < len(free) < len(evs):
        said.append('%d of the %d are free, for example %s.' % (len(free), len(evs), join(['%s%s' % (e(short(x)), spot(g, x) if country(g) != 'Finland' else ' in ' + x['city']) for x in sorted(free, key=lambda x: x['id'] not in g['stars'])[:2]])))
    if per[busy] > 2:
        said.append('%s is the busiest month, with %s.' % (MONTHS[int(busy[5:]) - 1], count(per[busy], 'event')))
    big = sorted([x for x in evs if number(x.get('people') or '') >= 100], key=lambda x: -number(x['people']))[:6]
    table = '        <div class="ev-table"><table>\n          <caption>The biggest %ss in %s in %d</caption>\n          <thead><tr><th scope="col">Event</th><th scope="col">Date</th><th scope="col">City</th><th scope="col">People</th></tr></thead>\n          <tbody>\n%s          </tbody>\n        </table></div>\n' % (g['noun'], the(place(g)), DATA['year'], ''.join(('            <tr><th scope="row"><a href="#%s">%s</a></th><td>%s</td><td>%s</td><td>%s</td></tr>\n' % (x['id'], e(short(x)), when(x).replace(' ', '&nbsp;'), e(x['city']), size(x['people'])) for x in big))) if len(big) > 2 else ''
    return '  <section class="ev-brief" id="short" aria-labelledby="shortTitle">\n    <div class="nx-wrap ev-brief__in">\n      <div>\n        <h2 id="shortTitle">%ss in %s, in&nbsp;short</h2>\n        <ul>%s</ul>\n      </div>\n%s    </div>\n  </section>\n\n' % (g['noun'][0].upper() + g['noun'][1:], the(place(g)), ''.join(('<li>%s</li>' % x for x in said)), table)

def place(g):
    return g.get('place', 'Finland')

def whole(g):
    return g.get('place') == country(g)

def town(g):
    return 'city' in g.get('match', {}) or country(g) != 'Finland'

def offer(g):
    if country(g) == 'Finland':
        return 'In the Helsinki region <mark>a match is&nbsp;guaranteed.</mark>'
    return 'It’s new in %s, so be one of the first. <mark>I keep your sign-up until I find you a proper match&nbsp;nearby.</mark>' % (the(country(g)) if whole(g) and 'near' in LANDS[country(g)] and ('new' in LANDS[country(g)]) else LANDS[country(g)].get('new', LANDS[country(g)]['city']))

def towns(g):
    if country(g) == 'Finland':
        named = join(['<a href="../../networking-%s/">%s</a>' % (c.lower().replace('ä', 'a').replace('ö', 'o'), c) for c in CITY_PAGES])
    else:
        land = LANDS[country(g)]
        if not land['page']:
            return ''
        named = '<a href="../../%s/">%s</a>' % (land['page'], land['city'])
    return '        <p class="ev-towns">One-to-one networking in %s.</p>\n' % named

def inside(g, ev):
    if country(ev) != country(g):
        return False
    m = g.get('match', {})
    if g.get('wide'):
        near = LANDS.get(country(g), {}).get('near')
        return not near or whole(g) or ev['city'] in near
    return ev['city'] in m['city'] if 'city' in m else ev.get('free') is True if m.get('free') else g['key'] in ev['pages']

def pick_of(g, evs):
    by = {x['id']: x for x in evs}
    return next((by[i] for i in g['picks'] + g['stars'][::-1] if i in by), evs[0])

def guide(g, everything, live):
    global TRIP
    TRIP = g['key'] if g.get('trip') else None
    evs = [x for x in everything if inside(g, x)]
    if not evs:
        print('NOTE: %s has no events left. It keeps its last version and leaves the front page: add new events, or take it down.' % g['slug'])
        return None
    if len(evs) < 5:
        print('NOTE: %s has only %d events left' % (g['slug'], len(evs)))
    pick = pick_of(g, evs)
    free = sum((1 for x in evs if x.get('free')))
    home = sum((1 for x in evs if x['city'] in HOME))
    path = 'blog/%s/' % g['slug']
    url = SITE + path
    qa = questions(g, everything)
    updated = day(DATA['updated'], True)
    graph = [shell.ORG, {'@type': 'CollectionPage', '@id': url, 'url': url, 'name': g['title'], 'description': g['desc'], 'isPartOf': {'@id': SITE + '#site'}, 'publisher': {'@id': SITE + '#org'}, 'datePublished': g['published'], 'dateModified': DATA['updated'], 'inLanguage': 'en', 'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(evs), 'itemListElement': [schema_item(x, n, url) for n, x in enumerate(evs, 1)]}}, {'@type': 'BlogPosting', '@id': url + '#article', 'headline': g['title'], 'description': g['desc'], 'mainEntityOfPage': {'@id': url}, 'image': SITE + 'assets/img/og-%s.png' % g['slug'], 'datePublished': g['published'], 'dateModified': DATA['updated'], 'inLanguage': 'en', 'author': AUTHOR, 'publisher': {'@id': SITE + '#org'}, 'isPartOf': {'@type': 'Blog', '@id': SITE + 'blog/'}}, {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Awesome Meets', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': 'Blog', 'item': SITE + 'blog/'}, {'@type': 'ListItem', 'position': 3, 'name': g['title'], 'item': url}]}, {'@type': 'FAQPage', '@id': url + '#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in qa]}]
    by = {x['id']: x for x in evs}
    help_ = []
    for title, line, ids in g['for']:
        left = [by[i] for i in ids if i in by]
        if left:
            help_.append('        <div>\n          <h3>%s</h3>\n          <p>%s</p>\n          <ul>%s</ul>\n        </div>\n' % (e(title), e(line), ''.join(('<li><a href="#%s">%s</a>, %s%s</li>' % (x['id'], e(x['name']), when(x).replace(' ', '&nbsp;'), spot(g, x, ' in&nbsp;')) for x in left))))
    opening = 'There is <mark>1 %s</mark>' % g['noun'] if len(evs) == 1 else 'There are <mark>%d %ss</mark>' % (len(evs), g['noun'])
    split = ('%d of them are free. ' % free if 1 < free < len(evs) else '') if town(g) else '%d of them are in the Helsinki region. ' % home if free == len(evs) and home > 1 else '%d of them are in the Helsinki region and %d are free. ' % (home, free) if home > 1 and free > 1 else ''
    live = [o for o in live if country(o) == country(g)]
    ring = [o for o in live if o['key'] != g['key'] and (not o.get('wide'))]
    at = next((n for n, o in enumerate(live) if o['key'] == g['key']), 0)
    others = [o for o in live if o.get('wide') and o['key'] != g['key']] + ([(ring * 2)[(at + n) % len(ring)] for n in range(min(5, len(ring)))] if not g.get('wide') else ring)
    why = g['why'].get(pick['id']) or pick['text']
    body = '<body class="nx nx-page ev-page ev-page--%s">\n%s\n<main>\n  <section class="ev-top" id="top" aria-labelledby="topTitle">\n    <div class="nx-wrap ev-top__in">\n      <div class="ev-intro">\n        <h1 id="topTitle">%s</h1>\n        <p class="nx-answer">%s coming up in %s in 2027. %sThe next one is <a href="#%s">%s</a> on %s%s.</p>\n        <p class="ev-tools"><button class="ev-dice" type="button" id="dice" hidden>Pick one for me</button> <a class="ev-jump" href="#calendar">See the year</a></p>\n        <p class="ev-by">By <a href="https://www.linkedin.com/in/annapogrebniak/">Anna Pogrebniak</a>, who runs Awesome Meets and founded The Awesome Marketers. %s</p>\n      </div>\n      <article class="ev-pick" %s>\n        %s\n        <h2>If you go to one, make it&nbsp;%s</h2>\n        <p>%s</p>\n        %s\n        %s\n      </article>\n    </div>\n  </section>\n\n%s%s%s  <div class="ev-all" id="all">\n%s%s  </div>\n\n%s\n  <section class="nx-part ev-help" id="which" aria-labelledby="whichTitle">\n    <div class="nx-wrap">\n      <h2 id="whichTitle">Which %s is for&nbsp;you?</h2>\n      <div class="ev-help__in">\n%s      </div>\n    </div>\n  </section>\n\n  <section class="nx-part nx-part--field ev-cta" id="meet" aria-labelledby="meetTitle">\n    <div class="nx-wrap ev-cta__in">\n      <div>\n        <h2 id="meetTitle">%s</h2>\n        <p class="nx-answer">Awesome Meets introduces you to one new person at a time. I match you by hand, and you meet over lunch, coffee or a walk. %s</p>\n%s\n%s      </div>\n      <figure>\n        <img src="../../assets/img/meetup-ava-november.jpg" width="1400" height="1050" loading="lazy" decoding="async" alt="Ava Kiiski taking a selfie at a café table with two other people, one holding a curly brown dog. Everyone is smiling.">\n        <blockquote><p>“Meeting update: it was a&nbsp;blast!”</p></blockquote>\n        <figcaption>Ava Kiiski, November round</figcaption>\n      </figure>\n    </div>\n  </section>\n\n  <section class="nx-part" id="questions" aria-labelledby="faqTitle">\n    <div class="nx-wrap nx-faq">\n      <h2 id="faqTitle">%s</h2>\n      <div>\n        <div class="faq">\n%s        </div>\n        <p class="ev-how">I picked these from more than %d business events in %s. Each one has its date on the organiser’s own page. If a date isn’t out yet, the event isn’t here yet. Events leave the list once they’re over. Plans change, so open the event page before you buy a ticket or a&nbsp;train.</p>\n%s        <p class="ev-more">%s<a href="../#europe">The biggest events in Europe</a> <a href="../">More from the blog</a></p>\n      </div>\n    </div>\n  </section>\n</main>\n\n' % (g['tone'], deep(shell.header(), 2), ' '.join(('<span>%s</span>' % x for x in g['h1'])), opening, the(place(g)), split, evs[0]['id'], e(evs[0]['name']), when(evs[0]), spot(g, evs[0], ' in&nbsp;'), 'Published %s.' % updated if g['published'] == DATA['updated'] else 'Published %s, updated&nbsp;%s.' % (day(g['published'], True), updated), attrs(pick), tile(pick), e(short(pick)).replace(' ', '&nbsp;') if len(short(pick)) < 12 else e(short(pick)), e(why), facts(pick), links(pick), brief(g, evs), anna(g), year(g, evs), filters(g, evs), by_month(g, evs), member(g), g['noun'], ''.join(help_), g['cta'], offer(g), bars('It takes a couple of minutes.', g), towns(g), 'Questions about %ss in&nbsp;%s' % (g['noun'], the(place(g))) if qa else 'How this list is&nbsp;made', ''.join(('          <details>\n            <summary>%s</summary>\n            <p>%s</p>\n          </details>\n' % (e(q), e(a)) for q, a in qa)), whole(g) and LANDS.get(country(g), {}).get('all') or LANDS.get(country(g), {}).get('seen', 300), the(country(g)) if whole(g) else LANDS.get(country(g), {}).get('said', the(country(g))), ALSO.get(g['slug'], ''), ''.join(('<a href="../%s/">%s</a> ' % (o['slug'], e(o['title'])) for o in others)))
    if not qa:
        graph = [x for x in graph if x['@type'] != 'FAQPage']
    head = with_assets(deep(shell.head(g['title'], g['desc'], path, g['tone'], graph, og_title=g['title'], image='og-%s.png?v=1' % g['slug'], alt='Awesome Meets. %s.' % g['title']), 2))
    write(path, head + body + foot(2))
    return (pick, len(evs))
TOPS = json.loads((ROOT / 'tools/tops.json').read_text(encoding='utf-8')) if (ROOT / 'tools/tops.json').exists() else {'lists': []}
T_FLAGS = {'Albania': '🇦🇱', 'Austria': '🇦🇹', 'Belgium': '🇧🇪', 'Bulgaria': '🇧🇬', 'Croatia': '🇭🇷', 'Czech Republic': '🇨🇿', 'Denmark': '🇩🇰', 'Estonia': '🇪🇪', 'Finland': '🇫🇮', 'France': '🇫🇷', 'Germany': '🇩🇪', 'Greece': '🇬🇷', 'Hungary': '🇭🇺', 'Iceland': '🇮🇸', 'Ireland': '🇮🇪', 'Italy': '🇮🇹', 'Latvia': '🇱🇻', 'Lithuania': '🇱🇹', 'Monaco': '🇲🇨', 'Netherlands': '🇳🇱', 'Norway': '🇳🇴', 'Poland': '🇵🇱', 'Portugal': '🇵🇹', 'Romania': '🇷🇴', 'Serbia': '🇷🇸', 'Slovakia': '🇸🇰', 'Slovenia': '🇸🇮', 'Spain': '🇪🇸', 'Sweden': '🇸🇪', 'Switzerland': '🇨🇭', 'Turkey': '🇹🇷', 'Ukraine': '🇺🇦', 'United Kingdom': '🇬🇧'}

def t_where(x, flag=False):
    place = '%s, %s' % (x['city'], x['country'])
    return place + ('\xa0' + T_FLAGS[x['country']] if flag and x['country'] in T_FLAGS else '')

def t_facts(x, people=True):
    over = x['end'] < TODAY
    rows = [('Was on' if over else 'When', '<time datetime="%s">%s</time>' % (x['start'], when(x))), ('Where', e(t_where(x, True)))]
    if people and x.get('people'):
        rows.append(('People', e(x['people'])))
    if x.get('price') and (not over):
        rows.append(('Price', e(x['price'])))
    if x.get('lang'):
        rows.append(('Language', 'In ' + e(x['lang'])))
    return '<dl class="ev-facts">%s</dl>' % ''.join(('<div><dt>%s</dt><dd>%s</dd></div>' % r for r in rows))

def t_attrs(x):
    return 'data-keep data-start="%s" data-end="%s" data-name="%s" data-place="%s" data-url="%s"' % (x['start'], x['end'], e(x['name']), e(t_where(x)), e(x['url']))

def t_photo(x):
    ph = x.get('photo')
    return '<img class="tp-photo" src="../../assets/img/europe/%s" width="%d" height="%d" loading="lazy" decoding="async" alt="%s">\n          ' % (ph['file'], ph['w'], ph['h'], e(ph['alt'])) if ph else ''

def t_card(x, n=0):
    mark = '<p class="ev-tile tp-rank" aria-hidden="true"><span>No.</span><b>%d</b></p>' % n if n else tile(x)
    return '      <article class="ev" id="%s" %s>\n        %s\n        <div class="ev-body">\n          %s<h3>%s%s</h3>\n          <p class="ev-text">%s</p>\n          %s\n          %s\n        </div>\n      </article>\n' % (x['id'], t_attrs(x), mark, t_photo(x), '<span class="ev-sr">Number %d: </span>' % n if n else '', e(x['name']), e(x['text']), t_facts(x), links(x))

def t_wait(w):
    last = (w.get('last') or '').rstrip('.')
    row = ('Last edition', last[10:]) if last.startswith('Last held ') else ('Usually', last[5:]) if last.startswith('Held ') else ('Latest edition', last) if last else None
    rows = [('2027 date', 'Not announced yet')] + ([row] if row else []) + ([('People', w['people'])] if w.get('people') else [])
    return '<li><h3>%s%s</h3><dl class="ev-facts">%s</dl></li>' % (e(w['name']), ', ' + e(w['city']) if w.get('city') else '', ''.join(('<div><dt>%s</dt><dd>%s</dd></div>' % (k, e(v[0].upper() + v[1:])) for k, v in rows)))

def top_list(g, lists):
    path = 'blog/%s/' % g['slug']
    url = SITE + path
    ranked, more, waiting = (g['ranked'], g.get('more', []), g.get('waiting', []))
    first = ranked[0]
    updated = day(DATA['updated'], True)
    graph = [shell.ORG, {'@type': 'CollectionPage', '@id': url, 'url': url, 'name': g['title'], 'description': g['desc'], 'isPartOf': {'@id': SITE + '#site'}, 'publisher': {'@id': SITE + '#org'}, 'datePublished': g['published'], 'dateModified': max(g['published'], DATA['updated']), 'inLanguage': 'en', 'mainEntity': {'@type': 'ItemList', 'numberOfItems': len(ranked), 'itemListOrder': 'https://schema.org/ItemListOrderDescending', 'itemListElement': [schema_item(x, n, url) for n, x in enumerate(ranked, 1)]}}, {'@type': 'BlogPosting', '@id': url + '#article', 'headline': g['title'], 'description': g['desc'], 'mainEntityOfPage': {'@id': url}, 'image': SITE + 'assets/img/og-%s.png' % g['slug'], 'datePublished': g['published'], 'dateModified': DATA['updated'], 'inLanguage': 'en', 'author': AUTHOR, 'publisher': {'@id': SITE + '#org'}, 'isPartOf': {'@type': 'Blog', '@id': SITE + 'blog/'}}, {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Awesome Meets', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': 'Blog', 'item': SITE + 'blog/'}, {'@type': 'ListItem', 'position': 3, 'name': g['title'], 'item': url}]}, {'@type': 'FAQPage', '@id': url + '#faq', 'mainEntity': [{'@type': 'Question', 'name': q['q'], 'acceptedAnswer': {'@type': 'Answer', 'text': q['a']}} for q in g['faq']]}]
    table = ''.join(('            <tr><td>%d</td><th scope="row"><a href="#%s">%s</a></th><td>%s</td><td>%s</td><td>%s</td></tr>\n' % (n, x['id'], e(x['name']), re.sub('([A-Z][a-z]{2})[a-z]+', '\\1', when(x)).replace(' ', '&nbsp;'), e(x['city']), '{:,}'.format(x['n'])) for n, x in enumerate(ranked, 1)))
    credits = [e(x['name']) if x['photo']['credit'].lower() in x['name'].lower() else '%s (%s)' % (e(x['photo']['credit']), e(x['name'])) for x in ranked + more if x.get('photo')]
    others = [o for o in lists if o['key'] != g['key']]
    body = '<body class="nx nx-page ev-page ev-page--%s tp-page">\n%s\n<main>\n  <section class="ev-top" id="top" aria-labelledby="topTitle">\n    <div class="nx-wrap ev-top__in">\n      <div class="ev-intro">\n        <h1 id="topTitle">%s</h1>\n        <p class="nx-answer">%s</p>\n        <p class="ev-tools"><a class="ev-jump" href="#ranking">See the ranking</a></p>\n        <p class="ev-by">By <a href="https://www.linkedin.com/in/annapogrebniak/">Anna Pogrebniak</a>, who runs Awesome Meets and founded The Awesome Marketers. %s</p>\n      </div>\n      <article class="ev-pick" %s>\n        <p class="ev-tile tp-rank" aria-hidden="true"><span>No.</span><b>1</b></p>\n        <h2>The biggest is&nbsp;%s</h2>\n        <p>%s</p>\n        %s\n        %s\n      </article>\n    </div>\n  </section>\n\n  <section class="ev-brief" id="short" aria-labelledby="shortTitle">\n    <div class="nx-wrap ev-brief__in">\n      <div>\n        <h2 id="shortTitle">How the list is&nbsp;made</h2>\n        <p class="tp-counted">%s</p>\n      </div>\n      <div class="ev-table tp-table"><table>\n          <caption>The biggest %ss in Europe in %d</caption>\n          <thead><tr><th scope="col"><span class="ev-sr">Rank</span></th><th scope="col">Event</th><th scope="col">Date</th><th scope="col">City</th><th scope="col">People</th></tr></thead>\n          <tbody>\n%s          </tbody>\n        </table></div>\n    </div>\n  </section>\n\n  <div class="ev-all" id="all">\n  <section class="ev-month" id="ranking" aria-labelledby="rankTitle">\n    <div class="nx-wrap ev-month__in">\n      <div class="ev-month__side">\n        <h2 id="rankTitle">%s</h2>\n        <p class="ev-lead">Ranked by the number of people at the latest edition.</p>\n      </div>\n      <div class="ev-list">\n%s      </div>\n    </div>\n  </section>\n%s  </div>\n\n%s  <section class="nx-part nx-part--field ev-cta" id="meet" aria-labelledby="meetTitle">\n    <div class="nx-wrap ev-cta__in">\n      <div>\n        <h2 id="meetTitle">Meet one new person near&nbsp;you</h2>\n        <p class="nx-answer">Awesome Meets introduces you to one new person at a time. I match you by hand, and you meet over lunch, coffee or a walk. In the Helsinki region <mark>a match is&nbsp;guaranteed.</mark> Anywhere else in Europe, sign up too: I keep your name until I find you a proper match&nbsp;nearby.</p>\n%s\n      </div>\n      <figure>\n        <img src="../../assets/img/meetup-ava-november.jpg" width="1400" height="1050" loading="lazy" decoding="async" alt="Ava Kiiski taking a selfie at a café table with two other people, one holding a curly brown dog. Everyone is smiling.">\n        <blockquote><p>“Meeting update: it was a&nbsp;blast!”</p></blockquote>\n        <figcaption>Ava Kiiski, November round</figcaption>\n      </figure>\n    </div>\n  </section>\n\n  <section class="nx-part" id="questions" aria-labelledby="faqTitle">\n    <div class="nx-wrap nx-faq">\n      <h2 id="faqTitle">Questions about %ss in&nbsp;Europe</h2>\n      <div>\n        <div class="faq">\n%s        </div>\n        <p class="ev-how">Every date here stands on the organiser’s own page. Plans change, so open the event page before you buy a ticket or a&nbsp;flight.%s</p>\n        <p class="ev-more">%s<a href="../">More from the blog</a></p>\n      </div>\n    </div>\n  </section>\n</main>\n\n' % (g['tone'], deep(shell.header(), 2), ' '.join(('<span>%s</span>' % x for x in g['h1'])), e(g['intro']), 'Published %s.' % day(g['published'], True) if g['published'] >= DATA['updated'] else 'Published %s, updated&nbsp;%s.' % (day(g['published'], True), updated), t_attrs(first), e(first['name']), e(first['text']), t_facts(first), links(first), e(g['counted']), g['noun'], DATA['year'], table, 'The %s biggest' % {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten'}[len(ranked)] if len(ranked) > 5 else 'The biggest', ''.join((t_card(x, n) for n, x in enumerate(ranked, 1))), '  <section class="ev-month" id="more" aria-labelledby="moreTitle">\n    <div class="nx-wrap ev-month__in">\n      <div class="ev-month__side">\n        <h2 id="moreTitle">No figure published</h2>\n        <p class="ev-lead">These have a 2027 date, but the organiser doesn’t say how many people come. They’re in date order.</p>\n      </div>\n      <div class="ev-list">\n%s      </div>\n    </div>\n  </section>\n' % ''.join((t_card(x) for x in more)) if more else '', '  <section class="ev-brief tp-wait" id="waiting" aria-labelledby="waitTitle">\n    <div class="nx-wrap">\n      <h2 id="waitTitle">Big, but the 2027 date isn’t out&nbsp;yet</h2>\n      <ul>%s</ul>\n    </div>\n  </section>\n\n' % ''.join((t_wait(w) for w in waiting)) if waiting else '', bars('It takes a couple of minutes.', g, True), g['noun'], ''.join(('          <details>\n            <summary>%s</summary>\n            <p>%s</p>\n          </details>\n' % (e(q['q']), e(q['a'])) for q in g['faq'])), ' Photos: %s.' % ', '.join(credits) if credits else '', ''.join(('<a href="../%s/">%s</a> ' % (o['slug'], e(o['title'])) for o in others)))
    head = with_assets(deep(shell.head(g['title'], g['desc'], path, g['tone'], graph, og_title=g['title'], image='og-%s.png?v=1' % g['slug'], alt='Awesome Meets. %s.' % g['title']), 2))
    write(path, head + body + foot(2))

def overview(everything, done):
    url = SITE + 'blog/'
    title, desc = ('Blog: where to meet people | Awesome Meets', 'The Awesome Meets blog: guides to networking, startup and other events where you can meet people in Helsinki, the rest of Finland and nearby countries.')
    graph = [shell.ORG, {'@type': 'Blog', '@id': url, 'url': url, 'name': 'The Awesome Meets blog', 'description': desc, 'isPartOf': {'@id': SITE + '#site'}, 'publisher': {'@id': SITE + '#org'}, 'dateModified': DATA['updated'], 'inLanguage': 'en', 'blogPost': [{'@type': 'BlogPosting', 'headline': g['title'], 'description': g['desc'], 'url': SITE + 'blog/%s/' % g['slug'], 'image': SITE + 'assets/img/og-%s.png' % g['slug'], 'dateModified': DATA['updated'], 'author': AUTHOR, 'datePublished': g['published']} for g, p, n in done]}, {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Awesome Meets', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': 'Blog', 'item': url}]}]
    cards, rest = ({}, {})
    shown = set()
    for c in {g['country'] for g, p, n in done}:
        own = sorted([(not g.get('wide'), -n, g['key']) for g, p, n in done if g['country'] == c])
        shown |= {k for w, n, k in (own if len(own) < 8 else own[:6])}
    for g, p, n in done:
        if g['key'] not in shown:
            rest.setdefault(g['country'], []).append((g['title'].split(' 2027')[0].split(':')[0], n, g['slug'], place(g)))
            continue
        mine = [x for x in everything if inside(g, x)]
        known = {x['id']: short(x) for x in mine}
        named = list(dict.fromkeys((known[i] for i in g['picks'] + g['stars'] if i in known and len(known[i]) <= 26)))[:5 if g.get('wide') else 3]
        stickers = ''.join(('<li>%s</li>' % e(x) for x in named))
        tone = 'y' if g.get('wide') else 'pow'[len(re.findall('<li class="ev-post ', cards.get(g['country'], ''))) % 3 - 1]
        cards[g['country']] = cards.get(g['country'], '') + '        <li class="ev-post ev-post--%s">\n          <p class="ev-count"><b>%d</b> %s</p>\n          <ul class="ev-names">%s</ul>\n          <h3><a href="%s/">%s</a></h3>\n          <p>%s</p>\n          <p class="ev-post__go" aria-hidden="true">Read it %s</p>\n        </li>\n' % ('o ev-post--wide' if g.get('wide') else tone, n, 'event' if n == 1 else 'events', stickers, g['slug'], e(g['title']), e(g['card']), shell.ARROW)
    for n, g in enumerate(TOPS['lists']):
        cards['Europe'] = cards.get('Europe', '') + '        <li class="ev-post ev-post--%s">\n          <p class="ev-count"><b>%d</b> events</p>\n          <ul class="ev-names">%s</ul>\n          <h3><a href="%s/">%s</a></h3>\n          <p>%s</p>\n          <p class="ev-post__go" aria-hidden="true">Read it %s</p>\n        </li>\n' % ('pow'[n % 3], len(g['ranked']) if re.search('The \\d+ biggest', g['title']) else len(g['ranked']) + len(g.get('more', [])), ''.join(('<li>%s</li>' % e(y['name']) for y in [z for z in g['ranked'] if len(z['name']) <= 26][:3])), g['slug'], e(g['title']), e(g['card']), shell.ARROW)
    slug = lambda c: c.lower().replace(' ', '-')
    name = lambda c: '%s&nbsp;%s' % (e(c), shell.FLAGS.get(c, ''))
    menu = '      <nav class="ev-lands" aria-label="Countries">%s</nav>\n' % ''.join(('<a href="#%s">%s</a>' % (slug(c), name(c)) for c in cards)) if len(cards) > 1 else ''
    about = {c: max({x[3] for x in xs}, key=[x[3] for x in xs].count) for c, xs in rest.items()}
    rest = {c: [(re.sub(' in (the )?%s$' % re.escape(about[c]), '', t), n, u) for t, n, u, where in xs] for c, xs in rest.items()}
    sections = ['      <section class="ev-land" id="%s" aria-labelledby="%s-t">\n        <h2 id="%s-t">%s</h2>\n        <ul class="ev-posts">\n%s        </ul>\n%s      </section>\n' % (slug(c), slug(c), slug(c), name(c), html_, '        <h3 class="ev-topics__title">More topics in %s</h3>\n        <ul class="ev-topics">%s</ul>\n' % (e(the(about[c])), ''.join(('<li><a href="%s/">%s <span>%d</span></a></li>' % (u, e(t), n) for t, n, u in sorted(rest[c])))) if c in rest else '') for c, html_ in cards.items()]
    body = '<body class="nx nx-page ev-page ev-page--hub">\n%s\n<main>\n  <section class="ev-top" id="top" aria-labelledby="topTitle">\n    <div class="nx-wrap">\n      <h1 id="topTitle">Blog</h1>\n      <p class="nx-answer">Good places to meet people, and which ones are worth leaving your desk&nbsp;for.</p>\n%s%s    </div>\n  </section>\n</main>\n\n' % (shell.header(), menu, ''.join(sections))
    write('blog/', with_assets(shell.head(title, desc, 'blog/', 'y', graph, og_title='The Awesome Meets blog', image='og-blog.png?v=1', alt='Awesome Meets. Blog.')) + body + foot(1))

def main():
    everything = ahead()
    done = []
    for g in DATA['guides']:
        made = guide(g, everything, DATA['guides'])
        if not made:
            continue
        pick, n = made
        done.append((g, pick, n))
        print('%-40s %2d events, highlighted: %s' % (g['slug'], n, pick['name']))
    for g in TOPS['lists']:
        top_list(g, TOPS['lists'])
    overview(everything, done)
    gone = [x['name'] for x in DATA['events'] if x['id'] not in {y['id'] for y in everything}]
    print('as of %s, %d events ahead%s' % (TODAY, len(everything), ', left out: ' + ', '.join(gone) if gone else ''))

def check():
    now, yesterday = (ahead(), (d(TODAY) - datetime.timedelta(days=1)).isoformat())
    ran_out = []
    for g in DATA['guides']:
        left = [x for x in now if inside(g, x)]
        last = max((x['end'] for x in DATA['events'] if inside(g, x)), default='')
        if not left:
            print('EMPTY  %s: the last event was on %s' % (g['slug'], last))
            if last == yesterday:
                ran_out.append(g['slug'])
        elif len(left) < 5:
            print('LOW    %s: %d left, the last one on %s' % (g['slug'], len(left), last))
    if ran_out:
        sys.exit('No events left since last night: ' + ', '.join(ran_out))
check() if '--check' in sys.argv else main()

#!/usr/bin/env python3
import html
import json
import pathlib
import re
ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'tools/pages.json').read_text(encoding='utf-8'))
SITE = 'https://awesomemeets.com/'
TONES = {'y': '#FFD166', 'w': '#FFD166', 'o': '#FF8C42', 'p': '#FF5FA2'}
ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ORG = {'@type': 'Organization', '@id': SITE + '#org', 'name': 'Awesome Meets', 'url': SITE}
FLAGS = {'Finland': '🇫🇮', 'Sweden': '🇸🇪', 'Belgium': '🇧🇪', 'Iceland': '🇮🇸', 'Denmark': '🇩🇰', 'Norway': '🇳🇴', 'Estonia': '🇪🇪', 'Netherlands': '🇳🇱', 'Ireland': '🇮🇪', 'United Kingdom': '🇬🇧', 'Germany': '🇩🇪', 'France': '🇫🇷', 'Spain': '🇪🇸', 'Poland': '🇵🇱', 'Portugal': '🇵🇹', 'Italy': '🇮🇹', 'Austria': '🇦🇹', 'Czech Republic': '🇨🇿', 'Greece': '🇬🇷', 'Romania': '🇷🇴', 'Hungary': '🇭🇺', 'Europe': '🇪🇺'}
shell = (ROOT / 'about/index.html').read_text(encoding='utf-8')
HEAD_A = shell[:shell.index('<title>')]
HEAD_B = shell[shell.index('<link rel="icon"'):shell.index('</head>')]
FOOT = shell[shell.index('<footer'):].replace('<a href="./">About the creators</a>', '<a href="../about/">About the creators</a>')
assert 'About the creators' in FOOT and 'next.js' in FOOT and ('theme-color' in HEAD_A)

def plain(text):
    return html.unescape(re.sub('<[^>]+>', '', text)).replace('\xa0', ' ').replace('‑', '-')

def head(title, description, path, tone, graph, og_title=None, image='og-home.png?v=3', alt='Awesome Meets. When did you last meet someone who isn’t a colleague?'):
    assert 30 <= len(title) <= 60, (title, len(title))
    assert 105 <= len(description) <= 155, (description, len(description))
    url = SITE + path
    e = html.escape
    return re.sub('<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="%s">' % TONES[tone], HEAD_A) + '<title>%s</title>\n' % e(title, quote=False) + '  <meta name="description" content="%s">\n' % e(description) + '  <link rel="canonical" href="%s">\n' % url + '  <meta property="og:type" content="website">\n  <meta property="og:site_name" content="Awesome Meets">\n' + '  <meta property="og:title" content="%s">\n' % e(og_title or title) + '  <meta property="og:description" content="%s">\n' % e(description) + '  <meta property="og:image" content="%sassets/img/%s">\n' % (SITE, image) + '  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n' + '  <meta property="og:image:alt" content="%s">\n' % e(alt) + '  <meta name="twitter:image" content="%sassets/img/%s">\n' % (SITE, image) + '  <meta property="og:url" content="%s">\n  <meta name="twitter:card" content="summary_large_image">\n' % url + '  <script type="application/ld+json">\n  %s\n  </script>\n  ' % json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False) + HEAD_B + '</head>\n'

def header(current=''):
    here = ' aria-current="page"' if current == 'reviews' else ''
    return '\n<header class="site-header nx-header">\n  <div class="container site-header__in">\n    <a class="logo" href="../" aria-label="Awesome Meets, home">\n      <img src="../assets/img/heart.png" alt="" width="30" height="30">\n      <span class="logo__word">Awesome <span>Meets</span></span>\n    </a>\n    <nav class="site-nav" aria-label="Main">\n      <a href="../#how">How it works</a>\n      <a href="%s"%s>Reviews</a>\n      <a href="../about/">About</a>\n      <a class="site-nav__in" href="../app/">Sign in</a>\n      <a class="btn btn--primary btn--sm" href="../join/" data-am-cta>Sign up</a>\n    </nav>\n  </div>\n</header>\n' % ('./' if current == 'reviews' else '../reviews/', here)

def faq_block(items):
    return '<div class="faq">\n' + ''.join(('          <details>\n            <summary>%s</summary>\n            <p>%s</p>\n          </details>\n' % (html.escape(q, quote=False), html.escape(a, quote=False)) for q, a in items)) + '        </div>'

def faq_ld(url, items):
    return {'@type': 'FAQPage', '@id': url + '#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in items]}

def crumbs(url, name):
    return {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Awesome Meets', 'item': SITE}, {'@type': 'ListItem', 'position': 2, 'name': name, 'item': url}]}

def message(key, tone, right=False, size='', place='', style=''):
    r = DATA['reviews'][key]
    who = DATA['people'][r['who']]
    cls = ['nx-msg', 'nx-msg--' + tone] + (['nx-msg--' + place] if place else []) + (['nx-msg--' + size] if size else []) + (['nx-msg--r'] if right else [])
    return '        <figure class="%s"%s>\n          <blockquote><p>%s</p></blockquote>\n          <figcaption><span class="nx-face" aria-hidden="true">%s</span><span class="nx-who"><strong>%s</strong><span>%s</span></span></figcaption>\n        </figure>\n' % (' '.join(cls), ' style="%s"' % style if style else '', r['text'], r['face'], who['name'], r.get('roleNote') or who['role'])

def photo(which, cls, style=''):
    p = {'ava': ('meetup-ava-november.jpg', 'Ava Kiiski taking a selfie at a café table with two other people, one holding a curly brown dog. Everyone is smiling.', 'Meeting update: <mark>it was a&nbsp;blast!</mark>', '🎉', 'nx-face--p', 'Ava Kiiski', 'November round'), 'anna': ('meetup-anna.jpg', 'Anna Pogrebniak and another woman smiling at a café table, a glass of mint tea between them.', 'I built my <mark>whole career on&nbsp;networking.</mark>', '🧡', 'nx-face--y', 'Anna Pogrebniak', 'That’s me, I run Awesome&nbsp;Meets')}[which]
    return '        <figure class="nx-msg nx-msg--photo %s"%s>\n          <div class="nx-photo">\n            <img src="../assets/img/%s" width="1400" height="1050" loading="lazy" decoding="async" alt="%s">\n            <p>%s</p>\n          </div>\n          <figcaption><span class="nx-face %s" aria-hidden="true">%s</span><span class="nx-who"><strong>%s</strong><span>%s</span></span></figcaption>\n        </figure>\n' % (cls, ' style="%s"' % style if style else '', p[0], p[1], p[2], p[4], p[3], p[5], p[6])

def signup_bars(open_title, open_small, root='../'):
    return '      <div class="nx-bars">\n        <a class="nx-bar nx-bar--tall" href="%sjoin/" data-show="open" hidden>\n          <span><b>%s</b><small>%s</small></span>\n          %s\n        </a>\n        <a class="nx-bar nx-bar--tall" href="%s#reply" data-show="waitlist">\n          <span><b>Join the waitlist for <span data-am="label">the next round</span></b><small>Leave your email and I’ll tell you when it&nbsp;opens.</small></span>\n          %s\n        </a>\n      </div>\n' % (root, open_title, open_small, ARROW, root, ARROW)
DATES = 'Sign up by <span data-am="closesLong">the cut-off date</span> and your match arrives by <span data-am="matchedByLong">the match&nbsp;date</span>.'
ELSEWHERE = 'For now I can only guarantee a match in the Helsinki region. Anywhere else, I keep your sign-up until I find you a proper match&nbsp;nearby.'

def reviews_page():
    url = SITE + 'reviews/'
    scores = sorted(((int(s), n) for s, n in DATA['ratings'].items()), reverse=True)
    total = sum((n for _, n in scores))
    top = sum((n for s, n in scores if s >= 9))
    percent = top * 100 // total
    hearts, i = ([], 0)
    for s, n in scores:
        for _ in range(n):
            hearts.append('<li style="--s:%d;--i:%d" data-label="%d out of 10"></li>' % (s, i, s))
            i += 1
    title = 'Awesome Meets reviews: what people said after they met'
    description = 'Awesome Meets reviews, word for word: %d%% of the ratings are a 9 or 10 out of 10. Read what people said after their one-to-one networking meetups.' % percent
    faq = [['How do people rate Awesome Meets?', 'After a meetup, each person rates it from 0 to 10. So far %d%% of the ratings are a 9 or a 10.' % percent], ['Can I leave a review of Awesome Meets?', 'Yes, if you have been matched. The email sent after your meetup has a short form: a rating from 0 to 10 and why. Tick "OK to share publicly" and your review can appear on this page.']]
    graph = [ORG, {'@type': 'WebPage', '@id': url, 'url': url, 'name': title, 'description': description, 'isPartOf': {'@id': SITE + '#site'}, 'about': {'@id': SITE + '#org'}, 'dateModified': DATA['checked']}, crumbs(url, 'Reviews'), faq_ld(url, faq)]
    pieces = []
    for p in DATA['wall']:
        style = '--col:%s;--row:%s;--r:%s' % (p['col'], p['row'], p['r']) + (';--self:%s' % p['self'] if p.get('self') else '')
        if p.get('photo'):
            pieces.append(photo(p['photo'], 'nx-msg--first', style))
        else:
            pieces.append(message(p['review'], p['tone'], p.get('right'), size=p.get('size', ''), style=style))
    body = '<body class="has-dock nx nx-page nx-reviews">\n%s\n<main>\n  <section class="nx-top" id="top" aria-labelledby="topTitle">\n    <div class="nx-wrap nx-top__in">\n      <h1 id="topTitle"><span>Awesome Meets</span> <span>reviews,</span> <span><mark>word for&nbsp;word.</mark></span></h1>\n      <p class="nx-answer">After every meetup I ask one thing: how was it, from 0 to 10? <strong>%d%%&nbsp;of the answers so far are a 9 or a&nbsp;10.</strong> Here is every one of them, as a&nbsp;heart.</p>\n      <ol class="nx-hearts" style="--n:%d" role="img" aria-label="One heart for every rating so far, each filled as high as its score.">\n        %s\n      </ol>\n    </div>\n  </section>\n\n  <section class="nx-part" id="said" aria-labelledby="saidTitle">\n    <div class="nx-wrap">\n      <h2 id="saidTitle">What people said after they&nbsp;met</h2>\n      <div class="nx-chat nx-board nx-board--free" role="group" aria-label="Public reviews">\n%s      </div>\n    </div>\n  </section>\n\n  <section class="nx-part nx-part--field" id="how-reviews-work" aria-labelledby="rulesTitle">\n    <div class="nx-wrap">\n      <h2 id="rulesTitle">Where these come&nbsp;from</h2>\n      <div class="nx-why__lines">\n        <div>\n          <h3>Every review is word for&nbsp;word.</h3>\n          <p>After a meetup I email one short form: a rating from 0 to 10, and why. Nothing here is rewritten. The only change: where someone named their match, it says “my&nbsp;match”.</p>\n        </div>\n        <div>\n          <h3>Only with a&nbsp;yes.</h3>\n          <p>A review is here only if the person ticked “OK to share publicly”, with the name, job and company they chose to&nbsp;show.</p>\n        </div>\n        <div>\n          <h3>Every rating&nbsp;counts.</h3>\n          <p>The hearts at the top are every rating so far, the lower ones&nbsp;included.</p>\n        </div>\n      </div>\n    </div>\n  </section>\n\n  <section class="nx-part nx-part--sun" id="your-turn" aria-labelledby="turnTitle">\n    <div class="nx-wrap nx-turn">\n      <div>\n        <h2 id="turnTitle">Your&nbsp;turn?</h2>\n        <p class="nx-answer">One form, one new person, <mark>one proper&nbsp;conversation.</mark></p>\n%s      </div>\n%s    </div>\n  </section>\n\n  <section class="nx-part" id="questions" aria-labelledby="faqTitle">\n    <div class="nx-wrap nx-faq">\n      <h2 id="faqTitle">Questions people&nbsp;ask</h2>\n      <div>\n        %s\n      </div>\n    </div>\n  </section>\n</main>\n\n' % (header('reviews'), percent, total, '\n        '.join(hearts), ''.join(pieces), signup_bars('Count me in', DATES), photo('anna', 'nx-msg--me'), faq_block(faq))
    out = ROOT / 'reviews/index.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(head(title, description, 'reviews/', 'y', graph, og_title='Awesome Meets reviews, word for word', image='og-reviews.png?v=1', alt='Awesome Meets. Reviews, word for word.') + body + FOOT, encoding='utf-8')
    print('reviews/index.html              title %d, description %d, %d%% (%d of %d)' % (len(title), len(description), percent, top, total))
STEPS = '      <ol class="nx-steps">\n        <li>\n          <h3>Today</h3>\n          <p><strong>You fill in the form.</strong> What you do, where you are and how you’d like to meet. It takes a couple of&nbsp;minutes.</p>\n        </li>\n        <li>\n          <h3 data-nx="closesDay">The cut-off</h3>\n          <p><strong data-nx="cutoffLead">The round’s cut-off.</strong> <span data-nx="cutoffText">I check every sign-up, then match everyone who’s in. There’s a new round every&nbsp;month.</span></p>\n        </li>\n        <li>\n          <h3 data-nx="matchedByShort">A few days later</h3>\n          <p><strong>Your match lands in your inbox.</strong> One person, or two if you chose a trio. No random matches: I match by what you do and who you’d like to&nbsp;meet.</p>\n        </li>\n        <li>\n          <h3 data-nx="meetWindow">After that</h3>\n          <p><strong>You meet.</strong> <span data-nx="meetHow">You pick the day and the place together: lunch, an after-work coffee or a&nbsp;walk.</span></p>\n        </li>\n      </ol>\n'

def city_page(c):
    name, slug = (c['name'], c['slug'])
    url = SITE + 'networking-%s/' % slug
    title = 'Networking in %s for professionals | Awesome Meets' % name
    capital = c['tier'] == 'capital'
    graph = [ORG, {'@type': 'WebPage', '@id': url, 'url': url, 'name': title, 'description': c['description'], 'isPartOf': {'@id': SITE + '#site'}, 'about': {'@id': SITE + '#org'}, 'dateModified': DATA['checked'], 'spatialCoverage': {'@type': 'City', 'name': name, 'containedInPlace': {'@type': 'Country', 'name': c.get('country', 'Finland')}}}, crumbs(url, 'Networking in ' + name), faq_ld(url, c['faq'])]
    rows = ''.join(('        <div>\n          <h3>%s</h3>\n          <p>%s</p>\n        </div>\n' % (h, p) for h, p in c['rows']))
    others = ''.join(('        <li><a href="../networking-%s/">Networking in %s&nbsp;%s</a></li>\n' % (o['slug'], o['name'], FLAGS[o.get('country', 'Finland')]) for o in DATA['cities'] if o['slug'] != slug))
    said_note = ''
    body = '<body class="has-dock nx nx-page nx-city nx-city--%s">\n%s\n<main>\n  <section class="nx-top" id="top" aria-labelledby="topTitle">\n    <div class="nx-wrap nx-top__in">\n      <h1 id="topTitle"><span>Networking</span> <span>in %s,</span> <span><mark>one person at a&nbsp;time.</mark></span></h1>\n      <p class="nx-answer">%s</p>\n      <p class="nx-duo" aria-hidden="true"><span>%s</span><span>You?</span></p>\n%s    </div>\n  </section>\n\n  <section class="nx-part" id="here" aria-labelledby="hereTitle">\n    <div class="nx-wrap">\n      <h2 id="hereTitle">%s</h2>\n      <div class="nx-why__lines">\n%s      </div>\n    </div>\n  </section>\n\n  <section class="nx-how nx-view" id="how" aria-labelledby="howTitle">\n    <div class="nx-wrap">\n      <h2 id="howTitle">How does it&nbsp;work?</h2>\n%s    </div>\n  </section>\n\n  <section class="nx-part" id="said" aria-labelledby="saidTitle">\n    <div class="nx-wrap">\n      <h2 id="saidTitle">What people said after they&nbsp;met</h2>%s\n      <div class="nx-chat nx-board" role="group" aria-label="What people said">\n%s%s%s%s      </div>\n      <a class="nx-more" href="../reviews/">All reviews and ratings</a>\n    </div>\n  </section>\n\n  <section class="nx-part" id="questions" aria-labelledby="faqTitle">\n    <div class="nx-wrap nx-faq">\n      <h2 id="faqTitle">Questions about networking in&nbsp;%s</h2>\n      <div>\n        %s\n      </div>\n    </div>\n  </section>\n\n  <section class="nx-part nx-part--sun" id="elsewhere" aria-labelledby="elseTitle">\n    <div class="nx-wrap">\n      <h2 id="elseTitle">Somewhere&nbsp;else?</h2>\n      <ul class="nx-towns" aria-label="Awesome Meets in other cities">\n%s      </ul>\n%s    </div>\n  </section>\n</main>\n\n' % (c['tone'], header(), name, c['answer'], c['waiting'].replace(' in ', '<br>in&nbsp;'), signup_bars('Sign up from %s' % name, DATES if capital else ELSEWHERE), c['rowsTitle'], rows, STEPS, said_note, photo('ava', 'nx-msg--p1'), message('delfinDec', 'y', True, place='q1'), message('celia', 'o', place='q2'), message('varsha', 'p', True, place='q3'), name, faq_block(c['faq']), others, signup_bars('Sign up', DATES if capital else ELSEWHERE))
    out = ROOT / ('networking-%s/index.html' % slug)
    out.parent.mkdir(exist_ok=True)
    own = (ROOT / ('assets/img/og-networking-%s.png' % slug)).is_file()
    image, alt = ('og-networking-%s.png?v=1' % slug, 'Awesome Meets. Networking in %s, one person at a time.' % name) if own else ('og-home.png?v=3', 'Awesome Meets. When did you last meet someone who isn’t a colleague?')
    out.write_text(head(title, c['description'], 'networking-%s/' % slug, c['tone'], graph, og_title='Networking in %s, one person at a time' % name, image=image, alt=alt) + body + FOOT, encoding='utf-8')
    print('%-31s title %d, description %d, answer %d words%s' % ('networking-%s/index.html' % slug, len(title), len(c['description']), len(plain(c['answer']).split()), '' if own else '   NO SHARE PICTURE YET: ./tools/render_thumbs.sh networking-' + slug))
if __name__ == '__main__':
    reviews_page()
    for city in DATA['cities']:
        city_page(city)

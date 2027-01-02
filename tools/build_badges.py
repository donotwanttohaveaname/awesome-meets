#!/usr/bin/env python3
import html, json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
B = json.loads((ROOT / 'tools/badges.json').read_text())
one = lambda b: '<li><a href="%s" target="_blank" rel="noopener"><img src="%s" alt="%s" width="%d" height="24" loading="lazy" referrerpolicy="no-referrer"></a></li>' % (html.escape(b['url']), html.escape(b['img']), html.escape(b['name']), b['w'])
block = '    <aside class="am-on" aria-label="Featured on">\n      <p>Featured on</p>\n      <div class="am-on__view"><div class="am-on__track"><ul>%s</ul></div></div>\n    </aside>\n    <script>(function(){var t=document.querySelector(".am-on__track");if(!t)return;var u=t.firstElementChild,w=t.parentNode.clientWidth,c;if(u.offsetWidth<w)u.style.minWidth=w+"px";t.style.animationDuration=Math.max(30,Math.round(u.offsetWidth/45))+"s";c=u.cloneNode(true);c.setAttribute("aria-hidden","true");c.querySelectorAll("a").forEach(function(a){a.tabIndex=-1});t.appendChild(c)})()</script>\n' % ''.join((one(b) for b in B))
p = ROOT / 'index.html'
t = p.read_text(encoding='utf-8')
if '<!-- badges:start' in t:
    t = re.sub('', lambda m: block, t)
else:
    a = re.search('(    <p class="site-version">.*?</p>\\n)(  </div>\\n</footer>)', t)
    assert a, 'the last line of the footer was not found'
    t = t[:a.end(1)] + '    ' + block + '\n' + t[a.start(2):]
p.write_text(t, encoding='utf-8')
print('home page: %d badges in the line' % len(B))

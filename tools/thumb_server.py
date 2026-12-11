#!/usr/bin/env python3
"""Makes the share pictures in an ordinary browser. No headless Chrome needed.

    python3 tools/thumb_server.py
    then open   http://localhost:8773/tools/make_thumbs.html?pages=networking-ghent,networking-stockholm
    (or ?pages=all for every picture in tools/thumb.html)

The page draws each picture from tools/thumb.html (the same design the old script, render_thumbs.sh, photographs with
headless Chrome) and sends the finished PNG back here; this script saves it into assets/img/ as og-<page>.png
(1200 x 630) and square-<page>.png (1080 x 1080). Checked against a picture made the old way on 11 Dec 2026: the same
to the eye, no pixel further off than 2 steps out of 255.

Why it exists: starting headless Chrome from the Claude app's own shell has cut that session off from the Desktop
folder more than once. This way needs only a browser tab, the Claude app's own Browser pane included.

It listens on this computer only, saves nothing but PNG files named og-... or square-... into assets/img/, and only
when the request comes from its own page. After a picture changes, raise the ?v= on that page's og:image.
"""
import functools
import http.server
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8773
NAME = re.compile(r'(og|square)-[a-z0-9-]+\.png')
OWN = ('http://localhost:%d' % PORT, 'http://127.0.0.1:%d' % PORT)


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        name = self.path[len('/save/'):] if self.path.startswith('/save/') else ''
        length = int(self.headers.get('Content-Length') or 0)
        if not NAME.fullmatch(name) or self.headers.get('Origin', '') not in OWN or not 0 < length < 3000000:
            self.send_error(400, 'Not a share picture from this page')
            return
        data = self.rfile.read(length)
        if data[:8] != b'\x89PNG\r\n\x1a\n':
            self.send_error(400, 'Not a PNG')
            return
        (ROOT / 'assets' / 'img' / name).write_bytes(data)
        if name == 'og-home.png':
            (ROOT / 'assets' / 'img' / 'og.png').write_bytes(data)   # older shares still point at og.png
        answer = ('saved assets/img/%s, %d bytes' % (name, len(data))).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(answer)))
        self.end_headers()
        self.wfile.write(answer)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Handler, directory=str(ROOT))) as server:
        print('Open http://localhost:%d/tools/make_thumbs.html?pages=all' % PORT)
        server.serve_forever()

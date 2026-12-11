#!/usr/bin/env bash
# Renders the share thumbnails from tools/thumb.html into assets/img/.
# THE OLD WAY (headless Chrome). Since 11 Dec 2026 there is a way that needs only a browser tab and gives the same
# pictures: python3 tools/thumb_server.py, then tools/make_thumbs.html (see the top of thumb_server.py). Prefer that one:
# headless Chrome started from the Claude app's shell has cut the session off from the Desktop folder more than once.
#   og-<page>.png      1200 x 630   the link preview (its middle square is safe to crop)
#   square-<page>.png  1080 x 1080  the same design as a true square, for posts
# Chrome works on a temporary copy of the template and writes there; the finished PNGs are then copied into the
# repo. (Headless Chrome is never pointed at the Desktop folder itself.)
# After a thumbnail changes, raise the ?v= on that page's og:image and twitter:image so apps fetch the new picture.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
TMP="$(mktemp -d)"
cp tools/thumb.html "$TMP/thumb.html"
for page in ${@:-home join about data reviews networking-helsinki networking-espoo networking-tampere networking-turku networking-oulu networking-jyvaskyla networking-lahti networking-stockholm networking-ghent networking-reykjavik}; do   # with names after the command: only those
  "$CHROME" --headless --disable-gpu --hide-scrollbars --virtual-time-budget=9000 --window-size=1200,630 \
    --screenshot="$TMP/og-$page.png" "file://$TMP/thumb.html#$page" 2>/dev/null
  "$CHROME" --headless --disable-gpu --hide-scrollbars --virtual-time-budget=9000 --window-size=1080,1080 \
    --screenshot="$TMP/square-$page.png" "file://$TMP/thumb.html#$page,square" 2>/dev/null
  cp "$TMP/og-$page.png" "assets/img/og-$page.png"
  cp "$TMP/square-$page.png" "assets/img/square-$page.png"
  echo "rendered $page"
done
cp assets/img/og-home.png assets/img/og.png   # older shares still point at og.png
rm -rf "$TMP"

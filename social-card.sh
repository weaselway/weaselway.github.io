#!/bin/sh
# Renders the top of index.html at 1200x630 in light mode as social-card.png,
# the preview image that og:image points to. Run it after changing the hero.
# Set CHROMIUM to use another browser binary or to add flags,
# for example CHROMIUM="chromium --no-sandbox".
set -eu
cd "$(dirname "$0")"
${CHROMIUM:-chromium} --headless --disable-gpu --hide-scrollbars \
  --force-prefers-reduced-motion --blink-settings=preferredColorScheme=1 \
  --window-size=1200,630 --virtual-time-budget=3000 \
  --screenshot="$PWD/social-card.png" "file://$PWD/index.html"

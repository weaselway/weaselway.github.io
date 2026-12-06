#!/usr/bin/env nix-shell
#!nix-shell -i sh -p chromium pngquant oxipng
# Renders the top of index.html at 1200x630 in light mode as social-card.png,
# the preview image that og:image points to, and shrinks it to a palette PNG.
# Run it after changing the hero. Set CHROMIUM to add flags,
# for example CHROMIUM="chromium --no-sandbox".
set -eu
cd "$(dirname "$0")"
${CHROMIUM:-chromium} --headless --disable-gpu --hide-scrollbars \
  --force-prefers-reduced-motion --blink-settings=preferredColorScheme=1 \
  --window-size=1200,630 --virtual-time-budget=3000 \
  --screenshot="$PWD/social-card.png" "file://$PWD/index.html"
pngquant --quality 85-95 --speed 1 --strip --force --output social-card.png social-card.png
oxipng --quiet --opt max --strip safe social-card.png

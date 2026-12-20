#!/usr/bin/env nix-shell
#!nix-shell -i sh -p chromium pngquant oxipng
# Renders the top of index.html and how/index.html at 1200x630 in light mode
# as social-card.png next to each page, the preview images that og:image
# points to, and shrinks them to palette PNGs.
# Run it after changing a header. Set CHROMIUM to add flags,
# for example CHROMIUM="chromium --no-sandbox".
set -eu
cd "$(dirname "$0")"
for dir in . how; do
  ${CHROMIUM:-chromium} --headless --disable-gpu --hide-scrollbars \
    --force-prefers-reduced-motion --blink-settings=preferredColorScheme=1 \
    --window-size=1200,630 --virtual-time-budget=3000 \
    --screenshot="$PWD/$dir/social-card.png" "file://$PWD/$dir/index.html"
  pngquant --quality 85-95 --speed 1 --strip --force --output "$dir/social-card.png" "$dir/social-card.png"
  oxipng --quiet --opt max --strip safe "$dir/social-card.png"
done

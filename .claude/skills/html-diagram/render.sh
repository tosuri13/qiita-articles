#!/bin/sh
html="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
opts="--headless --disable-gpu --hide-scrollbars --virtual-time-budget=10000 --allow-file-access-from-files"
dom=$("$chrome" $opts --window-size=4000,3000 --dump-dom "file://$html" 2>/dev/null)
size=$(printf '%s' "$dom" | perl -0ne 'print $1 if /data-size="([^"]*)"/')
printf '%s' "$dom" | perl -0ne 'print "$1\n" if /data-warn="([^"]+)"/'
"$chrome" $opts --force-device-scale-factor=2 --window-size="$size" --screenshot="${html%.html}.png" "file://$html" 2>/dev/null
echo "${html%.html}.png ($size)"

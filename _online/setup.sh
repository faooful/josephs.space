#!/bin/bash
# Sets up the online status, on the Mac it should follow: puts the status service on Cloudflare, then installs the helper
# that reports to it. Needs Node and a free Cloudflare account; it opens the browser to sign in. Safe to run again.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
DIR="$HOME/Library/Application Support/josephs.space online"
NAME=space.josephs.online
AGENT="$HOME/Library/LaunchAgents/$NAME.plist"
WRANGLER="wrangler@4.177.0"

command -v npx > /dev/null || { echo "This needs Node: https://nodejs.org"; exit 1; }
umask 077
mkdir -p "$DIR" "$HOME/Library/LaunchAgents"

# 1. the service
cd "$HERE/worker"
account="$(npx --yes "$WRANGLER" whoami 2>&1 || true)"
if grep -qi 'not authenticated' <<< "$account"; then
	npx --yes "$WRANGLER" login
fi
result="$(mktemp)"
WRANGLER_OUTPUT_FILE_PATH="$result" npx --yes "$WRANGLER" deploy
url="$(grep -o 'https://[^"]*workers\.dev' "$result" | head -1)"
rm -f "$result"
[ -n "$url" ] || { echo "The service was deployed, but its address was not found."; exit 1; }

# 2. a new key, known only to the service and this Mac
key="$(openssl rand -hex 32)"
printf '%s' "$key" | npx --yes "$WRANGLER" secret put ONLINE_KEY
printf 'url = "%s/"\nheader = "Authorization: Bearer %s"\n' "$url" "$key" > "$DIR/service"

# 3. the helper, every minute while signed in to the Mac
rm -f "$DIR/last"
install -m 700 "$HERE/mac/report.sh" "$DIR/report.sh"
cat > "$AGENT" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key><string>$NAME</string>
	<key>ProgramArguments</key><array><string>/bin/bash</string><string>$DIR/report.sh</string></array>
	<key>RunAtLoad</key><true/>
	<key>StartInterval</key><integer>60</integer>
	<key>ProcessType</key><string>Background</string>
	<key>StandardErrorPath</key><string>/dev/null</string>
</dict>
</plist>
PLIST
launchctl bootout "gui/$(id -u)/$NAME" 2> /dev/null || true
launchctl bootstrap "gui/$(id -u)" "$AGENT"

sleep 5
echo
echo "Done. The service says: $(curl -s "$url/")"
echo "Its address, for SERVICE in js/online.js: $url/"

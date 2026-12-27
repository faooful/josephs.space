#!/bin/bash
# Takes the helper off this Mac. The site shows offline within three minutes. The service itself stays on Cloudflare:
# delete the "online" Worker in its dashboard to remove that too.
NAME=space.josephs.online
launchctl bootout "gui/$(id -u)/$NAME" 2> /dev/null
rm -f "$HOME/Library/LaunchAgents/$NAME.plist"
rm -rf "$HOME/Library/Application Support/josephs.space online"
echo "Removed."

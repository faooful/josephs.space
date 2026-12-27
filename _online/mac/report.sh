#!/bin/bash
# Runs every minute on Joe's Mac (see setup.sh). Tells the status service "online" while the Mac is in use, and "offline"
# once when it stops being used. It sends that one word and nothing else.
# In use: the screen is unlocked, and the keyboard, mouse or trackpad was touched in the last 10 minutes.

AWAY_AFTER=600 # seconds
DIR="$HOME/Library/Application Support/josephs.space online"

idle=$(ioreg -c IOHIDSystem -r -k HIDIdleTime -d 1 | awk '/"HIDIdleTime" =/ { print int($NF / 1000000000); exit }')
status=offline
if [ -n "$idle" ] && [ "$idle" -lt "$AWAY_AFTER" ] && ! ioreg -n Root -d 1 | grep -q '"CGSSessionScreenIsLocked"=Yes'; then
	status=online
fi

last=$(cat "$DIR/last" 2>/dev/null)
if [ "$status" = offline ] && [ "$last" = offline ]; then
	exit 0
fi

# "service" holds the address and the key, so the key never shows in the list of running programs
if curl --silent --show-error --fail --max-time 20 --config "$DIR/service" --data "$status"; then
	echo "$status" > "$DIR/last"
fi

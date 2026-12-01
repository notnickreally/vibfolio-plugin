#!/bin/sh
# Remember the builder's answer to "Want me to pitch this on vibFolio?" for
# this repository: yes, later (ask again after seven days) or never. Written to
# ~/.vibfolio/repos.json on this machine only — the list never leaves it.
#   sh remember.sh yes|later|never
answer="$1"
case "$answer" in
  yes|later|never) ;;
  *) echo "usage: remember.sh yes|later|never" >&2; exit 0 ;;
esac

dir="${HOME}/.vibfolio"
file="$dir/repos.json"
repo=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
now=$(date +%s)

umask 077
mkdir -p "$dir" 2>/dev/null && chmod 700 "$dir" 2>/dev/null

# Escape the path for JSON (backslash and quote).
key=$(printf '%s' "$repo" | sed 's/\\/\\\\/g; s/"/\\"/g')
tmp="$file.$$"
{
  printf '{\n'
  if [ -r "$file" ]; then
    grep -F '":{"answer":' "$file" 2>/dev/null | grep -vF "\"$key\":" | sed 's/,$//' | sed 's/$/,/'
  fi
  printf '"%s":{"answer":"%s","at":%s}\n' "$key" "$answer" "$now"
  printf '}\n'
} > "$tmp" 2>/dev/null && mv "$tmp" "$file" 2>/dev/null && chmod 600 "$file" 2>/dev/null

echo "Remembered: $answer for $repo"
exit 0

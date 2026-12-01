# Sourced by the hooks. Prints this repo's stored pitch answer — yes, later or
# never — from ~/.vibfolio/repos.json, or nothing. POSIX sh, no network.
#
# The file is one line per repo, written only by remember.sh:
#   {"<repo path>":{"answer":"later","at":1764240000},...}
vibfolio_repo() {
  git rev-parse --show-toplevel 2>/dev/null || pwd
}

vibfolio_answer() {
  file="${HOME}/.vibfolio/repos.json"
  [ -r "$file" ] || return 0
  repo=$(vibfolio_repo)
  # One entry per line in the file, so a grep finds this repo's.
  line=$(grep -F "\"$repo\":" "$file" 2>/dev/null | head -n 1)
  [ -n "$line" ] || return 0
  answer=$(printf '%s' "$line" | sed -n 's/.*"answer":"\([a-z]*\)".*/\1/p')
  at=$(printf '%s' "$line" | sed -n 's/.*"at":\([0-9]*\).*/\1/p')
  if [ "$answer" = "later" ] && [ -n "$at" ]; then
    now=$(date +%s)
    # "Not now" comes back after seven days.
    if [ $((now - at)) -ge 604800 ]; then return 0; fi
  fi
  printf '%s' "$answer"
}

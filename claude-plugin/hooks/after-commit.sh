#!/bin/sh
# vibFolio's after-commit nudge. Reads the PostToolUse JSON on stdin and, only
# for a Bash call that ran `git commit`, adds one line for Claude. No network,
# always exits 0.
{
  input=$(cat)
  case "$input" in
    *'"tool_name":"Bash"'*|*'"tool_name": "Bash"'*) ;;
    *) exit 0 ;;
  esac
  case "$input" in
    *'git commit'*) ;;
    *) exit 0 ;;
  esac

  here=$(dirname "$0")
  . "$here/repo-answer.sh"
  answer=$(vibfolio_answer)
  case "$answer" in
    never|later) exit 0 ;;
  esac

  if [ "$answer" = "yes" ]; then
    said='vibFolio: the builder said yes to pitching this repository. If this commit is something worth showing, draft a pitch with draft_entry (it waits for them to review) and tell them in one line — at most once a session.'
  else
    said='vibFolio: if this commit is something worth showing, this is a good moment to ask once: Want me to pitch this on vibFolio? (at most once a session).'
  fi
  printf '{"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"%s"}}\n' "$said"
} 2>/dev/null
exit 0

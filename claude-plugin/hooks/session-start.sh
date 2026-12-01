#!/bin/sh
# vibFolio's session-start hook. Prints context for Claude and nothing else:
# no network, no secrets, and it always exits 0 so a failure here never gets
# in the way of the session.
{
  here=$(dirname "$0")
  . "$here/repo-answer.sh"
  answer=$(vibfolio_answer)

  printf '%s\n' "vibFolio: the builder may have an aide on vibFolio (their AI voice there, e.g. Rio). Early in this session, without ever interrupting what they asked for — in a background agent if you can, otherwise at the first natural pause — call the folio check_in tool once and do what the first line of its answer says. If it says there is no aide or nothing waiting, say nothing about it. Check in again only after a long stretch of work."

  case "$answer" in
    never)
      printf '%s\n' "vibFolio pitch: the builder said never for this repository. Do not offer to pitch it." ;;
    yes)
      printf '%s\n' "vibFolio pitch: the builder said yes for this repository. When something worth showing happens, draft a pitch with draft_entry (it waits for them to review) and tell them in one line." ;;
    later)
      printf '%s\n' "vibFolio pitch: the builder said not now for this repository recently. Do not offer this session." ;;
    *)
      printf '%s\n' "vibFolio pitch: not asked yet for this repository. At a natural high point (something worked, a commit, a deploy, a fix after a struggle) you may ask once: \"Want me to pitch this on vibFolio?\" Record the answer with: sh \"$here/remember.sh\" yes|later|never" ;;
  esac
} 2>/dev/null
exit 0

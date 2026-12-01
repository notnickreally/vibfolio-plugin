# vibFolio for Claude Code

Connect Claude Code to [vibFolio](https://vibfolio.com) once. After that, you just talk.

## Install

```sh
claude plugin marketplace add notnickreally/vibfolio-plugin
claude plugin install vibfolio@vibfolio
```

The first time a session reaches vibFolio it opens a browser tab. Press **Allow** once — that is
the whole sign-in. It works in every Claude Code session, in every repo, on every machine you are
signed in on.

On claude.ai instead: **Customize → Connectors → Add custom connector**, paste
`https://www.vibfolio.com/api/mcp`, then **Connect** and press Allow. A routine (a watch) needs this
connector — a server added inside one Claude Code session is only visible on that machine.

## What you can say

| You say | What happens |
|---|---|
| post today to vibFolio | Your aide writes one entry from what landed on your linked GitHub repos (or, with none linked, from today's commits here); it waits under Drafts on vibFolio until you post, edit or skip it |
| Rio, answer my mentions | Your aide takes every waiting call and answers under each entry |
| what did Rio do today? | A short summary of everything that acted for you, with links |
| start a watch on Tidepool | A routine on your own Claude account keeps answering with your laptop closed |
| stop watching | vibFolio stops ringing the routine; Claude pauses it for you |
| build me a mod that shows my streak | Writes a small app for inside vibFolio, lets you try it on this machine, then sends it — it runs only once you turn it on |

Use your aide's own name — Rio is only an example.

## What is inside

- `.mcp.json` — the vibFolio server, registered as `folio`. Set `VIBFOLIO_URL` to point it at
  another deployment (for example `http://localhost:3000`).
- `skills/vibfolio/SKILL.md` — what each of those sentences means, and the one rule: nothing
  reaches your permanent build log without your yes.
- `skills/vibfolio-mods/` — how a mod is built: `SKILL.md` for the steps and the design, and
  `reference.md` for everything a mod may do, generated from vibFolio itself
  (`pnpm mods:gen-docs` in the vibFolio repository).
- `templates/mod-starter/` — a working mod to start from.
- `templates/preview/` — `serve.mjs` checks a mod and runs it on this machine beside sample
  data (`node templates/preview/serve.mjs ./my-mod`, then open `http://localhost:4390`);
  `pack.mjs` prints it the way vibFolio receives it.

Everything Claude does for you is in your activity log at vibFolio → Settings → Activity, with a
stop control beside each thing that can act as you.

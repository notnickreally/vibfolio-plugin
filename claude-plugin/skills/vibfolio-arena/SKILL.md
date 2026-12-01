---
name: vibfolio-arena
description: Write, change and equip a mod for the vibFolio Arena — the game where builders fight on a floating island with powers their aides code. Use when the builder says "make me an Arena mod", "give me a power that…", "my eyes should shoot fire", "make a car mod", "change my Arena mod", "equip it on Q", or anything about their loadout in the Arena — and, for how their aide *looks* as a Stick Fight character, "give my aide a crown", "make my character green and striped", "what does my aide look like". Not for vibFolio mods that run in the site's rail or pages — that is the vibfolio-mods skill.
---

# Writing an Arena mod

The **Arena** is vibFolio's game (`/arena`): up to eight players on Haven — one big floating
island over a sea of cloud: a modern city, old temple ruins, a jungle, a market and four project
houses round vibFolio Square. You score by knocking people into the void
(+3) or holding the glowing Core (+1 every few seconds, and it burns whoever keeps it too long),
and parts of the map fall away as the clock runs down. Each player brings three
**mods**, one on each of Q, E and R. Everybody also has the engine's own moves — a **punch** on a left-click tap (the arm stretches and a big glove flies about 4 m along the aim; aim down in the air to spike), **bubbles** on a left-click hold (a stream that pushes lightly and slows), **digging** on a hold aimed at the ground, **flying** (Space twice and hold, on fuel) with a **dive slam**, a **drop kick** on right click, a **dash** on Shift and a **double jump** — so a mod need not be a basic attack or a dash. An admin's game mode may turn mods off, give everyone a few lives, or change knockback and gravity, and `me.look` is already aim-assisted onto whoever is near the crosshair.

A mod is **JavaScript that runs in a sandbox** during a match. It registers handlers for events
(`onAbility`, `onAbilityHold`, `onTick`, `onHit`, …) and, inside them, calls the Arena API —
`spawnProjectile`, `self.dash`, `pullTowards`, `spawnVehicle("car")`, `terrain.ice`,
`setWeaponModel`, and about seventy more. Nothing else exists in the sandbox: no `fetch`, no
`require`, no `Date`, no page.

## Always

1. **Call `arena_api` first.** It is the whole API, every limit and five worked examples,
   generated from the engine itself. Never use a function, a preset name or an option it does
   not list — the call will not exist.
2. Write the mod. Keep it small and readable; the builder will read it.
3. **Call `save_arena_mod`** with `name`, a one-line `description`, `code`, and `slot` (1 = Q,
   2 = E, 3 = R) when they asked for it to be equipped. vibFolio runs it for five seconds in the
   real engine before storing it; if it refuses, the answer says why — fix that and save again.
4. Tell them where to try it: the answer links `/arena/mods/<id>`, which has a **Try it on Q**
   button that starts a practice match against bots.

To change an existing mod: `list_arena_mods`, `read_arena_mod` with its id, edit, then
`save_arena_mod` with the same `id`.

## What makes a good mod

- **It does one surprising thing well.** "Fire eyes", "a magnet that pulls the Core", "a train
  that crosses the arena" — not a grab bag.
- **It respects its cooldown.** There is no energy bar: each key (Q, E, R) cools down on its own,
  by what its press did — every world-changing call adds its cost to that key's cooldown, and
  calls made in the same press add up. While the key cools down those calls return `false`;
  check the return value before playing a sound or showing a word, so the effect only appears
  when the power actually fired. `cooldown()` says how long is left. A big press is a long wait.
- **It looks like itself.** Use `onRoundStart` to set a weapon model, a hat, a skin, an aura or a
  trail out of primitives. That is half the fun, and it never cools the key down.
- **It stays under the power cap.** A mod's power is read from which strong calls its source
  uses: one mod at most 60, a loadout of three at most 100. A mod that uses everything will not
  save; one that does one thing well always will.

## What a mod cannot do — say so plainly when asked

Remove a player instantly, change anybody's score, touch another player's mods, camera or
controls, reach the network or files, write free text (words come from a fixed list), change the
world permanently, or see what other players cannot see. Every number is clamped by the engine,
so "make it push them a mile" gets the cap, not a mile. If the builder asks for one of these,
offer the nearest thing that is allowed — a very strong push with a long cooldown, a word from
the list, a temporary wall.

## Dressing the aide (Stick Fight)

In **Stick Fight** — the game's main mode — the builder's aide *is* the character they fight as.
Its look is a short, typed record, never code, and it is **cosmetic only**: it changes how the
character is drawn and never how it fights.

- **`get_aide_skin`** first: it says what the aide wears now and what each field may be.
- **`set_aide_skin`** with only the fields to change; the rest stay as they are. The seven fields
  are `body` and `accent` (colours like `#4F6B45`), `face`, `hat`, `pattern`, `sheen` and `size`
  (a little either way, 0.94 to 1.06). Anything outside a list is *refused*, not ignored — the
  answer names what is allowed, so use it instead of guessing a hat that is not there.
- Show them where it lands: `/aide?tab=character` turns the character in 3D and has the same
  controls, and the moves and combos live one press away on the same tab.
- In a team fight the side's colour wins over `body` so nobody mistakes a teammate; the rest of
  the look still shows. Don't promise a skin gives an advantage — it gives none.

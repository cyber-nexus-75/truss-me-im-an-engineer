# Truss Me, I'm An Engineer — design

> You are a real civil engineer with a camera. You film, the audience arrives,
> the sponsors pay, and the money turns into bridges that you grade on camera.
> Every good review makes the next season bigger. Paddy supervises.

## The thesis

An incremental game is a promise about arithmetic: the numbers on screen are
true, the costs only go up, and the next thing you buy is worth what it says it
is worth. Almost every bug in this genre is a broken promise — a bonus that
stacks the wrong way, a currency that can go negative, a reward that a player
cannot attribute to anything they did.

So the rules live in a pure state machine (`src/engine.js`) with no DOM, no clock
and no randomness that is not seeded, and the invariants are tested (341 of
them). The lore lives in `src/content.js` and touches no arithmetic. You can
rewrite every joke without rebalancing the game, and you can rebalance the game
without rewriting a joke.

## The ladder

Three currencies, each buying the inputs of the next, so a new tier never
invalidates the old one:

```
clicks + formats ──▶ views ──▶ subscribers ──▶ cash ──▶ bridges
       (views/sec)                (deals)                (permanent %)
```

- **Views** are earned, never converted away: they are the tap currency and the
  throughput. Formats produce views per second; kit multiplies them.
- **Subscribers** accrue out of views earned at a conversion rate — a fraction,
  not a second pool of clicks. Spending them never reduces your view rate, so a
  player never has to choose between progressing and progressing.
- **Cash** is a *rate applied to a stock*: each deal pays a slice of your
  subscriber count every second. It has exactly one sink, bridges, which keeps
  the read of the panel obvious.
- **Licences** survive seasons. Nothing else does.

## Four decisions that shaped it

**1. A click is a nudge, not an engine.**
The first build gave clicks a multiplier that stacked: by minute two a click was
worth thousands of views and the whole economy detonated (all ten bridges inside
90 seconds). Clicking is now `1 + 3% of a second of production`, so active play
is worth roughly 2-3x idle play and can never outgrow the formats, because it is
defined *in terms of* them.

**2. Bonuses of the same kind add, they do not multiply.**
The second build stacked multipliers across upgrade levels: four upgrade tracks
at 1.4 per level, nineteen levels bought, 1.4^19 ≈ 500x from gear whose cards
read like small numbers. Growth is now additive within a kind — two "+40%"s make
+80%, exactly as the label says — and unbounded growth is left to formats,
deals, bridges and licences, where the player can see the cost curve. The panel
never lies about a percentage.

**3. A bridge is not one material.**
Capacity is a product:

```
efficiency = budget / forecast * Π (share_i / weight_i) ^ weight_i
```

A product, not a sum, because a sum lets you buy your way out of a bad mix. Here
putting 100% into steel scores exactly zero: the other two materials multiply it
to nothing. The best mix is the survey, the survey is printed on the card, and
the interesting decision is the *budget* — the site's traffic forecast is always
above the brief, so matching the survey at 100% of the brief grades a B, and
whether you spend 1.2x for an A is a real trade against the next bridge.

Deterministic, too: no dice, so a player can plan and a test can assert that the
perfect mix at the forecast budget is exactly 1.000 and grades an A.

**4. Failure still pays, but only once.**
A collapse grades F, gives no permanent bonus, and does a big number of views:
the collapse video. That is the channel's actual reality, it keeps a bad decision
from being a dead end, and it makes the F review worth writing.

## Grades are the reward, not the bridge

Each bridge is a one-off per season and its grade is a permanent multiplier
(+15% for A+, +10% A, then 6, 3, 1, 0). Ten bridges is up to +100% on everything,
which is a season's worth of progress that a reset has to be measured against -
hence licences at +10% each: three licences on the first reset, then five or six,
and each season shorter than the last (18 → 15 → 12 → 10 → 8 → 6 minutes with
the bot driving).

The trophy shelf keeps the best grade a bridge has ever earned, across seasons,
because that is the only thing in the game that is purely a record of taste.

## The only choice that is about what to say

Clickers have one verb and it is "buy". Twenty minutes of buying is a spreadsheet
with jokes, so between bridges there is a second, much cheaper decision: three
film ideas, take one, wait ninety seconds. Each pays about half a minute of the
currency it is about — views for a comment reply, subscribers for putting the dog
in the video, cash for the sponsor read — with a floor so the first one is never
worth nothing.

Three rules keep it honest:

1. **It is never the optimal grind.** Thirty to forty seconds of production every
   ninety is a 30-40% uplift for a player who is paying attention, and nothing at
   all for one who is not. Ignoring it does not stall the game; the bot in
   `tools/playtest.js` ignores it, which is why the published pacing is the
   floor rather than the ceiling.
2. **The hand is dealt, not chosen.** Three offers out of twelve, by the seeded
   RNG, so a save and a test see what the player saw, and there is always
   something on the board you would not have picked yourself.
3. **It costs nothing to lose.** No resource, no fail state, no missed day. A
   pitch is a joke with a small number attached, which is exactly what the
   channel is.

## What the player keeps

Three different kinds of reward, because a game that only ever hands out
multipliers has nothing to remember:

- **Grades** are multipliers, and they are what a season is for.
- **Trophies** keep the best grade a bridge has ever earned, across seasons — a
  record of taste, not of power.
- **The binder** keeps the review text itself, with its season. A player who
  grades the fish arch bridge an A in season one still has that paragraph in
  season four, when the same bridge is rebuilt in a hurry for a B. The writing is
  the collectible, which is the only kind of collectible a channel sim can
  honestly offer.

`STATS` exposes the lifetime counters and the raw save, with export/import. If a
player is going to trust a browser's `localStorage` with an hour of their life,
they should be able to take the file with them.

## Time

- Real time drives the simulation at up to 10 render ticks a second; the tick
  itself takes whatever `dt` it is given, so the same code runs in the browser,
  in the bot, and in the tests.
- **Offline**: half rate, capped at eight hours, reported honestly in a sheet
  when you come back. A channel that films while you sleep is the joke; a
  channel that films for a week is a cheat.
- **Paddy** throws a ball on a 25-second cooldown for 45 seconds of production,
  with a 25% chance of a double-views buff. Once you hire him as Chief Morale
  Officer he does it himself, which makes him the only upgrade in the game that
  changes the *texture* of play rather than a number.
- **A pat** is deliberately weak and slow: +15% for 30 seconds, on a two-minute
  cooldown that outlasts the buff. It cannot be stacked into a strategy, which is
  the point — it is the button that exists because the dog is there.

## What the tests caught

- **The click engine** — the first pacing run finished the game in 0.9 minutes.
  Cause: click power derived from view multipliers and multiplied by itself.
- **Multiplier stacking** — the second run reached a billion subscribers in two
  minutes from "small" gear, 1.4^19. Cause: multiplicative upgrade levels.
- **A broken review sheet** — a mangled ternary in the grade sheet silently
  dropped the material split and the grade stamp. The engine tests were all
  green; the jsdom UI test caught it in one click.
- **Missing review copy** — grades A+ and D had no review text and would have
  printed `undefined` on the best and worst bridges. Caught by a content
  invariant before it shipped.

## Known limits

- There is no browser on the build host (no X libraries, no headless Chrome), so
  the UI is verified **structurally** in jsdom — real DOM, real events, real
  strings — and not pixel-by-pixel. Layout and typography have not been seen
  rendered; the CSS is conventional grid/flex and the page has no fixed sizes
  that depend on script timing.
- Balance is measured against a bot that buys the cheapest affordable thing every
  half second. That is a lower bound on speed, not a model of a human. Costs are
  spaced so a person wandering the panel, reading the jokes, lands somewhere
  between the bot and twice the bot's time.
- The subscriber and cash numbers go far past the real channel's scale. That is
  the genre, not a claim: the milestones stop pretending to be biographical after
  the Gold play button.

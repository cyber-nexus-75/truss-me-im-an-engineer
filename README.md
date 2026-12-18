# Truss Me, I'm An Engineer

An incremental game about a civil engineer with a camera, a channel, and a black
Labrador called Paddy. Click record, grow the audience, take the sponsorship
money, and spend it on bridges — each one gets a load test, a grade, and an
on-camera review that makes the whole channel bigger.

Built to be handed to [Real Civil Engineer](https://www.youtube.com/@RealCivilEngineerGaming)
and played in a browser tab. No install, no build step, no network calls.

**Play it:** <https://cyber-nexus-75.github.io/truss-me-im-an-engineer/>

## Play it

Double-click `index.html`. That is the whole setup — it runs from `file://`.

If you prefer a server (handy on a phone or a second screen):

```sh
./check.sh serve          # http://localhost:8080
```

Progress saves to `localStorage` every ten seconds and when you leave. Come back
after eight hours away and Paddy has kept filming at half rate.

## The loop

```
click RECORD ──▶ views ──▶ formats (views/sec) ──▶ subscribers
                                                    │
                      sponsorships (cash/sec) ◀──────┘
                              │
                              ▼
                    bridges ──▶ load test ──▶ grade ──▶ review ──▶ +% forever
                              │
                              └──▶ season ends ──▶ Engineer's Licences (+10% each)
```

- **Views** buy formats and kit. Clicks are a nudge, not an engine: a click is
  worth one view plus a slice of a second of what the channel already produces.
- **Subscribers** convert out of the views you earn and buy channel decisions —
  the algorithm, the Discord, the editors' room, Paddy's own channel.
- **Cash** is sponsorship income, a fraction of your audience every second. Cash
  has exactly one job: bridges.
- **Bridges** are the set pieces. Ten of them, from a nine-metre footbridge for
  the dog to a two-kilometre span. For each you choose the material split
  (steel / concrete / cable) and how far over the brief to spend, then run the
  load test. The grade is arithmetic, not a dice roll, and the grade is a
  permanent multiplier on everything. A collapse is still a video, and the video
  does numbers — but it earns you nothing permanent.
- **Seasons** reset the channel and keep the reputation: two licences plus the
  square root of the money that went through it, at +10% each. The top bar shows
  how far the current season is from that goal, and retiring gets you a report
  card of everything the season published.
- **Paddy** is not decoration: throw his ball for a burst of production, and pat
  him (once every two minutes) for a small, honest +15%. He also throws his own
  ball once he is on the payroll.
- **What should I film?** Three ideas at a time — answer the comments, put the
  dog in the video, do the sponsor read with a straight face. Pick one and it
  pays about half a minute of whatever it is about, then the next batch arrives.
  It is the only decision in the game about what to say rather than what to buy.
- **The review binder** keeps every bridge review you have earned, with the grade
  and the season. Seasons do not empty it — it is the only thing in the game that
  is a record of taste rather than a multiplier.
- **Stats** shows the lifetime numbers and the whole save, with copy-paste
  export/import so a channel can move between machines.

Keyboard: **space** records, **B** throws Paddy's ball, **P** pats him, **H** opens
the help sheet, **Esc** closes a sheet.

## Where the references live

Every system in the game is a piece of the channel. The real ones:

| In the game | In real life |
|---|---|
| The title, and the merch upgrade | His actual merch slogan: "Truss Me, I'm An Engineer" |
| The subtitle | His channel bio: "I am a child stuck in an Engineer's body" |
| Paddy, his ball, and "Paddy the Apprentice" | Paddy is a black Labrador, billed as RCE's new apprentice, with his own channel and "pupdates" |
| The `BOOSH!` sticker and the Gamer Supps sponsor | His exclamation, and his recurring sponsor |
| Civil Draft, Blueprint cards, Booshter Boxes | His own trading card game, three Objectives to win |
| Highway Interchange, Fish Arch Bridge, "The Incident", "SIXTEEN" | Actual card names from the game |
| Editors' Room: Bird, Schmichael, Cole, Scarecrow | His editors, by name |
| Formats: Poly Bridge 3, Timberborners season 16, Cities: Skylines, GTA 6 road inspections, the archive channel | The channel's actual series pillars |
| 696,969 subscriber milestone | The sacred number he actually celebrated |
| Bridge Review, and reviewing bridges that already exist | The series that made the format his |
| "Structurally questionable", the algorithm, the Red Arrow, the comments | Channel in-jokes: the feed, the card copy and the ticker |
| "Peace, love and bridges" | His sign-off |

Invented, and proud of it: the bridge sites, the load-test arithmetic, the
sponsorship deal names below the top tier, and the numbers. This is a fan game.
It is not affiliated with or endorsed by the channel.

## Check it

```sh
./check.sh                # 375 engine invariants + 89 UI checks (needs npm install for jsdom)
./check.sh playtest       # pacing report from a deliberately dumb bot
./check.sh playtest 90 --curve   # and the growth curve every two minutes
```

The engine is a pure state machine with no DOM and no clock, so it tests
headlessly. The UI test boots the real page in jsdom and presses the real
buttons: record, buy, switch tabs, run a load test, publish a review, pat the
dog, read the binder, export and import a save, start a new season.

Pacing as measured by the bot (a person is slower; the bot buys optimally every
half second):

| Season 1 | time |
|---|---|
| first format | 0.0 m |
| Paddy's First Footbridge | 2.6 m |
| Highway Interchange | 6.1 m |
| Fish Arch Bridge | 9.6 m |
| all ten bridges | 18.5 m |
| first season can be retired | 18.2 m (3 licences) |

Each later season is shorter: 15 minutes for season two, then 12, 10, 8, 6, as
the licences stack.

## Layout

```
index.html          the page; classic script tags so it runs from file://
src/content.js      every name, blurb, review, milestone and joke
src/engine.js       the simulation: currencies, formats, bridges, seasons, saves
src/ui.js           rendering, sheets, keyboard, save/offline plumbing
src/style.css       the blueprint skin
tests/run_tests.js  engine invariants (no dependencies)
tests/ui_smoke.js   the real page in jsdom, driven like a player
tools/playtest.js   headless bot: pacing and growth curves
check.sh            test / playtest / serve
DESIGN.md           why it is shaped like this, and what the tests caught
```

Balance lives in `src/engine.js` constants and the costs in `src/content.js`;
the lore lives only in `src/content.js`, so a joke can be edited without touching
a single number.

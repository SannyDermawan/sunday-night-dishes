# Research and test log

What was checked during the build, what came out, and where it came from. Times are UTC. Anything not yet tried says so.

## Rules and platform (checked 2026-12-31)

| What | Result | Source |
|---|---|---|
| Hack-mas rules | Must be an agent that runs on Fly.io Sprites using at least one connector, built Dec 26 to Jan 1. Submit a link to the code, a demo and a short description by Google Form before midnight PST on Friday, January 1. Sharing on X, Bluesky, LinkedIn or Reddit tagging @flydotio is asked for; video demos give "bonus points" that "won't actually affect your score". Prizes announced January 4 to 7, 2027, by email. Matches the PRD. | https://fly.io/hackmas/ |
| Sprites MCP token | The default token is restricted (name prefix, Sprite cap). With the first, restricted token, listing and reading Sprites worked, but `exec`, file writes, service creation and checkpoints all returned `403 Forbidden` (seen in this build session). The token was then reconnected with full access; not yet re-checked from this session. | https://docs.fly.io/sprites/integrations/remote-mcp |
| Sprite created | `dishes-red`, backend `sprites_2`. A default `http` service on port 8080 already exists; services carry an `exposure` setting and a `grants` list, plus an internal URL of the form `http://http--<sprite>--default.sprite.internal`. | Sprites MCP `create_sprite`, `service_list` |
| Build container network | fly.io and docs.fly.io are blocked from the build container, so `flyctl` cannot log in from there. The plan is to deploy through the Sprites MCP connector instead. | build log |

## Sources used in the README and video (re-read 2026-12-31)

| Source | Checked | Note |
|---|---|---|
| Pew Research Center, 2026-06-16, How working parents divide family responsibilities | Article text: 43% mom does more of the household chores, 17% dad, 40% about equal; 63% of mothers say they do more. The chart in the same article shows 50% of fathers say chores are shared equally. | https://www.pewresearch.org/social-trends/2026/06/16/how-working-parents-divide-family-responsibilities/ |
| YouGov, 2026-02-12, What do couples argue about? | 21% of Americans in relationships sometimes argue about chores; 37% of cohabiting unmarried couples against 21% of married couples; tone of voice or attitude is the top topic at 36%. | https://yougov.com/en-us/articles/54096-what-do-couples-argue-about-tone-of-voice-communication-styles-and-money |
| IFIP ICEC 2015, Gamification and Family Housework Applications | Could not re-open the page: the archive shows a bot check to automated readers. The summary in the README comes from the project brief's reading of the abstract. | https://dl.ifip.org/hal-01758462v1 |

## Tests

`npm test` on the build container (Node 22.24, Linux), 2026-12-31: **36 passed, 0 failed.**

- Scoring (`test/rules.test.js`): 1, 2, 3 and 4 players, a tie at the top, beating and losing to the ghost, full time with unfinished players, usual time after three matches, name and quote cleaning.
- Commentary checks (`test/booth.test.js`): made-up numbers, banned and unkind words, bad shape, prompt leaks, every recorded line passing the same checks, a slow model (second request after 3 s), a 429, a dead model (gives up inside 8 s), a model that keeps inventing numbers, a name that tries to give orders. All with a fake model; the live model has not been called from this build yet.
- Rooms (`test/rooms.test.js`, real server and WebSockets on one machine): wrong code, made-up key, four phones joining at once and a fifth refused, a full match where one player tries to press another player's button (ignored), the host key cannot score, a phone drops and comes back, VAR stops the clock, only the accused can answer, one VAR each, season points and memory surviving a server restart, "Forget everything", voices refusing free text, the landing opening no socket.
- Home vs home (`test/duel.test.js`, two server processes on one machine): link, accept, live progress, final results, one server killed mid-match while the other finishes, broken and self links refused, the peer allow list.

## Not tried yet

- Anything on the live Sprite: the public URL, commentary and voices through the connectors, sleep and wake with the season kept, two Sprites playing each other.
- Screenshots against the reference photos, the five judge-flow timings, and performance numbers.
- Real phones on another device, and the mic in a noisy kitchen.

## Page smoke test without a browser (2026-12-31)

The build container has no browser, so the TV and phone pages were loaded in jsdom against the local server (no WebGL, so the arena fell back to the still picture as designed). Two runs played through: a real phone joining with its own name, chore and time (shown as "Joined from a phone" in the lobby); a match started from the TV with the docked phones; taps; VAR from Kai on Mom, Mom admitting; Full time from the host; the result, the season table and "Next match" back to the lobby. Two bugs were found and fixed: the quick-trial checkbox was read in a way some engines do not support, and players who finished nothing were given different points for the same work. This is not a substitute for real browsers; the screenshots and timings on the live site are still to do.

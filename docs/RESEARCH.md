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

## On the live Sprite (2026-12-31, from 16:00 UTC)

| Check | Result |
|---|---|
| Deploy | `dishes-red` runs the app from this repo as its `http` service on port 8080, Node 26 on the Sprite. The public address https://dishes-red-cavkk.sprites.app answers with no sign-in; `/api/health` reports `"commentary":"gateway","voice":"gateway"`. The Sprite shows 8 CPUs and 8 GB as its limits, not the 1 CPU / 2 GB the plan suggested; we found no setting for it in the tools we had. |
| Connectors found inside the Sprite | `adaption` (Custom API) and Deepgram (built-in provider), each with a gateway address under `http://sprite.internal/v1/gateway/`. |
| Bug found | The first deploy picked the upstream base URL from the connector listing instead of the gateway address, so the model answered 401 ("Invalid or revoked API key"). Fixed: the server now uses the `sprite.internal` gateway address and refuses to call an upstream directly. |
| Live commentary through the connector | Booth call from inside the Sprite: 5 lines in 1.0 s, passed every check, nothing rejected. Log: `[ai] line via connector gateway (gemma-4-31b-it)`. |
| Voice through the connector | `/voice/d3.0.0?w=rudy`: HTTP 200, `audio/mpeg`, 19,584 bytes in 2.3 s, starts with an MPEG frame header (0xFF 0xF3), so the gateway passed the audio through whole. Log: `[ai] voice via connector gateway (flux-gina-en, 19584 bytes)`. |
| WebSocket through the Sprites proxy | A Node client connecting to `wss://dishes-red-cavkk.sprites.app/ws` gets the server's own answer, so sockets pass through the proxy. |
| A full league match over the public address | A script on the Sprite played as the TV and three docked phones through `wss://dishes-red-cavkk.sprites.app` (quick trial): taps, VAR from Kai on Mom, Mom admits, everyone finishes. Kick-off to full time took 9.8 s, 17.2 s including the final line. All 5 commentary lines were Live AI from the model through the connector, none recorded; newer moments replaced waiting ones as designed. The voice for the final line: HTTP 200, 31,536 bytes, MPEG header. |
| Sleep and wake | With nothing connected, `dishes-red` went to `suspended` on its own (seen with `list_sprites`). The next request woke it and was answered inside one page load, with the league from before the sleep still there (`/api/league/XYA5R` answered `"phase":"over"`). Homes are on the Sprite's disk in `~/data`. |
| Checkpoint | Checkpoint `v1` of `dishes-red` made after the working deploy. |
| Second Sprite | `dishes-blue` runs the same commit and sees both connectors. After the owner made its address public (2027-01-01), it answers with no sign-in. |
| Home vs home across two Sprites (2027-01-01) | A script played one home on `dishes-red` and one on `dishes-blue`, over their public addresses: the challenge link made on red was accepted on blue; each TV saw the other home's progress live; red got blue's result (95% faster) before finishing; red's result line read "Home vs home: your home 90% faster on average, the other home 95% faster on average. The other home wins." and blue's updated to "Your home wins." when red's result arrived. |
| One Sprite stopped mid-match | Same setup, then `dishes-blue`'s service was stopped mid-match. Red finished its match normally; its result said "Home vs home: waiting for the other home to finish." Blue was started again afterwards. |
| Screenshots with 3D | Headless Chromium on the Sprite renders the arena in software, using all 8 CPUs for minutes per screenshot. It was stopped after about five minutes to protect the $1 credit, with no screenshots made. |
| Cloud browser used for checks | It has no WebGL and its WebSockets never reach the server (closed with 1006 before the request arrives; the server log shows no attempt). So it shows the still-picture fallback and cannot play a league. Real browsers are not affected; screenshots are taken with headless Chromium on the Sprite instead. |

## Making it lighter (2026-12-31, after the owner found it heavy)

| What | Before | After |
|---|---|---|
| Bytes for the first screen of the landing page (HTML, CSS, scripts, three.js, both characters, stage pictures, fonts) | 6.33 MB, sent uncompressed | 2.22 MB: text, scripts and the 3D models are sent brotli-compressed (the sock model goes from 2.9 MB to 0.42 MB) |
| Pictures further down the landing page | 1.38 MB loaded at once | loaded when scrolled to |
| Repeat visits | every page and script downloaded again | answered with "not changed" (ETag) or from the browser cache |
| Switching the docked phone (Mom to Kai) | the phone page was reloaded and reconnected on every switch | each phone page is opened once at kick-off; a switch only shows a page that is already open |
| Typing a name in the lobby | the 3D piles were rebuilt on every key press | rebuilt once the field changes |
| 3D on phones and small laptops (touch screen, 4 cores or fewer, or 4 GB or less) | the same as a desktop | no anti-aliasing, at most 1 pixel per CSS pixel, cheaper shadows (512 px), 30 frames a second, and the resolution steps down further if frames are still slow |
| 3D when the tab is hidden or the arena is scrolled away | paused when scrolled away | also paused when the tab is hidden |

Frame rate and timings on a real phone have not been measured: the build machine has no browser, and the cloud browser has no WebGL.

## Fresh clone (2027-01-01)

`git clone` of the public repo into an empty folder, `npm install` (one package), `npm start` with no keys set: the server starts, `/api/health` reports `"commentary":"none","voice":"none"` (recorded lines and cartoon babble), and `npm test` passes 36 of 36 in that clone. Not tested: the same with the network switched off after `npm install`.

## Not tried yet

- Anything on the live Sprite: the public URL, commentary and voices through the connectors, sleep and wake with the season kept, two Sprites playing each other.
- Screenshots against the reference photos, the five judge-flow timings, and performance numbers.
- Real phones on another device, and the mic in a noisy kitchen.

## Page smoke test without a browser (2026-12-31)

The build container has no browser, so the TV and phone pages were loaded in jsdom against the local server (no WebGL, so the arena fell back to the still picture as designed). Two runs played through: a real phone joining with its own name, chore and time (shown as "Joined from a phone" in the lobby); a match started from the TV with the docked phones; taps; VAR from Kai on Mom, Mom admitting; Full time from the host; the result, the season table and "Next match" back to the lobby. Two bugs were found and fixed: the quick-trial checkbox was read in a way some engines do not support, and players who finished nothing were given different points for the same work. This is not a substitute for real browsers; the screenshots and timings on the live site are still to do.

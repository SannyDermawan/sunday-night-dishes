# Sunday Night Dishes

**Race your family through the chores while two AI commentators, a rubber glove and a sock, lose their minds over it on your TV.**

- Live demo: **https://dishes-red-cavkk.sprites.app** (no sign-in; a laptop alone is enough)
- Video: added here once it is recorded from the live demo.

## The story

Someone in your house has washed more dishes than everyone else, and they know the exact number.

In a 2026 Pew survey of couples who both work full time, 63% of mothers said they do more of the chores. Half of the fathers said it was about equal. Same kitchen, two different matches.

So we put the match on TV. Everyone picks a chore and races their own usual time. When you finish the glasses, you shout. Then a rubber glove named Rudy and a sock named Bam lose their minds about it, live, while fighting over one microphone.

If somebody lies about the frying pan, anyone can press VAR. Last place takes the bins out. Nobody had to be asked twice.

## How to play

1. **Pick.** Open the TV page, then join from any phone with the QR code or link. Name, chore, usual time.
2. **Shout.** "Plates done!" into the phone, or tap the button.
3. **Broadcast.** The TV explodes, your pile shrinks, Rudy and Bam fight over who gets to say it.
4. **VAR.** Anyone can challenge one finish per match. The clock stops until the accused answers "I admit it" or "It is clean".
5. **Result.** Whoever beat their own usual time by the most wins. Last place takes the bins out. Points carry over all season.

Playing alone? You race the ghost of your own last Sunday.

## Run it yourself

```
git clone https://github.com/SannyDermawan/sunday-night-dishes
cd sunday-night-dishes
npm install
npm start
```

Open http://localhost:8080. No account, key, `.env`, Docker or Python needed. Without keys you get **Recorded lines** (a pool of lines written by the model during the build, at least 12 per kind of moment, checked by the same rules as live lines) and cartoon babble instead of voices. Everything is served from this repo: three.js, the fonts and the QR code library are vendored, so it keeps working offline after `npm install`.

Optional, on a laptop: set `ADAPTION_API_KEY` for live commentary and `DEEPGRAM_API_KEY` for real voices.

Phones on the same Wi-Fi can join through your laptop's address (for example `http://192.168.1.20:8080/j/CODE`). Browsers allow the microphone on HTTPS pages and not on plain HTTP, so on a local network the phone uses its buttons; on the live demo the mic works.

`npm test` runs the scoring, room, commentary and home-vs-home tests with Node's built-in test runner.

## How it runs on Fly.io Sprites

```mermaid
flowchart LR
  TV["TV page<br/>(host key)"] -- WebSocket --> S
  P1["Phone<br/>(player key)"] -- WebSocket --> S
  P2["Phone"] -- WebSocket --> S
  subgraph S["Sprite dishes-red: one home"]
    srv["server.js<br/>clock, score, VAR"] --> agent["commentary agent<br/>listen, decide, speak, remember"]
    srv --> disk[("season on disk<br/>one JSON per home")]
  end
  agent -- "no key inside" --> gw["Sprites connector gateway"]
  gw -- "adaption (Custom API)" --> A["Adaption Labs<br/>Gemma 4"]
  gw -- "Deepgram" --> D["Deepgram Flux TTS"]
  S <-- "home vs home:<br/>live progress + results" --> B["Sprite dishes-blue:<br/>another home"]
```

- **One Sprite is one home's arena.** The server keeps the season on the Sprite's disk (one JSON file per home, written to a temp file and renamed). The Sprite sleeps when nobody is connected and wakes on the next request, with the season still there.
- **The landing page opens no WebSocket**, so a visitor watching the demo match does not keep the Sprite awake. The TV and phones close their sockets at full time and after a tab has been hidden for five minutes.
- **No API key lives in the Sprite.** Commentary goes through a Custom API connector named `adaption`, and voices through the Deepgram connector. The server finds the gateway with `sprite-env connectors`, calls it without an `Authorization` header, and the gateway adds the key. The server writes "via connector gateway" to its log for each line and voice it gets that way.
- **Home vs home.** "Challenge another home" in the lobby makes a link. When another home (on another Sprite, here `dishes-blue`) opens it, the two servers swap live progress every two seconds and their final results. If one Sprite goes away mid-match, the other home finishes its own match as normal. Second home for trying it: https://dishes-blue-cavkk.sprites.app/league.html
- What has and has not been checked on the live Sprite yet is listed in [docs/RESEARCH.md](docs/RESEARCH.md).
- To install on a Sprite: `deploy/sprite.sh` (clone, `npm ci`, then a service on port 8080). See [AGENTS.md](AGENTS.md).

## What the AI decides, and what code decides

| Plain code (`lib/rules.js`, `lib/league.js`) | The AI (`lib/booth.js`) |
|---|---|
| The clock, which runs on the server and stops during VAR | What Rudy and Bam say |
| Who finished what, and whether a press counts | Which joke fits the moment |
| Points, winner, last place, the bins | Sorting a shouted sentence it is unsure about, which the phone then confirms with a yes or no |
| The VAR result: the accused answers, nobody else | |
| Usual times (after three matches: the median of your last three) | |

**The AI never decides the winner, the time, the points or a VAR result.** Every line it writes is checked by code before anyone sees it: 3 to 5 short lines, a list of banned and unkind words, and every number must already be in the match log. A line that fails is thrown away and asked for again. If the model is slow (3 s), a second request goes out; after 8 s, or when the model is down or rate limited, the show switches to recorded lines. The label next to the sound button always says which: **Live AI** or **Recorded lines**.

## Every feature, and why it is there

| Feature | Why |
|---|---|
| 3D arena with shrinking piles and colour zones | Someone walking into the room can see who is winning. |
| Two neutral commentators | The comedy comes from Rudy and Bam fighting each other, never from mocking a family member. |
| Live commentary, checked by code | The same joke is boring by week two. Lines name who, what, how fast, and last week's excuse. |
| Instant reactions (cheer, burst, "Glasses done!") | The TV reacts before the model answers, so a slow model never leaves dead air. |
| Real voices that cut each other off | Half of the joke is in the voices. Lines ending in `--` are cut off by the next speaker, and BOTH lines are spoken together. The server makes them sound like a stadium broadcast: faster delivery, a TV-mic sound, a crowd roar made from filtered noise, and Rudy repeating his big words. Try the styles and voices at `/voices.html`. |
| Phone mic | Wet hands do not have to touch a screen. |
| Join by link or QR | Any phone can join the match on the TV. |
| VAR | Keeps everyone honest without a camera. |
| Last week's ghost | Someone who lives alone, or a judge trying it alone, can still play. |
| Season memory | Rudy and Bam bring back real moments from earlier matches, such as who swore the pan was clean. At most three notes per match, 30 in total. "Forget everything" in the lobby wipes them. |
| Home vs home | Challenge the cousins with a link. Each home's score is its players' average percent faster than usual. |
| Throw things at Rudy and Bam | People who are not playing still get to join in. |

## Privacy, limits, and what has not been tested

- **Mic:** off until you turn it on. Your browser turns speech into text, and some browsers send the sound to their maker to do that. Our server receives text and nothing else.
- **Stored:** nicknames, chores, times, points, and at most 30 short notes about real match moments. No email, photos or location. A home with no match for 30 days is deleted.
- **Sent to the AI:** nicknames, match events and short quotes. Names are cut to 10 characters and quotes to 80, shown with `textContent`, and treated as data in the prompt, never as instructions. Model output goes through the same checks whatever it says.
- **Limits:** creating leagues, commentary, voices and listening are limited per IP, per room and per day. Past a limit the show switches to recorded lines instead of an error page. The browser can ask for a voice by nothing but the id of a line the server made, never with free text.
- **Not tested yet:** families in a real kitchen; a noisy kitchen mic. See [docs/RESEARCH.md](docs/RESEARCH.md) for exactly what was tested, on what, and what failed.

## Sources

- Pew Research Center, June 16, 2026, [How working parents divide family responsibilities](https://www.pewresearch.org/social-trends/2026/06/16/how-working-parents-divide-family-responsibilities/). Among married or cohabiting parents in different-sex couples where both work full time, 43% say the mom does more of the household chores, 17% the dad, 40% about equal; 63% of mothers say they do more, and 50% of fathers say it is shared equally. Limit: it covers working parents in the United States.
- YouGov, February 12, 2026, [What do couples argue about?](https://yougov.com/en-us/articles/54096-what-do-couples-argue-about-tone-of-voice-communication-styles-and-money). 21% of Americans in relationships say they sometimes argue about household chores; 37% of unmarried couples who live together, against 21% of married couples. Limit: chores are not the top cause; tone of voice or attitude is (36%).
- IFIP, ICEC 2015, [Gamification and Family Housework Applications](https://dl.ifip.org/hal-01758462v1). A conceptual look at housework apps of the time: most were directive, relied on outside rewards, and addressed family members one by one rather than the family as a group. Limit: a 2015 study, not a picture of every app today; the same paper notes that games can affect families both well and badly.

None of these show that families want a sports broadcast in their kitchen, or that it makes anyone do more chores. That is a guess we want to test.

## License and credits

Code under the [MIT License](LICENSE). Every picture and both characters were made from scratch for this project with the Blender scripts in [`blender/`](blender/).

- [three.js](https://threejs.org) 0.180.0, MIT License (`public/vendor/three/LICENSE`)
- [ws](https://github.com/websockets/ws), MIT License
- [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT License. "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
- [Caprasimo](https://github.com/docrepair-fonts/caprasimo-fonts) and [Figtree](https://github.com/erikdkennedy/figtree), SIL Open Font License 1.1 (`public/fonts/`)
- Commentary by the Gemma 4 model (`gemma-4-31b-it`, Gemma Terms of Use) with a Qwen backup model, served through [Adaption Labs](https://adaptionlabs.ai)
- Voices by [Deepgram](https://deepgram.com) Flux text to speech
- Runs on [Fly.io Sprites](https://sprites.dev). Built for Fly.io Hack-mas 2026.

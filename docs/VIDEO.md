# Video plan (75 seconds, plus a 25 second cut for X)

Rudy and Bam narrate. Every picture is the real product, recorded from the live demo with `tools/video/record.mjs`; nothing is mocked up. Every spoken line has a caption. 16:9, 1280x720 or 1920x1080. Quick-trial matches carry the caption "Quick trial speed".

| Time | Picture | Sound and caption |
|---|---|---|
| 0 to 6 | The loudest moment of the recorded match: glasses done, burst, both commentators shouting | BOTH: "Glasses done!" RUDY: "I said it first..." BAM: "You said it wetter." |
| 6 to 11 | The Pew article, with a camera-shutter sound; 63 and 50 highlighted | BAM: "Same kitchen. Sixty-three percent of moms say they do more. Half of the dads say it is about equal." |
| 11 to 16 | The YouGov article, with a shutter sound | RUDY: "Chores start real arguments! So we gave the argument a button!" |
| 16 to 30 | The lobby, the QR code, a phone joining, "Aprons on" | BAM: "Pick a chore. Race your own usual time. That is how a nine year old beats Dad." |
| 30 to 48 | The real match: phone taps, zones moving, live commentary, unedited | The match's own voices |
| 48 to 57 | VAR, the accused admits, "Again!" | RUDY: "Nobody breathe near the frying pan!" |
| 57 to 66 | Two homes, then the health page showing the connectors as `gateway` and the Sprite asleep | BAM: "Every home is a Fly.io Sprite. It sleeps when we do. No keys inside. I checked." |
| 66 to 75 | Podium, toilet brush trophy, product name, demo address | BOTH: "Last place takes the bins out!" |

Narration lines are served by the app itself as `/voice/n0` to `/voice/n8` (`?w=rudy` or `?w=bam`), through the same Deepgram connector, so no key is needed to build the video either.

The X cut (25 s): 0 to 6, 30 to 48 shortened to 13 s, 66 to 72.

No stock footage and no music. The news screenshots are not part of this repo.

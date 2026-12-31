# Hack-mas submission

Form: https://docs.google.com/forms/d/e/1FAIpQLSfyfa0GMCBakU0rt54H54aFKYaVroS7R0yL96fNtbItREuRxg/viewform
Closes before midnight PST on Friday, January 1, 2027 (Saturday, January 2, 14:59 WIB). Every field is a text box.

| Field | Answer |
|---|---|
| Your name | (yours) |
| Email address | (yours) |
| Fly.io account email, if different | (leave empty unless it differs) |
| What is your agent called? | Sunday Night Dishes |
| What does your agent do? | Sunday Night Dishes turns family chores into a live sports broadcast, called by two unhinged AI commentators: a rubber glove and a sock. Every home is a Fly.io Sprite that hears your phones, sleeps between matches, and remembers every excuse all season. |
| Which Sprites connector(s) did you use? | A Custom API connector named "adaption" (Adaption Labs, for Gemma 4 commentary) and the Deepgram connector (Flux text to speech for both voices). No API key is inside the Sprite: the server calls the connector gateway, which adds the key. |
| Link to your code | https://github.com/SannyDermawan/sunday-night-dishes |
| Link to your demo | (the public sprites.app address, filled in after deploy) |
| Link to your post | (your X post that tags @flydotio) |
| Anything else? | Open the demo on a laptop alone: "Watch a match" plays a recorded match, then "Start your league" and "Aprons on" let you play a quick trial (one minute lasts two seconds) with the phones docked beside the TV. Scan the QR code to join from a real phone. The AI never decides the winner, the time, the points or a VAR result; plain code does, and every line the model writes is checked before it is shown. Home vs home: "Challenge another home" in the lobby links two homes on two Sprites. |

If a part did not work on the live demo by the time you submit, change the description so it stays true (see docs/RESEARCH.md).

# AGENTS.md

Notes for anyone (human or agent) working on this repo.

## Install and run

- Node 22 or newer. One dependency: `ws`.
- `npm install`, then `npm start`. The server listens on `0.0.0.0:8080`.
- Pages: `/` landing with the demo match, `/league.html` the TV, `/phone.html` a phone, `/j/CODE` short join link.
- `npm test` runs every test with `node --test` (scoring, rooms over real WebSockets, commentary checks, home vs home across two servers).

## Environment variables (names only, never commit values)

| Name | What it does | Default |
|---|---|---|
| `PORT`, `HOST` | Where the server listens | `8080`, `0.0.0.0` |
| `DATA_DIR` | Where homes and cached voices are saved | `./data` |
| `PUBLIC_URL` | This server's public address, used in challenge links | taken from the request |
| `ADAPTION_API_KEY` | Laptop only: live commentary without a Sprite connector | unset: recorded lines |
| `DEEPGRAM_API_KEY` | Laptop only: real voices without a Sprite connector | unset: cartoon babble |
| `ADAPTION_GATEWAY_URL`, `DEEPGRAM_GATEWAY_URL` | Force a connector gateway address | found with `sprite-env connectors` |
| `RUDY_VOICE`, `BAM_VOICE` | Default voices (`gina`, `sasha`, `haley`, `alicia`, `tegan` / `cliff`, `rufus`, `russ`, `wade`, `ross`, and more on /voices.html) | `gina`, `cole` |
| `DUEL_PEERS` | Which servers home vs home may call | `https://*.sprites.app,http://localhost:*,http://127.0.0.1:*` |
| `VOICE_PER_IP_HOUR`, `VOICE_NEW_PER_DAY`, `DUEL_PER_IP_MIN` | Limits | 400, 3000, 120 |
| `QUIET` | Hide the `[ai]` log lines | unset |

Keys never go in the repo, a log, the browser or a Sprite. On a Sprite the keys live in Fly.io connectors and the gateway adds them.

## Deploy to a Fly.io Sprite

1. In the Fly.io dashboard, create two connectors with Sprite access limited to names starting with `dishes-`:
   - Custom API `adaption`: base URL `https://api.prod.adaptionlabs.ai/api/v1`, header `Authorization`, prefix `Bearer`.
   - Deepgram (or a Custom API `deepgram`: base URL `https://api.deepgram.com`, header `Authorization`, prefix `Token`).
2. Create the Sprite (`dishes-red`, and `dishes-blue` for home vs home).
3. Inside the Sprite run `deploy/sprite.sh` (clone or update `~/app`, `npm ci`).
4. Register a service on port 8080 that runs `cd ~/app && DATA_DIR=~/data exec node server.js`, and make its URL public.
5. Check `/api/health`: `commentary` and `voice` should say `gateway`.
6. Make a checkpoint.

## Code map

- `server.js`: HTTP routes, WebSocket upgrade, voice proxy and cache, limits.
- `lib/rules.js`: chores, speed, points, usual times. Plain code, no AI.
- `lib/league.js`: rooms, keys, the server clock, VAR, full time, memory, and the commentary agent (listen, decide, speak, remember).
- `lib/booth.js`: the prompt and every check a model line must pass.
- `lib/lines.js`: recorded lines for when the model is missing.
- `lib/ai.js`: finds the connector gateway (or a laptop key) and calls the model and the voices.
- `lib/duel.js`: home vs home between two servers.
- `lib/store.js`: one JSON file per home.
- `public/`: the approved pages. Keep the look as it is.
- `tools/`: the Python script that recorded the demo match lines with the live model (not needed to run the app).
- `blender/`: scripts that build every picture and both characters.

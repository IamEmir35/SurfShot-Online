# SurfShot Online server

## Deploy on Render
- Create a Web Service connected to this GitHub repository.
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- A free instance is fine for initial testing.

After deployment, copy the service URL (for example `https://your-service.onrender.com`).
In `SurfShot.html`, replace `PASTE_RENDER_SERVER_URL_HERE` with that URL, then commit the updated file.

## Current prototype
- A player creates a six-character room code.
- A friend joins using that code.
- The server relays player movement snapshots so each player can see the other surfer.

This is an early multiplayer prototype: player positions are synchronized, while ball physics and match scoring are still simulated locally in each browser. Those need a later server-authoritative upgrade before competitive matches.

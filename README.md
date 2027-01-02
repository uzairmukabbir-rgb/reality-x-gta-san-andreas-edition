# Reality X — GTA San Andreas Edition

An independent original open-world game project set in Lenryas. This repository is separate from the official Reality X project and does not use Rockstar or GTA assets.

## Current game foundation
- Vite + Three.js browser game with original procedural city geometry.
- Third-person movement and mobile touch direction controls.
- Original low-poly vehicle with basic driving.
- Room-based multiplayer for 2–6 players.
- Game accounts are designed to use the existing private Reality X Backend Studio.

## Backend Studio integration
The game account API uses the existing Backend Studio Cloudflare Worker and its D1 database. It stores game identities separately in game_players and game_sessions. It does not create or use a Supabase project.

Endpoints: POST /api/game/register, POST /api/game/login, GET /api/game/me, POST /api/game/logout. Owner-authenticated management endpoints: GET /api/game/players and PATCH /api/game/players/:id.

Passwords use salted PBKDF2-SHA-256 hashes. Browser code receives only the player's session token and public profile. Never expose Cloudflare owner secrets.

## Environment
- Browser: VITE_BACKEND_STUDIO_URL and VITE_GAME_SERVER_URL.
- Game Server 2 host: BACKEND_STUDIO_URL and ALLOWED_ORIGINS.
- The game server validates socket sessions against /api/game/me and no longer needs Supabase credentials.

## Deployment steps
1. Review and merge the game-auth-integration branch in the Backend Studio repository.
2. Apply migrations/0002_game_accounts.sql to the existing Backend Studio D1 database.
3. Deploy the updated Backend Studio Worker.
4. Review and merge the backend-studio-integration branch in this repository.
5. Build the Vite site with VITE_BACKEND_STUDIO_URL set to the existing Worker URL.
6. Deploy Game Server 2 with BACKEND_STUDIO_URL and ALLOWED_ORIGINS, then set VITE_GAME_SERVER_URL to its public URL.

The branches do not automatically deploy Cloudflare or the multiplayer host. Apply the D1 migration before deploying the Worker. Multiplayer remains unavailable until Game Server 2 is deployed and configured.

## Render deployment (free-tier starting configuration)
This repository includes a Render Blueprint in `render.yaml` for the static game site and Game Server 2. Connect this GitHub repository to Render and create a Blueprint from that file. It uses the existing Backend Studio Worker; it does not create another database or backend. The game server is configured with the Backend Studio URL, and the frontend receives the server hostname automatically. The frontend build uses the root path for its Render domain. Render free web services can sleep when idle, so the first visit or multiplayer connection may take time to wake up. Review the plan shown in Render before applying; do not select a paid plan.

## Current limitations
Multiplayer room state is in memory and resets when the game server restarts. Persistent world state, vehicle sync, NPC systems, missions, interiors, moderation UI, and cross-device performance testing still need implementation and verification. This is an early foundation, not a finished large-scale open-world game.

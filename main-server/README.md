# Reality X Main Server

A separate central status website for the Lenryas game network.

## Deploy
- Root directory: `main-server`
- Runtime: Node.js
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/healthz`
- Environment variable: `GAME_SERVER_2_URL` = the public base URL of the deployed Game Server 2 (no trailing slash)
- Optional: `ALLOWED_ORIGINS` = comma-separated allowed browser origins

The dashboard at `/` checks Game Server 2 every 15 seconds. The JSON status endpoint is `/api/status`.

This is a monitoring/control-plane foundation, not a finished privileged owner/admin console. Do not add public endpoints for bans, role changes, or privileged game actions until server-side authorization and the separate Supabase project are configured and tested.

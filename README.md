# Reality X — GTA San Andreas Edition

An independent original open-world game project set in Lenryas. This repository is separate from the official Reality X project and does not use Rockstar or GTA assets.

## Current application foundation
- Vite + Three.js browser application.
- 3D city blocks, roads, buildings, vegetation, lighting and shadows.
- Third-person player movement with keyboard and mobile touch controls.
- Multiplayer room UI (2–6 players) with authenticated Socket.IO connections and basic position synchronization.
- Supabase email/password registration and login flow.
- Player profile and role lookup.
- RLS-protected profile and owner-managed admin-permission schema.

## Setup
1. Create a **new Supabase project** for this game. Do not reuse the official Reality X backend.
2. Run `supabase/schema.sql` in the new project's SQL Editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to that project's URL and publishable/anon key.
4. Set `VITE_GAME_SERVER_URL` to the public Game Server 2 URL after it is deployed.
5. Run `npm install`, then `npm run dev`. Run `npm run build` to verify the production bundle.

Never place a service-role or secret key in browser code or commit secrets. New profiles default to player. Promote the first owner only through a trusted project-owner action after verifying the intended account UUID.

## Server services

This repository has two separate Node.js services:

### Main Game Server 2
Folder: `server/`
- `GET /healthz` reports service status and current in-memory room/player counts.
- Socket.IO connections require a valid Supabase access token.
- Authenticated users can create and join rooms for 2–6 players.
- Basic bounded player-position relay and disconnect cleanup.

Required environment variables:
- `SUPABASE_URL`: URL of the new, separate game Supabase project.
- `SUPABASE_ANON_KEY`: publishable/anon key only.
- `ALLOWED_ORIGINS`: exact public game website origin(s), comma-separated.

The browser app also needs `VITE_GAME_SERVER_URL` set to the Game Server 2 public URL at build time. The room UI supports create/join/leave and basic player-position sync. This is an early multiplayer foundation, not authoritative anti-cheat or persistent world state.

### Main Server dashboard
Folder: `main-server/`
- `/` serves the Main Server status website.
- `GET /healthz` checks the Main Server itself.
- `GET /api/status` checks Game Server 2.
- Dashboard refreshes the service status every 15 seconds.

Required environment variables:
- `GAME_SERVER_2_URL`: public base URL of Game Server 2, without a trailing slash.
- Optional `ALLOWED_ORIGINS`: exact allowed browser origins.

## Deploy both services on Railway

Create **two separate Railway services** from this same GitHub repository. For each service, select the `main` branch and set its Root Directory as shown below. The matching `railway.json` is already included in each folder.

| Setting | Game Server 2 | Main Server |
|---|---|---|
| Root Directory | `/server` | `/main-server` |
| Start command | `npm start` | `npm start` |
| Health check | `/healthz` | `/healthz` |

1. Deploy Game Server 2 first and add its required environment variables.
2. Generate its public domain in Railway.
3. Deploy Main Server and set `GAME_SERVER_2_URL` to Game Server 2's public URL.
4. Generate a public domain for Main Server. Open it to see the dashboard.

Do not put secret keys in GitHub or browser code. Do not deploy the game server until the separate Supabase project is ready. Hosting availability, account requirements and any usage limits are controlled by Railway; check the plan before deployment and do not enter payment details unless an adult account holder has approved them.

## Production status and limitations

This is an application foundation, **not a finished AAA-scale game**. The server rooms are currently in memory and are lost on restart. Owner/admin websites, permission-checked moderation APIs, persistent multiplayer state, vehicles, missions, enterable interiors, advanced NPC systems, original character/vehicle assets, animation, sound, and Android/laptop performance testing remain to be built and verified. Do not treat the services as production-ready until the separate Supabase project is configured and two-device tests pass.

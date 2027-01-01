# Reality X — GTA San Andreas Edition

An independent original open-world game project set in Lenryas. This repository is separate from the official Reality X project and does not use Rockstar or GTA assets.

## Current application foundation
- Vite + Three.js browser application.
- 3D city blocks, roads, buildings, vegetation, lighting and shadows.
- Third-person player movement with keyboard and mobile touch controls.
- Supabase email/password registration and login flow.
- Player profile and role lookup.
- RLS-protected profile and owner-managed admin-permission schema.

## Setup
1. Create a **new Supabase project** for this game. Do not reuse the official Reality X backend.
2. Run `supabase/schema.sql` in the new project's SQL Editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to that project's URL and publishable/anon key.
4. Run `npm install`, then `npm run dev`. Run `npm run build` to verify the production bundle.

Never place a service-role or secret key in browser code or commit secrets. New profiles default to player. Promote the first owner only through a trusted project-owner action after verifying the intended account UUID.

## Production status
This is a real application foundation, but it is **not yet a finished AAA-scale game**. Multiplayer rooms and authoritative state, owner/admin websites, permission-checked moderation APIs, inventory/equipment, vehicles, missions, enterable interiors, advanced NPC systems, original character/vehicle assets, animation, sound, and Android/laptop performance testing remain to be built and verified. Privileged moderation and multiplayer authority require trusted backend services; they must not be implemented as client-only buttons.


## Main Game Server 2
A separate Node.js + Socket.IO service lives in `server/`. It provides:
- `GET /healthz` service status.
- Supabase access-token verification for socket connections.
- Authenticated room creation and joining (2–6 players).
- Basic bounded player-position relay and disconnect cleanup.

Deploy it as a separate Render web service with root directory `server`, build command `npm install`, and start command `npm start`. Configure `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable/anon key only), and `ALLOWED_ORIGINS` (the exact deployed game website origin). Do not deploy it as production-ready until the separate Supabase project exists and two-device tests pass. Room state is currently in memory and will be lost on restart; persistent room/session state and authoritative gameplay validation remain future work.

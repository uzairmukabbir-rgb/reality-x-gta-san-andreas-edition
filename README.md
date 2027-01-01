# Reality X: GTA San Andreas Edition — Lenryas

A separate, original open-world game project. It is not affiliated with Rockstar Games and does not use GTA assets.

## Current build

The first browser-playable 3D city foundation is in `index.html`:
- Procedurally generated city blocks, roads, buildings, trees, lighting and fog
- Third-person player movement, camera look and jump
- Ambient pedestrian characters
- Register/login screen in preview-only browser session mode
- Desktop keyboard and mobile touch movement controls

## Important status

This is an early playable foundation, **not a finished realistic game**. The current registration is only a local preview and is not secure online authentication. Multiplayer, persistent accounts, owner/admin dashboards, role permissions, inventory, vehicles, missions, combat systems, and production-quality art assets are not implemented yet.

## Next engineering milestones

1. Connect a separate Supabase project; add secure profiles, roles, RLS and server-verified owner/admin permissions.
2. Build player inventory, weapon cycling, owner moderation tools and permission editor.
3. Add multiplayer rooms and authoritative server-side state.
4. Add vehicle physics, missions, interiors, NPC behavior and mobile performance tuning.
5. Replace procedural placeholder geometry with original optimized art assets and animation.

Never put a Supabase service-role key in browser code.

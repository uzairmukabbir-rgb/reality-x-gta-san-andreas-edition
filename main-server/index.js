import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.ALLOWED_ORIGINS?.split(',').map(v => v.trim()).filter(Boolean) ?? false }));
app.use(express.json({ limit: '8kb' }));

const port = Number(process.env.PORT || 10000);
const gameServer2Url = String(process.env.GAME_SERVER_2_URL || '').replace(/\/$/, '');

app.get('/healthz', (_req, res) => res.json({
  service: 'Reality X Main Server',
  status: 'online',
  gameServer2Configured: Boolean(gameServer2Url),
  timestamp: new Date().toISOString()
}));

app.get('/api/status', async (_req, res) => {
  if (!gameServer2Url) {
    return res.status(503).json({
      mainServer: { status: 'online' },
      gameServer2: { status: 'not_configured' },
      message: 'Set GAME_SERVER_2_URL to the deployed Game Server 2 URL.'
    });
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(gameServer2Url + '/healthz', {
      signal: controller.signal,
      headers: { accept: 'application/json' }
    });
    clearTimeout(timeout);
    const body = await response.json().catch(() => ({}));
    return res.status(response.ok ? 200 : 502).json({
      mainServer: { status: 'online' },
      gameServer2: {
        status: response.ok ? 'online' : 'unhealthy',
        httpStatus: response.status,
        service: body.service ?? 'Reality X Game Server 2',
        activeRooms: Number.isFinite(body.activeRooms) ? body.activeRooms : null,
        connectedPlayers: Number.isFinite(body.connectedPlayers) ? body.connectedPlayers : null
      },
      checkedAt: new Date().toISOString()
    });
  } catch {
    return res.status(502).json({
      mainServer: { status: 'online' },
      gameServer2: { status: 'offline_or_unreachable' },
      checkedAt: new Date().toISOString()
    });
  }
});

app.get('/', (_req, res) => res.type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reality X · Main Server</title>
<style>
:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#080d17;color:#eef4ff}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(circle at 80% 0,#172a42 0,transparent 38%),#080d17}
main{max-width:900px;margin:auto;padding:48px 22px}header{display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap}
small,.muted{color:#9aacc4;letter-spacing:.12em}h1{font-size:clamp(30px,6vw,54px);margin:10px 0}h1 span{color:#56d6ff}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;margin-top:36px}
.card{background:#111c2c;border:1px solid #263b55;border-radius:18px;padding:22px;min-height:155px}
.status{font-size:24px;font-weight:750;margin:18px 0 8px}.online{color:#65e6a4}.offline{color:#ff9b9b}
button{border:0;border-radius:10px;padding:12px 17px;background:#56d6ff;color:#07111d;font-weight:800;cursor:pointer}
pre{white-space:pre-wrap;word-break:break-word;color:#b9cce3;font-size:12px}
</style></head><body><main>
<header><div><small>LENRYAS NETWORK CONTROL</small><h1>REALITY <span>X</span></h1><p class="muted">MAIN SERVER · SERVICE MONITOR</p></div><button id="refresh">REFRESH STATUS</button></header>
<section class="grid"><article class="card"><small>MAIN SERVER</small><div class="status online" id="main">ONLINE</div><p class="muted">Central status endpoint</p></article>
<article class="card"><small>MAIN GAME SERVER 2</small><div class="status" id="game">CHECKING…</div><p class="muted" id="details">Checking connection</p></article></section>
<p class="muted">This dashboard monitors service availability only. It does not expose secrets or grant game-admin permissions.</p><pre id="raw"></pre>
</main><script>
const game=document.querySelector('#game'),details=document.querySelector('#details'),raw=document.querySelector('#raw');
async function refresh(){game.textContent='CHECKING…';game.className='status';try{const r=await fetch('/api/status',{cache:'no-store'});const d=await r.json();const online=d.gameServer2?.status==='online';game.textContent=online?'ONLINE':(d.gameServer2?.status||'UNAVAILABLE').replaceAll('_',' ').toUpperCase();game.className='status '+(online?'online':'offline');details.textContent=online?('Rooms: '+(d.gameServer2.activeRooms??'—')+' · Players: '+(d.gameServer2.connectedPlayers??'—')):'Configure or check the Game Server 2 deployment.';raw.textContent=JSON.stringify(d,null,2)}catch{game.textContent='UNREACHABLE';game.className='status offline';details.textContent='Could not reach the status API.'}}
document.querySelector('#refresh').addEventListener('click',refresh);refresh();setInterval(refresh,15000);
</script></body></html>`));

app.listen(port, '0.0.0.0', () => console.log(`Reality X Main Server listening on ${port}`));

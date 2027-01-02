import * as THREE from 'three';
import { io } from 'socket.io-client';
import './style.css';

const app = document.querySelector('#app');
const rawGameServer = (import.meta.env.VITE_GAME_SERVER_URL || '').trim();
const env = { backend: (import.meta.env.VITE_BACKEND_STUDIO_URL || '').replace(/\/$/, ''), gameServer: rawGameServer ? (/^https?:\/\//i.test(rawGameServer) ? rawGameServer : `https://${rawGameServer}`) : '' };
const backendReady = Boolean(env.backend);
let gameToken = localStorage.getItem('rx_sanandreas_token') || '';
let authMode = 'register';

function showAuth(message = '') {
  app.innerHTML = `<main class="auth-screen"><section class="auth-card">
    <p class="kicker">AN ORIGINAL OPEN-WORLD GAME</p><h1>REALITY <span>X</span></h1>
    <p class="sub">GTA San Andreas Edition · The city of Lenryas</p>
    <nav><button id="register-tab" class="${authMode === 'register' ? 'selected' : ''}">Register</button><button id="login-tab" class="${authMode === 'login' ? 'selected' : ''}">Login</button></nav>
    <form id="auth-form">${authMode === 'register' ? '<label>Username<input name="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" title="Use 3–24 letters, numbers, or underscores." autocomplete="username" required></label>' : ''}
      <label>${authMode === 'register' ? 'Email' : 'Email or username'}<input name="email" type="${authMode === 'register' ? 'email' : 'text'}" autocomplete="username" required></label>
      <label>Password<input name="password" type="password" minlength="10" autocomplete="${authMode === 'register' ? 'new-password' : 'current-password'}" required></label>
      <button class="primary" type="submit">${authMode === 'register' ? 'CREATE ACCOUNT' : 'LOGIN'}</button><button id="guest-play" class="guest-play" type="button">PLAY DEMO AS GUEST</button><p id="feedback" role="status">${escapeHtml(message)}</p>
    </form><small>Accounts are managed by your private Reality X Backend Studio.</small>
  </section></main>`;
  document.querySelector('#register-tab').onclick = () => { authMode = 'register'; showAuth(); };
  document.querySelector('#login-tab').onclick = () => { authMode = 'login'; showAuth(); };
  document.querySelector('#auth-form').onsubmit = handleAuth;
  document.querySelector('#guest-play').onclick = () => launchWorld({user_id:'guest-'+Math.random().toString(36).slice(2,8),username:'Guest Explorer',role:'guest'}, '');
}
async function handleAuth(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget), feedback = document.querySelector('#feedback');
  if (!backendReady) { feedback.textContent = 'Backend Studio URL is not configured.'; return; }
  feedback.textContent = 'Connecting to Backend Studio…';
  try {
    const registering = authMode === 'register';
    const payload = registering ? { username: String(form.get('username')).trim(), email: String(form.get('email')).trim().toLowerCase(), password: String(form.get('password')) } : { identity: String(form.get('email')).trim(), password: String(form.get('password')) };
    const response = await fetch(env.backend + (registering ? '/api/game/register' : '/api/game/login'), { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    const result = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(result.error || 'Account request failed.');
    gameToken = result.token; localStorage.setItem('rx_sanandreas_token', gameToken); launchWorld(result.player, gameToken);
  } catch (error) { feedback.textContent = error.message || 'Could not complete account action.'; }
}
async function openGame() {
  const response = await fetch(env.backend + '/api/game/me', { headers:{Authorization:'Bearer '+gameToken} });
  const result = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(result.error || 'Please log in again.');
  launchWorld(result.player, gameToken);
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function launchWorld(profile, accessToken) {
  app.innerHTML = `<main class="world"><div id="scene"></div><header><div><small>REALITY X · LENRYAS</small><h2>LENRYAS CITY</h2></div><div class="account"><span>${escapeHtml(profile.username)} · ${escapeHtml(profile.role)}</span><button id="logout">LOG OUT</button></div></header><aside class="info"><b>Welcome to Lenryas</b><p>Explore the city using WASD or the mobile direction pad. Explore the city and create a private room to explore together.</p><small id="world-status">City loaded</small></aside><section class="multiplayer"><b> MULTIPLAYER </b><div class="room-actions"><select id="room-size" aria-label="Room size"><option value="2">2 players</option><option value="3">3 players</option><option value="4">4 players</option><option value="5">5 players</option><option value="6">6 players</option></select><button id="create-room">CREATE</button></div><div class="room-actions"><input id="room-code" maxlength="6" placeholder="ROOM CODE" aria-label="Room code"><button id="join-room">JOIN</button></div><button id="leave-room" class="leave-room" disabled>LEAVE ROOM</button><small id="multiplayer-status">Connect a game server to enable rooms.</small></section><div class="pad"><span></span><button data-key="w">▲</button><span></span><button data-key="a">◀</button><button data-key="s">▼</button><button data-key="d">▶</button></div><button id="vehicle-toggle" class="vehicle-toggle" type="button">ENTER VEHICLE</button><div class="world-footer">WASD · E TO ENTER/EXIT · LENRYAS</div></main>`;
  document.querySelector('#logout').onclick = async () => { if(gameToken) fetch(env.backend+'/api/game/logout',{method:'POST',headers:{Authorization:'Bearer '+gameToken}}).catch(()=>{}); gameToken=''; localStorage.removeItem('rx_sanandreas_token'); authMode = 'login'; showAuth(); };
  createCity(document.querySelector('#scene'), accessToken, profile);
}
function createCity(host, accessToken, profile) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9eafba); scene.fog = new THREE.Fog(0x9eafba, 95, 310);
  const camera = new THREE.PerspectiveCamera(62, host.clientWidth / host.clientHeight, .1, 600);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(host.clientWidth, host.clientHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xd8e9f4, 0x475447, 2));
  const sun = new THREE.DirectionalLight(0xffe1bd, 2.2); sun.position.set(-40, 75, 35); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
  const material = color => new THREE.MeshStandardMaterial({ color, roughness: .88 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420,420), material(0x536b59)); ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
  const road = material(0x283139), stripe = material(0xd5c9a5);
  for (let i=-4;i<=4;i++) {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(12,420),road); a.rotation.x=-Math.PI/2; a.position.set(i*42,.04,0); scene.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(420,12),road); b.rotation.x=-Math.PI/2; b.position.set(0,.04,i*42); scene.add(b);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(.15,420),stripe); c.rotation.x=-Math.PI/2; c.position.set(i*42,.08,0); scene.add(c);
  }
  const palettes = [0x8b969a,0xb2a89b,0x647984,0xaaa99d,0x737e78,0x8c7770];
  for (let x=-4;x<=4;x++) for (let z=-4;z<=4;z++) {
    if ((x+z)%3===0) continue;
    const w=14+Math.abs(x*7+z*3)%9, d=14+Math.abs(z*5+x)%9, h=12+Math.abs(x*13+z*17)%37, px=x*42+20, pz=z*42+20;
    const building = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(palettes[Math.abs(x*9+z*5)%palettes.length]));
    building.position.set(px,h/2,pz); building.castShadow=true; building.receiveShadow=true; scene.add(building);
    const glass= new THREE.MeshStandardMaterial({color:0x355565,roughness:.32,metalness:.2});
    for(let y=3;y<h-2;y+=3.5) for(let xx=-w/2+2;xx<w/2-1;xx+=3.2) {
      const windowMesh=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.15,.08),glass); windowMesh.position.set(px+xx,y,pz+d/2+.05); scene.add(windowMesh);
    }
  }
  for(let i=0;i<85;i++) {
    const x=((i*47)%360)-180,z=((i*83)%360)-180;
    if(Math.abs(x%42)<9||Math.abs(z%42)<9) continue;
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.26,2.4,7),material(0x59432e)); trunk.position.set(x,1.2,z); scene.add(trunk);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1.55,9,7),material(0x376544)); crown.position.set(x,3,z); crown.castShadow=true; scene.add(crown);
  }
  const player=new THREE.Group(), body=new THREE.Mesh(new THREE.CapsuleGeometry(.45,1,5,9),material(0x253f55)), head=new THREE.Mesh(new THREE.SphereGeometry(.31,12,10),material(0xb98b6d));
  body.position.y=1.3; head.position.y=2.13; body.castShadow=true; player.add(body,head); scene.add(player);
  // Original drivable city car: simple low-poly geometry, built from Three.js primitives.
  const car=new THREE.Group();
  const carPaint=new THREE.MeshStandardMaterial({color:0x1b8790,metalness:.35,roughness:.38});
  const glassPaint=new THREE.MeshStandardMaterial({color:0x9bbbc2,metalness:.2,roughness:.22});
  const tirePaint=new THREE.MeshStandardMaterial({color:0x171b20,roughness:1});
  const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.05,.62,4.1),carPaint);chassis.position.y=.72;chassis.castShadow=true;car.add(chassis);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.82,2.05),glassPaint);cabin.position.set(0,1.38,-.18);cabin.castShadow=true;car.add(cabin);
  const wheels=[];
  for(const wx of [-1.02,1.02])for(const wz of [-1.28,1.28]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.25,12),tirePaint);wheel.rotation.z=Math.PI/2;wheel.position.set(wx,.45,wz);wheel.castShadow=true;car.add(wheel);wheels.push(wheel);}
  car.position.set(4,0,5);scene.add(car);
  let driving=false,carSpeed=0;
  const vehicleButton=document.querySelector('#vehicle-toggle');
  function toggleVehicle(){
    if(!driving&&player.position.distanceTo(car.position)<8){driving=true;player.visible=false;vehicleButton.textContent='EXIT VEHICLE';}
    else if(driving){driving=false;player.visible=true;player.position.copy(car.position).add(new THREE.Vector3(2.2,0,0));carSpeed=0;vehicleButton.textContent='ENTER VEHICLE';}
  }
  vehicleButton.onclick=toggleVehicle;
  const keys=new Set(); window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys.add(k);if(k==='e'&&!e.repeat)toggleVehicle();}); window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('[data-key]').forEach(button=>{const key=button.dataset.key;button.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(key);button.setPointerCapture(e.pointerId);});const release=()=>keys.delete(key);button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);});
  let yaw=0; const clock=new THREE.Clock();
  const status=document.querySelector('#multiplayer-status'), roomSize=document.querySelector('#room-size');
  const createButton=document.querySelector('#create-room'), joinButton=document.querySelector('#join-room'), leaveButton=document.querySelector('#leave-room');
  const remotePlayers=new Map(); let inRoom=false, syncElapsed=0;
  const socket=env.gameServer ? io(env.gameServer,{auth:{accessToken},transports:['websocket','polling'],reconnection:true}) : null;
  function setRoomStatus(message){if(status)status.textContent=message;}
  function drawRemote(id,x,y,z){
    let avatar=remotePlayers.get(id);
    if(!avatar){avatar=new THREE.Group();const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.4,.9,4,8),material(0x65c9bb));torso.position.y=1.25;const face=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),material(0xc99b7a));face.position.y=2.05;avatar.add(torso,face);scene.add(avatar);remotePlayers.set(id,avatar);}
    avatar.position.set(x,y,z);
  }
  function applyRoom(room){
    inRoom=true;leaveButton.disabled=false;
    setRoomStatus('Room '+room.code+' · '+room.players.length+'/'+room.capacity+' players');
    for(const p of room.players){if(p.id!==(profile.id || profile.user_id) && p.id!==undefined)drawRemote(p.id,p.x,p.y,p.z);}
  }
  if(socket){
    socket.on('connect',()=>setRoomStatus('Game Server 2 connected. Create or join a room.'));
    socket.on('connect_error',e=>setRoomStatus(e.message||'Could not connect to Game Server 2.'));
    socket.on('room:state',applyRoom);
    socket.on('player:moved',p=>drawRemote(p.id,p.x,p.y,p.z));
    socket.on('player:left',p=>{const avatar=remotePlayers.get(p.id);if(avatar){scene.remove(avatar);remotePlayers.delete(p.id);}});
    createButton.onclick=()=>socket.emit('room:create',{name:profileName(),capacity:Number(roomSize.value)},reply=>{
      if(!reply?.ok){setRoomStatus(reply?.error||'Room could not be created.');return;}player.position.set(0,0,0);applyRoom(reply.room);
    });
    joinButton.onclick=()=>socket.emit('room:join',{name:profileName(),code:document.querySelector('#room-code').value.trim()},reply=>{
      if(!reply?.ok){setRoomStatus(reply?.error||'Could not join room.');return;}player.position.set(0,0,0);applyRoom(reply.room);
    });
    leaveButton.onclick=()=>{socket.emit('room:leave');inRoom=false;leaveButton.disabled=true;for(const avatar of remotePlayers.values())scene.remove(avatar);remotePlayers.clear();setRoomStatus('You left the room.');};
    socket.on('disconnect',()=>{inRoom=false;leaveButton.disabled=true;setRoomStatus('Disconnected from Game Server 2. Reconnecting…');});
  } else {
    setRoomStatus(accessToken ? 'Set VITE_GAME_SERVER_URL to your deployed Game Server 2 URL.' : 'Guest demo: log in or create an account to use multiplayer rooms.');
    createButton.disabled=true;joinButton.disabled=true;
  }
  function profileName(){return document.querySelector('.account span')?.textContent.split(' · ')[0]||'Player';}
  function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04);const x=(keys.has('d')?1:0)-(keys.has('a')?1:0),z=(keys.has('s')?1:0)-(keys.has('w')?1:0);
    if(driving){
      if(keys.has('w'))carSpeed=Math.min(23,carSpeed+dt*10);else if(keys.has('s'))carSpeed=Math.max(-8,carSpeed-dt*13);else carSpeed*=Math.pow(.12,dt);
      if(Math.abs(carSpeed)>.25)car.rotation.y-=x*dt*1.65*Math.sign(carSpeed);
      car.position.x+=Math.sin(car.rotation.y)*carSpeed*dt;car.position.z+=Math.cos(car.rotation.y)*carSpeed*dt;
      for(const wheel of wheels)wheel.rotation.x+=carSpeed*dt*1.8;
      player.position.copy(car.position);
    }else if(x||z){const direction=new THREE.Vector3(x,0,z).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(direction,dt*7);player.rotation.y=Math.atan2(direction.x,direction.z);}
    const focus=driving?car.position:player.position;
    syncElapsed+=dt;if(socket?.connected&&inRoom&&syncElapsed>.12){syncElapsed=0;socket.emit('player:move',{x:focus.x,y:focus.y,z:focus.z});}
    const followDistance=driving?13:10,followHeight=driving?9:8;
    camera.position.lerp(new THREE.Vector3(focus.x+Math.sin(driving?car.rotation.y:yaw)*followDistance,followHeight,focus.z+Math.cos(driving?car.rotation.y:yaw)*followDistance),.09);
    camera.lookAt(focus.x,focus.y+(driving?1.1:1.2),focus.z);renderer.render(scene,camera);
  }
  frame(); window.addEventListener('resize',()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);});
}
async function boot(){
  if(!backendReady){showAuth('Backend Studio URL is not configured.');return;}
  if(gameToken){try{await openGame();}catch{gameToken='';localStorage.removeItem('rx_sanandreas_token');authMode='login';showAuth('Please log in again.');}}
  else showAuth();
}
boot();

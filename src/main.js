import * as THREE from 'three';
import { createClient } from '@supabase/supabase-js';
import './style.css';

const app = document.querySelector('#app');
const env = { url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY };
const supabaseReady = Boolean(env.url && env.key && !env.url.includes('YOUR-PROJECT') && !env.key.includes('YOUR-PUBLISHABLE'));
const supabase = supabaseReady ? createClient(env.url, env.key) : null;
let authMode = 'register';

function showAuth(message = '') {
  app.innerHTML = `<main class="auth-screen"><section class="auth-card">
    <p class="kicker">AN ORIGINAL OPEN-WORLD GAME</p><h1>REALITY <span>X</span></h1>
    <p class="sub">GTA San Andreas Edition · The city of Lenryas</p>
    <nav><button id="register-tab" class="${authMode === 'register' ? 'selected' : ''}">Register</button><button id="login-tab" class="${authMode === 'login' ? 'selected' : ''}">Login</button></nav>
    <form id="auth-form">${authMode === 'register' ? '<label>Username<input name="username" minlength="2" maxlength="24" autocomplete="username" required></label>' : ''}
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Password<input name="password" type="password" minlength="10" autocomplete="${authMode === 'register' ? 'new-password' : 'current-password'}" required></label>
      <button class="primary" type="submit">${authMode === 'register' ? 'CREATE ACCOUNT' : 'LOGIN'}</button><p id="feedback" role="status">${escapeHtml(message)}</p>
    </form><small>Secure accounts require the separate project configuration. Never enter a service-role key here.</small>
  </section></main>`;
  document.querySelector('#register-tab').onclick = () => { authMode = 'register'; showAuth(); };
  document.querySelector('#login-tab').onclick = () => { authMode = 'login'; showAuth(); };
  document.querySelector('#auth-form').onsubmit = handleAuth;
}
async function handleAuth(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget), email = String(form.get('email')).trim().toLowerCase(), password = String(form.get('password'));
  const feedback = document.querySelector('#feedback');
  if (!supabase) { feedback.textContent = 'Setup required: add the new Supabase project URL and publishable/anon key as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'; return; }
  feedback.textContent = 'Connecting…';
  try {
    if (authMode === 'register') {
      const username = String(form.get('username')).trim();
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.session) { authMode = 'login'; showAuth('Account created. If email confirmation is enabled, confirm your email and then log in.'); return; }
      const { error: profileError } = await supabase.from('profiles').insert({ user_id: data.user.id, username });
      if (profileError) throw profileError;
      await openGame(data.user);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await openGame(data.user);
    }
  } catch (error) { feedback.textContent = error.message || 'Could not complete account action.'; }
}
async function openGame(user) {
  const { data, error } = await supabase.from('profiles').select('username,role').eq('user_id', user.id).single();
  if (error) throw new Error('Player profile is unavailable. Check the database schema.');
  launchWorld(data);
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function launchWorld(profile) {
  app.innerHTML = `<main class="world"><div id="scene"></div><header><div><small>REALITY X · LENRYAS</small><h2>LENRYAS CITY</h2></div><div class="account"><span>${escapeHtml(profile.username)} · ${escapeHtml(profile.role)}</span><button id="logout">LOG OUT</button></div></header><aside class="info"><b>Welcome to Lenryas</b><p>Explore the city using WASD or the mobile direction pad. This is the first connected game build; multiplayer and the full mission systems are not enabled yet.</p><small id="world-status">City loaded</small></aside><div class="pad"><span></span><button data-key="w">▲</button><span></span><button data-key="a">◀</button><button data-key="s">▼</button><button data-key="d">▶</button></div><div class="world-footer">WASD · TOUCH CONTROLS · LENRYAS</div></main>`;
  document.querySelector('#logout').onclick = async () => { await supabase.auth.signOut(); authMode = 'login'; showAuth(); };
  createCity(document.querySelector('#scene'));
}
function createCity(host) {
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
  const keys=new Set(); window.addEventListener('keydown',e=>keys.add(e.key.toLowerCase())); window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('[data-key]').forEach(button=>{const key=button.dataset.key;button.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(key);button.setPointerCapture(e.pointerId);});const release=()=>keys.delete(key);button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);});
  let yaw=0; const clock=new THREE.Clock();
  function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.04),speed=7;const x=(keys.has('d')?1:0)-(keys.has('a')?1:0),z=(keys.has('s')?1:0)-(keys.has('w')?1:0);if(x||z){const direction=new THREE.Vector3(x,0,z).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(direction,dt*speed);player.rotation.y=Math.atan2(direction.x,direction.z);}camera.position.lerp(new THREE.Vector3(player.position.x+Math.sin(yaw)*10,8,player.position.z+Math.cos(yaw)*10),.09);camera.lookAt(player.position.x,player.position.y+1.2,player.position.z);renderer.render(scene,camera);}
  frame(); window.addEventListener('resize',()=>{camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);});
}
async function boot(){
  if(!supabase){showAuth();return;}
  const {data}=await supabase.auth.getSession();
  if(data.session){try{await openGame(data.session.user);}catch{authMode='login';showAuth('Please log in again after checking the player profile.');}}
  else showAuth();
}
boot();

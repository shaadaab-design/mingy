import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { initV2 } from "./systems/v2.js";
import { createControls } from "./systems/controls.js";
import { MOOD, TREE, setupSky, setupLights, makeCity, makeStreet, makeBigTree, glow, glowTexture } from "./systems/holiday.js";

let v2, bigTree;
const $ = (id) => document.getElementById(id);
const canvas = $("game-canvas");
const titleScreen = $("title-screen"), hud = $("hud"), pauseScreen = $("pause-screen"), secretScreen = $("secret-screen");
const loading = $("loading");

let scene, camera, renderer, clock;
let player, controls, cameraMode = "third";
let running = false, paused = false, secretOpen = false;
let score = 0, hits = 0, ammo = 0, maxAmmo = 5;
let snowballs = [], targets = [], pickups = [], particles = [];
let ballGeo, ballMat;
let charge = 0, chargeStart = 0, toastTimer = 0;
const world = {radius:46};
const raycaster = new THREE.Raycaster();
const clockVec = new THREE.Vector3();
const loader = new GLTFLoader();
const musicTracks = [
  {title:"Season of Love",artist:"Gamma Skies · Victor Lundberg",src:"./assets/audio/season-of-love.mp3"},
  {title:"Oh Dandelion",artist:"Gamma Skies · Victor Lundberg",src:"./assets/audio/oh-dandelion.mp3"}
];
let currentMusicTrack = 0;

function mat(color, roughness=0.9, metalness=0) {
  return new THREE.MeshStandardMaterial({color,roughness,metalness});
}
function box(w,h,d,material,x,y,z,group=scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh); return mesh;
}
function cylinder(rt,rb,h,material,x,y,z,segments=10,group=scene) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh); return mesh;
}
function sphere(r,material,x,y,z,segments=14,group=scene) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r,segments,Math.max(8,segments-2)),material);
  mesh.position.set(x,y,z); mesh.castShadow=true; group.add(mesh); return mesh;
}
function makeTree(x,z,s=1) {
  const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); scene.add(g);
  cylinder(.12,.18,1.1,mat(0x604b3d),0,.55,0,8,g);
  for(let i=0;i<3;i++){
    const h=1.5-i*.12, r=.92-i*.19;
    const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,9),mat(i===0?0x234b48:0x2d6258));
    c.position.y=1.05+i*.72;c.castShadow=true;c.receiveShadow=true;g.add(c);
    const snow=new THREE.Mesh(new THREE.ConeGeometry(r*.55,h*.48,9),mat(0xd6c9cc));
    snow.position.set(0,1.05+i*.72+h*.29,0);snow.castShadow=true;g.add(snow);
  }
  glow(g,0xffb45e,.5,.45,1.15,.55,.9);glow(g,0xffb45e,.5,-.38,1.85,.4,.9);glow(g,0xffb45e,.5,.1,2.55,.3,.9);
  return g;
}
function makeHouse(x,z,rotation=0,scale=1) {
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation;g.scale.setScalar(scale);scene.add(g);
  const wall=mat(0x8b6655), roof=mat(0x344957), trim=mat(0xe9e1d1), dark=mat(0x28384a);
  box(5,3.1,4,wall,0,1.55,0,g);
  const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(3.65,2.1,4),roof);
  roofMesh.rotation.y=Math.PI/4;roofMesh.position.set(0,4.05,0);roofMesh.scale.set(1,1,.86);roofMesh.castShadow=true;g.add(roofMesh);
  box(1.15,1.65,.12,dark,0,.95,2.06,g);
  glow(g,0xffa94d,2.2,-1.55,1.8,2.3,.45);glow(g,0xffa94d,2.2,1.55,1.8,2.3,.45);
  box(.68,.8,.14,new THREE.MeshBasicMaterial({color:0xffc978}),-1.55,1.8,2.07,g);
  box(.68,.8,.14,new THREE.MeshBasicMaterial({color:0xffc978}),1.55,1.8,2.07,g);
  box(.82,.12,.16,trim,-1.55,1.8,2.16,g);box(.12,.82,.16,trim,-1.55,1.8,2.16,g);
  box(.82,.12,.16,trim,1.55,1.8,2.16,g);box(.12,.82,.16,trim,1.55,1.8,2.16,g);
  box(5.2,.16,4.2,mat(0xf4f6f4),0,3.02,0,g);
  return g;
}
function makeSnowman(x,z,scale=1) {
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);
  const snow=mat(0xf5f8f8), coal=mat(0x24313c), carrot=mat(0xd98548), scarf=mat(0x9b3e48);
  sphere(.65,snow,0,.68,0,16,g);sphere(.48,snow,0,1.55,0,16,g);
  sphere(.055,coal,-.16,1.68,.42,10,g);sphere(.055,coal,.16,1.68,.42,10,g);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.09,.42,8),carrot);nose.rotation.x=Math.PI/2;nose.position.set(0,1.52,.51);g.add(nose);
  for(let i=0;i<3;i++)sphere(.055,coal,0,1.08+i*.2,.61,8,g);
  cylinder(.43,.43,.13,scarf,0,1.23,0,12,g);
  cylinder(.36,.36,.12,coal,0,2.04,0,12,g);cylinder(.24,.24,.62,coal,0,2.36,0,12,g);
  return g;
}
// Snowmen are what you throw at. Runners flee when you look at them.
function makeTarget(x,z,runs) {
  const g=makeSnowman(x,z,.95);
  g.userData={hit:false,runs,home:{x,z},fear:0,step:0};
  targets.push(g);return g;
}
// Houses a fleeing snowman has to go around: [x, z, radius].
const SOLID=[[-13,-14,4],[15,-16,4],[-17,12,4],[17,13,4],[-26,-2,4],[26,0,4],[0,31,4.5],[TREE.x,TREE.z,TREE.radius+.6]];
function updateSnowmen(dt) {
  const yaw=controls.look.yaw;
  for(const t of targets){
    const u=t.userData;if(u.hit)continue;
    const dx=t.position.x-player.position.x,dz=t.position.z-player.position.z,d=Math.hypot(dx,dz)||1;
    t.rotation.y=Math.atan2(-dx,-dz); // always watching you
    if(!u.runs)continue;
    const looking=d<15&&(Math.sin(yaw)*dx+Math.cos(yaw)*dz)/d>.95;
    if(looking){
      if(u.fear<=0){u.wait=.45;if(!u.seen){u.seen=true;showToast("HEY, THAT SNOWMAN IS RUNNING AWAY!");}}
      u.fear=1.2;
    }
    if(u.fear<=0){t.position.y=0;t.rotation.z=0;continue;}
    u.fear-=dt;u.step+=dt*14;
    t.position.y=Math.abs(Math.sin(u.step))*.22;t.rotation.z=Math.sin(u.step)*.12;
    if(u.wait>0){u.wait-=dt;continue;} // a startled hop first, so there is time to throw
    // Run away, zig-zagging, and curve off houses and the edge of the village.
    const zig=Math.sin(u.step*.25)*.6;
    let x=dx/d+dz/d*zig,z=dz/d-dx/d*zig;
    for(const [sx,sz,r] of SOLID){
      const ax=t.position.x-sx,az=t.position.z-sz,a=Math.hypot(ax,az)||1;
      if(a<r+2){const push=(r+2-a)*1.5;x+=ax/a*push;z+=az/a*push;}
    }
    if(Math.abs(t.position.x)>30)x-=Math.sign(t.position.x)*1.8;
    if(Math.abs(t.position.z)>30)z-=Math.sign(t.position.z)*1.8;
    const len=Math.hypot(x,z)||1;
    t.position.x=THREE.MathUtils.clamp(t.position.x+x/len*3.8*dt,-35,35);
    t.position.z=THREE.MathUtils.clamp(t.position.z+z/len*3.8*dt,-35,35);
  }
}
function makePickup(x,z) {
  const g=new THREE.Group();g.position.set(x,.32,z);scene.add(g);
  const snow=mat(0xf8ffff);
  for(const [sx,sy,sz] of [[-.26,0,.12],[.26,0,.12],[0,0,-.24],[0,.34,0]])sphere(.27,snow,sx,sy,sz,12,g);
  glow(g,0x9fe8ff,2.4,0,.25,0,.55);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.05,6,28),mat(0x8bc7d4));ring.rotation.x=Math.PI/2;ring.position.y=-.15;g.add(ring);
  pickups.push(g);return g;
}
function createWorld() {
  scene=new THREE.Scene();setupSky(scene);setupLights(scene);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),mat(0xb9aaa8));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const path=new THREE.Mesh(new THREE.PlaneGeometry(8,66),mat(0x8d7a78));path.rotation.x=-Math.PI/2;path.position.set(0,.012,3);path.receiveShadow=true;scene.add(path);
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(10,48),mat(0x9a8582));plaza.rotation.x=-Math.PI/2;plaza.position.set(TREE.x,.018,TREE.z);plaza.receiveShadow=true;scene.add(plaza);
  makeCity(scene);makeStreet(scene);
  // Trees frame the paths and fill the distant village.
  const treeSpots=[[-9,-6],[9,-8],[-20,-17],[-22,8],[-8,17],[7,19],[21,18],[22,-8],[-29,-10],[29,10],[-30,20],[30,-22],[-2,26],[4,-27]];
  treeSpots.forEach((p,i)=>makeTree(p[0],p[1],.8+(i%4)*.13));
  for(let i=0;i<22;i++){const a=Math.random()*Math.PI*2,r=29+Math.random()*9;makeTree(Math.cos(a)*r,Math.sin(a)*r,.8+Math.random()*.45);}
  // The big Christmas tree.
  bigTree=makeBigTree(scene);
  // Snowmen: five stand still, three run when you look at them.
  for(const [x,z] of [[-5,-4],[5,-5],[-8,5],[8,7],[-19,-4]])makeTarget(x,z,false);
  for(const [x,z] of [[13,0],[-13,2],[3,18]])makeTarget(x,z,true);
  // Snowball collection piles.
  makePickup(-2,2);makePickup(3,-2);makePickup(-11,8);makePickup(11,10);makePickup(0,15);
  makePickup(-15,-6);makePickup(14,-6);makePickup(8,-12);makePickup(-6,20);
  // Secret cabin: initially closed, opens when enough points are earned.
  const secret=makeHouse(0,31,Math.PI,1.1);secret.userData.secret=true;
  const door=box(1.35,2,.18,mat(0x6d4145),0,1,33.22);door.name="secretDoor";secret.userData.door=door;
  scene.userData.secretHouse=secret;
  // Snow particle field.
  const count=950, positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*90;positions[i*3+1]=Math.random()*24;positions[i*3+2]=(Math.random()-.5)*90;}
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(positions,3));
  const points=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffe9d2,map:glowTexture(),size:.24,transparent:true,opacity:.75,depthWrite:false}));scene.add(points);particles.push(points);
}
function setupPlayer() {
  player=new THREE.Group();player.position.set(0,0,8);player.rotation.y=Math.PI;scene.add(player);
  const body=new THREE.Group();body.name="body";player.add(body);
  const coat=mat(0x7c424b), scarf=mat(0xe5c88e), skin=mat(0xe7b991), dark=mat(0x293746);
  sphere(.38,coat,0,1.05,0,14,body).scale.set(.9,1.25,.62);
  sphere(.25,skin,0,1.75,0,14,body);
  cylinder(.27,.27,.12,dark,0,1.99,0,12,body);
  cylinder(.19,.19,.38,dark,0,2.22,0,12,body);
  cylinder(.4,.4,.12,scarf,0,1.48,0,12,body);
  for(let side of [-1,1]){const arm=cylinder(.1,.12,.72,coat,side*.42,1.12,0,10,body);arm.rotation.z=side*.55;}
  player.userData.body=body;
}
function setupRenderer() {
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=MOOD.exposure;
  camera=new THREE.PerspectiveCamera(70,window.innerWidth/window.innerHeight,.1,420);
}
function showToast(message) {
  const t=$("toast");t.textContent=message;t.classList.add("show");toastTimer=2.1;
}
function updateHUD() {
  $("score").textContent=String(score).padStart(4,"0");
  $("ammo").textContent=String(ammo).padStart(2,"0");
  $("hits").textContent=hits;
  $("camera-button").textContent=cameraMode==="third"?"THIRD PERSON":"FIRST PERSON";
  
  
  $("throw-button").disabled=ammo<=0;
  $("mobile-throw").disabled=ammo<=0;
  $("objective-text").textContent=score>=80?"A secret has appeared beyond the village...":ammo?`Hit the snowmen (${hits}/${targets.length})`:"Find a snow pile and walk into a snow pile to grab snowballs";
}
function switchCamera(mode) {
  cameraMode=mode;
  if(player?.userData?.body) player.userData.body.visible = mode !== "first";
  controls?.snap();
  $("crosshair").style.opacity=mode==="first"?"1":".4";
  updateHUD();
  showToast(mode==="first"?"FIRST-PERSON VIEW":"THIRD-PERSON VIEW");
}
// Fills her hands from a snow pile within reach. Returns false if there is none.
function grabSnow(reach) {
  if(ammo>=maxAmmo)return false;
  const pile=pickups.find(p=>Math.hypot(p.position.x-player.position.x,p.position.z-player.position.z)<reach);
  if(!pile)return false;
  ammo=maxAmmo;scene.remove(pile);pickups=pickups.filter(p=>p!==pile);
  setTimeout(()=>{scene.add(pile);pickups.push(pile);},4000);
  updateHUD();showToast("SNOWBALLS FULL!");return true;
}
function collectSnowballs() {
  if(!isPlaying())return;
  if(grabSnow(3.5))return;
  if(v2.interact())return;
  if(score>=80&&player.position.distanceTo(new THREE.Vector3(0,0,31))<7){openSecret();return;}
  showToast(ammo>=maxAmmo?"YOUR POCKETS ARE FULL!":"NO SNOW PILE NEARBY");
}
function throwSnowball() {
  if(!isPlaying())return;
  if(ammo<=0){chargeStart=0;showToast("NO SNOWBALLS! WALK INTO A SNOW PILE");return;}
  ammo--;updateHUD();v2.threw();controls.faceThrow();
  const {yaw:playerYaw,pitch}=controls.look;
  const dir=new THREE.Vector3(Math.sin(playerYaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(playerYaw)*Math.cos(pitch)).normalize();
  const start=new THREE.Vector3(player.position.x,1.6,player.position.z).addScaledVector(dir,.8);
  ballGeo??=new THREE.SphereGeometry(.19,12,10);ballMat??=mat(0xf8ffff,.55);
  const mesh=new THREE.Mesh(ballGeo,ballMat);mesh.position.copy(start);scene.add(mesh);
  snowballs.push({mesh,velocity:dir.multiplyScalar(17+charge*7).add(new THREE.Vector3(0,2.5+charge*1.2,0)),life:3.2});
  charge=0;chargeStart=0;
}
function hitTarget(target) {
  if(target.userData.hit)return;
  target.userData.hit=true;hits++;
  const points=target.userData.runs?25:15;
  score+=points;updateHUD();
  target.rotation.z=.55;target.position.y=-.3;v2.targets(hits);
  showToast(target.userData.runs?"GOT THE RUNNER! +25":"SNOWMAN DOWN! +15");
  if(score>=80&&!scene.userData.secretOpened){scene.userData.secretOpened=true;showToast("A SECRET DOOR HAS OPENED...");}
}
function updateSnowballs(dt) {
  for(let i=snowballs.length-1;i>=0;i--){
    const b=snowballs[i];b.velocity.y-=9.8*dt;b.mesh.position.addScaledVector(b.velocity,dt);b.life-=dt;
    let collided=v2.hit(b.mesh.position);
    for(const t of targets){if(collided||t.userData.hit)continue;const p=b.mesh.position;if(Math.hypot(p.x-t.position.x,p.z-t.position.z)<.8&&p.y<2.6){hitTarget(t);collided=true;break;}}
    if(b.mesh.position.y<.15||b.life<=0||collided){scene.remove(b.mesh);snowballs.splice(i,1);}
  }
}
function updateWorld(dt,time) {
  updateSnowmen(dt);
  pickups.forEach(p=>{p.rotation.y+=dt*.9;p.position.y=.32+Math.sin(time*2+p.position.x)*.09;});
  for(const p of particles){const pos=p.geometry.attributes.position;for(let i=0;i<pos.count;i++){let y=pos.getY(i)-dt*(1.4+(i%5)*.18);if(y<0)y=24;pos.setY(i,y);pos.setX(i,pos.getX(i)+Math.sin(time+i)*dt*.12);}pos.needsUpdate=true;}
  bigTree.update(time);
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").classList.remove("show");}
  if(score>=80&&scene.userData.secretHouse&&!scene.userData.secretDoorOpen){
    scene.userData.secretDoorOpen=true;
    const door=scene.userData.secretHouse.userData.door;
    if(door)door.rotation.y=-Math.PI/2;
  }
}
function animate() {
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04),time=clock.elapsedTime;
  if(running&&!paused&&!secretOpen){controls.move(dt);grabSnow(2.2);updateSnowballs(dt);updateWorld(dt,time);v2.update(dt,time);controls.updateCamera(dt);}
  else if(controls)controls.updateCamera(dt);
  if(renderer&&scene&&camera)renderer.render(scene,camera);
}
function startGame() {
  // Browsers require a user gesture before background audio can start.
  startBackgroundMusic();
  titleScreen.classList.add("hidden");pauseScreen.classList.add("hidden");secretScreen.classList.add("hidden");
  hud.classList.remove("hidden");running=true;paused=false;secretOpen=false;
  score=0;hits=0;ammo=0;maxAmmo=5;player.position.set(0,0,8);controls.reset();
  snowballs.forEach(b=>scene.remove(b.mesh));snowballs=[];charge=0;chargeStart=0;
  targets.forEach(t=>{const u=t.userData;u.hit=u.seen=false;u.fear=0;t.rotation.z=0;t.position.set(u.home.x,0,u.home.z);});
  scene.userData.secretOpened=scene.userData.secretDoorOpen=false;scene.userData.secretHouse.userData.door.rotation.y=0;
  v2.reset();$("pause-screen").querySelector(".modal-card").dataset.ready="";$("start-button").before($("music"));
  updateHUD();showToast(v2.welcome);
}
function togglePause(force) {
  if(!running||secretOpen)return;
  paused=force??!paused;if(paused){controls.release();chargeStart=0;$("resume-button").before($("music"));}
  pauseScreen.classList.toggle("hidden",!paused);
}
function openSecret() {
  if(score<80){showToast("THE SECRET NEEDS 80 POINTS");return;}
  v2.cabin();secretOpen=true;secretScreen.classList.remove("hidden");
}
function setMusicTrack(index) {
  currentMusicTrack = (index + musicTracks.length) % musicTracks.length;
  const track = musicTracks[currentMusicTrack];
  const audio = $("background-music");
  $("music-track-name").textContent = track.title;
  audio.src = track.src;
  audio.load();
  $("music-status").textContent = `${track.artist} · local audio file`;
  $("music-toggle").textContent = "▶";
  $("music-toggle").setAttribute("aria-label", "Play music");
}
async function startBackgroundMusic() {
  const audio = $("background-music");
  if (!audio.src) setMusicTrack(currentMusicTrack);
  try {
    await audio.play();
    $("music-toggle").textContent = "Ⅱ";
    $("music-toggle").setAttribute("aria-label", "Pause music");
    $("music-status").textContent = `${musicTracks[currentMusicTrack].artist} · now playing`;
  } catch (err) {
    $("music-status").textContent = "Add MP3s to assets/audio/ — see README";
    console.info("Background music is not available yet:", err.message);
  }
}
function setupMusic() {
  const audio = $("background-music");
  audio.volume = Number($("music-volume").value);
  setMusicTrack(0);
  $("music-toggle").addEventListener("click", async () => {
    if (audio.paused) await startBackgroundMusic();
    else { audio.pause(); $("music-toggle").textContent = "▶"; $("music-toggle").setAttribute("aria-label", "Play music"); $("music-status").textContent = `${musicTracks[currentMusicTrack].artist} · paused`; }
  });
  $("music-track").addEventListener("click", async () => {
    const shouldPlay = !audio.paused;
    setMusicTrack(currentMusicTrack + 1);
    if (shouldPlay) await startBackgroundMusic();
  });
  $("music-volume").addEventListener("input", e => { audio.volume = Number(e.target.value); });
  audio.addEventListener("ended", () => { setMusicTrack(currentMusicTrack + 1); startBackgroundMusic(); });
  audio.addEventListener("error", () => {
    $("music-status").textContent = "Missing: add MP3s to assets/audio/ (see README)";
    $("music-toggle").textContent = "▶";
  });
}
const isPlaying = () => running && !paused && !secretOpen;
function setupInput() {
  setupMusic();
  controls = createControls({canvas,joystick:$("joystick"),player,camera,isPlaying,getMode:()=>cameraMode});
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==="Escape"&&!e.repeat)togglePause();
    if(!isPlaying())return;
    if(e.code==="Space"){e.preventDefault();if(!e.repeat)chargeStart=performance.now();}
    if(e.code==="KeyE"&&!e.repeat)collectSnowballs();
    if(e.code==="KeyC"&&!e.repeat)switchCamera(cameraMode==="third"?"first":"third");
  });
  // Hold Space to throw harder; it is as strong as it gets after one second.
  window.addEventListener("keyup",e=>{
    if(e.code!=="Space"||!chargeStart)return;
    charge=Math.min(1,(performance.now()-chargeStart)/1000);throwSnowball();
  });
  window.addEventListener("blur",()=>{chargeStart=0;});
  // A clicked button must not keep focus, or Space would press it again.
  document.querySelectorAll("#hud button").forEach(b=>b.addEventListener("click",()=>b.blur()));
  $("start-button").addEventListener("click",startGame);
  document.querySelectorAll(".mode-choice").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".mode-choice").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");switchCamera(b.dataset.mode);}));
  $("camera-button").addEventListener("click",()=>switchCamera(cameraMode==="third"?"first":"third"));
  $("pickup-button").addEventListener("click",collectSnowballs);$("mobile-pickup").addEventListener("click",collectSnowballs);
  $("throw-button").addEventListener("pointerdown",()=>{charge=.65;});$("throw-button").addEventListener("pointerup",throwSnowball);
  $("mobile-throw").addEventListener("pointerdown",()=>{charge=.55;});$("mobile-throw").addEventListener("pointerup",throwSnowball);
  $("pause-button").addEventListener("click",()=>togglePause(true));$("resume-button").addEventListener("click",()=>togglePause(false));
  $("menu-button").addEventListener("click",()=>{running=false;paused=false;hud.classList.add("hidden");pauseScreen.classList.add("hidden");titleScreen.classList.remove("hidden");$("start-button").before($("music"));});
  $("close-secret").addEventListener("click",()=>{secretOpen=false;secretScreen.classList.add("hidden");});
  // Walk up to the little cabin beyond the village and press E / Pick Up to open it.
  canvas.addEventListener("dblclick",()=>{if(score>=80 && player.position.distanceTo(new THREE.Vector3(0,0,31))<7)openSecret();});
  window.addEventListener("resize",()=>{if(!renderer)return;camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();renderer.setSize(window.innerWidth,window.innerHeight);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));});
}
async function tryLoadOptionalModels() {
  // Drop licensed .glb/.gltf files into assets/models and list their relative paths here.
  // Procedural village props remain as a reliable fallback if no external files are present.
  const optional = [];
  for(const path of optional){
    try{const gltf=await loader.loadAsync(path);scene.add(gltf.scene);}catch(err){console.warn("Optional model skipped:",path,err);}
  }
}
async function init() {
  try{
    setupRenderer();createWorld();setupPlayer();v2=initV2({THREE,scene,player,toast:showToast,busy:()=>!isPlaying(),block:b=>{secretOpen=b;controls?.release();chargeStart=0;},addAmmo:n=>{ammo=Math.min(maxAmmo,ammo+n);updateHUD();}});setupInput();window.game={v2,player,collect:collectSnowballs};clock=new THREE.Clock();
    await tryLoadOptionalModels();
    $("loading").classList.add("done");setTimeout(()=>$("loading").remove(),700);
    animate();
  }catch(err){
    console.error(err);$("loading").classList.add("done");$("error-message").classList.remove("hidden");
    $("error-message").textContent="The game could not start. Please use a modern browser and run it through a local web server (not by double-clicking index.html). "+err.message;
  }
}
init();

import * as C from "../config/personalisation.js";
import { TREE, treeRadiusAt, glow, bulbs } from "./holiday.js";

const $ = (id) => document.getElementById(id);
const PRESENTS = [[-9,-9],[10,-11],[-22,-12],[22,-16],[-27,8],[27,8],[-12,22],[13,21],[2,-27],[-33,-25]];
const ORNAMENTS = [[-3,-10],[11,-3],[-13,2],[14,6],[-6,13],[9,25],[-24,-24],[31,-8]];
const COLORS = [0xc8434f,0x3f8f6b,0x3b6fb0,0xd9a441,0x8a5bb0,0xe27d52,0x4aa7a7,0xd46a92,0x7a9a3a,0xe8e2d0];
const BOSS = [24,-28];
const AWARDS = {
  angel:["Snow Angel","Hit all 8 snowmen"], gift:["Gift Hunter","Find all 10 presents"],
  star:["Christmas Star","Finish the big tree"], friend:["Penguin’s Best Friend","Pet the penguin 3 times (F or E)"],
  memory:["Memory Keeper","Open the secret cabin"], slayer:["Snowman Slayer","Beat the snowman boss"],
  complete:["Christmas Complete","Earn the other six"],
};

export function initV2(g) {
  const { THREE, scene, player } = g;
  const mats = new Map();
  const mat = (c) => mats.get(c) || mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: .4, emissive: c, emissiveIntensity: .16 })).get(c);
  const ball = new THREE.SphereGeometry(1, 12, 10), cube = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(1, 1, 10);
  const part = (parent, geo, c, x, y, z, sx, sy = sx, sz = sx) => {
    const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
  };
  const group = (x, z) => { const o = new THREE.Group(); o.position.set(x, 0, z); scene.add(o); return o; };
  const near = (x, z) => Math.hypot(player.position.x - x, player.position.z - z);
  let s; const got = new Set();

  const presents = PRESENTS.map(([x, z], i) => {
    const o = group(x, z), size = .5 + (i % 3) * .1, ribbon = COLORS[(i + 3) % 10];
    part(o, cube, COLORS[i], 0, size / 2, 0, size);
    part(o, cube, ribbon, 0, size / 2, 0, size * 1.05, size * 1.02, .1);
    if (i % 2) part(o, cube, ribbon, 0, size / 2, 0, .1, size * 1.02, size * 1.05);
    part(o, i % 3 ? ball : cone, ribbon, 0, size + .1, 0, .13);
    return o;
  });
  const ornaments = ORNAMENTS.map(([x, z], i) => { const o = group(x, z); part(o, ball, COLORS[i], 0, .8, 0, .24); part(o, cube, 0xd9a441, 0, 1.08, 0, .1); return o; });

  // Her ornaments hang on the side of the tree facing the square; finishing adds colour and the star.
  const deco = group(TREE.x, TREE.z), lights = group(TREE.x, TREE.z);
  const hang = (i) => {
    const y = [2.6, 4.4, 3.4, 5.6, 2.9, 6.8, 4.9, 7.9][i], a = Math.PI / 2 + [-.15, .4, -.75, -.3, .8, .15, -.6, 0][i];
    const r = treeRadiusAt(y) + .55; return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  COLORS.slice(0, 4).forEach((color, c) => {
    const spots = [];
    for (let i = c; i < 120; i += 4) {
      const y = 2 + (i / 120) * (TREE.height - 3), a = i * 2.4, r = treeRadiusAt(y) + .35;
      spots.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    bulbs(lights, spots, color, 1);
  });
  const top = TREE.height + 1.3, star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .5 : 1.2;
    star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: .25, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffdf7a }));
  starMesh.position.set(0, top, -.12); lights.add(starMesh);
  glow(lights, 0xffc24d, 7, 0, top, .3, .85);
  const pen = group(1.5, 7);
  part(pen, ball, 0x243447, 0, .45, 0, .32, .45, .3); part(pen, ball, 0xf5f8f8, 0, .4, .15, .23, .33, .18);
  part(pen, ball, 0x243447, 0, .98, 0, .24); part(pen, cone, 0xe89b3c, 0, .95, .28, .08, .18).rotation.x = Math.PI / 2;
  for (const d of [-1, 1]) { part(pen, ball, 0xf5f8f8, d * .09, 1.04, .2, .045); part(pen, ball, 0xe89b3c, d * .15, .05, .1, .13, .06, .18); part(pen, ball, 0x243447, d * .33, .5, 0, .07, .25, .13); }

  const boss = group(...BOSS);
  const snow = 0xf5f8f8;
  part(boss, ball, snow, 0, 1.4, 0, 1.5); part(boss, ball, snow, 0, 3.4, 0, 1); part(boss, cube, 0x9b3e48, 0, 2.6, 0, 1.8, .3, 1.8);
  part(boss, cube, 0x24313c, 0, 4.6, 0, 1.1, .9, 1.1); part(boss, cone, 0xd98548, 0, 3.3, 1.2, .2, .8).rotation.x = Math.PI / 2;
  for (const d of [-1, 1]) part(boss, ball, 0x24313c, d * .35, 3.7, .9, .14);
  let shots = [];

  // Petting: its own button (or F), so nothing else can steal the press.
  const PET_REACH = 3.5;
  const petButton = document.createElement("button");
  petButton.className = "small-button hidden"; petButton.id = "pet-button"; petButton.textContent = "♥ PET PENGUIN (F)";
  $("hud").append(petButton);
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -1);
  heartShape.bezierCurveTo(-1.6, 0, -1, 1.3, 0, .5);
  heartShape.bezierCurveTo(1, 1.3, 1.6, 0, 0, -1);
  const heartGeo = new THREE.ShapeGeometry(heartShape);
  const heartMat = new THREE.MeshBasicMaterial({ color: 0xff6f91, side: THREE.DoubleSide });
  const hearts = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(heartGeo, heartMat); m.scale.setScalar(.13); m.visible = false; scene.add(m); return m; });
  let love = 0;
  const canPet = () => near(pen.position.x, pen.position.z) < PET_REACH;
  function pet() {
    if (g.busy() || !canPet() || love > 1) return false;
    love = 1.6; s.happy = 1.6; g.toast(`THE PENGUIN LOVES YOU, ${C.HER_NAME.toUpperCase()} ♥`);
    if (++s.pets === 3) award("friend");
    status(); return true;
  }
  petButton.onclick = () => { pet(); petButton.blur(); };
  window.addEventListener("keydown", (e) => { if (e.code === "KeyF" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) pet(); });

  // All panels share one overlay; the main loop is frozen while it is open.
  const box = document.createElement("section"); box.className = "screen hidden"; $("game-root").append(box);
  function panel(title, lines, button = "Back to the snow", then) {
    g.block(true); box.classList.remove("hidden");
    const card = document.createElement("div"); card.className = "modal-card v2-card";
    const add = (tag, text) => { const e = document.createElement(tag); e.textContent = text; card.append(e); return e; };
    add("h2", title); lines.forEach((l) => add("p", l));
    const b = add("button", button); b.className = "primary-button";
    b.onclick = () => { box.classList.add("hidden"); g.block(false); then?.(); };
    box.replaceChildren(card);
  }
  function award(id) {
    if (got.has(id)) return;
    got.add(id); s.happy = 2; g.toast(`🏆 ${AWARDS[id][0].toUpperCase()}`);
    if (got.size === 6 && !got.has("complete")) award("complete");
  }
  const status = () => {
    $("v2-status").textContent = `🎁 ${s.found}/10 · 🔔 ${s.hung}/8 hung (${s.carried} held) · 🏆 ${got.size}/7` +
      (s.fight ? ` · ⛄ ${"█".repeat(s.boss)}${"░".repeat(15 - s.boss)} · ${"♥".repeat(s.hp)}` : "");
  };
  function endFight() { s.fight = false; s.boss = 15; s.hp = 5; shots.forEach((b) => scene.remove(b.m)); shots = []; boss.scale.setScalar(1); }
  function reset() {
    s = { found: 0, carried: 0, hung: 0, boss: 15, hp: 5, fight: false, beaten: false, pets: 0, thrown: 0, happy: 0, cool: 2, turn: 0, flash: 0, regen: 0, safe: 0 };
    got.clear(); love = 0; hearts.forEach((h) => (h.visible = false)); endFight(); boss.visible = true; lights.visible = false; deco.clear();
    presents.forEach((o) => (o.visible = true)); ornaments.forEach((o) => (o.visible = true));
    box.classList.add("hidden"); status();
  }
  function fire(angle) {
    const m = part(scene, ball, 0x9fd0e0, BOSS[0], 1.3, BOSS[1], .35);
    shots.push({ m, x: Math.sin(angle) * 9, z: Math.cos(angle) * 9, life: 3.5 });
  }
  function update(dt, time) {
    const p = player.position;
    presents.forEach((o, i) => {
      if (!o.visible) return; o.rotation.y += dt * .5;
      if (near(...PRESENTS[i]) < 1.3) { o.visible = false; s.found++; s.happy = 1.5; if (s.found === 10) award("gift"); panel(`Present ${s.found} of 10`, [C.PRESENT_MESSAGES[i] ?? ""]); }
    });
    ornaments.forEach((o, i) => {
      if (o.visible && near(...ORNAMENTS[i]) < 1.3) { o.visible = false; s.carried++; s.happy = 1; g.toast("ORNAMENT! HANG IT ON THE BIG TREE (E)"); }
    });
    // Penguin trails the player and never collides.
    const dx = p.x - pen.position.x, dz = p.z - pen.position.z, d = Math.hypot(dx, dz);
    const walking = d > 1.8;
    if (walking) { const step = Math.min(d - 1.8, (d > 6 ? 9 : 5.5) * dt); pen.position.x += (dx / d) * step; pen.position.z += (dz / d) * step; }
    s.happy = Math.max(0, s.happy - dt);
    pen.rotation.y = Math.atan2(dx, dz); pen.rotation.z = walking ? Math.sin(time * 12) * .12 : Math.sin(time * 2) * .03;
    pen.position.y = s.happy ? Math.abs(Math.sin(time * 10)) * .4 : 0;
    if (s.fight) {
      const range = near(...BOSS);
      s.cool -= dt; s.flash -= dt; s.safe -= dt; s.regen += dt;
      if (s.regen > 1.2) { s.regen = 0; g.addAmmo(1); }
      boss.rotation.y = Math.atan2(p.x - BOSS[0], p.z - BOSS[1]);
      boss.scale.setScalar(s.flash > 0 ? .9 : s.cool < .7 ? 1.12 : 1); // swelling warns of an attack
      if (s.cool <= 0) {
        const aim = boss.rotation.y, kind = s.turn++ % 3;
        if (kind === 0) fire(aim); else if (kind === 1) [-.35, 0, .35].forEach((o) => fire(aim + o));
        else for (let i = 0; i < 10; i++) fire(aim + i * Math.PI / 5 + .31);
        s.cool = s.boss < 6 ? 1.6 : 2.3;
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const b = shots[i]; b.m.position.x += b.x * dt; b.m.position.z += b.z * dt; b.life -= dt;
        const hit = near(b.m.position.x, b.m.position.z) < .7;
        if (hit && s.safe <= 0) { s.hp--; s.safe = 1; g.toast("OOF! YOU WERE HIT"); }
        if (hit || b.life <= 0) { scene.remove(b.m); shots.splice(i, 1); }
      }
      if (s.hp <= 0) { endFight(); panel("Snowed under!", ["The snowman wins this round."], "Recover, then press E to retry", () => p.set(14, 0, -20)); }
      else if (range > 24) { endFight(); g.toast("YOU LEFT THE FIGHT"); }
    }
    love = Math.max(0, love - dt);
    hearts.forEach((h, i) => {
      h.visible = love > 0; if (!h.visible) return;
      const rise = (1.6 - love) * .8 + (i % 3) * .2, a = i * 1.05 + time;
      h.position.set(pen.position.x + Math.cos(a) * .5, 1.3 + rise, pen.position.z + Math.sin(a) * .5);
      h.rotation.y = player.rotation.y;
    });
    petButton.classList.toggle("hidden", !canPet());
    status();
  }
  function hit(pos) {
    if (!s.fight || Math.hypot(pos.x - BOSS[0], pos.z - BOSS[1]) > 1.7 || pos.y > 5) return false;
    s.boss--; s.flash = .2; g.toast(`BOSS HIT! ${s.boss} LEFT`);
    if (s.boss <= 0) { endFight(); s.beaten = true; boss.visible = false; award("slayer"); panel("🎉 Snowman defeated!", [`Merry Christmas, ${C.HER_NAME}!`]); }
    return true;
  }
  function interact() {
    if (near(TREE.x, TREE.z) < 9 && s.carried) {
      while (s.carried) { const [x, y, z] = hang(s.hung); part(deco, ball, COLORS[s.hung], x, y, z, .5); part(deco, cube, 0xd9a441, x, y + .55, z, .2); glow(deco, COLORS[s.hung], 2.2, x, y, z, .5); s.carried--; s.hung++; }
      s.happy = 2;
      if (s.hung === 8) { lights.visible = true; award("star"); panel("✨ The tree is lit!", [`Merry Christmas, ${C.HER_NAME}!`]); } else g.toast(`TREE ${s.hung}/8`);
    } else if (!s.fight && !s.beaten && near(...BOSS) < 12) { s.fight = true; s.cool = 2; g.addAmmo(5); g.toast("BOSS FIGHT! KEEP MOVING"); }
    else if (canPet() && near(0, 31) >= 7) return pet();
    else return false;
    status(); return true;
  }
  $("awards-button").onclick = () => panel("Achievements", Object.entries(AWARDS).map(([k, [n, how]]) => `${got.has(k) ? "🏆" : "🔒"} ${n}: ${how}`));

  // Personalised cabin and signs
  $("secret-message").textContent = C.LETTER;
  document.querySelector(".letter-signoff").textContent = C.SIGNOFF;
  for (const [title, list] of [["Favourite memories", C.MEMORY_ITEMS], ["Special moments", C.SPECIAL_MOMENTS], ["Inside jokes", C.INSIDE_JOKES], ["Future plans", C.FUTURE_PLANS], ["Personal messages", C.PERSONAL_MESSAGES]]) {
    if (!list.length) continue;
    const d = document.createElement("details"), h = document.createElement("summary"); h.textContent = title; d.append(h);
    list.forEach((t) => { const e = document.createElement("p"); e.textContent = t; d.append(e); });
    $("close-secret").before(d);
  }
  $("village-sign").textContent = `${C.VILLAGE_SIGN} · ${C.VILLAGE_MESSAGES[0] ?? ""}`;
  reset();
  return {
    update, hit, interact, reset, welcome: C.WELCOME_MESSAGE,
    threw() { if (++s.thrown % 5 === 0) s.happy = 1; else s.happy = Math.max(s.happy, .3); },
    targets(n) { if (n === 8) award("angel"); }, cabin() { award("memory"); },
    debug: () => ({ ...s, awards: [...got], penguin: pen.position, treeLit: lights.visible }),
  };
}

// Late-night New York Christmas: sky, lighting, buildings, street decorations and the big tree.
// Want it brighter or darker? Change the numbers in MOOD.
import * as THREE from "three";

export const MOOD = {
  exposure: 1.12,      // overall brightness
  ambient: 1.25,       // soft fill light
  streetGlow: 1.35,    // the warm orange key light
  lampPower: 34,       // street lamps
  treePower: 90,       // light thrown by the big tree
};

export const TREE = { x: 0, z: -20, height: 17, radius: 5.6 };
// Width of the big tree's branches at a given height.
export const treeRadiusAt = (y) => Math.max(0.15, TREE.radius * (1 - (y - 1.6) / (TREE.height - 1.6)));

// Fixed seed, so the city looks the same every time she opens it.
let seed = 1225;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (list) => list[Math.floor(rand() * list.length)];

function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let dotTexture;
export function glowTexture() {
  return dotTexture ??= canvasTexture(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
}

export function glow(parent, color, size, x, y, z, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.position.set(x, y, z); s.scale.set(size, size, 1); parent.add(s); return s;
}

function lightPool(scene, x, z, size, opacity) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xff9a3c, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); scene.add(m);
}

export function bulbs(parent, positions, color, size, opacity = 1) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTexture(), color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  parent.add(p); return p;
}

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function addBox(parent, material, w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

export function setupSky(scene) {
  scene.background = new THREE.Color(0x14142b);
  scene.fog = new THREE.FogExp2(0x3b2433, 0.0095);
  const sky = canvasTexture(4, 512, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, "#0b0e24"); s.addColorStop(0.28, "#1e1b3d"); s.addColorStop(0.42, "#5a3150");
    s.addColorStop(0.5, "#c46a3e"); s.addColorStop(0.6, "#3b2433"); s.addColorStop(1, "#3b2433");
    g.fillStyle = s; g.fillRect(0, 0, 4, 512);
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false })));
  const stars = [];
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2, e = 0.35 + rand() * 1.1;
    stars.push(Math.cos(a) * Math.cos(e) * 170, Math.sin(e) * 170, Math.sin(a) * Math.cos(e) * 170);
  }
  bulbs(scene, stars, 0xfff1d8, 1.6, 0.8).material.fog = false;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(4.5, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffe8c2, fog: false }));
  moon.position.set(-60, 85, -130); scene.add(moon);
  glow(scene, 0xffd9a0, 30, -60, 85, -129, 0.45).material.fog = false;
}

export function setupLights(scene) {
  scene.add(new THREE.HemisphereLight(0x8a7fb8, 0x8a4a2a, MOOD.ambient));
  const key = new THREE.DirectionalLight(0xffa75a, MOOD.streetGlow);
  key.position.set(-14, 20, 12); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
}

// ---------- buildings ----------
const BRICKS = ["#6e3428", "#7d4a32", "#58303a", "#8a5a3c", "#4d3a3f", "#70402c"];

function facade(brick) {
  const windows = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    if (row === 3 && col === 1) continue; // front door
    windows.push({ x: 26 + col * 82, y: 34 + row * 90, lit: rand() < 0.68, tone: pick(["#ffbe62", "#ffa94d", "#ffd08a"]), wreath: rand() < 0.4 });
  }
  const paint = (lightsOnly) => canvasTexture(256, 384, (g) => {
    g.fillStyle = lightsOnly ? "#000" : brick; g.fillRect(0, 0, 256, 384);
    if (!lightsOnly) {
      g.fillStyle = "rgba(0,0,0,.18)";
      for (let y = 0; y < 384; y += 8) g.fillRect(0, y, 256, 1);
    }
    for (const w of windows) {
      if (!lightsOnly) { g.fillStyle = "#d9c3a5"; g.fillRect(w.x - 4, w.y - 6, 48, 66); g.fillStyle = "#1b1a2a"; g.fillRect(w.x, w.y, 40, 54); }
      if (w.lit) { g.fillStyle = w.tone; g.fillRect(w.x, w.y, 40, 54); }
      g.fillStyle = lightsOnly ? "#000" : "#4a2c22"; g.fillRect(w.x + 19, w.y, 3, 54); g.fillRect(w.x, w.y + 25, 40, 3);
      if (w.wreath) {
        g.strokeStyle = lightsOnly ? "#000" : "#1f5a3c"; g.lineWidth = 6; g.beginPath(); g.arc(w.x + 20, w.y + 24, 11, 0, Math.PI * 2); g.stroke();
        if (!lightsOnly) { g.fillStyle = "#c0303c"; g.fillRect(w.x + 16, w.y + 33, 8, 6); }
      }
    }
    g.fillStyle = lightsOnly ? "#3a1c08" : "#2b1a1c"; g.fillRect(106, 298, 44, 86);
    g.fillStyle = "#ffbe62"; g.fillRect(114, 306, 28, 14);
  });
  return new THREE.MeshStandardMaterial({ map: paint(false), emissive: 0xffffff, emissiveMap: paint(true), emissiveIntensity: 0.95, roughness: 0.95 });
}

let fronts, shared;
export function makeBrownstone(scene, x, z, rotation, width = 5.6, height = 8) {
  fronts ??= BRICKS.map(facade);
  shared ??= { walls: BRICKS.map((c) => std(c)), stone: std(0x9c8370), snow: std(0xd9cfd4), wood: std(0x4a3128), iron: std(0x1d2026) };
  const i = Math.floor(rand() * BRICKS.length);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotation; scene.add(g);
  addBox(g, shared.walls[i], width, height, 4, 0, height / 2, 0);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), fronts[i]);
  front.position.set(0, height / 2, 2.02); g.add(front);
  addBox(g, shared.stone, width + 0.3, 0.35, 4.4, 0, height, 0);
  addBox(g, shared.snow, width + 0.2, 0.16, 4.3, 0, height + 0.25, 0);
  for (let s = 0; s < 3; s++) addBox(g, shared.stone, 1.7, 0.18 * (3 - s), 0.35, 0, 0.09 * (3 - s), 2.2 + s * 0.35);
  if (rand() < 0.45) { // rooftop water tower
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.5, 12), shared.wood);
    tank.position.set(width * 0.18, height + 2.1, -0.4); g.add(tank);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 12), shared.iron);
    lid.position.set(width * 0.18, height + 3.15, -0.4); g.add(lid);
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.55, 0.55]) addBox(g, shared.iron, 0.1, 1.4, 0.1, width * 0.18 + dx, height + 0.8, -0.4 + dz);
  }
  return g;
}

function skyline(scene) {
  const textures = [0, 1, 2, 3].map(() => canvasTexture(128, 256, (g) => {
    g.fillStyle = "#181629"; g.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 250; y += 12) for (let x = 8; x < 120; x += 12) {
      if (rand() < 0.28) { g.fillStyle = pick(["#ffb65c", "#ffd28a", "#e98d45", "#b9c4e8"]); g.fillRect(x, y, 5, 6); }
    }
  }));
  const materials = textures.map((map) => new THREE.MeshBasicMaterial({ map, color: 0xd8c8c8, fog: false }));
  const roof = new THREE.MeshBasicMaterial({ color: 0x181629, fog: false });
  const tower = (x, z, w, h, m) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [m, m, roof, roof, m, m]);
    b.position.set(x, h / 2, z); scene.add(b);
  };
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2, r = 70 + rand() * 24;
    tower(Math.cos(a) * r, Math.sin(a) * r, 5 + rand() * 5, 16 + rand() * 30, pick(materials));
  }
  // One tall stepped tower with a lit spire, straight behind the tree.
  tower(17, -88, 12, 40, materials[0]); tower(17, -88, 8, 52, materials[1]); tower(17, -88, 4, 60, materials[2]);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.7, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc56e, fog: false }));
  spire.position.set(17, 66, -88); scene.add(spire);
  glow(scene, 0xffa650, 16, 17, 64, -86, 0.5).material.fog = false;
}

export function makeCity(scene) {
  // Houses inside the square, then an unbroken block of brownstones around the edge.
  for (const [x, z] of [[-13, -14], [15, -16], [-17, 12], [17, 13], [-26, -2], [26, 0]]) makeBrownstone(scene, x, z, Math.atan2(-x, -z), 5.6, 6.5 + rand() * 2);
  for (let p = -40; p <= 40; p += 6.2) {
    makeBrownstone(scene, -43, p, Math.PI / 2, 6, 8 + rand() * 6);
    makeBrownstone(scene, 43, p, -Math.PI / 2, 6, 8 + rand() * 6);
    makeBrownstone(scene, p, -44, 0, 6, 8 + rand() * 6);
    makeBrownstone(scene, p, 44, Math.PI, 6, 8 + rand() * 6);
  }
  skyline(scene);
}

// ---------- street decorations ----------
function stringLights(scene, a, b, sag, count, out) {
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    out.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t);
  }
}

export function makeStreet(scene) {
  const iron = std(0x1f2b2a, { metalness: 0.4, roughness: 0.5 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xffd497 });
  const green = std(0x23503a), red = std(0xa52f38);
  const zs = [-9, -1, 7, 15, 23];
  const lights = [];
  for (const z of zs) for (const x of [-5.2, 5.2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 3.4, 8), iron);
    pole.position.set(x, 1.7, z); pole.castShadow = true; scene.add(pole);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.46, 8), glass);
    lantern.position.set(x, 3.6, z); scene.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 8), iron);
    cap.position.set(x, 3.98, z); scene.add(cap);
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 18), green);
    wreath.position.set(x, 2.7, z + 0.14); scene.add(wreath);
    addBox(scene, red, 0.22, 0.12, 0.08, x, 2.4, z + 0.24);
    glow(scene, 0xffa24a, 2.6, x, 3.6, z, 0.55);
    lightPool(scene, x, z, 7, 0.2);
  }
  // Five real lights (more would slow phones down); the glows above fake the rest.
  zs.forEach((z, i) => {
    const l = new THREE.PointLight(0xff9d45, MOOD.lampPower, 17, 1.8);
    l.position.set(i % 2 ? 4.6 : -4.6, 3.5, z); scene.add(l);
  });
  for (const z of zs) stringLights(scene, [-5.2, 3.9, z], [5.2, 3.9, z], 0.55, 26, lights);
  for (let i = 0; i < zs.length - 1; i++) for (const x of [-5.2, 5.2]) stringLights(scene, [x, 3.5, zs[i]], [x, 3.5, zs[i + 1]], 0.5, 20, lights);
  bulbs(scene, lights, 0xffb45e, 0.34);

  // Two parked yellow cabs.
  const yellow = std(0xd99a1c, { roughness: 0.45 }), window_ = std(0x2a2436, { emissive: 0x3a2008 }), tyre = std(0x121216);
  for (const [x, z, turn] of [[-7.4, 19, 0], [7.4, -5, Math.PI]]) {
    const cab = new THREE.Group(); cab.position.set(x, 0, z); cab.rotation.y = turn; scene.add(cab);
    addBox(cab, yellow, 1.7, 0.6, 3.6, 0, 0.65, 0);
    addBox(cab, window_, 1.5, 0.55, 1.8, 0, 1.2, -0.2);
    addBox(cab, yellow, 1.56, 0.12, 1.86, 0, 1.53, -0.2);
    addBox(cab, glass, 0.55, 0.2, 0.3, 0, 1.69, -0.2);
    for (const dx of [-0.82, 0.82]) for (const dz of [-1.2, 1.2]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), tyre);
      w.rotation.z = Math.PI / 2; w.position.set(dx, 0.34, dz); cab.add(w);
    }
    for (const dx of [-0.55, 0.55]) glow(cab, 0xffd9a0, 0.9, dx, 0.7, 1.85, 0.8);
  }
}

// ---------- the big tree ----------
export function makeBigTree(scene) {
  const g = new THREE.Group(); g.position.set(TREE.x, 0, TREE.z); scene.add(g);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 2.6, 12), std(0x4a2f22));
  trunk.position.y = 1.3; trunk.castShadow = true; g.add(trunk);

  const needles = [std(0x17432f, { emissive: 0x06150d }), std(0x1e5238, { emissive: 0x08180f })];
  const tiers = 13, step = (TREE.height - 2.2) / tiers;
  for (let i = 0; i < tiers; i++) {
    const y = 1.6 + i * step, r = treeRadiusAt(y), h = step * 2.3;
    const geo = new THREE.ConeGeometry(r, h, 36, 1, true);
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      if (pos.getY(v) < 0) { // ragged branch tips
        const k = 0.86 + 0.28 * Math.abs(Math.sin(Math.atan2(pos.getZ(v), pos.getX(v)) * 9 + i));
        pos.setXYZ(v, pos.getX(v) * k, pos.getY(v) + (k - 1) * 1.2, pos.getZ(v) * k);
      }
    }
    geo.computeVertexNormals();
    const tier = new THREE.Mesh(geo, needles[i % 2]);
    tier.material.side = THREE.DoubleSide; tier.position.y = y + h / 2; tier.rotation.y = i * 0.7;
    tier.castShadow = true; tier.receiveShadow = true; g.add(tier);
  }

  // Warm fairy lights spiralling up, in two sets so they can twinkle.
  const sets = [[], []], turns = 13, count = 520;
  for (let i = 0; i < count; i++) {
    const t = i / count, y = 1.9 + t * (TREE.height - 2.4), a = t * turns * Math.PI * 2, r = treeRadiusAt(y) * 0.98 + 0.2;
    sets[i % 2].push(Math.cos(a) * r, y + (rand() - 0.5) * 0.35, Math.sin(a) * r);
  }
  const twinkle = sets.map((s) => bulbs(g, s, 0xffc266, 0.48));

  glow(g, 0xff9c3f, 20, 0, 7, 0, 0.16);
  lightPool(scene, TREE.x, TREE.z, 24, 0.3);
  for (const [dx, y, dz] of [[-4.5, 4, 6], [4.5, 9, 5]]) {
    const l = new THREE.PointLight(0xffac55, MOOD.treePower, 26, 1.8);
    l.position.set(dx, y, dz); g.add(l);
  }

  // Low wrapped boxes under the branches.
  const wraps = [0xa8323e, 0x2f6b52, 0xd6a449, 0xeadfce].map((c) => std(c, { roughness: 0.55 }));
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.2, s = 0.55 + rand() * 0.55, r = 3.6 + rand() * 0.9;
    const b = addBox(g, wraps[i % 4], s, s * 0.8, s, Math.cos(a) * r, s * 0.4, Math.sin(a) * r);
    b.rotation.y = rand() * 3;
    addBox(b, wraps[(i + 2) % 4], s * 1.03, s * 0.82, s * 0.16, 0, 0, 0);
  }
  return { update(time) { twinkle.forEach((p, i) => { p.material.opacity = 0.82 + Math.sin(time * 1.7 + i * Math.PI) * 0.18; }); } };
}

// Movement, looking and camera for first and third person.
// Want it to feel different? Change the numbers in FEEL.
import * as THREE from "three";
import { TREE, treeRadiusAt } from "./holiday.js";

export const FEEL = {
  mouseX: 0.0038, mouseY: 0.003,   // drag sensitivity (bigger = faster turning)
  touchX: 0.0045, touchY: 0.0034,
  lookSmooth: 35,                  // bigger = snappier camera turning
  walk: 6, run: 8.5,               // speeds
  start: 16, stop: 22,             // how fast you speed up / come to a halt
};

// Frame-rate independent easing: the same feel at 30, 60 or 144 fps.
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const turnTowards = (from, to, t) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * t;
const clamp = THREE.MathUtils.clamp;

export function createControls({ canvas, joystick, player, camera, isPlaying, getMode }) {
  const look = { yaw: Math.PI, pitch: -0.12 };     // where you are aiming
  const view = { yaw: Math.PI, pitch: -0.12 };     // what the camera shows (eased)
  const velocity = new THREE.Vector3(), pivot = new THREE.Vector3();
  const wanted = new THREE.Vector3(), aimAt = new THREE.Vector3();
  const keys = new Set(), stick = { x: 0, y: 0 };
  const knob = joystick.querySelector(".joy-knob");
  let drag = null, stickId = null, faceAim = 0, step = 0, snap = true;

  // ---------- drag to look (only while a button or finger is really down) ----------
  function endDrag() {
    if (!drag) return;
    const { id } = drag; drag = null;
    if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!isPlaying() || drag || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    // If the release was missed (menu, alt-tab, popup), stop here.
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return endDrag();
    const mouse = e.pointerType === "mouse";
    look.yaw -= (e.clientX - drag.x) * (mouse ? FEEL.mouseX : FEEL.touchX);
    look.pitch = clamp(look.pitch - (e.clientY - drag.y) * (mouse ? FEEL.mouseY : FEEL.touchY), -0.9, 0.55);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => { if (drag && e.pointerId === drag.id) endDrag(); });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---------- joystick ----------
  function endStick() { stickId = null; stick.x = stick.y = 0; knob.style.transform = ""; }
  function moveStick(e) {
    const r = joystick.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / 38, y = (e.clientY - r.top - r.height / 2) / 38;
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    knob.style.transform = `translate(${x * 27}px,${y * 27}px)`;
    // Small dead zone so a resting thumb does not creep.
    const strength = length < 0.15 ? 0 : (Math.min(length, 1) - 0.15) / 0.85 / Math.min(length, 1);
    stick.x = x * strength; stick.y = y * strength;
  }
  joystick.addEventListener("pointerdown", (e) => {
    if (!isPlaying() || stickId !== null) return;
    e.preventDefault(); stickId = e.pointerId; joystick.setPointerCapture?.(e.pointerId); moveStick(e);
  });
  joystick.addEventListener("pointermove", (e) => { if (e.pointerId === stickId) moveStick(e); });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    joystick.addEventListener(type, (e) => { if (e.pointerId === stickId) endStick(); });

  // ---------- keyboard ----------
  window.addEventListener("keydown", (e) => {
    if (isPlaying() && !e.ctrlKey && !e.metaKey && !e.altKey) {
      keys.add(e.code);
      if (e.code.startsWith("Arrow")) e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  // Nothing stays "held" after you leave the window.
  function release() { keys.clear(); velocity.set(0, 0, 0); endDrag(); endStick(); }
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });

  const down = (...codes) => codes.some((c) => keys.has(c));

  function move(dt) {
    let forward = (down("KeyW", "ArrowUp") ? 1 : 0) - (down("KeyS", "ArrowDown") ? 1 : 0) - stick.y;
    let side = (down("KeyD", "ArrowRight") ? 1 : 0) - (down("KeyA", "ArrowLeft") ? 1 : 0) + stick.x;
    const length = Math.hypot(forward, side);
    if (length > 1) { forward /= length; side /= length; }
    const speed = down("ShiftLeft", "ShiftRight") ? FEEL.run : FEEL.walk;
    const sin = Math.sin(look.yaw), cos = Math.cos(look.yaw);
    wanted.set(sin * forward - cos * side, 0, cos * forward + sin * side).multiplyScalar(speed);
    const moving = length > 0.01;
    velocity.lerp(wanted, ease(moving ? FEEL.start : FEEL.stop, dt));
    if (!moving && velocity.lengthSq() < 0.04) velocity.set(0, 0, 0);
    player.position.addScaledVector(velocity, dt);
    keepOutOfTree(player.position, TREE.radius - 0.4);
    player.position.x = clamp(player.position.x, -39, 39);
    player.position.z = clamp(player.position.z, -39, 39);

    // Third person: the character turns smoothly to face where it walks (or throws).
    faceAim = Math.max(0, faceAim - dt);
    if (getMode() === "first") player.rotation.y = look.yaw;
    else if (faceAim > 0) player.rotation.y = turnTowards(player.rotation.y, look.yaw, ease(25, dt));
    else if (moving) player.rotation.y = turnTowards(player.rotation.y, Math.atan2(wanted.x, wanted.z), ease(16, dt));

    const body = player.userData.body;
    const pace = Math.hypot(velocity.x, velocity.z) / FEEL.walk;
    step += dt * 11 * pace;
    body.position.y = Math.abs(Math.sin(step)) * 0.07 * Math.min(1, pace);
  }

  function keepOutOfTree(position, radius) {
    const dx = position.x - TREE.x, dz = position.z - TREE.z, d = Math.hypot(dx, dz);
    if (d < radius) {
      position.x = TREE.x + (d ? (dx * radius) / d : 0);
      position.z = TREE.z + (d ? (dz * radius) / d : radius);
    }
  }

  function updateCamera(dt) {
    const t = snap ? 1 : ease(FEEL.lookSmooth, dt);
    view.yaw += (look.yaw - view.yaw) * t;
    view.pitch += (look.pitch - view.pitch) * t;

    if (getMode() === "first") {
      // Locked to your eyes: no trailing behind.
      camera.position.set(player.position.x, 1.73, player.position.z);
      camera.rotation.order = "YXZ";
      camera.rotation.set(view.pitch, view.yaw + Math.PI, 0);
      pivot.set(player.position.x, 1.55, player.position.z);
    } else {
      wanted.set(player.position.x, 1.55, player.position.z);
      // Jump straight there after a teleport or view switch; otherwise a very short follow.
      if (snap || pivot.distanceToSquared(wanted) > 16) pivot.copy(wanted);
      else pivot.lerp(wanted, ease(20, dt));

      const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
      // Near the big tree, facing it, the camera looks up at it.
      const tx = TREE.x - player.position.x, tz = TREE.z - player.position.z, d = Math.hypot(tx, tz);
      const awe = (1 - THREE.MathUtils.smoothstep(d, 10, 44)) * Math.max(0, (sin * tx + cos * tz) / (d || 1));
      const tilt = view.pitch + 0.12; // 0 at the starting angle
      const height = clamp(0.387 - tilt * 0.75 - awe * 0.1, 0.06, 0.95);
      const distance = 5.83 + awe * 3;
      const flat = Math.cos(height) * distance;
      camera.position.set(pivot.x - sin * flat, pivot.y + Math.sin(height) * distance, pivot.z - cos * flat);
      keepOutOfTree(camera.position, treeRadiusAt(camera.position.y) + 0.5);
      aimAt.set(pivot.x, pivot.y + 0.15 + awe * 3 + Math.max(0, tilt) * 3, pivot.z);
      camera.lookAt(aimAt);
    }
    snap = false;
  }

  return {
    look, move, updateCamera, release,
    faceThrow() { faceAim = 0.35; },
    snap() { snap = true; },
    reset() {
      release(); look.yaw = view.yaw = Math.PI; look.pitch = view.pitch = -0.12;
      player.rotation.y = Math.PI; faceAim = 0; snap = true;
    },
  };
}

// CameraRig — computes the camera for any screen aspect ratio and doubles as a tiny projector
// (world -> screen and screen -> world) shared by both renderers and the touch hit-testing.

import { clamp, lerp } from '../utils/math.js';

const VFOV = (38 * Math.PI) / 180;
const HEAD_Y = 2.04;

export class CameraRig {
  constructor() {
    this.pos = [0, 1, 4];
    this.target = [0, 1, 0];
    this.fov = VFOV;
    this.aspect = 1;
    this.width = 1;
    this.height = 1;
    this.parallax = [0, 0];
    this._par = [0, 0];
    // view basis
    this.r = [1, 0, 0];
    this.u = [0, 1, 0];
    this.f = [0, 0, -1];
    this.mode = 'default';
    this.look = null; // LookController.cur (nod, size)
    this.yaw = 0;
    this.pitch = 0;
    this.yawV = 0;
    this.pitchV = 0;
    this.idle = 0;
    this.panelOpen = false;
    this._panel = 0;
  }

  setViewport(w, h) {
    this.width = w;
    this.height = h;
    this.aspect = w / Math.max(1, h);
  }

  /** Drag to turn the flower (radians). */
  orbitBy(dYaw, dPitch) {
    this.yaw = clamp(this.yaw + dYaw, -1.1, 1.1);
    this.pitch = clamp(this.pitch + dPitch, -0.22, 0.42);
    this.idle = 0;
  }

  /** Finger lifted: keep turning a little (inertia), radians per second. */
  fling(vYaw, vPitch) {
    this.yawV = clamp(vYaw, -3, 3);
    this.pitchV = clamp(vPitch, -2, 2);
  }

  update(state, time, dt, reduced) {
    const t = Math.tan(VFOV / 2);
    const ht = t * this.aspect;
    // where the bloom rests (nodding species hang lower)
    const nod = this.look ? this.look.nod : 0;
    const size = this.look ? this.look.size : 1;
    const headY = HEAD_Y - nod * 0.5;
    let d;
    let ty;
    let tz = 0.18 + 0.1 * nod;
    if (this.mode === 'icon') {
      d = Math.max(1.3 / (2 * ht), 1.3 / (2 * t)) * size;
      ty = headY + 0.05;
      tz = 0.2;
    } else if (this.mode === 'og') {
      d = Math.max(1.45 / (2 * ht), 2.05 / (2 * t));
      ty = headY - 0.2 * d * t;
    } else {
      // fit the open bloom to the width, but always show enough of the stem
      d = Math.max((1.22 * size) / (2 * ht), 2.05 / (2 * t));
      d = Math.min(d, 6.2);
      ty = headY - 0.28 * d * t;
    }
    const c = reduced || this.mode !== 'default' ? 1 : clamp(state.camera, 0, 1);

    // settings sheet open: lift the flower into the free upper part of the screen
    const kp = 1 - Math.exp(-dt * 4);
    this._panel += ((this.panelOpen ? 1 : 0) - this._panel) * kp;
    d *= 1 + 0.42 * this._panel;
    ty -= 0.36 * d * t * this._panel;

    // orbit: inertia, then a slow return to the hero angle when left alone
    this.idle += dt;
    this.yaw = clamp(this.yaw + this.yawV * dt, -1.1, 1.1);
    this.pitch = clamp(this.pitch + this.pitchV * dt, -0.22, 0.42);
    const damp = Math.exp(-dt * 3.2);
    this.yawV *= damp;
    this.pitchV *= damp;
    if (this.idle > 7) {
      const back = 1 - Math.exp(-dt * 0.35);
      this.yaw -= this.yaw * back;
      this.pitch -= this.pitch * back;
    }

    // smooth parallax from a mouse (desktop only)
    const k = 1 - Math.exp(-dt * 2.5);
    this._par[0] += (this.parallax[0] - this._par[0]) * k;
    this._par[1] += (this.parallax[1] - this._par[1]) * k;
    const pAmt = reduced ? 0.25 : 1;

    const ang = 0.55 * (1 - c) + this._par[0] * 0.09 * pAmt + this.yaw;
    const dist = d * lerp(0.6, 1, c);
    const elev = lerp(-0.04, 0.16, c) - this._par[1] * 0.05 * pAmt + this.pitch;
    const tgy = lerp(0.36, ty, c);
    const drift = reduced || this.mode !== 'default' ? 0 : c;

    this.target[0] = 0;
    this.target[1] = tgy;
    this.target[2] = tz * c;
    const dx = Math.sin(ang);
    const dz = Math.cos(ang);
    const n = Math.hypot(dx, elev, dz);
    this.pos[0] = this.target[0] + (dx / n) * dist + Math.sin(time * 0.11) * 0.05 * drift;
    this.pos[1] = this.target[1] + (elev / n) * dist + Math.sin(time * 0.07 + 1) * 0.035 * drift;
    this.pos[2] = this.target[2] + (dz / n) * dist;
    this._basis();
  }

  _basis() {
    const p = this.pos;
    const q = this.target;
    let fx = q[0] - p[0], fy = q[1] - p[1], fz = q[2] - p[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    // r = f x up
    let rx = -fz, ry = 0, rz = fx;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    // u = r x f
    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;
    this.f[0] = fx; this.f[1] = fy; this.f[2] = fz;
    this.r[0] = rx; this.r[1] = ry; this.r[2] = rz;
    this.u[0] = ux; this.u[1] = uy; this.u[2] = uz;
  }

  /** world -> CSS pixels; returns depth (<= 0 means behind the camera) */
  project(x, y, z, out) {
    const dx = x - this.pos[0], dy = y - this.pos[1], dz = z - this.pos[2];
    const vz = dx * this.f[0] + dy * this.f[1] + dz * this.f[2];
    const vx = dx * this.r[0] + dy * this.r[1] + dz * this.r[2];
    const vy = dx * this.u[0] + dy * this.u[1] + dz * this.u[2];
    const t = Math.tan(this.fov / 2);
    const iz = vz > 1e-4 ? 1 / vz : 1e4;
    const nx = (vx * iz) / (t * this.aspect);
    const ny = (vy * iz) / t;
    out[0] = (nx * 0.5 + 0.5) * this.width;
    out[1] = (1 - (ny * 0.5 + 0.5)) * this.height;
    out[2] = vz;
    return out;
  }

  /** CSS pixel -> world point on the plane facing the camera at distance `depth`. */
  unproject(px, py, depth, out) {
    const t = Math.tan(this.fov / 2);
    const nx = (px / this.width) * 2 - 1;
    const ny = 1 - (py / this.height) * 2;
    const vx = nx * t * this.aspect * depth;
    const vy = ny * t * depth;
    out[0] = this.pos[0] + this.f[0] * depth + this.r[0] * vx + this.u[0] * vy;
    out[1] = this.pos[1] + this.f[1] * depth + this.r[1] * vx + this.u[1] * vy;
    out[2] = this.pos[2] + this.f[2] * depth + this.r[2] * vx + this.u[2] * vy;
    return out;
  }

  /** pixels per world unit at a given view depth */
  pixelsPerUnit(depth) {
    return this.height / (2 * Math.tan(this.fov / 2) * Math.max(depth, 1e-3));
  }
}

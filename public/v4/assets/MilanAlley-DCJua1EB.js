import{s as e}from"./index-67FiVwBg.js";import{E as t,F as n,H as r,J as i,L as a,Mn as o,On as s,P as c,Qt as l,V as u,Y as d,a as f,bn as p,cn as m,en as h,et as g,h as _,i as v,kn as y,lt as b,nt as x,ot as S,pn as C,pt as ee,q as te,r as w,s as T,u as E,un as D,ut as O,v as k}from"./three.core-CY6ybwAq.js";var A=`"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace`,j=".,'`:;~^=+<>!i?*c{}[]xoz%s#&$8@BMW",M=[`|`,`/`,`-`,`\\`];async function N({size:e=48}={}){try{var t;await Promise.race([(t=document.fonts)==null?void 0:t.load(`400 ${e}px "IBM Plex Mono"`),new Promise(e=>setTimeout(e,1500))])}catch{}let n=Math.ceil(e*.62),i=Math.ceil(e*1.12),a=document.createElement(`canvas`);a.width=16*n,a.height=6*i;let o=a.getContext(`2d`,{willReadFrequently:!0});o.fillStyle=`#000`,o.fillRect(0,0,a.width,a.height),o.fillStyle=`#fff`,o.font=`400 ${e}px ${A}`,o.textAlign=`center`,o.textBaseline=`middle`;for(let t=0;t<95;t++){let r=t%16*n+n/2,a=Math.floor(t/16)*i+i/2+e*.02;o.fillText(String.fromCharCode(32+t),r,a)}let s=o.getImageData(0,0,a.width,a.height).data,c=new Float32Array(95);for(let e=0;e<95;e++){let t=e%16*n,r=Math.floor(e/16)*i,o=0;for(let e=r;e<r+i;e++)for(let r=t;r<t+n;r++)o+=s[(e*a.width+r)*4];c[e]=o/(255*n*i)}let l=[...new Set(j)].map(e=>e.charCodeAt(0)-32).filter(e=>e>0&&e<95),d=Math.min(...l.map(e=>c[e])),f=Math.max(...l.map(e=>c[e])),p=Array(48);for(let e=0;e<16;e++){let t=d+(f-d)*(e/15)**1.15,n=[...l].sort((e,n)=>Math.abs(c[e]-t)-Math.abs(c[n]-t)).slice(0,3);for(let t=0;t<3;t++)p[e*3+t]=n[t%n.length]}let m=M.map(e=>e.charCodeAt(0)-32),h=new T(a);return h.colorSpace=``,h.minFilter=r,h.magFilter=u,h.generateMipmaps=!0,h.needsUpdate=!0,{texture:h,coverage:c,ramp:p,edges:m,rampText:p.filter((e,t)=>t%3==0).map(e=>String.fromCharCode(32+e)).join(``),dispose:()=>h.dispose()}}var P=`// Plant — stem, inflorescence (raceme with pedicels and bracts), leaves (scattered or whorled),\r
// bulbils, and the placement of every flower. Plant space: Y up, the viewer looks from +Z.\r
// Geometry is rebuilt only while growing or when the species changes; sway is a root matrix.\r
\r
import { GeoBuffer } from './GeoBuffer.js';\r
import { Flower } from './Flower.js';\r
import { TAU, clamp, lerp, smoothstep, easeOutCubic, mulberry32 } from '../utils/math.js';\r
\r
export const ROOT_Y = -0.6;\r
const MAX_LEAVES = 40;\r
const MAX_FLOWERS = 8;\r
const STEM_TOP = 2.0; // height of the lowest (hero) flower node\r
const FRONT = [0, 2.45, -2.0, 1.15, -1.05, 2.9, -2.75, 0.55]; // pedicel azimuths, hero faces the viewer\r
\r
const RES = {\r
  high: { stem: [72, 12], ped: [16, 8], leaf: [18, 6], bulbil: [5, 8] },\r
  mid: { stem: [56, 10], ped: [12, 6], leaf: [14, 5], bulbil: [4, 6] },\r
  low: { stem: [40, 8], ped: [10, 5], leaf: [10, 4], bulbil: [3, 5] },\r
  flat: { stem: [24, 6], ped: [6, 4], leaf: [7, 3], bulbil: [3, 4] },\r
};\r
\r
const v3 = () => [0, 0, 0];\r
const norm = (a) => {\r
  const l = Math.hypot(a[0], a[1], a[2]) || 1;\r
  a[0] /= l; a[1] /= l; a[2] /= l;\r
  return a;\r
};\r
const cross = (a, b, o) => {\r
  o[0] = a[1] * b[2] - a[2] * b[1];\r
  o[1] = a[2] * b[0] - a[0] * b[2];\r
  o[2] = a[0] * b[1] - a[1] * b[0];\r
  return o;\r
};\r
\r
export class Plant {\r
  constructor(tier = 'high') {\r
    this.tier = tier;\r
    const R = (this.res = RES[tier] || RES.high);\r
    this.stem = new GeoBuffer();\r
    this.stemGrid = this.stem.addGrid(R.stem[0], R.stem[1], true);\r
    this.pedGrids = [];\r
    for (let i = 0; i < MAX_FLOWERS; i++) this.pedGrids.push(this.stem.addGrid(R.ped[0], R.ped[1], true));\r
    this.stem.finalize();\r
\r
    this.leaves = new GeoBuffer();\r
    this.leafGrids = [];\r
    for (let i = 0; i < MAX_LEAVES + MAX_FLOWERS; i++) this.leafGrids.push(this.leaves.addGrid(R.leaf[0], R.leaf[1]));\r
    this.leaves.finalize();\r
\r
    this.bulbils = new GeoBuffer();\r
    this.bulbilGrids = [];\r
    for (let i = 0; i < MAX_LEAVES; i++) this.bulbilGrids.push(this.bulbils.addGrid(R.bulbil[0], R.bulbil[1], true));\r
    this.bulbils.finalize();\r
\r
    this.flowers = [];\r
    for (let i = 0; i < MAX_FLOWERS; i++) {\r
      const res = tier === 'flat' ? 'flat' : i === 0 ? (tier === 'high' ? 'hero' : tier === 'mid' ? 'mid' : 'low') : tier === 'high' ? 'mid' : 'low';\r
      this.flowers.push(new Flower(res, 6, i + 1));\r
    }\r
    this.P = null;\r
    this.version = 0;\r
    this._c = v3();\r
    this._t = v3();\r
    this._pts = new Float32Array(80 * 3);\r
    this._rad = new Float32Array(80);\r
    this.heroCenter = [0, STEM_TOP, 0.5];\r
    this.heroAxis = [0, 0, 1];\r
    this.heroSize = 0.66;\r
    this.bounds = { min: [-1, ROOT_Y, -1], max: [1, 3, 1] };\r
  }\r
\r
  // ---------------------------------------------------------------------------- configure\r
  configure(P) {\r
    this.P = P;\r
    this.version++;\r
    const rnd = mulberry32(31);\r
    const jit = (a) => (rnd() * 2 - 1) * a;\r
    const N = P.flowers;\r
    const spacing = P.pedicel * 0.55 + P.L * 0.25;\r
    this.topY = STEM_TOP + (N - 1) * spacing + P.L * 0.35;\r
    this.nodes = [];\r
    for (let i = 0; i < N; i++) {\r
      const y = STEM_TOP + i * spacing;\r
      this.nodes.push({ s: (y - ROOT_Y) / (this.topY - ROOT_Y), az: FRONT[i % FRONT.length] + jit(0.15) });\r
    }\r
    // leaves: on the visible stem below the inflorescence, smaller towards the top\r
    const L = P.leaves;\r
    const sMin = (0.1 - ROOT_Y) / (this.topY - ROOT_Y);\r
    const sMax = (STEM_TOP - 0.15 - ROOT_Y) / (this.topY - ROOT_Y);\r
    this.leafSlots = [];\r
    if (L.arrangement === 'whorled') {\r
      const per = Math.max(3, Math.round(L.count / L.whorls));\r
      for (let w = 0; w < L.whorls; w++) {\r
        const s = lerp(sMin + 0.05, sMax - 0.08, L.whorls > 1 ? w / (L.whorls - 1) : 0.5);\r
        for (let k = 0; k < per && this.leafSlots.length < MAX_LEAVES; k++) {\r
          this.leafSlots.push({ s, az: (k / per) * TAU + w * 0.4, len: L.length * (1 + jit(0.08)), width: L.width * (1 + jit(0.1)), ang: 1.15 + jit(0.1), droop: 0.7 + jit(0.2), tint: 0.9 + rnd() * 0.15 });\r
        }\r
      }\r
      // a few scattered small leaves above the whorls, as in L. martagon\r
      for (let k = 0; k < 3 && this.leafSlots.length < MAX_LEAVES; k++) {\r
        const s = lerp(sMax - 0.02, sMax + 0.05, k / 2);\r
        this.leafSlots.push({ s, az: k * 2.4 + 0.6, len: L.length * 0.45, width: L.width * 0.4, ang: 0.7, droop: 0.5, tint: 0.95 });\r
      }\r
    } else {\r
      const n = Math.min(MAX_LEAVES, L.count);\r
      for (let k = 0; k < n; k++) {\r
        const t = n > 1 ? k / (n - 1) : 0;\r
        let az = 0.5 + k * 2.39996;\r
        // never point straight at (or away from) the viewer: such leaves read as blobs\r
        const z = Math.cos(az);\r
        if (Math.abs(z) > 0.82) az += Math.sign(Math.sin(az) || 1) * 0.7;\r
        this.leafSlots.push({\r
          s: lerp(sMin, sMax, Math.pow(t, 0.9)),\r
          az,\r
          len: L.length * lerp(1.05, 0.55, t) * (1 + jit(0.07)),\r
          width: L.width * lerp(1, 0.6, t) * (1 + jit(0.1)),\r
          ang: 0.5 + jit(0.12),\r
          droop: 0.9 + jit(0.25),\r
          tint: 0.9 + rnd() * 0.16,\r
        });\r
      }\r
    }\r
    // colours (static per species)\r
    const lc = P.colors.leaf;\r
    this.leafGrids.forEach((g, i) => {\r
      const t = this.leafSlots[i]?.tint ?? 1;\r
      this.leaves.setGridColor(g, [lc[0] * t, lc[1] * t, lc[2] * t]);\r
    });\r
    this.stem.setGridColor(this.stemGrid, P.colors.stem);\r
    this.pedGrids.forEach((g) => this.stem.setGridColor(g, P.colors.stem));\r
    this.bulbilGrids.forEach((g) => this.bulbils.setGridColor(g, [0.035, 0.012, 0.025]));\r
    for (const f of this.flowers) {\r
      f.paintCenter(P.colors);\r
      f.hidden = false; // re-check pedicel + bract on the next update\r
    }\r
    this._lastStem = -1;\r
  }\r
\r
  /** Stem centre line at s (0 = root, 1 = tip). */\r
  centerline(s, out) {\r
    const y = ROOT_Y + (this.topY - ROOT_Y) * s;\r
    const a = Math.max(0, (y - 0.1) / (this.topY - 0.1));\r
    out[0] = 0.04 * Math.sin(a * 2.2) - 0.03 * a;\r
    out[1] = y;\r
    out[2] = 0.025 * a;\r
    return out;\r
  }\r
\r
  tangent(s, out) {\r
    const a = this.centerline(Math.max(0, s - 0.003), [0, 0, 0]);\r
    const b = this.centerline(Math.min(1, s + 0.003), [0, 0, 0]);\r
    out[0] = b[0] - a[0];\r
    out[1] = b[1] - a[1];\r
    out[2] = b[2] - a[2];\r
    return norm(out);\r
  }\r
\r
  stemRadius(s) {\r
    return lerp(0.03, 0.017, s);\r
  }\r
\r
  // ---------------------------------------------------------------------------- update\r
  /**\r
   * st: { stem (0..1 growth), buds (0..1), bloom (0..1), mature (0..1) }\r
   * flex: per-tepal touch bend of the hero flower (Float32Array) or null\r
   * Returns true when any buffer changed this frame.\r
   */\r
  update(st, flex) {\r
    const P = this.P;\r
    let changed = false;\r
    const growKey = \`\${this.version}|\${st.stem.toFixed(4)}|\${st.buds.toFixed(4)}\`;\r
    if (growKey !== this._growKey) {\r
      this._growKey = growKey;\r
      this._writeStem(st.stem);\r
      this._writeLeaves(st.stem);\r
      changed = true;\r
    }\r
    // flowers + pedicels\r
    const N = P.flowers;\r
    for (let i = 0; i < MAX_FLOWERS; i++) {\r
      const f = this.flowers[i];\r
      if (i >= N) {\r
        f.visible = false;\r
        if (this._hideFlower(i, f)) changed = true;\r
        continue;\r
      }\r
      const node = this.nodes[i];\r
      const reached = smoothstep(node.s - 0.02, node.s + 0.01, st.stem);\r
      // buds: lower ones are older (bigger, open first)\r
      const rank = i / Math.max(1, N - 1);\r
      const budSize = st.buds * reached * lerp(1, 0.45, rank);\r
      const opens = i < P.open;\r
      const delay = i * 0.22;\r
      const o = opens ? clamp((st.bloom * (1 + delay) - delay) / 1, 0, 1.25) * (i === P.open - 1 && P.open > 1 ? 0.75 : 1) : 0;\r
      f.visible = budSize > 0.004;\r
      f.ripe = opens ? st.mature : st.mature * lerp(0.7, 0.2, rank);\r
      f.o = o;\r
      if (f.visible) {\r
        f.hidden = false;\r
        if (f.build(P, o, i === 0 ? flex : null, this.version)) changed = true;\r
        this._placeFlower(i, f, budSize);\r
      } else if (this._hideFlower(i, f)) changed = true;\r
    }\r
    if (changed) this.changed = true;\r
    return changed;\r
  }\r
\r
  /**\r
   * A flower that is not (yet) there also has no pedicel and no bract. Without this, a pose\r
   * computed earlier (e.g. the fully grown probe in FlowerController.setSpecies, or a species\r
   * with more flowers) would leave them floating in the air. Once per change, not every frame.\r
   */\r
  _hideFlower(i, f) {\r
    if (f.hidden) return false;\r
    f.hidden = true;\r
    this._collapse(this.stem, this.pedGrids[i]);\r
    this._collapse(this.leaves, this.leafGrids[MAX_LEAVES + i]);\r
    return true;\r
  }\r
\r
  // ---------------------------------------------------------------------------- stem\r
  _writeStem(g) {\r
    const grid = this.stemGrid;\r
    const Pos = this.stem.pos;\r
    const { nu, nv } = grid;\r
    const row = nv + 1;\r
    const c = this._c;\r
    const t = this._t;\r
    for (let i = 0; i <= nu; i++) {\r
      const s = (g * i) / nu;\r
      this.centerline(s, c);\r
      this.tangent(s, t);\r
      let bx = 0, by = t[2], bz = -t[1];\r
      const bl = Math.hypot(bx, by, bz) || 1;\r
      bx /= bl; by /= bl; bz /= bl;\r
      const nx = by * t[2] - bz * t[1], ny = bz * t[0] - bx * t[2], nz = bx * t[1] - by * t[0];\r
      const tip = Math.sqrt(clamp((g - s) / 0.02, 0, 1));\r
      const r = this.stemRadius(s) * Math.max(tip, 0.35);\r
      for (let j = 0; j <= nv; j++) {\r
        const th = (TAU * j) / nv;\r
        const cc = Math.cos(th), ss = Math.sin(th);\r
        const o = (grid.start + i * row + j) * 3;\r
        Pos[o] = c[0] + r * (cc * nx + ss * bx);\r
        Pos[o + 1] = c[1] + r * (cc * ny + ss * by);\r
        Pos[o + 2] = c[2] + r * (cc * nz + ss * bz);\r
      }\r
    }\r
    this.stem.computeNormals(grid);\r
  }\r
\r
  // ---------------------------------------------------------------------------- pedicel + flower frame\r
  _placeFlower(i, f, size) {\r
    const P = this.P;\r
    const node = this.nodes[i];\r
    const base = this.centerline(node.s, v3());\r
    const out = [Math.sin(node.az), 0, Math.cos(node.az)];\r
    // buds point upwards; the pedicel bends the flower into its RHS aspect while it opens\r
    const open = clamp(f.o, 0, 1);\r
    const elev = P.elevation + (1 - smoothstep(0.05, 0.75, open)) * (Math.PI / 2 - 0.35 - P.elevation) * 0.85;\r
    // flower axis from the RHS aspect\r
    const axis = norm([out[0] * Math.cos(elev), Math.sin(elev), out[2] * Math.cos(elev)]);\r
    // the pedicel grows out of the stem with its bud (it used to appear at 35 % of its length)\r
    const len = P.pedicel * lerp(0.35, 1, size) * smoothstep(0, 0.15, size);\r
    // nodding flowers hang from a longer, arched pedicel — blended, so a flower that nods while\r
    // it opens never jumps (this used to switch in one frame at elev = −0.5)\r
    const nod = smoothstep(-0.3, -0.7, elev);\r
    const reach = len * lerp(0.75, 0.85, nod);\r
    const rise = lerp(len * (0.25 + 0.35 * Math.max(0, Math.sin(elev))), len * 0.45, nod);\r
    const end = [base[0] + out[0] * reach, base[1] + rise, base[2] + out[2] * reach];\r
    // cubic Bézier: leaves the stem upwards, arrives along the flower axis\r
    const p1 = [base[0] + out[0] * len * 0.15, base[1] + len * 0.4, base[2] + out[2] * len * 0.15];\r
    const p2 = [end[0] - axis[0] * len * 0.38, end[1] - axis[1] * len * 0.38, end[2] - axis[2] * len * 0.38];\r
    const grid = this.pedGrids[i];\r
    const nu = grid.nu;\r
    const pts = this._pts;\r
    const rad = this._rad;\r
    for (let k = 0; k <= nu; k++) {\r
      const t = k / nu;\r
      const a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3;\r
      pts[k * 3] = a * base[0] + b * p1[0] + c * p2[0] + d * end[0];\r
      pts[k * 3 + 1] = a * base[1] + b * p1[1] + c * p2[1] + d * end[1];\r
      pts[k * 3 + 2] = a * base[2] + b * p1[2] + c * p2[2] + d * end[2];\r
      rad[k] = lerp(0.012, 0.009, t) * lerp(0.6, 1, size);\r
    }\r
    this._tube(this.stem, grid, pts, rad);\r
    // bract at the pedicel base\r
    const bi = MAX_LEAVES + i;\r
    this._leaf(bi, base, [0, 1, 0], node.az + 0.4, P.leaves.length * 0.35, P.leaves.width * 0.45, 0.35, 0.6, size, 0);\r
\r
    // flower frame: Y = axis, Z = the flower's upper side, X = Y x Z. Z is carried along the\r
    // pedicel's bend (it used to switch reference when |axis.y| passed 0.9, so a nodding lily spun\r
    // half a turn in one frame while opening). Steeply hanging species keep their final roll.\r
    const flip = Math.sin(P.elevation) < -0.9 ? -1 : 1;\r
    const se = Math.sin(elev) * flip, ce = Math.cos(elev) * flip;\r
    const Z = [-out[0] * se, ce, -out[2] * se];\r
    const X = cross(axis, Z, v3());\r
    const s = size;\r
    const m = f.matrix;\r
    m[0] = X[0] * s; m[1] = X[1] * s; m[2] = X[2] * s; m[3] = 0;\r
    m[4] = axis[0] * s; m[5] = axis[1] * s; m[6] = axis[2] * s; m[7] = 0;\r
    m[8] = Z[0] * s; m[9] = Z[1] * s; m[10] = Z[2] * s; m[11] = 0;\r
    m[12] = end[0]; m[13] = end[1]; m[14] = end[2]; m[15] = 1;\r
    f.axis = axis;\r
    f.origin = end;\r
    if (i === 0) {\r
      this.heroAxis = axis;\r
      const o = clamp(f.o, 0, 1);\r
      const lift = P.L * (0.18 + 0.12 * o) * size;\r
      this.heroCenter = [end[0] + axis[0] * lift, end[1] + axis[1] * lift, end[2] + axis[2] * lift];\r
      this.heroSize = P.L * size;\r
    }\r
  }\r
\r
  _tube(buf, grid, pts, rad) {\r
    const Pos = buf.pos;\r
    const { nu, nv } = grid;\r
    const row = nv + 1;\r
    let nx = 1, ny = 0, nz = 0;\r
    let tx = 0, ty = 1, tz = 0;\r
    for (let i = 0; i <= nu; i++) {\r
      const i0 = i > 0 ? i - 1 : 0;\r
      const i1 = i < nu ? i + 1 : nu;\r
      let dx = pts[i1 * 3] - pts[i0 * 3], dy = pts[i1 * 3 + 1] - pts[i0 * 3 + 1], dz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2];\r
      const dl = Math.hypot(dx, dy, dz);\r
      if (dl > 1e-9) {\r
        tx = dx / dl; ty = dy / dl; tz = dz / dl;\r
      }\r
      const dt = nx * tx + ny * ty + nz * tz;\r
      nx -= tx * dt; ny -= ty * dt; nz -= tz * dt;\r
      let nl = Math.hypot(nx, ny, nz);\r
      if (nl < 1e-6) {\r
        nx = -tz; ny = 0; nz = tx;\r
        nl = Math.hypot(nx, ny, nz) || 1;\r
      }\r
      nx /= nl; ny /= nl; nz /= nl;\r
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;\r
      for (let j = 0; j <= nv; j++) {\r
        const th = (TAU * j) / nv;\r
        const c = Math.cos(th), s = Math.sin(th);\r
        const o = (grid.start + i * row + j) * 3;\r
        Pos[o] = pts[i * 3] + rad[i] * (c * nx + s * bx);\r
        Pos[o + 1] = pts[i * 3 + 1] + rad[i] * (c * ny + s * by);\r
        Pos[o + 2] = pts[i * 3 + 2] + rad[i] * (c * nz + s * bz);\r
      }\r
    }\r
    buf.computeNormals(grid);\r
  }\r
\r
  // ---------------------------------------------------------------------------- leaves\r
  _writeLeaves(stemGrowth) {\r
    const P = this.P;\r
    const c = v3();\r
    const t = v3();\r
    for (let i = 0; i < MAX_LEAVES; i++) {\r
      const slot = this.leafSlots[i];\r
      if (!slot) {\r
        this._collapse(this.leaves, this.leafGrids[i]);\r
        this._collapse(this.bulbils, this.bulbilGrids[i]);\r
        continue;\r
      }\r
      const g = easeOutCubic(clamp((stemGrowth - slot.s) / 0.1, 0, 1));\r
      this.centerline(Math.min(slot.s, stemGrowth), c);\r
      this.tangent(Math.min(slot.s, stemGrowth), t);\r
      this._leaf(i, c, t, slot.az, slot.len, slot.width, slot.ang, slot.droop, g, this.stemRadius(slot.s));\r
      if (P.bulbils && g > 0.05) {\r
        const r = 0.028 * g;\r
        const ox = Math.sin(slot.az) * (this.stemRadius(slot.s) + r * 0.9);\r
        const oz = Math.cos(slot.az) * (this.stemRadius(slot.s) + r * 0.9);\r
        this._bulbil(this.bulbilGrids[i], c[0] + ox, c[1] + r * 1.2, c[2] + oz, r);\r
      } else this._collapse(this.bulbils, this.bulbilGrids[i]);\r
    }\r
    if (!P.bulbils) for (const g of this.bulbilGrids) this._collapse(this.bulbils, g);\r
  }\r
\r
  _collapse(buf, grid) {\r
    const end = grid.start + (grid.nu + 1) * (grid.nv + 1);\r
    buf.pos.fill(0, grid.start * 3, end * 3);\r
  }\r
\r
  _bulbil(grid, cx, cy, cz, r) {\r
    const Pos = this.bulbils.pos;\r
    const N = this.bulbils.nrm;\r
    const { nu, nv } = grid;\r
    for (let i = 0; i <= nu; i++) {\r
      const th = (Math.PI * i) / nu;\r
      for (let j = 0; j <= nv; j++) {\r
        const ph = (TAU * j) / nv;\r
        const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * -Math.sin(ph);\r
        const o = (grid.start + i * (nv + 1) + j) * 3;\r
        Pos[o] = cx + nx * r;\r
        Pos[o + 1] = cy + ny * r * 1.25;\r
        Pos[o + 2] = cz + nz * r;\r
        N[o] = nx; N[o + 1] = ny; N[o + 2] = nz;\r
      }\r
    }\r
  }\r
\r
  /** One leaf (or bract) attached at point c on a stem with tangent t. */\r
  _leaf(idx, c, t, az, length, width, ang, droop, g, rStem) {\r
    const grid = this.leafGrids[idx];\r
    const Pos = this.leaves.pos;\r
    if (g <= 0.001) {\r
      this._collapse(this.leaves, grid);\r
      return;\r
    }\r
    const { nu, nv } = grid;\r
    const row = nv + 1;\r
    // frame: R outward (azimuth measured from +Z, the viewer), A along the stem, T = R x A\r
    const R = norm([Math.sin(az), 0, Math.cos(az)]);\r
    const dp = R[0] * t[0] + R[1] * t[1] + R[2] * t[2];\r
    R[0] -= t[0] * dp; R[1] -= t[1] * dp; R[2] -= t[2] * dp;\r
    norm(R);\r
    const A = t;\r
    const T = cross(R, A, v3());\r
    const ox = c[0] + R[0] * rStem * 0.8, oy = c[1] + R[1] * rStem * 0.8, oz = c[2] + R[2] * rStem * 0.8;\r
    const e = g;\r
    const len = length * lerp(0.08, 1, e);\r
    const fold = lerp(2.4, 0.28, e);\r
    const base = lerp(0.08, ang, e);\r
    let sr = 0, sa2 = 0, prev = base;\r
    for (let i = 0; i <= nu; i++) {\r
      const u = i / nu;\r
      const ph = base + droop * e * Math.pow(u, 1.7);\r
      if (i > 0) {\r
        const m = 0.5 * (ph + prev);\r
        sr += (Math.sin(m) * len) / nu;\r
        sa2 += (Math.cos(m) * len) / nu;\r
      }\r
      prev = ph;\r
      const nr = -Math.cos(ph), na = Math.sin(ph);\r
      const prof = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.85) + 0.1 * Math.pow(1 - u, 4);\r
      const hw = 0.5 * width * prof * lerp(0.25, 1, e);\r
      for (let j = 0; j <= nv; j++) {\r
        const v = -1 + (2 * j) / nv;\r
        const tt = v * hw;\r
        const off = fold * Math.abs(tt) + 1.1 * tt * tt;\r
        const lr = sr + nr * off;\r
        const la = sa2 + na * off;\r
        const o = (grid.start + i * row + j) * 3;\r
        Pos[o] = ox + R[0] * lr + A[0] * la + T[0] * tt;\r
        Pos[o + 1] = oy + R[1] * lr + A[1] * la + T[1] * tt;\r
        Pos[o + 2] = oz + R[2] * lr + A[2] * la + T[2] * tt;\r
      }\r
    }\r
    this.leaves.computeNormals(grid);\r
  }\r
}\r
`,F=`// Flower — one lily bloom in its own local frame (receptacle at the origin, +Y = flower axis,
// +Z = "up" side of the flower). Geometry is rebuilt only when its state changes; motion is a
// matrix on the mesh. Anatomy:
//   • tepals (perigone): outer three narrower with a keel, inner three broader with a nectary
//     furrow flanked by papillose ridges; botanical outline (claw, widest point, acuminate tip),
//     cupping, recurving, tip hook, wavy margin, twist; bud -> open with the tips leading
//   • superior ovary with six grooves, curved style, three-lobed stigma
//   • six filaments (tapered, spreading, declinate) with versatile anthers (two pollen sacs)

import { GeoBuffer } from './GeoBuffer.js';
import { TAU, clamp, lerp, smoothstep, easeInOutSine, mulberry32 } from '../utils/math.js';

const RES = {
  hero: { tepal: [64, 24], fil: [14, 6], anther: [10, 12], style: [16, 8], ovary: [8, 24], lobe: [6, 10] },
  mid: { tepal: [40, 16], fil: [10, 5], anther: [8, 10], style: [12, 6], ovary: [6, 18], lobe: [5, 8] },
  low: { tepal: [26, 10], fil: [8, 4], anther: [6, 8], style: [8, 5], ovary: [4, 12], lobe: [4, 6] },
  flat: { tepal: [14, 6], fil: [5, 3], anther: [4, 6], style: [6, 3], ovary: [3, 8], lobe: [3, 4] },
};

export const ATLAS_ROWS = { outer: 0, inner: 0.5 }; // + 0.25 for the back (abaxial) side

function profile(u, T) {
  const m = T.widest;
  if (u < m) {
    const t = u / m;
    return T.claw + (1 - T.claw) * Math.pow(Math.sin((t * Math.PI) / 2), 1.5);
  }
  const t = (u - m) / (1 - m);
  return Math.pow(Math.max(0, Math.cos((t * Math.PI) / 2)), T.acute);
}

export class Flower {
  constructor(resKey = 'hero', tepalCount = 6, seed = 1) {
    this.resKey = resKey;
    const R = (this.res = RES[resKey] || RES.hero);
    this.n = tepalCount;
    const rnd = mulberry32(seed * 7919 + 13);
    const jit = (a) => (rnd() * 2 - 1) * a;
    this.jit = [];
    for (let k = 0; k < this.n; k++) {
      this.jit.push({
        alpha: jit(0.05),
        len: 1 + jit(0.03),
        width: 1 + jit(0.05),
        open: jit(0.05),
        curl: jit(0.08),
        phase: rnd() * TAU,
        twist: jit(1),
        mirror: rnd() < 0.5,
      });
    }

    // tepals
    this.tepals = new GeoBuffer();
    this.tepalGrids = [];
    for (let k = 0; k < this.n; k++) this.tepalGrids.push(this.tepals.addGrid(R.tepal[0], R.tepal[1]));
    this.tepals.finalize();
    this._atlasUV();

    // ovary, style, stigma lobes, filaments
    this.stalks = new GeoBuffer();
    this.ovaryGrid = this.stalks.addGrid(R.ovary[0], R.ovary[1], true);
    this.styleGrid = this.stalks.addGrid(R.style[0], R.style[1], true);
    this.lobeGrids = [0, 1, 2].map(() => this.stalks.addGrid(R.lobe[0], R.lobe[1], true));
    this.filGrids = [];
    for (let k = 0; k < this.n; k++) this.filGrids.push(this.stalks.addGrid(R.fil[0], R.fil[1], true));
    this.stalks.finalize();

    this.anthers = new GeoBuffer();
    this.antherGrids = [];
    for (let k = 0; k < this.n; k++) this.antherGrids.push(this.anthers.addGrid(R.anther[0], R.anther[1], true));
    this.anthers.finalize();

    this._pts = new Float32Array((Math.max(R.fil[0], R.style[0]) + 1) * 3);
    this._rad = new Float32Array(Math.max(R.fil[0], R.style[0]) + 1);
    this._trigCache = {};
    this.key = '';
    this.version = 0;
    this.matrix = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    this.ripe = 1;
    this.visible = true;
  }

  isOuter(k) {
    return this.n % 2 === 0 ? k % 2 === 0 : k < Math.ceil(this.n / 2);
  }

  _atlasUV() {
    const uv = this.tepals.uv;
    this.tepalGrids.forEach((g, k) => {
      const row = this.isOuter(k) ? ATLAS_ROWS.outer : ATLAS_ROWS.inner;
      const mirror = this.jit[k].mirror;
      for (let i = 0; i <= g.nu; i++) {
        for (let j = 0; j <= g.nv; j++) {
          const p = g.start + i * (g.nv + 1) + j;
          const v01 = mirror ? 1 - j / g.nv : j / g.nv;
          uv[p * 2] = 0.002 + (i / g.nu) * 0.996;
          uv[p * 2 + 1] = row + 0.25 * (0.03 + 0.94 * v01);
        }
      }
    });
  }

  _trig(nv) {
    let t = this._trigCache[nv];
    if (!t) {
      t = { c: new Float32Array(nv + 1), s: new Float32Array(nv + 1) };
      for (let j = 0; j <= nv; j++) {
        t.c[j] = Math.cos((TAU * j) / nv);
        t.s[j] = Math.sin((TAU * j) / nv);
      }
      this._trigCache[nv] = t;
    }
    return t;
  }

  /** Rebuild if anything changed. \`o\` = opening 0..1(+), \`flex\` = per-tepal touch bend. */
  build(P, o, flex, paramsVersion) {
    let key = \`\${paramsVersion}|\${o.toFixed(4)}\`;
    if (flex) for (let k = 0; k < this.n; k++) key += \`|\${flex[k].toFixed(3)}\`;
    if (key === this.key) return false;
    this.key = key;
    for (let k = 0; k < this.n; k++) this._tepal(k, this.isOuter(k) ? P.outer : P.inner, o, flex ? flex[k] : 0, P);
    this._center(P, o);
    this.version++;
    return true;
  }

  // ------------------------------------------------------------------------------ tepal
  _tepal(k, T, oRaw, flex, P) {
    const D = this.jit[k];
    const grid = this.tepalGrids[k];
    const Pos = this.tepals.pos;
    const { nu, nv } = grid;
    const row = nv + 1;
    const outer = this.isOuter(k);
    const alpha = Math.PI / 2 + (k * TAU) / this.n + D.alpha;
    const Rx = Math.cos(alpha), Rz = Math.sin(alpha);
    const Tx = -Math.sin(alpha), Tz = Math.cos(alpha);
    const Ls = T.length / 0.66; // all tuning constants were made for an 11 cm tepal
    const o = Math.max(0, oRaw);
    const len = T.length * D.len * lerp(0.86, 1, clamp(o, 0, 1));
    const width = T.width * D.width;
    const budA = outer ? 0.3 : 0.26;
    const budB = outer ? 0.71 : 0.61;
    let sr = (outer ? 0.034 : 0.026) * Ls;
    let sa = (outer ? 0.0 : 0.012) * Ls;
    let prev = 0;
    const twist = T.twist * D.twist;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      let ou = clamp((o - 0.35 * (1 - u)) / 0.65, 0, 1.3);
      const e = ou <= 1 ? easeInOutSine(ou) : 1 + (ou - 1) * 0.9;
      const ec = Math.min(e, 1);
      const phB = budA - budB * u;
      const phO =
        T.theta0 +
        D.open +
        (T.theta1 - T.theta0) * smoothstep(T.bendA, T.bendB, u) +
        (T.recurve + D.curl * 0.3) * Math.pow(smoothstep(0.5, 1, u), 1.3) +
        T.hook * Math.pow(smoothstep(0.84, 1, u), 2);
      const ph = phB + (phO - phB) * e + flex * Math.pow(u, 1.6) * 0.45;
      if (i > 0) {
        const m = 0.5 * (ph + prev);
        sr += (Math.sin(m) * len) / nu;
        sa += (Math.cos(m) * len) / nu;
        if (sr < 0.004 * Ls) sr = 0.004 * Ls;
      }
      prev = ph;
      const nr = -Math.cos(ph), na = Math.sin(ph);
      // trumpets: the tube behaves like the closed bud (tepals wrapped around each other),
      // only the mouth opens
      const tubeW = T.tube * (1 - smoothstep(T.bendA - 0.18, T.bendA + 0.1, u));
      const ecw = ec * (1 - tubeW);
      const hw = 0.5 * width * profile(u, T) * lerp(0.62, 1, ecw);
      const kB = 0.92 / Math.max(sr, 0.022 * Ls);
      const kO = (T.cup * (1 - u) * (1 - u) - T.reflex * u * u) / Ls;
      const kk = kB + (kO - kB) * ecw;
      const tw = twist * u * ec;
      const ctw = Math.cos(tw), stw = Math.sin(tw);
      const detail = 0.4 + 0.6 * ec;
      const waveAmt = T.wave * ec * smoothstep(0.2, 0.6, u);
      const baseZone = 1 - smoothstep(0.04, 0.5, u);
      for (let j = 0; j <= nv; j++) {
        const v = -1 + (2 * j) / nv;
        const av = Math.abs(v);
        const t = v * hw;
        let a1, a2;
        if (Math.abs(kk) < 1e-4) {
          a1 = t;
          a2 = 0.5 * kk * t * t;
        } else {
          const th = clamp(kk * t, -2.5, 2.5);
          a1 = Math.sin(th) / kk;
          a2 = (1 - Math.cos(th)) / kk;
        }
        const wave = waveAmt * Math.sin(u * T.waveFreq + D.phase + (v > 0 ? 1.9 : 0)) * av * av * av;
        const keel = -T.keel * Math.exp(-(v * v) / 0.0064) * (0.35 + 0.65 * (1 - u));
        const furrow = -T.furrow * Math.exp(-(v * v) / 0.012) * baseZone;
        const ridge = T.ridge * Math.exp(-Math.pow((av - 0.2) / 0.06, 2)) * (1 - smoothstep(0.04, 0.45, u));
        const off = a2 + wave + (keel + furrow + ridge) * detail;
        const lt = a1 * ctw - off * stw;
        const lo = a1 * stw + off * ctw;
        const lr = sr + nr * lo;
        const la = sa + na * lo;
        const q = (grid.start + i * row + j) * 3;
        Pos[q] = Rx * lr + Tx * lt;
        Pos[q + 1] = la;
        Pos[q + 2] = Rz * lr + Tz * lt;
      }
    }
    this.tepals.computeNormals(grid);
    void P;
  }

  // ------------------------------------------------------------------------------ centre
  _tube(grid, pts, rad, refx, refy, refz) {
    const Pos = this.stalks.pos;
    const { nu, nv } = grid;
    const row = nv + 1;
    const trig = this._trig(nv);
    let nx = refx, ny = refy, nz = refz;
    let tx = 0, ty = 1, tz = 0;
    for (let i = 0; i <= nu; i++) {
      const i0 = i > 0 ? i - 1 : 0;
      const i1 = i < nu ? i + 1 : nu;
      let dx = pts[i1 * 3] - pts[i0 * 3], dy = pts[i1 * 3 + 1] - pts[i0 * 3 + 1], dz = pts[i1 * 3 + 2] - pts[i0 * 3 + 2];
      const dl = Math.hypot(dx, dy, dz);
      if (dl > 1e-9) {
        tx = dx / dl; ty = dy / dl; tz = dz / dl;
      }
      const dt = nx * tx + ny * ty + nz * tz;
      nx -= tx * dt; ny -= ty * dt; nz -= tz * dt;
      let nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-6) {
        nx = -tz; ny = 0; nz = tx;
        nl = Math.hypot(nx, ny, nz) || 1;
      }
      nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
      const r = rad[i];
      for (let j = 0; j <= nv; j++) {
        const o = (grid.start + i * row + j) * 3;
        const c = trig.c[j], s = trig.s[j];
        Pos[o] = pts[i * 3] + r * (c * nx + s * bx);
        Pos[o + 1] = pts[i * 3 + 1] + r * (c * ny + s * by);
        Pos[o + 2] = pts[i * 3 + 2] + r * (c * nz + s * bz);
      }
    }
    this.stalks.computeNormals(grid);
  }

  _ellipsoid(buf, grid, cx, cy, cz, A, B, C, a, b, c, groove = 0) {
    const Pos = buf.pos;
    const N = buf.nrm;
    const { nu, nv } = grid;
    const row = nv + 1;
    const trig = this._trig(nv);
    for (let i = 0; i <= nu; i++) {
      const th = (Math.PI * i) / nu;
      const ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j <= nv; j++) {
        const cp = trig.c[j], sp = -trig.s[j];
        // two pollen sacs: a shallow lengthwise groove on the B side
        const g = groove ? 1 - groove * Math.exp(-Math.pow((cp - 1) / 0.35, 2)) : 1;
        const o = (grid.start + i * row + j) * 3;
        Pos[o] = cx + A[0] * a * ct + (B[0] * b * cp * g + C[0] * c * sp) * st;
        Pos[o + 1] = cy + A[1] * a * ct + (B[1] * b * cp * g + C[1] * c * sp) * st;
        Pos[o + 2] = cz + A[2] * a * ct + (B[2] * b * cp * g + C[2] * c * sp) * st;
        let nx = (A[0] * ct) / a + ((B[0] * cp) / b + (C[0] * sp) / c) * st;
        let ny = (A[1] * ct) / a + ((B[1] * cp) / b + (C[1] * sp) / c) * st;
        let nz = (A[2] * ct) / a + ((B[2] * cp) / b + (C[2] * sp) / c) * st;
        const l = Math.hypot(nx, ny, nz) || 1;
        N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l;
      }
    }
  }

  _center(P, oRaw) {
    const L = P.L;
    const st = smoothstep(0.1, 0.85, clamp(oRaw, 0, 1)); // stamens emerge as the tepals part
    const pts = this._pts;
    const rad = this._rad;
    const Pos = this.stalks.pos;

    // ovary: six-grooved column
    {
      const g = this.ovaryGrid;
      const { nu, nv } = g;
      const h = 0.15 * L;
      const r0 = 0.05 * L;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const y = 0.004 * L + u * h;
        const shape = 0.82 + 0.25 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - 0.12 * u;
        for (let j = 0; j <= nv; j++) {
          const th = (TAU * j) / nv;
          const groove = 1 - 0.16 * Math.pow(0.5 + 0.5 * Math.cos(6 * th + Math.PI / 6), 3);
          const r = r0 * shape * groove;
          const o = (g.start + i * (nv + 1) + j) * 3;
          Pos[o] = Math.cos(th) * r;
          Pos[o + 1] = y;
          Pos[o + 2] = Math.sin(th) * r;
        }
      }
      this.stalks.computeNormals(g);
    }

    // style: rises from the ovary, declines towards the lower side, tip turns up
    const styleLen = P.style.length * lerp(0.45, 1, st);
    const base = 0.15 * L;
    let tipX = 0, tipY = 0, tipZ = 0, dY = 1, dZ = 0;
    {
      const g = this.styleGrid;
      const nu = g.nu;
      let y = base, z = 0, prevA = 0;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const ang = P.style.decline * st * 1.6 * u - 0.45 * st * smoothstep(0.7, 1, u);
        if (i > 0) {
          const m = 0.5 * (ang + prevA);
          y += (Math.cos(m) * styleLen) / nu;
          z -= (Math.sin(m) * styleLen) / nu;
        }
        prevA = ang;
        pts[i * 3] = 0;
        pts[i * 3 + 1] = y;
        pts[i * 3 + 2] = z;
        rad[i] = L * lerp(0.016, 0.012, u);
        dY = Math.cos(ang);
        dZ = -Math.sin(ang);
      }
      tipY = y;
      tipZ = z;
      this._tube(g, pts, rad, 1, 0, 0);
    }

    // stigma: three swollen lobes
    {
      const s = L * 0.034 * lerp(0.6, 1, st);
      const A = [0, dY, dZ];
      for (let m = 0; m < 3; m++) {
        const ang = (m * TAU) / 3 + 0.4;
        const px = Math.cos(ang), pz = Math.sin(ang) * dY, py = -Math.sin(ang) * dZ;
        const B = [px, py, pz];
        const C = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
        this._ellipsoid(this.stalks, this.lobeGrids[m], tipX + px * s * 0.55, tipY + py * s * 0.55 + dY * s * 0.2, tipZ + pz * s * 0.55 + dZ * s * 0.2, A, B, C, s * 0.75, s * 0.7, s * 0.6);
      }
    }

    // filaments + anthers
    const S = P.stamen;
    for (let k = 0; k < this.n; k++) {
      const g = this.filGrids[k];
      const nu = g.nu;
      const alpha = Math.PI / 2 + (k * TAU) / this.n + this.jit[k].alpha + 0.09;
      const Rx = Math.cos(alpha), Rz = Math.sin(alpha);
      const len = S.filament * lerp(0.5, 1, st) * (this.isOuter(k) ? 1 : 0.96);
      let r = 0.042 * L, y = 0.018 * L, prevA = 0, zOff = 0;
      let lastA = 0;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const ang = lerp(0.05, S.spread0, st) + lerp(0, S.spread1 - S.spread0, st) * Math.pow(u, 1.3) - 0.25 * st * smoothstep(0.75, 1, u);
        if (i > 0) {
          const m = 0.5 * (ang + prevA);
          r += (Math.sin(m) * len) / nu;
          y += (Math.cos(m) * len) / nu;
        }
        prevA = ang;
        lastA = ang;
        zOff = -S.decline * st * len * u * u; // stamens sweep towards the lower side
        pts[i * 3] = Rx * r;
        pts[i * 3 + 1] = y;
        pts[i * 3 + 2] = Rz * r + zOff;
        rad[i] = L * lerp(0.0085, 0.0045, u);
      }
      this._tube(g, pts, rad, 0, 1, 0);

      // versatile anther: lies across the filament tip
      const dR = Math.sin(lastA), dA = Math.cos(lastA);
      const fx = Rx * dR, fy = dA, fz = Rz * dR;
      let lx = -Rz, ly = 0, lz = Rx; // tangential
      lx += fx * 0.3; ly += fy * 0.3; lz += fz * 0.3;
      const ll = Math.hypot(lx, ly, lz);
      lx /= ll; ly /= ll; lz /= ll;
      // B: points away from the flower centre, orthogonal to L
      let bx = Rx, by = 0.2, bz = Rz;
      const dp = bx * lx + by * ly + bz * lz;
      bx -= lx * dp; by -= ly * dp; bz -= lz * dp;
      const bl = Math.hypot(bx, by, bz) || 1;
      bx /= bl; by /= bl; bz /= bl;
      const cx = ly * bz - lz * by, cy = lz * bx - lx * bz, cz = lx * by - ly * bx;
      const al = S.anther * lerp(0.55, 1, st);
      const tip = nu * 3;
      this._ellipsoid(
        this.anthers,
        this.antherGrids[k],
        pts[tip] + fx * al * 0.06,
        pts[tip + 1] + fy * al * 0.06,
        pts[tip + 2] + fz * al * 0.06,
        [lx, ly, lz],
        [bx, by, bz],
        [cx, cy, cz],
        al * 0.5,
        al * 0.11,
        al * 0.14,
        0.28,
      );
    }
  }

  /** Vertex colours of the centre parts (only when the species changes). */
  paintCenter(colors) {
    const set = (buf, g, c) => buf.setGridColor(g, c);
    const ov = colors.style.map((x, i) => x * 0.55 + [0.12, 0.25, 0.06][i] * 0.45);
    set(this.stalks, this.ovaryGrid, ov);
    set(this.stalks, this.styleGrid, colors.style);
    this.lobeGrids.forEach((g) => set(this.stalks, g, colors.stigma));
    this.filGrids.forEach((g) => set(this.stalks, g, colors.filament));
    this.antherGrids.forEach((g) => set(this.anthers, g, colors.pollen));
  }
}
`,I=`// Botany -> geometry. Turns a species record (RHS code, measurements in cm, colours, pattern and
// shape notes) into the numeric parameters the flower and plant builders use.
//
// RHS International Lily Register: aspect a/b/c = up/out/down-facing; form a/b/c/d =
// trumpet/bowl/flat/recurved. Ranges such as "a-b" or "b-c" are averaged.

import { hexToLinear } from '../utils/math.js';

export const CM = 0.06; // world units per centimetre (an 11 cm tepal is 0.66 units)

const ASPECT = { a: 52, b: 8, c: -70 }; // flower axis elevation in degrees

// outer-tepal profile per form: base angle, open angle, bend range, recurve, cup, claw, widest point
const FORM = {
  a: { theta0: 0.14, theta1: 0.55, bendA: 0.5, bendB: 0.95, recurve: 0.42, cup: 1.6, claw: 0.15, widest: 0.74, acute: 1.0, filament: 0.86, style: 0.95, spread0: 0.1, spread1: 0.32 },
  b: { theta0: 0.34, theta1: 1.0, bendA: 0.04, bendB: 0.72, recurve: 0.5, cup: 1.1, claw: 0.27, widest: 0.5, acute: 1.12, filament: 0.8, style: 0.88, spread0: 0.32, spread1: 0.72 },
  c: { theta0: 0.6, theta1: 1.42, bendA: 0.0, bendB: 0.6, recurve: 0.6, cup: 0.8, claw: 0.3, widest: 0.48, acute: 1.18, filament: 0.74, style: 0.82, spread0: 0.42, spread1: 0.9 },
  d: { theta0: 0.95, theta1: 1.95, bendA: 0.0, bendB: 0.5, recurve: 1.05, cup: 0.5, claw: 0.36, widest: 0.42, acute: 1.0, filament: 1.05, style: 1.1, spread0: 0.12, spread1: 0.3 },
};

function letters(range) {
  return range.split('-').map((s) => s.trim()).filter(Boolean);
}

export function parseRHS(code) {
  const m = /^([IVX]+)([a-c](?:-[a-c])?)\\/([a-d](?:-[a-d])?)$/.exec(code.replace(/\\s/g, ''));
  if (!m) return { division: '', aspect: ['b'], form: ['b'] };
  return { division: m[1], aspect: letters(m[2]), form: letters(m[3]) };
}

function avg(list, table, key) {
  return list.reduce((s, l) => s + table[l][key], 0) / list.length;
}

/** Numeric model parameters for a species (optionally with Builder overrides merged in). */
export function deriveParams(sp) {
  const rhs = parseRHS(sp.rhs);
  const f = (k) => avg(rhs.form, FORM, k);
  const elevation = (rhs.aspect.reduce((s, l) => s + ASPECT[l], 0) / rhs.aspect.length) * (Math.PI / 180);
  const shape = { wave: 1, recurve: 1, hook: 0.5, cup: 1, twist: 0.4, ...(sp.shape || {}) };
  const L = sp.tepal.length * CM;
  const pat = { flush: 0, spots: 0, spotSize: 1, spotZone: 0.5, papillae: 0.5, veins: 0.4, edge: 0, tip: 0, backStripe: 0, ...(sp.pattern || {}) };
  const col = {};
  for (const [k, v] of Object.entries(sp.colors)) col[k] = hexToLinear(v);
  const recurved = rhs.form.includes('d') ? 1 : 0;

  const tepal = (outer) => ({
    length: L * (outer ? 1 : 0.96),
    width: (outer ? sp.tepal.outerWidth : sp.tepal.innerWidth) * CM,
    widest: f('widest') + (outer ? 0 : 0.03),
    claw: f('claw') * (outer ? 1.05 : 0.85),
    acute: f('acute') * (outer ? 1.08 : 0.95),
    theta0: f('theta0') - (outer ? 0 : 0.08),
    theta1: f('theta1') * (outer ? 1 : 0.95),
    bendA: f('bendA'),
    bendB: f('bendB'),
    recurve: f('recurve') * shape.recurve * (outer ? 1 : 0.92),
    hook: 0.75 * shape.hook,
    cup: (outer ? 4.2 : 6.8) * f('cup') * shape.cup,
    reflex: (outer ? 1.4 : 2.4) * (0.6 + 0.4 * shape.recurve),
    wave: (outer ? 0.011 : 0.024) * shape.wave * (L / 0.66),
    waveFreq: outer ? 17 : 22,
    keel: (outer ? 0.006 : 0.004) * (L / 0.66),
    furrow: outer ? 0.0 : 0.009 * (L / 0.66),
    ridge: outer ? 0.0 : 0.004 * (L / 0.66) * (0.4 + 0.6 * Math.min(1, pat.papillae)),
    twist: 0.1 * shape.twist,
    tube: rhs.form.filter((l) => l === 'a').length / rhs.form.length,
  });

  return {
    id: sp.id,
    rhs,
    L,
    elevation,
    recurved,
    tepalCount: sp.tepalCount || 6,
    outer: tepal(true),
    inner: tepal(false),
    stamen: {
      filament: f('filament') * L,
      anther: (recurved ? 0.24 : rhs.form.includes('a') ? 0.13 : 0.17) * L,
      spread0: f('spread0'),
      spread1: f('spread1'),
      decline: recurved ? 0.06 : rhs.form.includes('a') ? 0.1 : 0.3,
    },
    style: { length: f('style') * L, decline: recurved ? 0.05 : 0.22 },
    flowers: Math.max(1, Math.min(12, sp.flowers || 3)),
    open: Math.max(1, Math.min(sp.flowers || 3, sp.open || 1)),
    pedicel: L * (recurved ? 1.25 : rhs.form.includes('a') ? 0.75 : 1.0),
    leaves: {
      count: sp.leaves?.count || 14,
      arrangement: sp.leaves?.arrangement || 'scattered',
      whorls: sp.leaves?.whorls || 2,
      length: (sp.leaves?.length || 12) * CM,
      width: (sp.leaves?.width || 3) * CM,
    },
    bulbils: !!sp.bulbils,
    colors: col,
    pattern: pat,
  };
}
`;function L(){let e=[P,F,I].join(` `).replace(/\s+/g,` `),t=Math.ceil(e.length/256),n=new Uint8Array(256*t);for(let t=0;t<e.length;t++){let r=e.charCodeAt(t)-32;n[t]=r>=0&&r<95?r:31}let r=new k(n,256,t,h,p);return r.minFilter=r.magFilter=x,r.generateMipmaps=!1,r.needsUpdate=!0,{texture:r,length:e.length}}var R=`
precision highp float;
precision highp int;
precision highp sampler2D;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1.0, 0.0)), c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// 0 = still code, 1 = this tile shows the photograph. A wave from the bloom outwards with an
// organic front; neighbouring tiles overlap in time, so the front is a soft gradient of tiles.
float revealAt(vec2 cell, vec2 uv, vec2 hero, float aspect, float reveal) {
  float d = length((uv - hero) * vec2(aspect, 1.0));
  float th = 0.55 * clamp(d / 0.75, 0.0, 1.0) + 0.3 * vnoise(cell * 0.09) + 0.05 * hash21(cell + 7.31);
  return smoothstep(th, th + 0.24, reveal * 1.15);
}
`,z=`
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,B=`
${R}
uniform sampler2D tPrev;
uniform sampler2D tSource;
uniform sampler2D tLily;
uniform float uDt;
uniform float uSettle; // 1 = start every covered cell as already written (after a resize)
in vec2 vUv;
layout(location = 0) out vec4 fragColor;
void main() {
  vec4 p = texture(tPrev, vUv);
  float age = p.r * 4.0;
  float gone = p.g * 4.0;
  float was = floor(p.b * 2.0 + 0.5);
  float cov = texture(tSource, vUv).a;
  float id = cov < 0.15 ? 0.0 : (texture(tLily, vUv).a > 0.25 ? 2.0 : 1.0); // empty / world / lily
  if (id < 0.5) {
    gone = min(gone + uDt, 3.99);
  } else {
    // newly covered, or covered by something else (the lily in front of the street): write it
    if (gone > 0.45 || abs(id - was) > 0.5) age = uSettle > 0.5 ? 3.0 : 0.0;
    gone = 0.0;
    age = min(age + uDt, 3.99);
    was = id;
  }
  fragColor = vec4(age / 4.0, gone / 4.0, was / 2.0, 1.0);
}
`,V=`
${R}
in vec2 position; // quad corner 0..1

uniform sampler2D tSource; // the scene at 2x2 texels per cell: linear HDR colour, alpha = coverage
uniform sampler2D tLily;   // the lily alone (alpha = lily coverage)
uniform sampler2D tMark;   // letters that must read (the shop sign), alpha = coverage
uniform float uMarkOn;     // 1 when tMark was rendered this frame
uniform sampler2D tState;
uniform sampler2D tCode;
uniform vec2 uGrid;        // columns, rows
uniform vec2 uCellPx;      // cell size in device pixels
uniform float uTime;
uniform float uMotion;     // 0 with prefers-reduced-motion
uniform float uExposure;
uniform float uSat;
uniform float uGain;
uniform float uWorldGain;  // the street stays quieter than the lily
uniform float uWorldExp;   // brightness -> glyph density of the street
uniform float uFlow;       // the teleport: the street's characters stream away from uHero
uniform float uFill;       // a faint body of colour under the street's characters
uniform float uSubset;     // 0 all cells, 1 all but the hero, 2 only the hero
uniform float uReveal;     // how far the lily has compiled into the photograph
uniform vec2 uHero;
uniform float uCodeLen;
uniform float uCodeMix;
uniform float uDust;
uniform float uRamp[48];   // 16 levels x 3 glyphs (atlas index)
uniform float uEdge[4];    // | / - \\

out vec2 vUv;
out vec3 vCol;
out float vA;
out vec3 vFill;

float codeGlyph(float i) {
  i = mod(i, uCodeLen);
  return texelFetch(tCode, ivec2(int(mod(i, 256.0)), int(i / 256.0)), 0).r * 255.0;
}

// coverage of the whole scene (x), compressed brightness (y), lily coverage (z)
vec3 probe(vec2 uv) {
  vec4 t = texture(tSource, uv);
  float l = dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)) * uExposure;
  return vec3(t.a, l / (1.0 + l), texture(tLily, uv).a);
}

float lineGlyph(vec2 g) {
  float a = mod(atan(g.x * uCellPx.y / uCellPx.x, -g.y) + 3.14159265, 3.14159265); // tangent, screen space
  int k = int(floor(a / 0.78539816 + 0.5)) % 4;
  return k == 0 ? uEdge[2] : k == 1 ? uEdge[1] : k == 2 ? uEdge[0] : uEdge[3];
}

void main() {
  int cols = int(uGrid.x);
  vec2 cell = vec2(float(gl_InstanceID % cols), float(gl_InstanceID / cols));
  float id = float(gl_InstanceID);
  vec2 uv = (cell + 0.5) / uGrid;
  vec2 px = 1.0 / uGrid;
  float h = hash21(cell);
  float h2 = hash21(cell + 19.17);

  vec4 s = texture(tSource, uv);
  float age = texture(tState, uv).r * 4.0;
  float cov = s.a;
  float lm = texture(tLily, uv).a;
  bool lily = lm > 0.25;

  // tone and hue under this cell
  vec3 c = s.rgb / max(cov, 1e-3) * uExposure;
  vec3 tm = c / (1.0 + c);
  float lum = dot(tm, vec3(0.2126, 0.7152, 0.0722));
  float v = lily ? max(clamp(pow(lum * 1.35, 0.55), 0.0, 1.0), 0.3) // the lily must always read
                 : clamp(pow(lum * uWorldExp, 0.85), 0.0, 1.0);      // the street: sparser than the lily
  vec3 hue = tm / max(max(tm.r, max(tm.g, tm.b)), 1e-3);

  // shape for line glyphs: the lily's own outline, or the street's outline against the sky
  vec3 pL = probe(uv - vec2(px.x, 0.0)), pR = probe(uv + vec2(px.x, 0.0));
  vec3 pD = probe(uv - vec2(0.0, px.y)), pU = probe(uv + vec2(0.0, px.y));
  vec3 pDL = probe(uv - px), pUR = probe(uv + px);
  vec3 pUL = probe(uv + vec2(-px.x, px.y)), pDR = probe(uv + vec2(px.x, -px.y));
  float sH, sV, sD, sA;
  if (lily) {
    sH = pL.z + pR.z; sV = pD.z + pU.z; sD = pDL.z + pUR.z; sA = pUL.z + pDR.z;
  } else {
    sH = pL.x + pR.x; sV = pD.x + pU.x; sD = pDL.x + pUR.x; sA = pUL.x + pDR.x;
  }
  float mx = max(max(sH, sV), max(sD, sA));
  float mn = min(min(sH, sV), min(sD, sA));

  float level = lily ? clamp((v - 0.3) / 0.7, 0.0, 1.0) : v;
  level = level * level * (3.0 - 2.0 * level); // more contrast in the mid tones
  float glyph = uRamp[int(floor(level * 15.999)) * 3 + int(h * 2.999)];
  if (!lily && v < 0.13) glyph = 0.0; // dark corners of the street stay empty
  if (cov > 0.25 && mx - mn > 0.85) {
    glyph = mx == sV ? uEdge[0] : mx == sD ? uEdge[1] : mx == sH ? uEdge[2] : uEdge[3];
  } else if (cov > 0.6) {
    // inner contours where the light changes sharply: tepal over tepal, window in a wall
    vec2 g = vec2(pR.y - pL.y + 0.5 * (pUR.y - pUL.y + pDR.y - pDL.y), pU.y - pD.y + 0.5 * (pUR.y + pUL.y - pDR.y - pDL.y));
    if (length(g) > (lily ? 0.16 + 0.25 * lum : 0.1 + 0.2 * lum)) glyph = lineGlyph(g);
  }

  // the shop sign must read: its letters in the densest glyphs and bright gold, and the fascia
  // right around them left empty — a dark halo instead of contour lines boxing every letter in
  bool mark = false, halo = false;
  if (uMarkOn > 0.5 && !lily) {
    // share of the cell's 2x2 texels inside a letter (linear filter at the cell centre); half
    // the cell or more is a letter cell — less would close the counters of O and R
    float mk = texture(tMark, uv).a;
    // the halo: two cells around the letters
    float near = 0.0;
    for (int k = 0; k < 12; k++) {
      vec2 o = k < 4 ? vec2(k == 0 ? -1.0 : k == 1 ? 1.0 : 0.0, k == 2 ? -1.0 : k == 3 ? 1.0 : 0.0)
             : k < 8 ? vec2(k % 2 == 0 ? -1.0 : 1.0, k < 6 ? -1.0 : 1.0)
                     : vec2(k == 8 ? -2.0 : k == 9 ? 2.0 : 0.0, k == 10 ? -2.0 : k == 11 ? 2.0 : 0.0);
      near = max(near, texture(tMark, uv + o * px).a);
    }
    if (mk > 0.45) {
      mark = true;
      glyph = uRamp[15 * 3 + int(h * 2.999)];
      v = max(v, 0.92);
    } else if (near > 0.2) {
      halo = true;
      glyph = 0.0;
    }
  }

  // writing: scrambled for a moment, then the engine's own source, then the drawing
  float code = codeGlyph(id + floor(uTime * 0.3 + h * 4.0) * 11.0);
  float writing = 1.0 - smoothstep(0.6, 1.1, age);
  if (code > 0.5 && (writing > 0.5 || (h2 < uCodeMix && !mark && !halo))) glyph = code; // letters stay letters
  if (age < 0.16 && uMotion > 0.5) glyph = 1.0 + floor(hash21(cell + floor(uTime * 24.0)) * 93.0);

  float vis = smoothstep(0.08, 0.35, cov) * smoothstep(0.0, 0.14, age);
  // the street is drawn in warm cream with the memory of its plaster colours; gold comes from light
  vec3 base = lily ? mix(vec3(1.0), hue, uSat) : mix(vec3(1.0, 0.92, 0.78), hue, uSat * 0.6);
  vec3 col = base * (0.25 + 0.95 * v) * uGain * (lily ? 1.0 : uWorldGain);
  float head = exp(-age * 7.0) * uMotion;                       // the write head glows briefly
  col = col * (1.0 + 0.35 * writing) + vec3(1.0, 0.9, 0.76) * head * (lily ? 0.9 : 0.35);

  // the open sky above the street: sparse, barely visible code
  if (cov < 0.08 && h < uDust) {
    float tw = 0.5 + 0.5 * sin(uTime * (0.4 + h2) + h * 40.0);
    glyph = codeGlyph(id * 7.0 + floor(uTime * 0.12 + h2 * 9.0));
    vis = 0.05 + 0.09 * tw;
    col = vec3(0.62, 0.6, 0.55);
  }

  // the lily compiles into the photograph: each glyph lights up once, shrinks and leaves its
  // tile to the photo. The street stays written in code.
  float aspect = (uGrid.x * uCellPx.x) / (uGrid.y * uCellPx.y);
  float rt = lm > 0.05 ? revealAt(cell, uv, uHero, aspect, uReveal) : 0.0;
  col *= 1.0 + 0.45 * sin(clamp(rt * 1.6, 0.0, 1.0) * 3.14159265);
  vis *= 1.0 - smoothstep(0.35, 0.9, rt);
  float scale = mix(1.0, 0.4, smoothstep(0.15, 0.9, rt));

  // teleport: the architecture's characters stream outwards from the door and dissolve
  vec2 flowOff = vec2(0.0);
  if (!lily && uFlow > 0.0) {
    vec2 fromC = (cell + 0.5) - uHero * uGrid;
    float f = uFlow * (0.55 + 0.9 * h);
    flowOff = normalize(fromC + 1e-3) * f * f * (4.0 + length(fromC) * 1.6);
    vis *= 1.0 - smoothstep(0.45, 1.0, uFlow * (0.75 + 0.5 * h2));
    col *= 1.0 + 1.2 * uFlow;
    scale *= 1.0 + uFlow * 0.6;
  }
  // (no body of colour in the sign's halo: there the glow of the letters bleeds into the cells)
  vec3 fill = lily || halo ? vec3(0.0) : base * (0.25 + 0.95 * v) * uFill * smoothstep(0.08, 0.35, cov) * (1.0 - uFlow);

  bool skip = (uSubset > 0.5 && uSubset < 1.5 && lily) || (uSubset > 1.5 && !lily);
  if (skip || ((vis < 0.004 || glyph < 0.5) && dot(fill, fill) < 1e-6)) {
    // collapse onto the cell's own centre: if the GPU decides this differently for the four
    // corners, a corner far off screen would stretch the triangle into a streak across the frame
    gl_Position = vec4((cell + 0.5) / uGrid * 2.0 - 1.0, 0.0, 1.0);
    vUv = vec2(0.0);
    vCol = vec3(0.0);
    vA = 0.0;
    vFill = vec3(0.0);
    return;
  }
  if (glyph < 0.5) vis = 0.0; // only the body of colour

  // motion: glyphs settle into place, then breathe a little
  float e = clamp(age / 0.55, 0.0, 1.0);
  e = 1.0 - (1.0 - e) * (1.0 - e) * (1.0 - e);
  vec2 dir = normalize(vec2(h - 0.5, h2 - 0.5) + 1e-4);
  vec2 off = dir * (1.0 - e) * (0.8 + 1.8 * h) * uMotion;
  off += (vec2(vnoise(cell * 0.11 + uTime * 0.2), vnoise(cell * 0.11 + 31.0 + uTime * 0.2)) - 0.5) * 0.3 * uMotion;

  vec2 corner = (position - 0.5) * scale + 0.5;
  vec2 p = (cell + corner + off + flowOff) / uGrid;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);

  float gc = mod(glyph, 16.0);
  float gr = floor(glyph / 16.0);
  vUv = vec2((gc + position.x) / 16.0, 1.0 - (gr + 1.0 - position.y) / 6.0);
  vCol = col;
  vA = vis;
  vFill = fill;
}
`,H=`
precision highp float;
uniform sampler2D tAtlas;
in vec2 vUv;
in vec3 vCol;
in float vA;
in vec3 vFill;
layout(location = 0) out vec4 fragColor;
void main() {
  float m = texture(tAtlas, vUv).r;
  fragColor = vec4(vCol * (m * vA) + vFill, 1.0);
}
`,U=`
${R}
uniform sampler2D tSource;
uniform float uPitch;   // elevation of the view direction (radians)
uniform float uFov;     // vertical field of view (radians)
uniform float uAmount;  // 0 inside the shop
in vec2 vUv;
layout(location = 0) out vec4 fragColor;
void main() {
  float e = uPitch + (vUv.y - 0.5) * uFov;
  vec3 haze = vec3(0.30, 0.15, 0.075);
  vec3 dusk = vec3(0.11, 0.075, 0.085);
  vec3 night = vec3(0.028, 0.036, 0.07);
  vec3 sky = e < 0.12 ? mix(haze * 0.55, haze, smoothstep(-0.25, 0.02, e)) : mix(mix(haze, dusk, smoothstep(0.02, 0.22, e)), night, smoothstep(0.22, 0.75, e));
  float empty = 1.0 - smoothstep(0.05, 0.5, texture(tSource, vUv).a);
  fragColor = vec4(sky * empty * uAmount, 1.0);
}
`,W=`
${R}
uniform sampler2D tPhoto;
uniform vec2 uGrid;
uniform vec2 uCellPx;
uniform vec2 uHero;
uniform float uReveal;
in vec2 vUv;
layout(location = 0) out vec4 fragColor;
void main() {
  vec2 cell = floor(vUv * uGrid);
  vec2 uv = (cell + 0.5) / uGrid;
  float aspect = (uGrid.x * uCellPx.x) / (uGrid.y * uCellPx.y);
  float m = smoothstep(0.3, 0.85, revealAt(cell, uv, uHero, aspect, uReveal));
  fragColor = texture(tPhoto, vUv) * m;
}
`,G=.6,ne=new E(0,.9975,0),re=class{constructor(e,t,n){this.r=e,this.pass=t,this.opt=n,this.cols=0,this.rows=0,this.targets=[],this.cur=0,this._clear=new E,this._settle=!1}async init(){this.atlas=await N({size:48}),this.code=L();let e=new v(new Float32Array([0,0,1,0,1,1,0,1]),2),t=this.geo=new a;t.setAttribute(`position`,e),t.setIndex([0,1,2,0,2,3]),t.instanceCount=0,t.boundingSphere=new C(new y,1e4),this.uniforms={tSource:{value:null},tLily:{value:null},tMark:{value:null},uMarkOn:{value:0},tState:{value:null},tCode:{value:this.code.texture},tAtlas:{value:this.atlas.texture},uGrid:{value:new s(1,1)},uCellPx:{value:new s(1,1)},uTime:{value:0},uMotion:{value:this.opt.motion},uExposure:{value:1},uSat:{value:this.opt.saturation??.6},uGain:{value:1.25},uWorldGain:{value:.9},uWorldExp:{value:1.6},uFlow:{value:0},uSubset:{value:0},uFill:{value:0},uReveal:{value:0},uHero:{value:new s(.5,.6)},uCodeLen:{value:this.code.length},uCodeMix:{value:.07},uDust:{value:.02},uRamp:{value:this.atlas.ramp},uEdge:{value:this.atlas.edges}},this.glyphMat=new l({glslVersion:c,uniforms:this.uniforms,vertexShader:V,fragmentShader:H,transparent:!0,blending:2,depthTest:!1,depthWrite:!1}),this.glyphs=new i(t,this.glyphMat),this.glyphs.frustumCulled=!1,this.glyphScene=new D,this.glyphScene.add(this.glyphs),this.stateMat=new l({glslVersion:c,uniforms:{tPrev:{value:null},tSource:this.uniforms.tSource,tLily:this.uniforms.tLily,uDt:{value:0},uSettle:{value:0}},vertexShader:z,fragmentShader:B,depthTest:!1,depthWrite:!1}),this.skyMat=new l({glslVersion:c,uniforms:{tSource:this.uniforms.tSource,uPitch:{value:0},uFov:{value:1},uAmount:{value:1}},vertexShader:z,fragmentShader:U,depthTest:!1,depthWrite:!1}),this.photoMat=new l({glslVersion:c,uniforms:{tPhoto:{value:null},uGrid:this.uniforms.uGrid,uCellPx:this.uniforms.uCellPx,uHero:this.uniforms.uHero,uReveal:this.uniforms.uReveal},vertexShader:z,fragmentShader:W,transparent:!0,blending:5,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205,depthTest:!1,depthWrite:!1})}layout(e,t,n,r,i){let a=i===`low`?1.3:1,s=Math.min(14,Math.max(7,Math.round(Math.min(e,t*.62)/44)))*a,c=Math.max(8,Math.round(e/(s*G))),l=Math.max(8,Math.round(t/s));if(this.uniforms.uCellPx.value.set(n/c,r/l),c===this.cols&&l===this.rows)return;let d=this.cols===0;this.cols=c,this.rows=l,this.uniforms.uGrid.value.set(c,l),this.geo.instanceCount=c*l;for(let e of this.targets)e.dispose();let f={type:this.opt.hdrType,depthBuffer:!1,minFilter:x,magFilter:x,generateMipmaps:!1},p={type:this.opt.hdrType,depthBuffer:!0,minFilter:u,magFilter:u,generateMipmaps:!1};this.state=[new o(c,l,f),new o(c,l,f)],this.source=new o(c*2,l*2,p),this.lily=new o(c*2,l*2,p),this.mark=new o(c*2,l*2,p),this.targets=[...this.state,this.source,this.lily,this.mark],this.uniforms.tSource.value=this.source.texture,this.uniforms.tLily.value=this.lily.texture,this.uniforms.tMark.value=this.mark.texture,this._initState(),this._settle=!d}_initState(){let e=this.r;e.getClearColor(this._clear);let t=e.getClearAlpha();e.setClearColor(ne,1);for(let t of this.state)e.setRenderTarget(t),e.clear(!0,!1,!1);e.setClearColor(this._clear,t),this.cur=0}renderSource(e,t,n=0,r=null,i=null){let a=this.r,o=e.background,s=t.layers.mask;e.background=null,a.getClearColor(this._clear);let c=a.getClearAlpha();a.setClearColor(0,0),a.setRenderTarget(this.source),a.clear(),a.render(e,t),a.setRenderTarget(this.lily),a.clear(),r&&(t.layers.mask=r.mask,e.overrideMaterial=r.material,a.render(e,t),e.overrideMaterial=null);let l=a.autoClear;a.autoClear=!1,t.layers.set(n),a.render(e,t),a.autoClear=l,this.uniforms.uMarkOn.value=i==null?0:1,i!=null&&(a.setRenderTarget(this.mark),a.clear(),t.layers.set(i),a.render(e,t)),t.layers.mask=s,a.setClearColor(this._clear,c),e.background=o}step(e){let t=this.stateMat.uniforms,n=this.state[this.cur],r=this.state[1-this.cur];t.tPrev.value=n.texture,t.uDt.value=e,t.uSettle.value=+!!this._settle,this.pass(this.stateMat,r),this._settle=!1,this.cur=1-this.cur,this.uniforms.tState.value=r.texture}drawSky(e,t,n=1){let r=this.skyMat.uniforms;r.uPitch.value=e,r.uFov.value=t,r.uAmount.value=n,this.pass(this.skyMat,this.r.getRenderTarget())}drawGlyphs(e){let t=this.r,n=t.autoClear;t.autoClear=!1,t.render(this.glyphScene,e),t.autoClear=n}drawPhoto(e){let t=this.r,n=t.autoClear;t.autoClear=!1,this.photoMat.uniforms.tPhoto.value=e,this.pass(this.photoMat,t.getRenderTarget()),t.autoClear=n}get instances(){return this.cols*this.rows}dispose(){var e,t,n,r,i,a,o;for(let e of this.targets)e.dispose();(e=this.geo)==null||e.dispose(),(t=this.glyphMat)==null||t.dispose(),(n=this.stateMat)==null||n.dispose(),(r=this.photoMat)==null||r.dispose(),(i=this.skyMat)==null||i.dispose(),(a=this.atlas)==null||a.dispose(),(o=this.code)==null||o.texture.dispose()}};function K(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new f;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=q(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=q(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function q(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new v(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var J={ochre:`#c9944f`,sienna:`#b0603b`,naples:`#dcc07f`,pompeii:`#9b3f2e`,cream:`#e2d3b0`,sage:`#a8a58e`,stone:`#8f8a80`,cornice:`#e6dcc4`,shutter:`#3d5a3b`,shutterDark:`#2c4430`,glass:`#1c1f22`,shopGlass:`#2c3a40`,shopFrame:`#22362a`,wood:`#6b4a2e`,zinc:`#8c9096`,iron:`#2a2826`,street:`#2a2826`,sidewalk:`#46423b`,rail:`#b9b6ae`,stem:`#5c7d3c`},Y=13,X=10.5,Z=-8.5,Q=16,$=15.2;function ie(r,a={}){let o=!!a.world,s={},c=(e,t,n=`plaster`)=>{e.deleteAttribute(`uv`);let r=e.attributes.position.count,i=new E(t),a=new Float32Array(r*3);for(let e=0;e<r;e++)a[e*3]=i.r,a[e*3+1]=i.g,a[e*3+2]=i.b;e.setAttribute(`color`,new v(a,3)),(s[n]||(s[n]=[])).push(e.index?e.toNonIndexed():e)},l=new te,u=new ee,f=(e,t,n,r,i,a,o,s)=>{let l=new w(Math.abs(r-e),Math.abs(i-t),Math.abs(a-n));l.translate((e+r)/2,(t+i)/2,(n+a)/2),c(l,o,s)},p=(e,n,r,i,a,o,s)=>{let d=new w(e,n,r);d.applyMatrix4(l.compose(new y(...i),u.setFromEuler(new t(...a)),new y(1,1,1))),c(d,o,s)},m=e(1863);{let e=new O(150,19.5,60,12);e.rotateX(-Math.PI/2),e.translate(0,0,3.75),e.deleteAttribute(`uv`);let t=e.attributes.position.count,n=new Float32Array(t*3),r=new E(J.street);for(let e=0;e<t;e++){let t=.9+m()*.16;n[e*3]=r.r*t,n[e*3+1]=r.g*t,n[e*3+2]=r.b*t}e.setAttribute(`color`,new v(n,3)),(s.plaster||(s.plaster=[])).push(e.toNonIndexed())}f(-75,0,Z,75,.5,-6,J.sidewalk),f(-75,0,13.5,75,.5,Q,J.sidewalk),f(-75,.5,-6.1,75,.62,-5.9,J.cornice),f(-75,.5,13.4,75,.62,13.6,J.cornice);for(let e of[5.2,6.7,9.2,10.7])f(-75,0,e-.09,75,.06,e+.09,J.rail);for(let e of[5.95,9.95])f(-75,19.5,e-.05,75,19.6,e+.05,J.iron);for(let e=-65;e<75;e+=30)f(e-.05,19.4,Z,e+.05,19.5,Q,J.iron);let h=[J.ochre,J.sienna,J.naples,J.pompeii,J.cream,J.sage],x=(e,t,n,r,i,a,s,c)=>{let l=Math.max(1,Math.floor((t-e)/5.2)),u=(t-e)/l;for(let t=0;t<l;t++){let l=e+u*(t+.5),d=e=>n+r*e;f(l-1.5-.45,i-.6,d(0),l+1.5+.45,i+a+.5,d(.18),J.cornice),m()<c?f(l-1.5,i,d(.18),l+1.5,i+a,d(.32),s):(o&&m()<.24?f(l-1.5,i,d(.18),l+1.5,i+a,d(.24),`#ffcf8a`,`glow`):f(l-1.5,i,d(.18),l+1.5,i+a,d(.24),J.glass),f(l-1.5-1.55,i,d(.05),l-1.5-.05,i+a,d(.3),s),f(l+1.5+.05,i,d(.05),l+1.5+1.55,i+a,d(.3),s)),f(l-1.5-.6,i-.95,d(0),l+1.5+.6,i-.6,d(.55),J.cornice)}},C=(e,t,n,r,i)=>{let a=e=>t+n*e;f(e-i/2,r-.45,a(0),e+i/2,r,a(1.7),J.stone),f(e-i/2,r+2.9,a(1.55),e+i/2,r+3.1,a(1.7),J.iron);for(let t=e-i/2+.2;t<=e+i/2-.1;t+=.45)f(t-.05,r,a(1.6),t+.05,r+2.9,a(1.66),J.iron)},T=(e,t,n,r,i,a,s=!1)=>{let c=n-r*10,l=Y+i*X;f(e,s&&o?$:0,Math.min(n,c),t,l,Math.max(n,c),a);let u=e=>n+r*e;if(s&&o||f(e,.5,u(0),t,2.6,u(.25),J.stone),!s){let n=(e+t)/2+(m()-.5)*(t-e)*.3;if(f(n-2.2,.5,u(.02),n+2.2,9.5,u(.2),J.wood),f(n-2.8,9.5,u(0),n+2.8,10.4,u(.3),J.cornice),t-e>13){let r=n<(e+t)/2?t-4.5:e+4.5;f(r-3,2.6,u(.02),r+3,9,u(.2),J.shopGlass)}}s&&o?f(e,$,u(0),t,15.649999999999999,u(.6),J.cornice):f(e,12.4,u(0),t,Y,u(.5),J.cornice);for(let n=1;n<i;n++)f(e,Y+n*X-.35,u(0),t,Y+n*X,u(.3),J.cornice);f(e-.2,l-1.6,u(0),t+.2,l,u(1.6),J.cornice);let d=m()<.7?J.shutter:J.shutterDark;for(let a=0;a<i;a++){let i=Y+a*X+2.6;x(e+.8,t-.8,n,r,i,6,d,.25),a===0&&t-e>12&&C((e+t)/2,n,r,i-1,Math.min(9,(t-e)*.55))}},D=(e,t,n,r)=>{for(let i=0;i<n.length-1;i++){let a=h[(i*3+(t>0?0:2))%h.length],s=o?i===r?5:4+Math.floor(m()*3):i===r?4:3+Math.floor(m()*3);T(n[i],n[i+1],e,t,s,i===r?J.naples:a,i===r)}};if(D(Z,1,[-75,-56,-40,-26,-11,11,25,41,58,75],4),D(Q,-1,[-75,-58,-43,-27,-12,4,18,34,52,75],-1),o)for(let[e,t]of[[Z,1],[Q,-1]])for(let n=-66;n<=66;n+=16){if(Math.abs(n)<13)continue;let r=n=>e+t*n;f(n-.08,10.2,r(0),n+.08,10.4,r(1.4),J.iron),f(n-.45,8.6,r(1),n+.45,10.1,r(1.9),`#ffd38a`,`glow`)}let k=e=>Z+e;if(o){let e=(e,t,n,r)=>{f(e,t,k(-.3),n,r,k(.35),J.shopFrame),f(e,t,k(-.3),n,r,k(.35),J.shopFrame,`occ`)};e(-10.5,.5,-9.4,$),e(9.4,.5,10.5,$),e(-2.6,.5,-1.8,9.6),e(1.8,.5,2.6,9.6),e(-9.4,.5,-2.6,2.4),e(2.6,.5,9.4,2.4),e(-10.5,9.6,10.5,$),f(-9.4,2.3,k(-.1),-2.6,2.4,k(.6),J.cornice),f(2.6,2.3,k(-.1),9.4,2.4,k(.6),J.cornice)}else f(-10.5,.5,k(0),10.5,11.5,k(.35),J.shopFrame),f(-9.4,2.4,k(.35),-2.6,9.6,k(.45),J.shopGlass),f(2.6,2.4,k(.35),9.4,9.6,k(.45),J.shopGlass),f(-1.8,.5,k(.35),1.8,9.6,k(.42),J.wood),f(-1.4,4.6,k(.42),1.4,9,k(.48),J.shopGlass);if(!o)for(let e=0;e<14;e++)p(1.5,.15,4.4,[-10.5+(e+.5)*1.5,11.2,k(2.1)],[.38,0,0],e%2?J.cream:J.shutter);o||p(21,.9,.12,[0,10,k(4.1)],[0,0,0],J.shutter);for(let e of[-11.6,11.6])f(e-.1,8.6,k(0),e+.1,8.8,k(1.2),J.iron),f(e-.5,7.2,k(.9),e+.5,8.7,k(1.9),`#ffd38a`,`glow`);let A=[],j=r.map(e=>e.id),M=o?[]:[{x:-2.05,ids:j.slice(0,4)},{x:-1.15,ids:j.slice(4)}];for(let e of M)e.ids.forEach((t,n)=>{var a,o;let s=r.find(e=>e.id===t),l=e.x+n%2*.08,u=.3+n*.75,d=-3.6-n*.45;f(l-.45,u-.12,d-.4,l+.45,u,d+.4,J.wood),f(l-.45,0,d-.04,l-.37,u,d+.04,J.wood),f(l+.37,0,d-.04,l+.45,u,d+.04,J.wood);let h=new _(.42,.34,.8,12,1,!0);h.translate(l,u+.4,d),c(h,J.zinc);let g=(s==null||(a=s.colors)==null?void 0:a.base)??`#ffffff`,v=(s==null||(o=s.colors)==null?void 0:o.throat)??g;for(let e=0;e<5;e++){let t=e/5*Math.PI*2+n,r=.14+m()*.12,i=.9+m()*.5,a=l+Math.sin(t)*.18,o=d+Math.cos(t)*.18,s=a+Math.sin(t)*r*i,f=o+Math.cos(t)*r*i,h=u+.6+i;p(.05,i,.05,[(a+s)/2,u+.6+i/2,(o+f)/2],[Math.cos(t)*r,0,-Math.sin(t)*r],J.stem);let _=new S(.4,0);_.scale(1.15,.6,1.15),_.translate(s,h,f),c(_,g);let y=new S(.1,0);y.translate(s,h+.14,f),c(y,v)}let y=new i(new w(.85,.74,.9));y.position.set(l,u+.75,d),y.userData.species=t,A.push(y)});let N=new b(new y(0,-1,0),1e4),P={plaster:new g({vertexColors:!0,roughness:.92,metalness:0,clippingPlanes:[N]}),glow:new g({vertexColors:!0,roughness:.6,emissive:new E(`#ffbf66`),emissiveIntensity:1.6,clippingPlanes:[N]})},F=new n;F.name=`MilanAlley`;for(let[e,t]of Object.entries(s)){let n=K(t,!1);for(let e of t)e.dispose();let r=new i(n,P[e]||P.plaster);r.frustumCulled=!1,e===`occ`&&(r.userData.occluder=!0),F.add(r)}let I=new b(new y(-1,0,0),1e4),L=o?ae():oe(),R=new g({map:L,emissiveMap:L,emissive:new E(`#e0ad4f`),emissiveIntensity:o?2.4:.9,roughness:.4,metalness:.6,alphaTest:.5,side:2,clippingPlanes:[N,I]}),z=o?new d({map:L,alphaTest:.5,side:2,clippingPlanes:[N,I]}):null;if(o){let e=new i(new O(12,5.1),R);e.position.set(0,12.4,k(.37)),F.add(e);let t=new i(e.geometry,z);t.position.copy(e.position),t.userData.mark=!0,t.frustumCulled=!1,F.add(t)}else for(let[e,t]of[[-6,0],[6,1]]){let n=new i(new O(6.2,2.2),R);n.position.set(e,6.4,k(.5));let r=n.geometry.attributes.uv;for(let e=0;e<r.count;e++)r.setX(e,r.getX(e)*.5+t*.5);F.add(n)}let B=null;if(o){let e=[],t=(t,n,r,i,a,o,s)=>{let c=new w(i-t,a-n,o-r);c.translate((t+i)/2,(n+a)/2,(r+o)/2),c.deleteAttribute(`uv`);let l=new E(s),u=c.attributes.position.count;c.setAttribute(`color`,new v(new Float32Array(u*3).map((e,t)=>[l.r,l.g,l.b][t%3]),3)),e.push(c.toNonIndexed())};t(0,0,-.12,3.6,9.1,.12,J.wood),t(.45,4.2,-.16,3.15,8.5,.16,J.shopGlass),t(.45,1,.12,3.15,3.6,.18,J.shopFrame),t(2.95,4,.12,3.1,4.6,.4,`#c8a050`),B=new n,B.position.set(-1.8,.5,k(0)),B.add(new i(K(e,!1),P.plaster));for(let t of e)t.dispose();F.add(B)}F.traverse(e=>{e.layers.set(e.userData.occluder?4:e.userData.mark?5:1),e.castShadow=!1,e.receiveShadow=!1}),B==null||B.traverse(e=>e.layers.enable(4));let V=new n;A.length&&V.add(...A),V.updateMatrixWorld(!0);let H=new i(new w(21,12,1.2));return H.position.set(0,6.5,k(.2)),H.updateMatrixWorld(!0),{group:F,hits:A,entrance:H,setBuild(e){N.constant=e>=1?1e4:-.5+e*75},setSign(e){I.constant=e>=1?1e4:-6+e*12},setDoor(e){B&&(B.rotation.y=e*1.65)},doorCenter:[0,5,Z],shopZ:Z,dispose(){F.traverse(e=>{var t;return(t=e.geometry)==null?void 0:t.dispose()});for(let e of Object.values(P))e.dispose();R.dispose(),z==null||z.dispose(),L.dispose();for(let e of A)e.geometry.dispose();H.geometry.dispose()}}}function ae(){let e=document.createElement(`canvas`);e.width=1200,e.height=510;let t=e.getContext(`2d`);t.fillStyle=`#fff`,t.textAlign=`center`,t.textBaseline=`middle`,t.strokeStyle=`#fff`,t.lineJoin=`round`,t.textAlign=`left`;let n=(e,n,r,i,a)=>{t.font=`700 ${r}px "Bodoni 72", "Bodoni MT", Didot, "Playfair Display", Georgia, "Times New Roman", serif`,t.lineWidth=a;let o=[...e].map(e=>t.measureText(e).width),s=o.reduce((e,t)=>e+t,0)+i*(e.length-1),c=Math.min(1,1150/s),l=600-s*c/2;[...e].forEach((e,r)=>{t.save(),t.translate(l,n),t.scale(c,1),t.fillText(e,0,0),t.strokeText(e,0,0),t.restore(),l+=(o[r]+i)*c})};n(`LILY`,158,270,44,7),n(`FIORI`,402,230,50,7);let r=new T(e);return r.colorSpace=m,r}function oe(){let e=document.createElement(`canvas`);e.width=1024,e.height=192;let t=e.getContext(`2d`);t.fillStyle=`#fff`,t.textAlign=`center`,t.textBaseline=`middle`,t.font=`300 150px "Cormorant Garamond", Georgia, serif`,t.fillText(`LILY`,256,104),t.font=`300 120px "Cormorant Garamond", Georgia, serif`,t.fillText(`FIORI`,768,104);let n=new T(e);return n.colorSpace=m,n}export{K as n,re as r,ie as t};
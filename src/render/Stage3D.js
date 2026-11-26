// Stage3D — the WebGL (three.js) renderer. Loaded as a separate chunk so the intro paints instantly.
// Draw calls: background, stem, leaves, petals, stamens/pistil, ambient motes, sparks (= 7).

import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  Points,
  ShaderMaterial,
  CanvasTexture,
  Color,
  Vector2,
  Vector3,
  Sphere,
  DoubleSide,
  AdditiveBlending,
  DynamicDrawUsage,
  SRGBColorSpace,
  NeutralToneMapping,
  ClampToEdgeWrapping,
  LinearMipmapLinearFilter,
  LinearFilter,
} from 'three';
import { plantVert, plantFrag, bgVert, bgFrag, ambientVert, pointFrag, burstVert } from './shaders.js';
import { paintPetal, paintLeaf, paintStem } from './textures.js';
import { AMBIENT_BOX } from '../controllers/ParticleController.js';

function geometryFrom(buf) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(buf.pos, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('normal', new BufferAttribute(buf.nrm, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('aColor', new BufferAttribute(buf.col, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('uv', new BufferAttribute(buf.uv, 2));
  g.setIndex(new BufferAttribute(buf.index, 1));
  g.boundingSphere = new Sphere(new Vector3(0, 1.4, 0), 4);
  return g;
}

export class Stage3D {
  constructor(canvas, flower, particles, perf, cam) {
    this.canvas = canvas;
    this.flower = flower;
    this.particles = particles;
    this.perf = perf;
    this.cam = cam;
    this.kind = 'webgl';
    this.disposables = [];
    this.onContextLost = null;
    this._lost = (e) => {
      e.preventDefault();
      this.onContextLost?.();
    };
    this._h = [0, 0, 0];
  }

  async init(progress = () => {}) {
    const q = this.perf.q;
    const r = (this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: q.antialias,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    }));
    if (!r.capabilities.isWebGL2) throw new Error('WebGL2 required');
    this.canvas.addEventListener('webglcontextlost', this._lost, false);
    r.setPixelRatio(this.perf.dpr);
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.setClearColor(0x080a09, 1);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(38, 1, 0.05, 40);
    progress(0.55);

    // ---- textures -------------------------------------------------------------------
    const tex = (c, aniso) => {
      const t = new CanvasTexture(c);
      t.colorSpace = SRGBColorSpace;
      t.wrapS = t.wrapT = ClampToEdgeWrapping;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.anisotropy = Math.min(aniso, r.capabilities.getMaxAnisotropy());
      this.disposables.push(t);
      return t;
    };
    const petalTex = tex(paintPetal(), 4);
    const leafTex = tex(paintLeaf(), 2);
    const stemTex = tex(paintStem(), 1);
    const whiteCanvas = document.createElement('canvas');
    whiteCanvas.width = whiteCanvas.height = 4;
    const wc = whiteCanvas.getContext('2d');
    wc.fillStyle = '#fff';
    wc.fillRect(0, 0, 4, 4);
    const whiteTex = tex(whiteCanvas, 1);
    progress(0.65);

    // ---- shared lights ----------------------------------------------------------------
    this.light = {
      uKeyDir: { value: new Vector3(-0.55, 0.78, 0.6).normalize() },
      uKeyCol: { value: new Color(1.0, 0.92, 0.78).multiplyScalar(1.32) },
      uBackDir: { value: new Vector3(0.62, 0.45, -0.75).normalize() },
      uBackCol: { value: new Color(0.72, 0.85, 0.76) },
      uSky: { value: new Color(0.12, 0.16, 0.14) },
      uGround: { value: new Color(0.02, 0.045, 0.03) },
      uMature: { value: 0 },
    };
    const mat = (map, o) => {
      const m = new ShaderMaterial({
        uniforms: {
          ...this.light,
          uMap: { value: map },
          uBudTint: { value: new Color(...(o.budTint || [1, 1, 1])) },
          uBackTint: { value: new Color(...(o.backTint || [1, 1, 1])) },
          uTwoSided: { value: o.twoSided ? 1 : 0 },
          uTrans: { value: o.trans },
          uSpec: { value: o.spec },
          uGloss: { value: o.gloss },
          uSheen: { value: o.sheen },
          uSparkle: { value: o.sparkle || 0 },
          uAOLen: { value: o.aoLen || 0.0001 },
          uAOMin: { value: o.aoMin ?? 1 },
        },
        vertexShader: plantVert,
        fragmentShader: plantFrag,
        side: DoubleSide,
      });
      this.disposables.push(m);
      return m;
    };

    const model = this.flower.model;
    const add = (buf, material, order) => {
      const g = geometryFrom(buf);
      this.disposables.push(g);
      const mesh = new Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      mesh.matrixAutoUpdate = false;
      this.scene.add(mesh);
      return mesh;
    };
    this.stemMesh = add(model.stem, mat(stemTex, { trans: 0.12, spec: 0.22, gloss: 34, sheen: 0.28 }), 1);
    this.leafMesh = add(
      model.leaves,
      mat(leafTex, { twoSided: true, trans: 0.32, spec: 0.38, gloss: 44, sheen: 0.18, aoLen: 0.15, aoMin: 0.55, backTint: [1.25, 1.3, 1.15] }),
      2,
    );
    this.petalMesh = add(
      model.petals,
      mat(petalTex, {
        twoSided: true,
        trans: 0.55,
        spec: 0.17,
        gloss: 30,
        sheen: 0.22,
        sparkle: 0.55,
        aoLen: 0.3,
        aoMin: 0.42,
        budTint: [0.6, 0.78, 0.46],
        backTint: [0.93, 0.96, 0.88],
      }),
      3,
    );
    this.partsMesh = add(model.parts, mat(whiteTex, { trans: 0.2, spec: 0.35, gloss: 30, sheen: 0.18 }), 4);
    progress(0.75);

    // ---- background -----------------------------------------------------------------------
    const bgGeo = new BufferGeometry();
    bgGeo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.bgMat = new ShaderMaterial({
      uniforms: {
        uRes: { value: new Vector2(1, 1) },
        uHead: { value: new Vector2(0.5, 0.6) },
        uTime: { value: 0 },
        uTrans: { value: 0 },
        uGlow: { value: 0 },
      },
      vertexShader: bgVert,
      fragmentShader: bgFrag,
      depthTest: false,
      depthWrite: false,
    });
    const bg = new Mesh(bgGeo, this.bgMat);
    bg.frustumCulled = false;
    bg.renderOrder = -10;
    this.scene.add(bg);
    this.disposables.push(bgGeo, this.bgMat);

    // ---- ambient particles -------------------------------------------------------------
    const P = this.particles;
    const ag = new BufferGeometry();
    ag.setAttribute('position', new BufferAttribute(new Float32Array(P.ambientCount * 3), 3));
    ag.setAttribute('aSeed', new BufferAttribute(P.ambient, 4));
    ag.boundingSphere = new Sphere(new Vector3(0, 1.5, 0), 6);
    this.ambientMat = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWind: { value: 0 },
        uFade: { value: 0 },
        uSize: { value: 5.5 },
        uPixelRatio: { value: this.perf.dpr },
        uFocus: { value: 4 },
        uBoxMin: { value: new Vector3(...AMBIENT_BOX.min) },
        uBoxSize: { value: new Vector3(...AMBIENT_BOX.size) },
      },
      vertexShader: ambientVert,
      fragmentShader: pointFrag,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.ambient = new Points(ag, this.ambientMat);
    this.ambient.frustumCulled = false;
    this.ambient.renderOrder = 20;
    this.scene.add(this.ambient);
    this.disposables.push(ag, this.ambientMat);

    // ---- touch sparks --------------------------------------------------------------------
    const bgm = new BufferGeometry();
    bgm.setAttribute('position', new BufferAttribute(new Float32Array(P.burstCount * 3), 3));
    this.bOrigin = new BufferAttribute(P.origin, 3).setUsage(DynamicDrawUsage);
    this.bVel = new BufferAttribute(P.vel, 3).setUsage(DynamicDrawUsage);
    this.bBirth = new BufferAttribute(P.birth, 1).setUsage(DynamicDrawUsage);
    bgm.setAttribute('aOrigin', this.bOrigin);
    bgm.setAttribute('aVel', this.bVel);
    bgm.setAttribute('aBirth', this.bBirth);
    bgm.setAttribute('aSeed', new BufferAttribute(P.seed, 1));
    bgm.boundingSphere = new Sphere(new Vector3(0, 1.5, 0), 6);
    this.burstMat = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: this.perf.dpr } },
      vertexShader: burstVert,
      fragmentShader: pointFrag,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.bursts = new Points(bgm, this.burstMat);
    this.bursts.frustumCulled = false;
    this.bursts.renderOrder = 21;
    this.scene.add(this.bursts);
    this.disposables.push(bgm, this.burstMat);

    // compile every shader now (during the intro), not on the first animated frame
    this.resize(this.cam.width, this.cam.height);
    await new Promise((res) => requestAnimationFrame(res));
    if (r.compileAsync) await r.compileAsync(this.scene, this.camera);
    else r.compile(this.scene, this.camera);
    progress(0.9);
  }

  setPixelRatio(dpr) {
    this.renderer.setPixelRatio(dpr);
    this.ambientMat.uniforms.uPixelRatio.value = dpr;
    this.burstMat.uniforms.uPixelRatio.value = dpr;
    this.resize(this.cam.width, this.cam.height);
  }

  resize(w, h) {
    if (!this.renderer) return;
    this.renderer.setSize(w, h, false);
    const v = new Vector2();
    this.renderer.getDrawingBufferSize(v);
    this.bgMat.uniforms.uRes.value.copy(v);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  setParticleFactor(f) {
    const n = Math.max(12, Math.floor(this.particles.ambientCount * f));
    this.ambient.geometry.setDrawRange(0, n);
  }

  render(f) {
    const { state, time } = f;
    const cam = this.cam;
    const model = this.flower.model;
    const fovDeg = (cam.fov * 180) / Math.PI;
    if (this.camera.fov !== fovDeg) {
      this.camera.fov = fovDeg;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    this.camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);

    // geometry was rewritten by the model this frame
    for (const m of [this.stemMesh, this.leafMesh, this.petalMesh, this.partsMesh]) {
      const g = m.geometry;
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
    }
    this.stemMesh.geometry.attributes.aColor.needsUpdate = true;
    const headVisible = model.head.s > 0.002;
    this.petalMesh.visible = headVisible;
    this.partsMesh.visible = headVisible;
    this.light.uMature.value = state.mature;

    // background follows the bloom on screen
    const h = this._h;
    const hc = model.headCenter;
    cam.project(hc[0], hc[1] - 0.05, hc[2], h);
    const bu = this.bgMat.uniforms;
    bu.uHead.value.set(h[0] / cam.width, 1 - h[1] / cam.height);
    bu.uTime.value = time;
    bu.uTrans.value = state.transition;
    bu.uGlow.value = state.glow;

    const au = this.ambientMat.uniforms;
    au.uTime.value = time;
    au.uWind.value = this.flower.sim.windOffset;
    au.uFade.value = state.particles;
    au.uFocus.value = Math.hypot(cam.pos[0] - hc[0], cam.pos[1] - hc[1], cam.pos[2] - hc[2]);

    if (this.particles.dirty) {
      this.bOrigin.needsUpdate = true;
      this.bVel.needsUpdate = true;
      this.bBirth.needsUpdate = true;
      this.particles.dirty = false;
    }
    this.burstMat.uniforms.uTime.value = time;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this._lost, false);
    for (const d of this.disposables) d.dispose?.();
    this.disposables.length = 0;
    this.renderer?.dispose();
    this.renderer = null;
  }
}

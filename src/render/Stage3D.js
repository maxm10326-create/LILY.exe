// Stage3D — WebGL2 renderer (three.js), loaded as its own chunk so the intro paints instantly.
//
// Frame: shadow depth (key light) -> HDR scene with MSAA -> bloom (dual-filter mip chain)
//        -> composite (Khronos neutral tone mapping, mood grading, vignette, grain).
// Quality scales with the device: MSAA samples, shadow resolution and bloom depth.

import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  OrthographicCamera,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  Points,
  ShaderMaterial,
  CanvasTexture,
  Color,
  Vector2,
  Vector3,
  Matrix4,
  Sphere,
  DoubleSide,
  AdditiveBlending,
  DynamicDrawUsage,
  SRGBColorSpace,
  LinearSRGBColorSpace,
  NoToneMapping,
  ClampToEdgeWrapping,
  LinearMipmapLinearFilter,
  LinearFilter,
  NearestFilter,
  WebGLRenderTarget,
  HalfFloatType,
  UnsignedByteType,
  DepthTexture,
  UnsignedIntType,
} from 'three';
import {
  plantVert,
  plantFrag,
  petalVert,
  petalFrag,
  depthVert,
  depthFrag,
  bgVert,
  bgFrag,
  ambientVert,
  pointFrag,
  burstVert,
  fsVert,
  downFrag,
  upFrag,
  compositeFrag,
} from './shaders.js';
import { paintLeaf, paintStem } from './textures.js';
import { AMBIENT_BOX } from '../controllers/ParticleController.js';

const FULLSCREEN_TRI = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);

function geometryFrom(buf, extra) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(buf.pos, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('normal', new BufferAttribute(buf.nrm, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('aColor', new BufferAttribute(buf.col, 3).setUsage(DynamicDrawUsage));
  g.setAttribute('uv', new BufferAttribute(buf.uv, 2));
  if (extra) g.setAttribute('aSeed', new BufferAttribute(extra, 1));
  g.setIndex(new BufferAttribute(buf.index, 1));
  g.boundingSphere = new Sphere(new Vector3(0, 1.4, 0), 4);
  return g;
}

const setC = (color, rgb, k = 1) => color.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k);

export class Stage3D {
  constructor(canvas, flower, particles, perf, cam, look) {
    this.canvas = canvas;
    this.flower = flower;
    this.particles = particles;
    this.perf = perf;
    this.cam = cam;
    this.look = look;
    this.kind = 'webgl';
    this.disposables = [];
    this.targets = [];
    this.onContextLost = null;
    this._lost = (e) => {
      e.preventDefault();
      this.onContextLost?.();
    };
    this._h = [0, 0, 0];
    this._size = new Vector2();
    this._bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  }

  async init(progress = () => {}) {
    const r = (this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
    }));
    if (!r.capabilities.isWebGL2) throw new Error('WebGL2 required');
    this.canvas.addEventListener('webglcontextlost', this._lost, false);
    r.setPixelRatio(this.perf.dpr);
    r.outputColorSpace = LinearSRGBColorSpace; // the composite pass writes sRGB itself
    r.toneMapping = NoToneMapping;
    r.autoClear = true;
    r.setClearColor(0x000000, 1);

    const ext = r.extensions;
    this.hdrType = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float') ? HalfFloatType : UnsignedByteType;
    this._applyTier();

    this.scene = new Scene();
    this.camera = new PerspectiveCamera(38, 1, 0.05, 40);
    progress(0.55);

    // ---- textures (leaf + stem painted on canvas; petals are fully procedural)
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
    const leafTex = tex(paintLeaf(), 4);
    const stemTex = tex(paintStem(), 2);
    const wc = document.createElement('canvas');
    wc.width = wc.height = 4;
    const wctx = wc.getContext('2d');
    wctx.fillStyle = '#fff';
    wctx.fillRect(0, 0, 4, 4);
    const whiteTex = tex(wc, 1);

    // ---- shared light + shadow uniforms
    this.shadowSize = this.tier.shadow;
    this._makeShadow();
    this.light = {
      uKeyDir: { value: new Vector3(-0.55, 0.78, 0.62).normalize() },
      uKeyCol: { value: new Color(1, 0.92, 0.8) },
      uBackDir: { value: new Vector3(0.62, 0.45, -0.75).normalize() },
      uBackCol: { value: new Color(0.7, 0.85, 0.76) },
      uSky: { value: new Color(0.12, 0.16, 0.14) },
      uGround: { value: new Color(0.02, 0.045, 0.03) },
      uTime: { value: 0 },
      uShadowMap: { value: this.shadowRT.depthTexture },
      uShadowMatrix: { value: new Matrix4() },
      uShadowTexel: { value: new Vector2(1 / this.shadowSize, 1 / this.shadowSize) },
      uShadowOn: { value: 1 },
    };
    const plantMat = (map, o) => {
      const m = new ShaderMaterial({
        uniforms: {
          ...this.light,
          uMap: { value: map },
          uBackTint: { value: new Color(...(o.backTint || [1, 1, 1])) },
          uTwoSided: { value: o.twoSided ? 1 : 0 },
          uTrans: { value: o.trans },
          uSpec: { value: o.spec },
          uGloss: { value: o.gloss },
          uSheen: { value: o.sheen },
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
    this.petalMat = new ShaderMaterial({
      uniforms: {
        ...this.light,
        uPetal: { value: new Color() },
        uTip: { value: new Color() },
        uEdge: { value: new Color() },
        uCenter: { value: new Color() },
        uRib: { value: new Color() },
        uSpot: { value: new Color() },
        uBud: { value: new Color() },
        uTipAmt: { value: 0 },
        uEdgeAmt: { value: 0 },
        uEdgeW: { value: 0.3 },
        uRibAmt: { value: 0.7 },
        uSpots: { value: 0 },
        uSpotSize: { value: 1 },
        uVeins: { value: 0.5 },
        uPapillae: { value: 0.7 },
        uGlitter: { value: 0.5 },
        uMature: { value: 0 },
      },
      vertexShader: petalVert,
      fragmentShader: petalFrag,
      side: DoubleSide,
    });
    this.disposables.push(this.petalMat);

    const model = this.flower.model;
    const add = (buf, material, order, extra) => {
      const g = geometryFrom(buf, extra);
      this.disposables.push(g);
      const mesh = new Mesh(g, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      mesh.matrixAutoUpdate = false;
      mesh.layers.enable(1); // casts shadows
      this.scene.add(mesh);
      return mesh;
    };
    this.stemMesh = add(model.stem, plantMat(stemTex, { trans: 0.12, spec: 0.22, gloss: 34, sheen: 0.18 }), 1);
    this.leafMesh = add(
      model.leaves,
      plantMat(leafTex, { twoSided: true, trans: 0.42, spec: 0.42, gloss: 48, sheen: 0.14, aoLen: 0.15, aoMin: 0.55, backTint: [1.25, 1.3, 1.15] }),
      2,
    );
    this.petalMesh = add(model.petals, this.petalMat, 3, model.petals.seed);
    this.partsMesh = add(model.parts, plantMat(whiteTex, { trans: 0.25, spec: 0.4, gloss: 30, sheen: 0.12 }), 4);
    // thin stamens would only smudge the petals with blurry shadows: they receive, but do not cast
    this.partsMesh.layers.disable(1);
    progress(0.68);

    // ---- background
    const bgGeo = new BufferGeometry();
    bgGeo.setAttribute('position', new BufferAttribute(FULLSCREEN_TRI.slice(), 3));
    this.bgMat = new ShaderMaterial({
      uniforms: {
        uRes: { value: new Vector2(1, 1) },
        uHead: { value: new Vector2(0.5, 0.6) },
        uTime: { value: 0 },
        uTrans: { value: 0 },
        uGlow: { value: 0 },
        uBokehAmt: { value: 1 },
        uTop: { value: new Color() },
        uMid: { value: new Color() },
        uGlowC: { value: new Color() },
        uHaze: { value: new Color() },
        uBokehC: { value: new Color() },
        uKey: { value: new Color() },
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

    // ---- ambient particles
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
        uColor: { value: new Color(1, 0.95, 0.8) },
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

    // ---- touch sparks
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
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: this.perf.dpr }, uColor: { value: new Color(1, 0.95, 0.85) } },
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

    // ---- shadow pass
    this.shadowCam = new OrthographicCamera(-0.8, 0.8, 0.8, -0.8, 0.5, 8);
    this.shadowCam.layers.set(1);
    this.depthMat = new ShaderMaterial({ vertexShader: depthVert, fragmentShader: depthFrag, side: DoubleSide });
    this.disposables.push(this.depthMat);

    // ---- post
    this.fsScene = new Scene();
    this.fsCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const fsGeo = new BufferGeometry();
    fsGeo.setAttribute('position', new BufferAttribute(FULLSCREEN_TRI.slice(), 3));
    this.fsMesh = new Mesh(fsGeo, null);
    this.fsMesh.frustumCulled = false;
    this.fsScene.add(this.fsMesh);
    this.downMat = new ShaderMaterial({
      uniforms: { tSrc: { value: null }, uTexel: { value: new Vector2() }, uPrefilter: { value: 0 }, uThreshold: { value: 1.0 }, uKnee: { value: 0.5 } },
      vertexShader: fsVert,
      fragmentShader: downFrag,
      depthTest: false,
      depthWrite: false,
    });
    this.upMat = new ShaderMaterial({
      uniforms: { tLow: { value: null }, tHigh: { value: null }, uTexel: { value: new Vector2() }, uScatter: { value: 0.85 } },
      vertexShader: fsVert,
      fragmentShader: upFrag,
      depthTest: false,
      depthWrite: false,
    });
    this.compMat = new ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uBloom: { value: 0.6 },
        uExposure: { value: 1 },
        uVignette: { value: 0.6 },
        uGrain: { value: 0.03 },
        uTime: { value: 0 },
        uCA: { value: 0.0035 },
        uRes: { value: new Vector2(1, 1) },
        uGrade: { value: new Color(1, 1, 1) },
        uShadowTint: { value: new Color(0.94, 1.0, 0.98) },
      },
      vertexShader: fsVert,
      fragmentShader: compositeFrag,
      depthTest: false,
      depthWrite: false,
    });
    this.disposables.push(fsGeo, this.downMat, this.upMat, this.compMat);

    this.resize(this.cam.width, this.cam.height);
    this._applyLook(0);
    progress(0.8);
    // compile everything (including post) during the intro, not on the first animated frame
    await new Promise((res) => requestAnimationFrame(res));
    if (r.compileAsync) await r.compileAsync(this.scene, this.camera);
    this.render({ state: this.flower.state, time: 0, dt: 0 });
    progress(0.9);
  }

  _applyTier() {
    const dpr = this.perf.dpr;
    const t = this.perf.tier;
    this.tier = {
      samples: dpr <= 1.01 ? 0 : t === 'high' ? 4 : t === 'mid' ? 2 : 0,
      shadow: t === 'low' ? 512 : 1024,
      levels: t === 'low' ? 4 : 5,
    };
  }

  _makeShadow() {
    this.shadowRT?.dispose();
    const S = this.shadowSize;
    const depth = new DepthTexture(S, S);
    depth.type = UnsignedIntType;
    depth.minFilter = NearestFilter;
    depth.magFilter = NearestFilter;
    this.shadowRT = new WebGLRenderTarget(S, S, { depthBuffer: true, depthTexture: depth, type: UnsignedByteType });
    if (this.light) {
      this.light.uShadowMap.value = depth;
      this.light.uShadowTexel.value.set(1 / S, 1 / S);
    }
  }

  _makeTargets(w, h) {
    for (const t of this.targets) t.dispose();
    this.targets = [];
    const opt = { type: this.hdrType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false };
    this.sceneRT = new WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: this.tier.samples });
    this.targets.push(this.sceneRT);
    this.down = [];
    this.up = [];
    let cw = w;
    let ch = h;
    for (let i = 0; i < this.tier.levels; i++) {
      cw = Math.max(1, cw >> 1);
      ch = Math.max(1, ch >> 1);
      const d = new WebGLRenderTarget(cw, ch, opt);
      const u = new WebGLRenderTarget(cw, ch, opt);
      this.down.push(d);
      this.up.push(u);
      this.targets.push(d, u);
    }
  }

  setPixelRatio(dpr) {
    this.renderer.setPixelRatio(dpr);
    this.ambientMat.uniforms.uPixelRatio.value = dpr;
    this.burstMat.uniforms.uPixelRatio.value = dpr;
    this._applyTier();
    this.resize(this.cam.width, this.cam.height);
  }

  resize(w, h) {
    if (!this.renderer) return;
    this.renderer.setSize(w, h, false);
    this.renderer.getDrawingBufferSize(this._size);
    const W = Math.max(2, this._size.x);
    const H = Math.max(2, this._size.y);
    this._makeTargets(W, H);
    this.bgMat.uniforms.uRes.value.set(W, H);
    this.compMat.uniforms.uRes.value.set(W, H);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  setParticleFactor(f) {
    const n = Math.max(12, Math.floor(this.particles.ambientCount * f));
    this.ambient.geometry.setDrawRange(0, n);
  }

  /** Push the current look (colours, pattern, mood) into the uniforms. */
  _applyLook(time) {
    const L = this.look.cur;
    const M = this.look.mood;
    const S = this.look.sceneCur;
    const pu = this.petalMat.uniforms;
    setC(pu.uPetal.value, L.petal);
    setC(pu.uTip.value, L.tip);
    setC(pu.uEdge.value, L.edge);
    setC(pu.uCenter.value, L.center);
    setC(pu.uRib.value, L.rib);
    setC(pu.uSpot.value, L.spot);
    setC(pu.uBud.value, L.bud);
    pu.uTipAmt.value = L.tipAmt;
    pu.uEdgeAmt.value = L.edgeAmt;
    pu.uEdgeW.value = L.edgeW;
    pu.uRibAmt.value = L.ribAmt;
    pu.uSpots.value = L.spots;
    pu.uSpotSize.value = L.spotSize;
    pu.uVeins.value = L.veins;
    pu.uPapillae.value = L.papillae;
    pu.uGlitter.value = L.glitter;

    const lt = this.light;
    setC(lt.uKeyCol.value, M.keyCol, M.keyInt * 0.5);
    setC(lt.uBackCol.value, M.backCol, M.backInt * 0.75);
    setC(lt.uSky.value, M.sky, 0.9);
    setC(lt.uGround.value, M.ground, 1);
    lt.uTime.value = time;

    const bu = this.bgMat.uniforms;
    setC(bu.uTop.value, M.bgTop);
    setC(bu.uMid.value, M.bgMid);
    setC(bu.uGlowC.value, M.bgGlow);
    setC(bu.uHaze.value, M.bgHaze);
    setC(bu.uBokehC.value, M.bokeh);
    setC(bu.uKey.value, M.keyCol);
    bu.uBokehAmt.value = 0.4 + S.particles;

    setC(this.ambientMat.uniforms.uColor.value, M.particle);
    setC(this.burstMat.uniforms.uColor.value, M.particle);

    const cu = this.compMat.uniforms;
    const g = M.grade;
    const gl = 0.2126 * g[0] + 0.7152 * g[1] + 0.0722 * g[2] || 1;
    cu.uGrade.value.setRGB(g[0] / gl, g[1] / gl, g[2] / gl);
    cu.uBloom.value = 0.12 + 0.5 * S.light;
  }

  render(f) {
    const { state, time } = f;
    const cam = this.cam;
    const r = this.renderer;
    const model = this.flower.model;
    const fovDeg = (cam.fov * 180) / Math.PI;
    if (this.camera.fov !== fovDeg) {
      this.camera.fov = fovDeg;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    this.camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);

    for (const m of [this.stemMesh, this.leafMesh, this.petalMesh, this.partsMesh]) {
      const g = m.geometry;
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
    }
    this.stemMesh.geometry.attributes.aColor.needsUpdate = true;
    if (model.partColorsChanged) this.partsMesh.geometry.attributes.aColor.needsUpdate = true;
    const headVisible = model.head.s > 0.002;
    this.petalMesh.visible = headVisible;
    this.partsMesh.visible = headVisible;
    this.petalMat.uniforms.uMature.value = state.mature;
    this._applyLook(time);

    // background + particles follow the bloom
    const h = this._h;
    const hc = model.headCenter;
    cam.project(hc[0], hc[1] - 0.05, hc[2], h);
    const bu = this.bgMat.uniforms;
    bu.uHead.value.set(h[0] / cam.width, 1 - h[1] / cam.height);
    bu.uTime.value = time;
    bu.uTrans.value = state.transition;
    bu.uGlow.value = state.glow * (0.4 + this.look.sceneCur.light);
    const au = this.ambientMat.uniforms;
    au.uTime.value = time;
    au.uWind.value = this.flower.sim.windOffset;
    au.uFade.value = state.particles * (0.15 + 1.4 * this.look.sceneCur.particles);
    au.uFocus.value = Math.hypot(cam.pos[0] - hc[0], cam.pos[1] - hc[1], cam.pos[2] - hc[2]);
    if (this.particles.dirty) {
      this.bOrigin.needsUpdate = true;
      this.bVel.needsUpdate = true;
      this.bBirth.needsUpdate = true;
      this.particles.dirty = false;
    }
    this.burstMat.uniforms.uTime.value = time;

    // 1) shadow map from the key light, centred on the bloom
    if (headVisible) {
      const sc = this.shadowCam;
      const kd = this.light.uKeyDir.value;
      const ext = 0.85 * Math.max(0.5, model.head.s);
      if (sc.right !== ext) {
        sc.left = -ext;
        sc.right = ext;
        sc.top = ext;
        sc.bottom = -ext;
        sc.updateProjectionMatrix();
      }
      sc.position.set(hc[0] + kd.x * 4, hc[1] + kd.y * 4, hc[2] + kd.z * 4);
      sc.lookAt(hc[0], hc[1], hc[2]);
      sc.updateMatrixWorld();
      this.light.uShadowMatrix.value.copy(this._bias).multiply(sc.projectionMatrix).multiply(sc.matrixWorldInverse);
      this.scene.overrideMaterial = this.depthMat;
      r.setRenderTarget(this.shadowRT);
      r.clear();
      r.render(this.scene, sc);
      this.scene.overrideMaterial = null;
      this.light.uShadowOn.value = 1;
    } else this.light.uShadowOn.value = 0;

    // 2) HDR scene
    r.setRenderTarget(this.sceneRT);
    r.clear();
    r.render(this.scene, this.camera);

    // 3) bloom: downsample chain (first pass extracts highlights), then upsample back
    const dm = this.downMat.uniforms;
    let src = this.sceneRT.texture;
    let sw = this.sceneRT.width;
    let sh = this.sceneRT.height;
    dm.uThreshold.value = this.hdrType === HalfFloatType ? 1.05 : 0.8;
    for (let i = 0; i < this.down.length; i++) {
      dm.tSrc.value = src;
      dm.uTexel.value.set(1 / sw, 1 / sh);
      dm.uPrefilter.value = i === 0 ? 1 : 0;
      this._pass(this.downMat, this.down[i]);
      src = this.down[i].texture;
      sw = this.down[i].width;
      sh = this.down[i].height;
    }
    const um = this.upMat.uniforms;
    let low = this.down[this.down.length - 1];
    for (let i = this.down.length - 2; i >= 0; i--) {
      um.tLow.value = low.texture;
      um.tHigh.value = this.down[i].texture;
      um.uTexel.value.set(1 / low.width, 1 / low.height);
      this._pass(this.upMat, this.up[i]);
      low = this.up[i];
    }

    // 4) composite to the screen
    const cu = this.compMat.uniforms;
    cu.tScene.value = this.sceneRT.texture;
    cu.tBloom.value = low.texture;
    cu.uTime.value = time;
    this._pass(this.compMat, null);
  }

  _pass(material, target) {
    this.fsMesh.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fsScene, this.fsCam);
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this._lost, false);
    for (const t of this.targets) t.dispose();
    this.shadowRT?.dispose();
    for (const d of this.disposables) d.dispose?.();
    this.disposables.length = 0;
    this.renderer?.dispose();
    this.renderer = null;
  }
}

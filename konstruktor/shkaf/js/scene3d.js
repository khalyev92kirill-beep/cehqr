// Живое 3D шкафа: те же приёмы, что в 3D конструктора кухни (konstruktor/js/scene.js) — PBR-материалы декора с картами рельефа,
// свет комнаты (RoomEnvironment), мягкие тени PCFSoft, затенение в нишах GTAO (на компьютере), ACES. Без стен и комнаты: только мягкая тень на полу.
// Перестройка — на каждое действие; сцену рисуем только когда что-то изменилось или крутят камеру.
import * as THREE from 'three';
import { OrbitControls } from './vendor/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from './vendor/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from './vendor/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { layout } from './model.js';
import { decorById } from './decors.js';

const MM = 0.001, TEX = './assets/tex/';

export class ShkafScene {
  constructor(el, { low = false, bg = '#e6e3dd' } = {}) {
    this.el = el; this.low = low; this.texCache = new Map(); this.decorSets = new Map(); this.matCache = new Map();
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.75 : 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(r.domElement); r.domElement.setAttribute('aria-label', 'Шкаф в 3D — крутите пальцем или мышью');
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(bg);
    s.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.8;
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(c, { enableDamping: true, dampingFactor: 0.09, rotateSpeed: 0.75, minDistance: 1, maxDistance: 12, maxPolarAngle: Math.PI * 0.49, screenSpacePanning: true, enablePan: true });
    c.addEventListener('change', () => { this.dirty = true; });

    const key = this.key = new THREE.DirectionalLight('#fff6ea', 2.1); key.castShadow = true;
    key.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 6; key.shadow.blurSamples = 16;
    s.add(key, key.target);
    s.add(new THREE.HemisphereLight('#ffffff', '#b9b2a6', 0.35));
    // пол: только тень (без комнаты) + мягкое пятно контактной тени
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.13 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; s.add(this.floor);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.blobTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.0008; s.add(this.blob);
    this.group = new THREE.Group(); s.add(this.group);
    this.hdf = new THREE.MeshStandardMaterial({ color: '#e2ded6', roughness: 0.9 });

    if (!low) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      const cm = this.composer = new EffectComposer(r, rt);
      cm.addPass(new RenderPass(s, this.camera));
      const ao = this.gtao = new GTAOPass(s, this.camera, 1, 1);
      ao.updateGtaoMaterial({ radius: 0.2, distanceExponent: 1.4, thickness: 0.6, scale: 1, samples: 16 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      ao.blendIntensity = 0.85; cm.addPass(ao); cm.addPass(new OutputPass());
    }
    this.fitted = null; this.dirty = true; this.lastMs = 0; this.meshes = 0;
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    r.setAnimationLoop(() => { const moved = this.controls.update(); if (this.dirty || moved) this.render(); });
  }
  setBg(c) { this.scene.background = new THREE.Color(c); this.dirty = true; }
  blobTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
    this.renderer.setSize(w, h, false); this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px';
    const ar = w / h, changed = Math.abs(ar - this.camera.aspect) > 0.02; this.camera.aspect = ar; this.camera.updateProjectionMatrix();
    if (changed && this.model) this.frame(this.model, false);   // окно сменило форму (телефон: «Чертёж | 3D») — подогнать расстояние, угол сохранить
    if (this.composer) { const pr = this.renderer.getPixelRatio(); this.composer.setSize(w, h); this.gtao.setSize(w * pr, h * pr); }
    this.dirty = true;
  }
  render() {
    this.dirty = false;
    if (this.el.clientWidth < 2 || this.el.clientHeight < 2) return;
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }

  // ---------- текстуры декора (как в кухне: правка насыщенности/оттенка, чтобы дуб был «не рыжий») ----------
  loadTex(url, grade) {
    const key = url + (grade ? '|' + grade.sat + grade.tint + grade.bright : '');
    if (!this.texCache.has(key)) this.texCache.set(key, new Promise(res => new THREE.TextureLoader().load(url, t => {
      if (grade) t.image = gradeImage(t.image, grade);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true; res(t);
    }, undefined, () => res(null))));
    return this.texCache.get(key);
  }
  material(id) {
    if (this.matCache.has(id)) return this.matCache.get(id);
    const dc = decorById(id);
    const m = new THREE.MeshPhysicalMaterial({ color: dc.tex ? (dc.avg || '#c8b8a0') : dc.color, roughness: dc.rough ?? 0.6, clearcoat: dc.cc ?? 0, clearcoatRoughness: 0.4, normalScale: new THREE.Vector2(0.35, 0.35) });
    this.matCache.set(id, m);
    if (dc.tex) {
      const f = k => `${TEX}${dc.tex}_${k}.webp`;
      m.userData.ready = Promise.all([this.loadTex(f('diff'), { sat: dc.sat ?? 1, tint: dc.tint || '#ffffff', bright: dc.bright ?? 1 }), this.loadTex(f('rough')), this.loadTex(f('nor_gl'))]).then(([map, rough, nor]) => {
        if (map) { map.colorSpace = THREE.SRGBColorSpace; m.map = map; m.color.set('#ffffff'); }
        if (rough) m.roughnessMap = rough; if (nor) m.normalMap = nor;
        m.needsUpdate = true; this.dirty = true;
      });
    }
    return m;
  }

  // ---------- сборка шкафа из модели ----------
  build(model) {
    const t0 = performance.now();
    for (const o of this.group.children) o.geometry.dispose();
    this.group.clear();
    this.model = model;
    const L = layout(model), W = model.W * MM, H = model.H * MM, D = model.D * MM, dc = decorById(model.decor), mat = this.material(model.decor);
    const size = dc.size || 1.2, x0 = -W / 2;
    const add = (b, x, y, z, sx, sy, sz, grainY) => {
      const g = new THREE.BoxGeometry(sx, sy, sz);
      panelUV(g, sx, sy, sz, grainY, size, hash(b.kind + b.x + '_' + b.y));
      const me = new THREE.Mesh(g, mat); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true;
      me.userData = { part: b.kind, node: b.node || null, i: b.i ?? null }; this.group.add(me);
    };
    for (const b of L.boards) {
      const cx = x0 + (b.x + b.w / 2) * MM, cy = (b.y + b.h / 2) * MM;
      if (b.kind === 'side' || b.kind === 'part') add(b, cx, cy, 0, b.w * MM, b.h * MM, D, true);
      else if (b.kind === 'plinth') add(b, cx, cy, D / 2 - model.T * MM / 2, b.w * MM, b.h * MM, model.T * MM, false);
      else add(b, cx, cy, 0, b.w * MM, b.h * MM, D, false);
    }
    if (model.back.on) {
      const g = new THREE.BoxGeometry(W - 0.004, H - model.plinth * MM - 0.004, model.back.t * MM);
      const me = new THREE.Mesh(g, this.hdf); me.position.set(0, model.plinth * MM + (H - model.plinth * MM) / 2, -D / 2 - model.back.t * MM / 2);
      me.castShadow = me.receiveShadow = true; me.userData = { part: 'back' }; this.group.add(me);
    }
    this.meshes = this.group.children.filter(o => o.userData.part && o.userData.part !== 'back').length;
    this.box = { W: model.W, H: model.H, D: model.D };
    this.blob.scale.set(W * 1.25 + 0.3, D * 1.6 + 0.3, 1);
    // свет и тень — по размеру шкафа
    const k = this.key, R = Math.max(W, H, D);
    k.position.set(-R * 0.7, H * 2.6 + 2, R * 1.4 + 1.2); k.target.position.set(0, H / 2, 0);
    const sc = k.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 0.1; sc.far = R * 6 + 4; sc.updateProjectionMatrix();
    const key = `${model.W}x${model.H}x${model.D}`;
    if (!this.fitted) this.frame(model, true); else if (this.fitted !== key) this.frame(model, false);
    this.fitted = key;
    this.scene.updateMatrixWorld(); this.renderer.shadowMap.needsUpdate = true;
    this.render();
    this.lastMs = performance.now() - t0;
    return this.lastMs;
  }
  // камера: 3/4 спереди-справа, чуть сверху; при смене габарита — сохраняем угол, подгоняем расстояние
  frame(model, reset) {
    const W = model.W * MM, H = model.H * MM, D = model.D * MM, c = this.camera, tg = new THREE.Vector3(0, H * 0.5, 0);
    let dir = new THREE.Vector3(0.6, 0.42, 1).normalize();
    if (!reset) dir = c.position.clone().sub(this.controls.target).normalize();
    const fov = c.fov * Math.PI / 180, need = Math.max(H * 1.12, (W * 1.12 + D * 0.5) / Math.max(0.5, c.aspect));
    const dist = need / 2 / Math.tan(fov / 2) + D;
    c.position.copy(tg).addScaledVector(dir, dist); this.controls.target.copy(tg); this.controls.update(); this.dirty = true;
  }
  stats() { return { meshes: this.meshes, box: this.box, ms: this.lastMs, gtao: !!this.composer }; }
}

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }

// развёртка плиты: на каждой грани U/V в метрах / размер текстуры; волокно (V картинки) — вдоль длины детали
function panelUV(g, sx, sy, sz, grainY, size, off) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + sx / 2, y = p.getY(i) + sy / 2, z = p.getZ(i) + sz / 2, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    let a, b; // a — поперёк волокна, b — вдоль
    if (ax > 0.5) { a = z; b = grainY ? y : z; if (!grainY) { a = y; b = z; } }
    else if (ay > 0.5) { a = z; b = x; }
    else { if (grainY) { a = x; b = y; } else { a = y; b = x; } }
    uv.setXY(i, a / size + off, b / size + off * 0.37);
  }
  uv.needsUpdate = true;
}

function gradeImage(img, { sat = 1, tint = '#ffffff', bright = 1 }) {
  if (sat === 1 && bright === 1 && tint.toLowerCase() === '#ffffff') return img;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, tc = new THREE.Color(tint);
  const tr = tc.r * bright, tgc = tc.g * bright, tb = tc.b * bright;
  for (let i = 0; i < p.length; i += 4) {
    const l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    p[i] = (l + (p[i] - l) * sat) * tr; p[i + 1] = (l + (p[i + 1] - l) * sat) * tgc; p[i + 2] = (l + (p[i + 2] - l) * sat) * tb;
  }
  g.putImageData(d, 0, 0); return c;
}

// Реалистичная 3D-сцена кухни: PBR-материалы, HDRI + отражения комнаты, мягкие тени,
// затенение в углах (GTAO), ACES. Координаты three.js — метры.
// Стена A — вдоль X (z = 0), стена B — вдоль Z (x = 0), стена C — вдоль Z (x = длина A), остров — напротив A.
import * as THREE from 'three';
import { OrbitControls } from './vendor/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from './vendor/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from './vendor/jsm/geometries/RoundedBoxGeometry.js';
import { CSS2DRenderer, CSS2DObject } from './vendor/jsm/renderers/CSS2DRenderer.js';
import { EffectComposer } from './vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from './vendor/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from './vendor/jsm/postprocessing/OutputPass.js';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';
import { buildKupe, kupeDims, kupeCallouts } from './items/kupe3d.js';   // шкаф-купе — свой строитель в той же сцене
import { wallsOf, hasWall, runOf, roomOf, islandPos, toWorld } from './model.js';

const MM = 0.001;
const TEX = './assets/tex/';

export class KitchenScene {
  constructor(container, opts = {}) {
    this.opts = opts; this.low = !!opts.lowQuality; this.container = container;
    this.openT = 0; this.openTarget = 0; this.camAnim = null; this.selected = -1; this.insets = { top: 0, bottom: 0 };
    this.texCache = new Map(); this.matCache = new Map(); this.models = {};

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.low ? 1.5 : 2));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    // сцена неподвижна: тени и матрицы пересчитываем только когда что-то меняется (экономит процессор телефона)
    r.shadowMap.autoUpdate = false; this.dirty = true;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = opts.exposure || 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(r.domElement);
    this.labels = new CSS2DRenderer(); this.labels.domElement.className = 'labels'; container.appendChild(this.labels.domElement);

    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#d9d4cc'); this.scene.matrixWorldAutoUpdate = false;
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.05, 60);
    this.controls = new OrbitControls(this.camera, r.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, minDistance: 0.8, maxDistance: 14,
      maxPolarAngle: Math.PI * 0.495, screenSpacePanning: true, rotateSpeed: 0.7 });
    this.controls.addEventListener('start', () => { this.camAnim = null; });
    this.texLoader = new THREE.TextureLoader(); this.maxAniso = r.capabilities.getMaxAnisotropy();
    this.pmrem = new THREE.PMREMGenerator(r);

    if (!this.low && opts.ao !== 0) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      const c = this.composer = new EffectComposer(r, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      const ao = this.gtao = new GTAOPass(this.scene, this.camera, 1, 1);
      ao.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.4, thickness: 0.6, scale: 1, samples: 16 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      ao.blendIntensity = opts.ao ?? 0.9;
      c.addPass(ao); c.addPass(new OutputPass());
    }
    this.pick(r.domElement);
  }

  async init(decors, modelsCfg) {
    this.decors = decors;
    // начальный свет-окружение строим сами (без скачивания HDR), потом заменяем снимком комнаты
    this.hdrEnv = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.makeBaseMaterials();
    // модели техники (GLB) — если указаны; иначе рисуем свои простые
    const gl = new GLTFLoader();
    await Promise.all(Object.entries(modelsCfg || {}).filter(([k, v]) => v && !k.startsWith('_')).map(async ([k, url]) => {
      try { const g = await gl.loadAsync(url); g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); this.models[k] = g.scene; }
      catch (e) { console.warn('Модель не загрузилась', k, url, e); }
    }));
    this.resize(); window.addEventListener('resize', () => this.resize());
    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  // ---------- материалы ----------
  // текстура с поправкой насыщенности/оттенка (дуб «не рыжий»)
  loadTex(url, grade) {
    const key = url + '|' + (grade ? grade.sat + grade.tint + grade.bright : '');
    if (this.texCache.has(key)) return this.texCache.get(key);
    const p = new Promise(res => this.texLoader.load(url, t => {
      if (grade && (grade.sat !== 1 || (grade.bright || 1) !== 1 || (grade.tint && grade.tint !== '#ffffff'))) t.image = this.gradeImage(t.image, grade);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.maxAniso; t.needsUpdate = true; res(t);
    }, undefined, () => res(null)));
    this.texCache.set(key, p); return p;
  }
  gradeImage(img, { sat = 1, tint = '#ffffff', bright = 1 }) {
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, tc = new THREE.Color(tint);
    const tr = tc.r * bright, tg = tc.g * bright, tb = tc.b * bright;
    for (let i = 0; i < p.length; i += 4) {
      const l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      p[i] = (l + (p[i] - l) * sat) * tr; p[i + 1] = (l + (p[i + 1] - l) * sat) * tg; p[i + 2] = (l + (p[i + 2] - l) * sat) * tb;
    }
    g.putImageData(d, 0, 0); return c;
  }
  async ensureDecor(id) {
    const dc = this.decors[id]; if (!dc || dc._set || !(dc.tex || dc.img)) return;
    if (!dc.tex) { // декор фирмы: одна картинка (из номенклатуры), без карт рельефа
      let map = dc.img ? await this.loadTex(dc.img, { sat: dc.sat ?? 1, tint: dc.tint, bright: dc.bright ?? 1 }) : null;
      // не загрузилась (нет CORS или нет связи) — берём ту же картинку через сервер фирмы (konsImg)
      if (!map && dc.imgId && this.opts.imgFallback) { const u = await this.opts.imgFallback(dc); if (u) { map = await this.loadTex(u); dc.thumbUrl = u; } }
      if (map) map.colorSpace = THREE.SRGBColorSpace; dc._set = map ? { map } : null; return;
    }
    // по умолчанию сжатые .webp (<имя>_<карта>.webp); купленные сканы можно класть и как jpg: ext: 'jpg', res: '2k'
    const f = m => dc.ext === 'jpg' ? `${TEX}${dc.tex}_${m}_${dc.res || '2k'}.jpg` : `${TEX}${dc.tex}_${m}.${dc.ext || 'webp'}`;
    const [map, rough, nor] = await Promise.all([this.loadTex(f('diff'), { sat: dc.sat ?? 1, tint: dc.tint, bright: dc.bright ?? 1 }), this.loadTex(f('rough')), this.loadTex(f('nor_gl'))]);
    if (map) map.colorSpace = THREE.SRGBColorSpace;
    dc._set = { map, roughnessMap: rough, normalMap: nor };
  }
  // материал декора; wM/hM — размер грани в метрах (для масштаба текстуры)
  decorMat(id, wM = 1, hM = 1, rnd = false) {
    const dc = this.decors[id] || { color: '#cfccc6', rough: 0.5 };
    if (!dc._set) {
      if (!this.matCache.has(id)) this.matCache.set(id, new THREE.MeshPhysicalMaterial({ color: dc.color || '#cccccc', roughness: dc.rough ?? 0.5, metalness: dc.metal || 0,
        clearcoat: dc.cc ?? 0, clearcoatRoughness: 0.3 }));
      return this.matCache.get(id);
    }
    const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: dc.rough ?? 0.8, clearcoat: dc.cc ?? 0, clearcoatRoughness: 0.4,
      normalScale: new THREE.Vector2(0.35, 0.35) });
    const sz = dc.size || 1.2;
    for (const [k, t] of Object.entries(dc._set)) {
      if (!t) continue; const c = t.clone(); c.repeat.set(wM / sz, hM / (dc.sizeH || sz));
      if (rnd) c.offset.set(Math.random(), Math.random()); c.needsUpdate = true; m[k] = c;
    }
    m.userData.disposable = true; return m;
  }
  async makeBaseMaterials() {
    const M = this.mat = {};
    M.steel = new THREE.MeshStandardMaterial({ color: '#d4d6d8', metalness: 1, roughness: 0.28 });
    M.brushed = new THREE.MeshStandardMaterial({ color: '#bfc1c4', metalness: 1, roughness: 0.36 });
    M.chrome = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.06 });
    M.blackGlass = new THREE.MeshPhysicalMaterial({ color: '#050505', roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.06 });
    M.hobGlass = new THREE.MeshPhysicalMaterial({ color: '#060606', roughness: 0.12, specularIntensity: 0.3, clearcoat: 0, envMapIntensity: 0.35 });
    M.ovenWindow = new THREE.MeshPhysicalMaterial({ color: '#141414', roughness: 0.02, clearcoat: 1, metalness: 0.2 });
    M.ring = new THREE.MeshStandardMaterial({ color: '#4a4a4a', roughness: 0.5 });
    M.graphite = new THREE.MeshStandardMaterial({ color: '#3b3a38', roughness: 0.55 });
    M.alu = new THREE.MeshStandardMaterial({ color: '#c9cbcd', metalness: 1, roughness: 0.42 });
    M.pvc = new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 0.35 });
    M.white = new THREE.MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.5 });
    M.glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.12, depthWrite: false });
    M.ceiling = new THREE.MeshStandardMaterial({ color: '#f4f3f0', roughness: 0.95, emissive: '#cfcac2', emissiveIntensity: 0.3, shadowSide: THREE.DoubleSide });
    M.dark = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.6 });
    M.gap = new THREE.MeshBasicMaterial({ color: '#111111' });
    M.ledStrip = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff2dc', emissiveIntensity: 2.5 });
    M.display = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#9fd4ff', emissiveIntensity: 1.5 });
    M.sel = new THREE.MeshBasicMaterial({ color: '#ffc400', transparent: true, opacity: 0.28, depthWrite: false });
    M.selEdge = new THREE.LineBasicMaterial({ color: '#f5b400' });
    M.pick = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    M.ghost = new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.3, transparent: true, opacity: 0.22, depthWrite: false });
    M.sky = new THREE.MeshBasicMaterial({ map: this.skyTexture(), color: new THREE.Color(1.6, 1.6, 1.6) });
    // пол, стены — свои текстуры (не из декоров)
    const [fd, fr, fn, pn, pr] = await Promise.all([
      this.loadTex(TEX + 'laminate_floor_02_diff.webp', { sat: 0.85, tint: '#ffffff' }), this.loadTex(TEX + 'laminate_floor_02_rough.webp'),
      this.loadTex(TEX + 'laminate_floor_02_nor_gl.webp'), this.loadTex(TEX + 'painted_plaster_wall_nor_gl.webp'),
      this.loadTex(TEX + 'painted_plaster_wall_rough.webp')]);
    fd.colorSpace = THREE.SRGBColorSpace;
    this.floorSet = { map: fd, roughnessMap: fr, normalMap: fn };
    this.plasterSet = { normalMap: pn, roughnessMap: pr };
    M.floorBase = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, normalScale: new THREE.Vector2(0.5, 0.5) });
    M.plasterBase = new THREE.MeshStandardMaterial({ color: '#efeae3', roughness: 0.95, normalScale: new THREE.Vector2(0.35, 0.35), shadowSide: THREE.DoubleSide });
    this.baseReady = true;
  }
  texMat(base, set, repX, repY) {
    const m = base.clone();
    for (const [k, t] of Object.entries(set)) { if (!t) continue; const c = t.clone(); c.repeat.set(repX, repY); c.needsUpdate = true; m[k] = c; }
    m.userData.disposable = true; return m;
  }
  skyTexture() {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#9cc3ea'); gr.addColorStop(0.55, '#dfeaf3'); gr.addColorStop(0.62, '#c9cfc4'); gr.addColorStop(1, '#8d9a7f');
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ---------- сборка / пересборка ----------
  async build(k, layout) {
    while (!this.baseReady) await new Promise(r => setTimeout(r, 30));
    const M = k.materials;
    const extra = k.kind === 'kupe' && k.item ? [k.item.doors.profile, ...k.item.doors.list.flatMap(d => d.parts.map(p => p.fill))] : [];
    await Promise.all([M.facadeLow, M.facadeUp, M.corpus, M.top, M.apron, ...extra].map(id => this.ensureDecor(id)));
    this.k = k; this.lay = layout; this.room = roomOf(k);
    if (this.world) this.disposeWorld();
    this.world = new THREE.Group(); this.scene.add(this.world);
    this.openables = []; this.gapPlanes = []; this.modRoots = {}; this.shell = []; this.fronts = []; this.zonePicks = []; this.zoneLabels = [];
    this.buildRoom(); if (k.kind === 'kupe') buildKupe(this); else this.buildKitchen(); this.mergeStatic(); this.buildLights();
    this.dims = this.buildDims(); this.dims.visible = !!this.dimsOn; this.world.add(this.dims);
    this.applyOpen(); this.setSelected(this.selected); this.frameN = 0;
    if (this.fillMode) { this.setFillMode(true); if (this.zoneSel) this.setZoneSel(this.zoneSel); }
    this.captureEnv();
    if (!this.viewSet) { this.viewSet = true; this.setView('entry', true); }
  }
  // неподвижные детали одного материала склеиваем в один объект: меньше вызовов отрисовки — быстрее на телефоне
  // склеить меши (один материал) в один, в координатах parent
  mergeInto(parent, meshes) {
    if (meshes.length < 2) return meshes[0];
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    const geos = meshes.map(m => { let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
      if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
      return q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); });
    const merged = mergeGeometries(geos); geos.forEach(q => q.dispose()); if (!merged) return null;
    const mesh = new THREE.Mesh(merged, meshes[0].material); mesh.castShadow = meshes[0].castShadow; mesh.receiveShadow = meshes[0].receiveShadow;
    for (const m of meshes) { m.parent.remove(m); m.geometry.dispose(); }
    parent.add(mesh); return mesh;
  }
  mergeStatic() {
    this.scene.updateMatrixWorld();
    // корпус модуля — одним объектом (в режиме «Наполнение» меняем ему материал целиком)
    const byRoot = new Map(); for (const m of this.shell) { const r = m.parent; if (!byRoot.has(r)) byRoot.set(r, []); byRoot.get(r).push(m); }
    const shell = [];
    for (const [r, list] of byRoot) { const bm = new Map(); for (const m of list) { const k2 = m.material.uuid; if (!bm.has(k2)) bm.set(k2, []); bm.get(k2).push(m); }
      for (const l of bm.values()) { const mm = this.mergeInto(r, l); if (mm) shell.push(mm); } }
    this.shell = shell;
    // ящики и двери: детали внутри одной створки/ящика (кроме самого фасада со своим рисунком)
    for (const o of this.openables) { const bm = new Map(); o.obj.traverse(m => { if (m.isMesh) { const k2 = m.material.uuid + m.castShadow; if (!bm.has(k2)) bm.set(k2, []); bm.get(k2).push(m); } });
      for (const l of bm.values()) this.mergeInto(o.obj, l); }
    this.scene.updateMatrixWorld();
    const skip = new Set([...this.shell, ...this.zonePicks, ...this.gapPlanes, this.ceilingMesh]);
    const roots = [...this.fronts, ...this.openables.map(o => o.obj)];
    for (const r of roots) r.traverse(o => skip.add(o));
    const groups = new Map(), victims = [];
    this.world.traverse(o => {
      if (!o.isMesh || skip.has(o) || o.material.transparent || Array.isArray(o.material) || o.userData.zone) return;
      const key = o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow;
      if (!groups.has(key)) groups.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] });
      groups.get(key).list.push(o); victims.push(o);
    });
    for (const g of groups.values()) {
      if (g.list.length < 2) { victims.splice(victims.indexOf(g.list[0]), 1); continue; }
      const geos = g.list.map(m => { let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n);
        if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
        return q.applyMatrix4(m.matrixWorld); });
      const merged = mergeGeometries(geos); geos.forEach(q => q.dispose());
      if (!merged) { g.list.forEach(m => victims.splice(victims.indexOf(m), 1)); continue; }
      const mesh = new THREE.Mesh(merged, g.mat); mesh.castShadow = g.cast; mesh.receiveShadow = g.recv; this.world.add(mesh);
    }
    for (const m of victims) { m.parent.remove(m); m.geometry.dispose(); }
  }
  disposeWorld() {
    this.world.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) if (m.userData.disposable) { for (const k of ['map', 'roughnessMap', 'normalMap']) m[k]?.dispose?.(); m.dispose(); }
      if (o.isLight && o.shadow?.map) o.shadow.map.dispose();
      if (o.isCSS2DObject) o.element.remove();
    });
    this.scene.remove(this.world); this.world = null;
  }
  // отражения: снимок комнаты из центра кухни → окружение для всех материалов
  captureEnv() {
    this.refreshStatic();
    this.scene.environment = this.hdrEnv; this.scene.environmentIntensity = 0.55;
    const rt = new THREE.WebGLCubeRenderTarget(this.low ? 128 : 256, { type: THREE.HalfFloatType });
    const cc = new THREE.CubeCamera(0.05, 30, rt);
    const c = new THREE.Box3().setFromObject(this.kitchen).getCenter(new THREE.Vector3());
    cc.position.set(c.x + 0.4, 1.35, c.z + 0.9);
    const dv = this.dims.visible; this.dims.visible = false; if (this.selMesh) this.selMesh.visible = false;
    this.ceilingMesh.visible = true;
    this.scene.add(cc); cc.update(this.renderer, this.scene); this.scene.remove(cc);
    this.dims.visible = dv; if (this.selMesh) this.selMesh.visible = true;
    const env = this.pmrem.fromCubemap(rt.texture).texture; rt.dispose();
    if (this.roomEnv) this.roomEnv.dispose();
    this.roomEnv = env; this.scene.environment = env; this.scene.environmentIntensity = this.opts.env ?? 1.0;
  }

  // ---------- помощники геометрии ----------
  box(parent, w, h, d, mat, x, y, z, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x + w / 2, y + h / 2, z + d / 2); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  }
  rbox(w, h, d, r, mat, seg = 2) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  wallGroup(wall) {
    const g = new THREE.Group(), W = this.k.room.walls;
    if (wall === 'B') { g.rotation.y = Math.PI / 2; g.position.set(0, 0, W.B * MM); }
    if (wall === 'C') { g.rotation.y = -Math.PI / 2; g.position.set(W.A * MM, 0, 0); }
    if (wall === 'I') { const I = islandPos(this.k); g.rotation.y = Math.PI; g.position.set((I.x0 + I.len) * MM, 0, I.zBack * MM); }
    this.kitchen.add(g); return g;
  }
  sx(wall, a, w = 0) { return wall === 'B' ? (this.k.room.walls.B - a - w) * MM : a * MM; }
  // торец ряда открыт (нужна боковина)?
  startOpen(wall) { return (wall === 'A' && !hasWall(this.k, 'B')) || wall === 'I'; }
  endOpen(wall) { return wall === 'A' ? !hasWall(this.k, 'C') : true; }

  // ---------- комната ----------
  buildRoom() {
    const R = this.room, H = R.ceiling * MM, W = R.width * MM, D = R.depth * MM, M = this.mat, S = this.world;
    const plasterSz = 1.6;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), this.texMat(M.floorBase, this.floorSet, W / 1.6, D / 1.6));
    floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2); floor.receiveShadow = true; S.add(floor);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.texMat(M.plasterBase, this.plasterSet, W / plasterSz, H / plasterSz));
    back.position.set(W / 2, H / 2, 0); back.receiveShadow = back.castShadow = true; S.add(back);
    // левая стена с окном (фигура в координатах (-z, y))
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(-D, 0); shape.lineTo(-D, H); shape.lineTo(0, H); shape.closePath();
    const win = R.window;
    if (win) {
      const hole = new THREE.Path(), z0 = win.from * MM, z1 = win.to * MM, y0 = win.sill * MM, y1 = win.top * MM;
      hole.moveTo(-z0, y0); hole.lineTo(-z0, y1); hole.lineTo(-z1, y1); hole.lineTo(-z1, y0); hole.closePath(); shape.holes.push(hole);
    }
    const lg = new THREE.ShapeGeometry(shape); lg.rotateY(Math.PI / 2);
    const left = new THREE.Mesh(lg, this.texMat(M.plasterBase, this.plasterSet, 1 / plasterSz, 1 / plasterSz));
    left.receiveShadow = left.castShadow = true; S.add(left);
    if (this.k.shape === 'U') { // правая стена
      const rg = new THREE.PlaneGeometry(D, H); rg.rotateY(-Math.PI / 2);
      const right = new THREE.Mesh(rg, this.texMat(M.plasterBase, this.plasterSet, D / plasterSz, H / plasterSz));
      right.position.set(W, H / 2, D / 2); right.receiveShadow = right.castShadow = true; S.add(right);
      this.box(S, 0.012, 0.06, D, M.white, W - 0.012, 0, 0);
    }
    if (win) this.buildWindow(win);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), M.ceiling);
    ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, H, D / 2); ceil.castShadow = ceil.receiveShadow = true; S.add(ceil);
    this.ceilingMesh = ceil;
    this.box(S, W, 0.06, 0.012, M.white, 0, 0, 0);
    this.box(S, 0.012, 0.06, D, M.white, 0, 0, 0);
  }
  buildWindow(win) {
    const S = this.world, M = this.mat, wz0 = win.from * MM, wz1 = win.to * MM, wy0 = win.sill * MM, wy1 = win.top * MM;
    const T = 0.25, wallMat = this.texMat(M.plasterBase, this.plasterSet, 0.2, 1);
    this.box(S, T, 0.01, wz1 - wz0, wallMat, -T, wy1, wz0);
    this.box(S, T, 0.01, wz1 - wz0, wallMat, -T, wy0 - 0.01, wz0);
    this.box(S, T, wy1 - wy0, 0.01, wallMat, -T, wy0, wz0 - 0.01);
    this.box(S, T, wy1 - wy0, 0.01, wallMat, -T, wy0, wz1);
    this.box(S, 0.24, 0.02, wz1 - wz0 + 0.1, M.pvc, -0.12, wy0, wz0 - 0.05);
    const fx = -0.12, pf = 0.065, fd = 0.07, zm = (wz0 + wz1) / 2;
    this.box(S, fd, pf, wz1 - wz0, M.pvc, fx, wy0, wz0);
    this.box(S, fd, pf, wz1 - wz0, M.pvc, fx, wy1 - pf, wz0);
    this.box(S, fd, wy1 - wy0, pf, M.pvc, fx, wy0, wz0);
    this.box(S, fd, wy1 - wy0, pf, M.pvc, fx, wy0, wz1 - pf);
    this.box(S, fd, wy1 - wy0, pf * 1.2, M.pvc, fx, wy0, zm - pf * 0.6);
    this.box(S, 0.03, 0.12, 0.02, M.pvc, fx + fd, (wy0 + wy1) / 2 - 0.06, zm + 0.04);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(wz1 - wz0, wy1 - wy0), M.glass);
    glass.rotation.y = Math.PI / 2; glass.position.set(fx + fd / 2, (wy0 + wy1) / 2, zm); S.add(glass);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), M.sky);
    sky.rotation.y = Math.PI / 2; sky.position.set(-3, 1.2, zm); S.add(sky);
  }

  // ---------- кухня ----------
  buildKitchen() {
    const S = this.k.sizes, M = this.mat, mats = this.k.materials;
    this.kitchen = new THREE.Group(); this.world.add(this.kitchen);
    this.groups = {}; for (const w of wallsOf(this.k)) this.groups[w] = this.wallGroup(w);
    for (const m of this.lay.modules) this.buildModule(m);
    // планки 50 мм у угла — в цвет фасада, заподлицо с фасадами
    for (const fl of this.lay.runs.fillers || []) {
      const up = fl.row === 'up', h = (up ? S.upH : S.lowH) * MM, y = (up ? S.upBottom : S.plinth) * MM, d = (up ? S.upD : S.lowD) * MM, w = 0.05;
      const p = this.rbox(w - 0.003, h - 0.003, 0.018, 0.0015, this.decorMat(up ? mats.facadeUp : mats.facadeLow, w, h, true));
      p.position.set(this.sx(fl.wall, fl.a, 50) + w / 2, y + h / 2, d + 0.009); this.groups[fl.wall].add(p);
      this.box(this.groups[fl.wall], w, h, 0.016, this.decorMat(mats.corpus, w, h), this.sx(fl.wall, fl.a, 50), y, d - 0.016);
    }

    const topY = (S.plinth + S.lowH) * MM, T = S.top * MM, depth = S.topD * MM;
    for (const [wall, segs] of Object.entries(this.lay.runs.counter)) {
      const r = runOf(this.k, wall);
      for (let [a, b] of segs) {
        if (a <= 0.5 && this.startOpen(wall)) a -= 20;
        if (b >= r.len - 0.5 && this.endOpen(wall)) b += 20;
        const g = this.groups[wall], x0 = this.sx(wall, a, b - a), len = (b - a) * MM;
        const holes = [];
        for (const m of this.lay.modules.filter(m => m.wall === wall && m.sink && m.a >= a && m.a + m.w <= b))
          holes.push({ cx: this.sx(wall, m.a, m.w) - x0 + m.w * MM / 2, cz: 0.28, w: 0.465, d: 0.385 });
        const isl = wall === 'I', dep = isl ? depth + 0.3 : depth;
        if (isl) holes.forEach(h => h.cz += 0.3);
        const dc = this.decors[mats.top] || {};
        const mat = dc._set ? this.decorMat(mats.top, 1, 1) : this.decorMat(mats.top);
        const top = new THREE.Mesh(this.counterGeom(len, dep, T, holes), mat);
        if (dc._set) for (const k of ['map', 'roughnessMap', 'normalMap']) if (mat[k]) { mat[k].repeat.set(1 / (dc.size || 1.2), 1 / (dc.sizeH || dc.size || 1.2)); mat[k].rotation = Math.PI / 2; }
        top.position.set(x0, topY, isl ? -0.3 : 0); top.castShadow = top.receiveShadow = true; g.add(top);
      }
    }
    // островная вытяжка над варочной на острове (подвешена к потолку)
    for (const m of this.lay.modules.filter(m => m.wall === 'I' && m.hob)) this.islandHood(this.groups.I, this.sx('I', m.a, m.w) + m.w * MM / 2, 0.28);
    // фартук
    const ay0 = topY + T, ah = S.upBottom * MM - ay0;
    for (const [wall, segs] of Object.entries(this.lay.runs.apron)) for (const [a, b] of segs) {
      const len = (b - a) * MM, x0 = this.sx(wall, a, b - a);
      const m = this.rbox(len, ah, 0.008, 0.002, this.decorMat(this.k.materials.apron, len, ah));
      m.position.set(x0 + len / 2, ay0 + ah / 2, 0.004 + (wall === 'A' ? 0 : 0.0006)); m.castShadow = false; this.groups[wall].add(m);
    }
    // цоколь: графит, в цвет фасада (по умолчанию) или алюминий
    const pz = (S.lowD - 50) * MM, pm = this.k.options.plinth === 'graphite' ? M.graphite : this.k.options.plinth === 'alu' ? M.alu : this.decorMat(mats.facadeLow, 2, S.plinth * MM);
    for (const [wall, segs] of Object.entries(this.lay.runs.plinth)) for (const [a, b] of segs) {
      const x0 = this.sx(wall, a, b - a), len = (b - a) * MM, g = this.groups[wall];
      this.box(g, len, S.plinth * MM - 0.004, 0.016, pm, x0, 0.002, pz);
      // боковой цоколь на открытом торце (как у настоящей кухни — цоколь заворачивает к стене)
      { const r = runOf(this.k, wall), ends = [];
        if (b >= r.len - 0.5 && this.endOpen(wall)) ends.push(wall === 'B' ? x0 + 0.004 : x0 + len - 0.02);
        if (a <= 0.5 && this.startOpen(wall)) ends.push(wall === 'B' ? x0 + len - 0.02 : x0 + 0.004);
        for (const ex of ends) this.box(g, 0.016, S.plinth * MM - 0.004, pz, pm, ex, 0.002, wall === 'I' ? 0.05 : 0); }
      this.box(g, len, 0.02, pz, M.dark, x0, 0, 0, false);
      if (wall === 'I') { // остров: цоколь сзади и задняя стенка в цвет фасада
        this.box(g, len, S.plinth * MM - 0.004, 0.016, pm, x0, 0.002, 0.05);
        const h = S.lowH * MM, bp = this.rbox(len, h, 0.018, 0.0015, this.decorMat(this.k.materials.facadeLow, len, h, true));
        bp.position.set(x0 + len / 2, S.plinth * MM + h / 2, -0.009); g.add(bp);
      }
    }
  }

  counterGeom(len, depth, T, holes) {
    const b = 0.0025, bt = 0.0025, sh = new THREE.Shape();
    sh.moveTo(b, -b); sh.lineTo(len - b, -b); sh.lineTo(len - b, -(depth - b)); sh.lineTo(b, -(depth - b)); sh.closePath();
    for (const h of holes) {
      const p = new THREE.Path(), x0 = h.cx - h.w / 2, x1 = h.cx + h.w / 2, z0 = h.cz - h.d / 2, z1 = h.cz + h.d / 2;
      p.moveTo(x0, -z0); p.lineTo(x0, -z1); p.lineTo(x1, -z1); p.lineTo(x1, -z0); p.closePath(); sh.holes.push(p);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: T - 2 * bt, bevelEnabled: true, bevelThickness: bt, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, bt, 0); g.computeVertexNormals(); return g;
  }

  buildModule(L) {
    const M = this.mat, S = this.k.sizes, t = S.board * MM, mats = this.k.materials;
    const root = new THREE.Group(); root.position.x = this.sx(L.wall, L.a, L.w); root.userData.modIdx = L.idx;
    this.groups[L.wall].add(root);
    const w = L.w * MM, h = L.h * MM, d = L.d * MM, y0 = L.y0 * MM;
    this.modRoots[L.idx] = { root, w, h, d, y0 };
    const corpus = this.decorMat(mats.corpus, d, h);
    // корпус (в режиме «Наполнение» становится полупрозрачным)
    for (const b of [[t, h, d, 0, y0, 0], [t, h, d, w - t, y0, 0], [w - 2 * t, t, d, t, y0, 0],
      ...(L.top ? [[w - 2 * t, t, d, t, y0 + h - t, 0]] : []), [w - 2 * t, h - (L.top ? 2 : 1) * t, 0.004, t, y0 + t, 0.002]])
      this.shell.push(this.box(root, ...b.slice(0, 3), corpus, ...b.slice(3)));
    if (L.inner) this.buildInner(root, L, d, corpus);
    else if (L.dryer) this.dryer(root, w, y0, d, t);
    if (L.sink) this.sink(root, w);
    if (L.hob) this.hob(root, w);
    if (L.hood) this.hoodUnit(root, w, y0, d);
    if (L.fridge) { // корпус встроенного холодильника (виден при открытых дверях)
      const fm = this.mat.fridge || (this.mat.fridge = new THREE.MeshStandardMaterial({ color: '#f3f4f5', roughness: 0.35 }));
      this.box(root, w - 2 * t - 0.01, L.fridge.h * MM, d - 0.04, fm, t + 0.005, L.fridge.y * MM, 0.01);
      this.box(root, w - 2 * t - 0.03, 0.004, d - 0.08, this.mat.glass, t + 0.015, (L.fridge.y + 900) * MM, 0.03); }
    if (L.kind === 'up') this.box(root, w - 0.04, 0.006, 0.012, M.ledStrip, 0.02, y0 - 0.006, d - 0.06, false).receiveShadow = false;
    // карниз до потолка (0–50 мм) — планка в цвет фасада над верхними шкафами и пеналами
    if (S.cornice > 0 && (L.kind === 'up' || L.kind === 'tall')) { const c = S.cornice * MM, top = (L.y0 + L.h) * MM;
      const cm = this.decorMat(L.row === 'up' ? mats.facadeUp : mats.facadeLow, w, c, true); this.box(root, w, c, 0.018, cm, 0, top, d); }

    const decor = L.row === 'up' ? mats.facadeUp : mats.facadeLow;
    const ft = S.facade * MM, vis = 0.0005; // фасад чуть уже — зазор 4 мм виден
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.002, h - 0.002), M.gap);
    gp.position.set(w / 2, y0 + h / 2, d + 0.0008); root.add(gp); this.gapPlanes.push(gp);
    // боковины на открытых торцах
    const r = runOf(this.k, L.wall), runEnd = L.row === 'up' ? r.up[1] : r.low[1], runStart = L.row === 'up' ? r.up[0] : r.low[0];
    const sides = [];
    if (Math.abs(L.a + L.w - runEnd) < 1 && this.endOpen(L.wall)) sides.push(L.wall === 'B' ? 'l' : 'r');
    if (Math.abs(L.a - runStart) < 1 && this.startOpen(L.wall)) sides.push(L.wall === 'B' ? 'r' : 'l');
    for (const s of sides) {
      const side = this.rbox(0.018, h, d + ft, 0.0015, this.decorMat(decor, d + ft, h, true));
      side.position.set(s === 'r' ? w + 0.009 : -0.009, y0 + h / 2, (d + ft) / 2); root.add(side); this.shell.push(side);
    }
    for (const f of L.facades) {
      const fx = f.x * MM + vis, fy = f.y * MM + vis, fw = f.w * MM - 2 * vis, fh = f.h * MM - 2 * vis;
      if (f.kind === 'oven') { // духовка 597 мм по центру, лишняя ширина — планки в цвет фасада
        const ow = Math.min(fw, 0.597), side = (fw - ow) / 2;
        if (side > 0.004) for (const sx of [fx, fx + side + ow]) { const pl = this.rbox(side - 0.002, fh, ft, 0.0015, this.decorMat(decor, side, fh, true)); pl.position.set(sx + side / 2, fy + fh / 2, d + ft / 2); root.add(pl); }
        this.ovenFront(root, fx + side, fy, ow, fh, d); continue; }
      const panel = this.rbox(fw, fh, ft, 0.002, this.decorMat(decor, fw, fh, true), 3);
      if (f.kind === 'blind') { panel.position.set(fx + fw / 2, fy + fh / 2, d + ft / 2); root.add(panel); this.fronts.push(panel); continue; }
      const pivot = new THREE.Group(); root.add(pivot); this.fronts.push(pivot);
      if (f.kind === 'door') {
        const R = f.hinge === 'R';
        pivot.position.set(R ? fx + fw : fx, fy, d); panel.position.set(R ? -fw / 2 : fw / 2, fh / 2, ft / 2);
        const up = L.kind === 'up' || (L.kind === 'tall' && fy > 1.0);
        pivot.add(panel); if (!f.ant) pivot.add(this.handle(R ? -fw + 0.04 : fw - 0.04, up ? 0.12 : fh - 0.12, ft, true));
        this.openables.push({ obj: pivot, kind: 'door', sign: R ? 1 : -1 });
      } else if (f.kind === 'flap') {
        pivot.position.set(fx, fy + fh, d); panel.position.set(fw / 2, -fh / 2, ft / 2);
        pivot.add(panel); if (!f.ant) pivot.add(this.handle(fw / 2, -fh + 0.035, ft, false));
        this.openables.push({ obj: pivot, kind: 'flap' });
      } else if (f.kind === 'drawer') {
        panel.position.set(fx + fw / 2, fy + fh / 2, d + ft / 2); pivot.add(panel);
        pivot.add(this.handle(fx + fw / 2, fh < 0.2 ? fy + fh / 2 : fy + fh - 0.05, d + ft, false));
        const bw = w - 2 * t - 0.026, bh = Math.max(0.07, Math.min(fh * 0.62, 0.2)), bd = d - 0.07, bz = d - bd - 0.002, by = fy + 0.025, bx = t + 0.013;
        this.box(pivot, 0.012, bh, bd, M.white, bx, by, bz);
        this.box(pivot, 0.012, bh, bd, M.white, bx + bw - 0.012, by, bz);
        this.box(pivot, bw - 0.024, bh, 0.012, M.white, bx + 0.012, by, bz);
        this.box(pivot, bw - 0.024, bh * 0.85, 0.012, M.white, bx + 0.012, by, d - 0.014);
        this.box(pivot, bw - 0.024, 0.008, bd - 0.024, corpus, bx + 0.012, by, bz + 0.012);
        this.openables.push({ obj: pivot, kind: 'drawer', ext: d - 0.12 });
      }
    }
  }

  // наполнение: полки/перегородки + ящики, штанги, сушки, корзины по зонам; невидимые «ловушки» для нажатия
  buildInner(root, L, d, corpus) {
    const M = this.mat;
    for (const p of L.panels) {
      if (p.dir === 'h') this.box(root, p.w * MM - 0.002, p.h * MM, d - 0.03, corpus, p.x * MM + 0.001, p.y * MM, 0.01);
      else this.box(root, p.w * MM, p.h * MM, d - 0.03, corpus, p.x * MM, p.y * MM, 0.01);
    }
    for (const z of L.zones) {
      const x = z.x * MM, y = z.y * MM, zw = z.w * MM, zh = z.h * MM;
      if (z.fill === 'drawer') { // внутренний ящик у низа зоны
        const bh = Math.min(0.16, zh - 0.02), bd = d - 0.06;
        this.box(root, zw - 0.026, bh, 0.016, M.white, x + 0.013, y + 0.01, d - 0.03);
        this.box(root, 0.012, bh * 0.8, bd, M.white, x + 0.013, y + 0.01, 0.02);
        this.box(root, 0.012, bh * 0.8, bd, M.white, x + zw - 0.025, y + 0.01, 0.02);
        this.box(root, zw - 0.05, bh * 0.8, 0.012, M.white, x + 0.025, y + 0.01, 0.02);
        this.box(root, zw - 0.05, 0.008, bd, M.white, x + 0.025, y + 0.01, 0.02);
      } else if (z.fill === 'rod') {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, zw, 20), M.chrome);
        rod.rotation.z = Math.PI / 2; rod.position.set(x + zw / 2, y + zh - 0.06, d / 2); rod.castShadow = true; root.add(rod);
      } else if (z.fill === 'dryer') this.dryerZone(root, x, y, zw, zh, d);
      else if (z.fill === 'basket') this.basket(root, x, y, zw, Math.min(zh - 0.02, 0.15), d);
      else if (z.fill === 'panto') { // пантограф: штанга на рычагах под верхом зоны
        const C = M.chrome, yy = y + zh - 0.12, rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, zw - 0.06, 16), C);
        rod.rotation.z = Math.PI / 2; rod.position.set(x + zw / 2, yy, d * 0.55); root.add(rod);
        for (const sx of [x + 0.02, x + zw - 0.02]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, d * 0.5), C); arm.position.set(sx, yy + 0.04, d * 0.3); arm.rotation.x = -0.25; root.add(arm); }
      } else if (z.fill === 'trousers') { // брючница: рамка с перекладинами
        const C = M.chrome, yy = y + Math.min(zh - 0.05, 0.6), bd = d - 0.08;
        for (const sx of [x + 0.02, x + zw - 0.02]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, bd), C); s.position.set(sx, yy, d / 2); root.add(s); }
        for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, zw - 0.04, 8), C); r.rotation.z = Math.PI / 2; r.position.set(x + zw / 2, yy, 0.05 + i * (bd - 0.02) / 6); root.add(r); }
      } else if (z.fill === 'shoes') { // обувная полка: наклонная полка с бортиком
        const sh = this.box(root, zw - 0.004, 0.016, d - 0.06, this.mat.white, x + 0.002, y + 0.08, 0.02); sh.rotation.x = 0.35;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, zw - 0.02, 8), M.chrome); bar.rotation.z = Math.PI / 2; bar.position.set(x + zw / 2, y + 0.05, d - 0.05); root.add(bar);
      }
      // ловушка для нажатия и подпись размера (видны только в режиме «Наполнение»)
      const pk = new THREE.Mesh(new THREE.BoxGeometry(zw - 0.004, zh - 0.004, d - 0.01), M.pick);
      pk.position.set(x + zw / 2, y + zh / 2, d / 2); pk.visible = !!this.fillMode;
      pk.userData.zone = { modIdx: L.idx, path: z.path, w: Math.round(z.w), h: Math.round(z.h) };
      root.add(pk); this.zonePicks.push(pk);
      const div = document.createElement('div'); div.className = 'dim zone'; div.textContent = `${Math.round(z.w)}×${Math.round(z.h)}`;
      const lb = new CSS2DObject(div); lb.position.set(x + zw / 2, y + zh / 2, d); lb.visible = !!this.fillMode; root.add(lb);
      lb.userData.zone = pk.userData.zone; this.zoneLabels.push(lb);
    }
  }
  dryerZone(root, x, y0, zw, zh, d) {
    const M = this.mat.chrome, levels = zh > 0.45 ? [0.08, Math.min(zh - 0.12, 0.36)] : [Math.min(0.08, zh / 2)];
    for (const hy of levels) {
      const yy = y0 + hy, n = Math.max(4, Math.round(zw / 0.04));
      for (const zz of [0.06, d - 0.06]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, zw - 0.02, 8), M); rail.rotation.z = Math.PI / 2; rail.position.set(x + zw / 2, yy, zz); root.add(rail);
      }
      for (let i = 0; i < n; i++) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, d - 0.12, 6), M);
        rod.rotation.x = Math.PI / 2; rod.position.set(x + 0.015 + i * (zw - 0.03) / (n - 1), yy + 0.004, d / 2); root.add(rod);
      }
    }
  }
  basket(root, x, y, zw, bh, d) {
    const M = this.mat.chrome, bw = zw - 0.03, bd = d - 0.06, x0 = x + 0.015, z0 = 0.03, y0 = y + 0.015;
    const bar = (len, px, py, pz, axis) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, len, 6), M);
      if (axis === 'x') c.rotation.z = Math.PI / 2; if (axis === 'z') c.rotation.x = Math.PI / 2; c.position.set(px, py, pz); root.add(c); };
    for (const yy of [y0, y0 + bh]) { bar(bw, x0 + bw / 2, yy, z0, 'x'); bar(bw, x0 + bw / 2, yy, z0 + bd, 'x'); bar(bd, x0, yy, z0 + bd / 2, 'z'); bar(bd, x0 + bw, yy, z0 + bd / 2, 'z'); }
    for (const [px, pz] of [[x0, z0], [x0 + bw, z0], [x0, z0 + bd], [x0 + bw, z0 + bd]]) bar(bh, px, y0 + bh / 2, pz, 'y');
    const n = Math.max(3, Math.round(bw / 0.035)); for (let i = 1; i < n; i++) bar(bd, x0 + i * bw / n, y0, z0 + bd / 2, 'z');
    for (let i = 1; i < 4; i++) bar(bw, x0 + bw / 2, y0 + i * bh / 4, z0 + bd, 'x');
  }
  // режим «Наполнение»: корпус полупрозрачный, фасады убраны, зоны можно нажимать
  setFillMode(on) {
    this.fillMode = on; this.dirty = true;
    for (const m of this.shell || []) { if (on) { m.userData.mat ??= m.material; m.material = this.mat.ghost; m.castShadow = false; } else if (m.userData.mat) { m.material = m.userData.mat; m.castShadow = true; } }
    for (const f of this.fronts || []) f.visible = !on;
    for (const p of this.zonePicks || []) p.visible = on;
    for (const l of this.zoneLabels || []) l.visible = on;
    this.labels.domElement.style.display = on || this.dimsOn ? '' : 'none';
    if (!on) this.setZoneSel(null);
  }
  setZoneSel(z) {
    this.zoneSel = z; this.dirty = true;
    if (this.zoneMesh) { this.zoneMesh.parent?.remove(this.zoneMesh); this.zoneMesh.geometry.dispose(); this.zoneMesh = null; }
    for (const l of this.zoneLabels || []) l.element.classList.toggle('on', !!z && l.userData.zone.modIdx === z.modIdx && l.userData.zone.path === z.path);
    if (!z) return;
    const pk = (this.zonePicks || []).find(p => p.userData.zone.modIdx === z.modIdx && p.userData.zone.path === z.path); if (!pk) return;
    const m = new THREE.Mesh(pk.geometry.clone(), this.mat.sel); m.position.copy(pk.position); m.renderOrder = 997; pk.parent.add(m); this.zoneMesh = m;
  }

  handle(x, y, z, vertical) {
    const g = new THREE.Group(), M = this.mat.brushed, len = 0.16, c = 0.128, off = 0.028;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, len, 20), M); bar.position.set(0, 0, off); bar.castShadow = true; g.add(bar);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, off, 14), M);
      p.rotation.x = Math.PI / 2; p.position.set(0, s * c / 2, off / 2); p.castShadow = true; g.add(p);
    }
    if (!vertical) g.rotation.z = Math.PI / 2;
    g.position.set(x, y, z); return g;
  }
  // GLB-модель техники вписывается в коробку (x,y,z — левый-нижний-задний угол)
  placeModel(name, parent, x, y, z, w, h, d) {
    const src = this.models[name]; if (!src) return false;
    const o = src.clone(true), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3());
    const k = Math.min(w / s.x, h / s.y, d / s.z); o.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(new THREE.Vector3());
    o.position.set(x + w / 2 - c.x, y - b2.min.y, z + d / 2 - c.z); parent.add(o); return true;
  }

  sink(root, w, dz = 0) {
    const M = this.mat, S = this.k.sizes, topY = (S.plinth + S.lowH + S.top) * MM;
    const cx = w / 2, cz = 0.28 + dz, iw = 0.46, id = 0.38, ow = 0.54, od = 0.46, depth = 0.18;
    if (!this.placeModel('sink', root, cx - ow / 2, topY - depth, cz - od / 2, ow, depth + 0.01, od)) {
      const rr = (s, x0, z0, x1, z1, r) => { s.moveTo(x0 + r, -z0); s.lineTo(x1 - r, -z0); s.quadraticCurveTo(x1, -z0, x1, -z0 - r);
        s.lineTo(x1, -z1 + r); s.quadraticCurveTo(x1, -z1, x1 - r, -z1); s.lineTo(x0 + r, -z1); s.quadraticCurveTo(x0, -z1, x0, -z1 + r);
        s.lineTo(x0, -z0 - r); s.quadraticCurveTo(x0, -z0, x0 + r, -z0); };
      const sh = new THREE.Shape(); rr(sh, -ow / 2, -od / 2, ow / 2, od / 2, 0.02);
      const hole = new THREE.Path(); rr(hole, -iw / 2, -id / 2, iw / 2, id / 2, 0.015); sh.holes.push(hole);
      const rg = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2 });
      rg.rotateX(-Math.PI / 2);
      const rim = new THREE.Mesh(rg, M.steel); rim.position.set(cx, topY + 0.0015, cz); rim.castShadow = rim.receiveShadow = true; root.add(rim);
      const by = topY - depth, th = 0.002;
      this.box(root, iw, th, id, M.brushed, cx - iw / 2, by, cz - id / 2);
      this.box(root, iw, depth, th, M.brushed, cx - iw / 2, by, cz - id / 2);
      this.box(root, iw, depth, th, M.brushed, cx - iw / 2, by, cz + id / 2 - th);
      this.box(root, th, depth, id, M.brushed, cx - iw / 2, by, cz - id / 2);
      this.box(root, th, depth, id, M.brushed, cx + iw / 2 - th, by, cz - id / 2);
      const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 32), M.chrome); drain.position.set(cx, by + 0.003, cz + 0.05); root.add(drain);
      const drainIn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.005, 32), M.dark); drainIn.position.set(cx, by + 0.004, cz + 0.05); root.add(drainIn);
    }
    const fz = cz - od / 2 + 0.04, fy = topY + 0.003;
    if (this.placeModel('faucet', root, cx - 0.04, fy, fz - 0.03, 0.08, 0.32, 0.24)) return;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.06, 32), M.chrome); base.position.set(cx, fy + 0.03, fz); base.castShadow = true; root.add(base);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0, 0.22, 0), new THREE.Vector3(0, 0.31, 0.04),
      new THREE.Vector3(0, 0.30, 0.15), new THREE.Vector3(0, 0.25, 0.2)], false, 'centripetal');
    const spout = new THREE.Mesh(new THREE.TubeGeometry(path, 64, 0.011, 20), M.chrome); spout.position.set(cx, fy, fz); spout.castShadow = true; root.add(spout);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.012, 0.02, 24), M.chrome); tip.position.set(cx, fy + 0.245, fz + 0.2); root.add(tip);
    const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 16), M.chrome);
    lever.rotation.z = Math.PI / 2; lever.position.set(cx + 0.055, fy + 0.07, fz); lever.castShadow = true; root.add(lever);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.014, 20, 16), M.chrome); hub.position.set(cx + 0.026, fy + 0.07, fz); root.add(hub);
  }
  hob(root, w, dz = 0) {
    const M = this.mat, S = this.k.sizes, topY = (S.plinth + S.lowH + S.top) * MM, gw = 0.58, gd = 0.51, cx = w / 2, cz = 0.3 + dz;
    if (this.placeModel('hob', root, cx - gw / 2, topY, cz - gd / 2, gw, 0.05, gd)) return;
    const glass = this.rbox(gw, 0.006, gd, 0.002, M.hobGlass); glass.position.set(cx, topY + 0.003, cz); root.add(glass);
    for (const [dx, dz2, r] of [[-0.14, -0.11, 0.095], [0.15, -0.12, 0.075], [-0.14, 0.12, 0.075], [0.15, 0.1, 0.1]])
      for (const rr of [r, r * 0.55]) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(rr - 0.0025, rr, 72), M.ring);
        ring.rotation.x = -Math.PI / 2; ring.position.set(cx + dx, topY + 0.0062, cz + dz2); root.add(ring);
      }
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.025), M.ring);
    strip.rotation.x = -Math.PI / 2; strip.position.set(cx, topY + 0.0062, cz + gd / 2 - 0.03); root.add(strip);
  }
  ovenFront(root, fx, fy, fw, fh, d) {
    const M = this.mat, z = d;
    if (this.placeModel('oven', root, fx, fy, z - 0.54, fw, fh, 0.56)) return;
    const body = this.rbox(fw, fh, 0.022, 0.002, M.blackGlass); body.position.set(fx + fw / 2, fy + fh / 2, z + 0.011); root.add(body);
    const sh = 0.085, strip = this.rbox(fw, sh, 0.024, 0.002, M.steel); strip.position.set(fx + fw / 2, fy + fh - sh / 2, z + 0.012); root.add(strip);
    const win = this.rbox(fw - 0.12, fh - sh - 0.16, 0.002, 0.004, M.ovenWindow); win.position.set(fx + fw / 2, fy + (fh - sh) / 2 - 0.02, z + 0.0225); root.add(win);
    for (const dx of [-0.21, 0.21]) {
      const k = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 32), M.chrome);
      k.rotation.x = Math.PI / 2; k.position.set(fx + fw / 2 + dx * fw / 0.6, fy + fh - sh / 2, z + 0.034); k.castShadow = true; root.add(k);
    }
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.025), M.display); disp.position.set(fx + fw / 2, fy + fh - sh / 2, z + 0.0245); root.add(disp);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, fw - 0.1, 24), M.brushed);
    bar.rotation.z = Math.PI / 2; bar.position.set(fx + fw / 2, fy + fh - sh - 0.04, z + 0.06); bar.castShadow = true; root.add(bar);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 12), M.brushed);
      p.rotation.x = Math.PI / 2; p.position.set(fx + fw / 2 + s * (fw / 2 - 0.08), fy + fh - sh - 0.04, z + 0.04); root.add(p);
    }
  }
  hoodUnit(root, w, y0, d) {
    const M = this.mat, hh = 0.055;
    if (this.placeModel('hood', root, 0.002, y0 - hh - 0.02, 0.01, w - 0.004, hh + 0.02, d - 0.02)) return;
    this.box(root, w - 0.004, hh, d - 0.02, M.steel, 0.002, y0 - hh, 0.01);
    const visor = this.rbox(w - 0.004, 0.018, 0.12, 0.003, M.blackGlass); visor.position.set(w / 2, y0 - hh - 0.009, d - 0.07); root.add(visor);
    for (const dx of [-0.18, 0.18]) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.018, 24), M.ledStrip); l.rotation.x = Math.PI / 2; l.position.set(w / 2 + dx, y0 - hh - 0.0005, d * 0.45); root.add(l);
    }
  }
  islandHood(g, cx, cz) {
    const M = this.mat, H = this.k.room.ceiling * MM, y = 1.62;
    if (this.placeModel('islandHood', g, cx - 0.45, y, cz - 0.3, 0.9, H - y, 0.6)) return;
    const can = this.rbox(0.9, 0.06, 0.6, 0.004, M.steel); can.position.set(cx, y + 0.03, cz); g.add(can);
    const glass = this.rbox(0.9, 0.008, 0.6, 0.003, M.blackGlass); glass.position.set(cx, y + 0.064, cz); g.add(glass);
    const pipe = this.rbox(0.3, H - y - 0.07, 0.26, 0.003, M.steel); pipe.position.set(cx, y + 0.07 + (H - y - 0.07) / 2, cz); g.add(pipe);
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.18, 0.18]) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), M.ledStrip); l.rotation.x = Math.PI / 2; l.position.set(cx + dx, y - 0.0005, cz + dz); g.add(l); }
    const sp = new THREE.SpotLight('#ffe7c4', this.low ? 0 : 3, 1.6, Math.PI / 2.6, 1, 2); sp.position.set(cx, y - 0.01, cz); sp.target.position.set(cx, 0, cz); g.add(sp, sp.target);
  }
  dryer(root, w, y0, d, t) {
    const M = this.mat.chrome;
    for (const [hy, n0] of [[0.22, 14], [0.5, 10]]) {
      const y = y0 + hy, inner = w - 2 * t - 0.03, n = Math.max(4, Math.round(n0 * w / 0.6));
      for (const zz of [0.06, d - 0.06]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, inner, 8), M); rail.rotation.z = Math.PI / 2; rail.position.set(w / 2, y, zz); root.add(rail);
      }
      for (let i = 0; i < n; i++) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, d - 0.12, 6), M);
        rod.rotation.x = Math.PI / 2; rod.position.set(t + 0.02 + i * (inner - 0.01) / (n - 1), y + 0.004, d / 2); root.add(rod);
      }
    }
  }

  // ---------- свет ----------
  buildLights() {
    const S = this.world, R = this.room, k = this.k, sz = this.low ? 1024 : 2048, W = R.width * MM; this.lamps = [];
    const zm = R.window ? (R.window.from + R.window.to) / 2 * MM : 2.5;
    const sun = new THREE.DirectionalLight('#fff1dc', this.opts.sun ?? 3.2);
    sun.position.set(-4.2, 4.2, zm + 1.6); sun.target.position.set(1.4, 0, zm - 0.3);
    sun.castShadow = true; sun.shadow.mapSize.set(sz, sz);
    const ext = Math.max(4.5, R.depth * MM, W) ;
    Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 20 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    S.add(sun, sun.target);
    // потолочные споты над рабочими зонами
    const A = k.room.walls.A * MM, spots = [[A * 0.3, 1.0], [A * 0.72, 1.0]];
    if (hasWall(k, 'B')) spots.push([1.0, k.room.walls.B * MM * 0.65]);
    if (hasWall(k, 'C')) spots.push([A - 1.0, k.room.walls.C * MM * 0.65]);
    if (hasWall(k, 'I')) { const I = islandPos(k); spots.push([(I.x0 + I.len / 2) * MM, (I.zBack - 300) * MM]); }
    spots.forEach(([x, z], i) => {
      const sp = new THREE.SpotLight('#ffe9cf', this.opts.spot ?? 9, 0, Math.PI / 3.2, 1, 2);
      sp.position.set(x, R.ceiling * MM - 0.02, z); sp.target.position.set(x - 0.05, 0, z * 0.6);
      if (i === 0 && !this.low) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0005; }
      S.add(sp, sp.target);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 32), this.mat.ledStrip);
      lamp.position.set(x, R.ceiling * MM - 0.006, z); S.add(lamp); this.lamps.push(lamp);
    });
    // подсветка столешницы из-под верхних шкафов (по одному свету на ~0.9 м, не больше 8)
    if (!this.low) {
      const y = k.sizes.upBottom * MM - 0.01; let n = 0;
      for (const wall of wallsOf(k)) {
        const ups = this.lay.modules.filter(m => m.wall === wall && m.row === 'up'); if (!ups.length) continue;
        const a0 = Math.min(...ups.map(m => m.a)), a1 = Math.max(...ups.map(m => m.a + m.w)), cnt = Math.max(1, Math.round((a1 - a0) / 900));
        for (let i = 0; i < cnt && n < 8; i++, n++) {
          const a = a0 + (a1 - a0) * (i + 0.5) / cnt, g = this.groups[wall], x = this.sx(wall, a);
          const l = new THREE.SpotLight('#ffe7c4', this.opts.under ?? 2.2, 1.5, Math.PI / 2.4, 1, 2);
          l.position.set(x, y, 0.24); l.target.position.set(x, 0, 0.36); g.add(l, l.target);
        }
      }
    }
    S.add(new THREE.HemisphereLight('#ffffff', '#b8a998', 0.15));
  }

  // ---------- размеры ----------
  buildDims() {
    const grp = new THREE.Group(), S = this.k.sizes, k = this.k, Wl = k.room.walls;
    const mat = new THREE.MeshBasicMaterial({ color: '#1d2a3a', depthTest: false, transparent: true });
    this.dimLabels = [];
    const seg = (p1, p2, label, prio = 1) => {
      const a = new THREE.Vector3(...p1).multiplyScalar(MM), b = new THREE.Vector3(...p2).multiplyScalar(MM), len = a.distanceTo(b);
      if (len < 0.01) return;
      const dir = b.clone().sub(a).normalize();
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, len, 6), mat);
      line.position.copy(a).add(b).multiplyScalar(0.5); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); line.renderOrder = 999; grp.add(line);
      for (const p of [a, b]) {
        const tick = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.05, 6), mat); tick.position.copy(p); tick.renderOrder = 999;
        const perp = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 1).normalize() : new THREE.Vector3(0, 1, 0);
        tick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), perp.clone().add(dir).normalize()); grp.add(tick);
      }
      const div = document.createElement('div'); div.className = 'dim'; div.textContent = label;
      const o = new CSS2DObject(div); o.position.copy(a).add(b).multiplyScalar(0.5); grp.add(o); this.dimLabels.push({ o, prio, label });
    };
    if (k.kind === 'kupe') { kupeDims(this, seg); return grp; }
    const P = (wall, a, y, z) => toWorld(k, wall, a, y, z);
    for (const m of this.lay.modules) {
      // верхние до потолка — ширины подписываем под шкафами
      const upY = S.upBottom + S.upH > k.room.ceiling - 150 ? S.upBottom - 60 : S.upBottom + S.upH + 70;
      const yy = m.row === 'up' ? upY : S.plinth + S.lowH + S.top + 40;
      const zz = m.row === 'up' ? S.upD + 30 : S.topD + 40;
      seg(P(m.wall, m.a, yy, zz), P(m.wall, m.a + m.w, yy, zz), String(m.w));
    }
    for (const wall of wallsOf(k)) if (wall !== 'I') seg(P(wall, 0, 15, S.topD + 250), P(wall, Wl[wall], 15, S.topD + 250), String(Wl[wall]), 3);
    const hw = k.shape === 'U' ? 'C' : 'A', ha = Wl[hw];
    const hs = [0, S.plinth, S.plinth + S.lowH, S.plinth + S.lowH + S.top, S.upBottom, ...(S.upAnt ? [S.upBottom + S.upMain] : []), S.upBottom + S.upH, k.room.ceiling].filter((v, i, a) => i === 0 || v > a[i - 1]);
    for (let i = 0; i < hs.length - 1; i++) seg(P(hw, ha + 90, hs[i], 330), P(hw, ha + 90, hs[i + 1], 330), String(hs[i + 1] - hs[i]), 2);
    seg(P(hw, ha + 260, 0, 330), P(hw, ha + 260, k.room.ceiling, 330), String(k.room.ceiling), 3);
    return grp;
  }

  // ---------- кадры для «Листа для клиента» ----------
  calloutAnchors(open, names) {
    if (this.k.kind === 'kupe') return kupeCallouts(this, open);
    const k = this.k, S = k.sizes, out = [], seen = new Set();
    const add = (key, text, wall, a, y, z) => { if (seen.has(key)) return; seen.add(key); out.push({ text, p: new THREE.Vector3(...toWorld(k, wall, a, y, z)).multiplyScalar(MM) }); };
    const topY = S.plinth + S.lowH + S.top;
    for (const m of this.lay.modules) {
      const c = m.a + m.w / 2;
      if (open) {
        if (m.sink) add('sink', 'Мойка и смеситель', m.wall, c, topY + 150, 200);
        if (m.oven && m.wall === 'I') add('ihood', 'Вытяжка островная', m.wall, c, 1700, 280);
        if (m.oven) { add('hob', 'Варочная панель', m.wall, c, topY + 5, 300); add('oven', 'Духовой шкаф', m.wall, c, m.y0 + m.h - 250, m.d + 20); }
        if (m.hood) { add('lift', 'Подъёмник', m.wall, c, m.y0 + m.h - 40, m.d + 200); add('hoodu', 'Вытяжка встроенная', m.wall, c, m.y0 - 40, m.d - 20); }
        if (m.type === 'drawers') add('dr', 'Ящики с доводчиком', m.wall, c, m.y0 + m.h - 80, m.d + 300);
        if (m.type === 'tall') add('tall', 'Пенал с полками', m.wall, c, m.y0 + m.h * 0.6, m.d - 100);
        if (m.type === 'col_fridge') add('fridge', 'Холодильник встроенный', m.wall, c, m.y0 + 1100, m.d - 60);
        if (m.type === 'col_oven') add('ovencol', 'Духовка и СВЧ в колонне', m.wall, c, m.y0 + 1000, m.d + 30);
        const af = m.facades.find(f => f.ant); if (af) add('ant', af.kind === 'flap' ? 'Антресоль с подъёмником' : 'Антресоль до потолка', m.wall, m.a + af.x + af.w / 2, af.y + af.h / 2, m.d + 150);
        if (m.type === 'corner') add('corner', 'Угловой модуль', m.wall, m.a + (m.blind === 'R' ? 200 : m.w - 200), m.y0 + m.h / 2, m.d - 50);
        for (const z of m.zones || []) {
          const zc = toWorld; void zc;
          if (z.fill === 'dryer') add('dryer', 'Сушка для посуды', m.wall, m.a + z.x + z.w / 2, z.y + 80, m.d / 2);
          if (z.fill === 'rod') add('rod', 'Штанга', m.wall, m.a + z.x + z.w / 2, z.y + z.h - 60, m.d / 2);
          if (z.fill === 'basket') add('basket', 'Корзина выдвижная', m.wall, m.a + z.x + z.w / 2, z.y + 80, m.d - 40);
          if (z.fill === 'drawer') add('idr', 'Внутренний ящик', m.wall, m.a + z.x + z.w / 2, z.y + 80, m.d - 30);
        }
        if (m.facades.some(f => f.kind === 'door') && m.kind === 'up') add('hinge', 'Петли с доводчиком', m.wall, m.a + 30, m.y0 + 100, m.d);
      } else {
        if (m.row === 'up') add('fu', 'Фасады верха — ' + names.facadeUp, m.wall, c, m.y0 + m.h / 2, m.d + 18);
        if (m.kind === 'low' && !m.oven) add('fl', 'Фасады низа — ' + names.facadeLow, m.wall, c, m.y0 + m.h / 2, m.d + 18);
        if (m.kind === 'low') add('top', 'Столешница — ' + names.top, m.wall, c, topY - 10, S.topD);
        if (m.kind === 'low') add('plinth', 'Цоколь 100 мм', m.wall, c, 50, S.lowD - 40);
        if (m.facades.some(f => f.kind === 'drawer')) add('handle', 'Ручки-скобы 128 мм', m.wall, c, m.y0 + m.h - 40, m.d + 45);
        if (m.wall !== 'I' && m.kind === 'low') add('apron', 'Фартук — ' + names.apron, m.wall, c, topY + 300, 8);
      }
    }
    return out;
  }
  async renderShot(w, h, { open = false } = {}, names = {}) {
    const r = this.renderer, size = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio();
    const saved = { p: this.camera.position.clone(), t: this.controls.target.clone(), ins: { ...this.insets }, openT: this.openT, fill: this.fillMode, dims: this.dims.visible, sel: this.selMesh?.visible, paused: this.paused };
    this.paused = true; if (this.fillMode) this.setFillMode(false);
    this.dims.visible = false; if (this.selMesh) this.selMesh.visible = false;
    r.setPixelRatio(1); r.setSize(w, h, false); if (this.composer) { this.composer.setPixelRatio(1); this.composer.setSize(w, h); }
    this.insets = { top: 0, bottom: 0, right: 0 };
    const cw = this.container.clientWidth, ch = this.container.clientHeight;
    Object.defineProperty(this.container, 'clientWidth', { value: w, configurable: true }); Object.defineProperty(this.container, 'clientHeight', { value: h, configurable: true });
    this.camera.aspect = w / h; this.camera.fov = 38; this.camera.clearViewOffset(); this.camera.updateProjectionMatrix();
    const v = this.entryView(); this.camera.position.copy(v.p); this.camera.lookAt(v.t); this.camera.updateMatrixWorld();
    this.openT = open ? 1 : 0; this.applyOpen();
    for (const g of this.gapPlanes) g.visible = !open;
    this.ceilingMesh.visible = this.camera.position.y < this.room.ceiling * MM - 0.05; for (const l of this.lamps) l.visible = this.ceilingMesh.visible;
    this.refreshStatic();
    if (this.composer) this.composer.render(); else r.render(this.scene, this.camera);
    const url = r.domElement.toDataURL('image/jpeg', 0.9);
    const callouts = this.calloutAnchors(open, names).map(c => { const q = c.p.clone().project(this.camera); return { text: c.text, x: (q.x + 1) / 2 * w, y: (1 - q.y) / 2 * h }; })
      .filter(c => c.x > 0 && c.x < w && c.y > 0 && c.y < h);
    delete this.container.clientWidth; delete this.container.clientHeight; void cw; void ch;
    r.setPixelRatio(pr); r.setSize(size.x, size.y);
    this.insets = saved.ins; this.openT = saved.openT; this.applyOpen(); this.dims.visible = saved.dims; if (this.selMesh) this.selMesh.visible = true;
    this.resize(); this.camera.position.copy(saved.p); this.controls.target.copy(saved.t); this.controls.update();
    if (saved.fill) this.setFillMode(true);
    this.paused = saved.paused;
    return { url, callouts };
  }

  // подписи размеров не налезают друг на друга: важные ставим первыми, остальные сдвигаем или прячем
  declutter() {
    const W = this.container.clientWidth, H = this.container.clientHeight, placed = [];
    const v = new THREE.Vector3();
    const zs = this.zoneSel, src = [...(this.dims.visible ? this.dimLabels : []), ...(this.fillMode ? this.zoneLabels.map(o => ({ o, label: o.element.textContent,
      prio: zs && o.userData.zone.modIdx === zs.modIdx && o.userData.zone.path === zs.path ? 9 : 0.5 })) : [])];
    const list = src.sort((p, q) => q.prio - p.prio);
    for (const L of list) {
      L.o.getWorldPosition(v).project(this.camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, w = 7 * L.label.length + 14, h = 19;
      let ok = false;
      for (const dy of [0, -20, 20, -40, 40]) {
        const r = [x - w / 2, y + dy - h / 2, x + w / 2, y + dy + h / 2];
        if (!placed.some(p => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1])) { placed.push(r); L.o.element.style.marginTop = dy + 'px'; ok = true; break; }
      }
      L.o.element.style.visibility = ok ? '' : 'hidden';
    }
  }

  // ---------- выбор модуля ----------
  pick(el) {
    let down = null;
    el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !this.kitchen) return;
      const rect = el.getBoundingClientRect(), rc = new THREE.Raycaster();
      rc.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1), this.camera);
      const hits = rc.intersectObject(this.kitchen, true);
      if (this.fillMode) { const zh = hits.find(h => h.object.userData.zone); this.onZonePick?.(zh ? zh.object.userData.zone : null); return; }
      const hit = hits[0];
      let o = hit?.object;
      for (let q = o; q; q = q.parent) if (q.userData.kupePart || q.userData.kupeDoor !== undefined) { this.onKupePick?.(q.userData.kupePart || { door: q.userData.kupeDoor, part: 0 }); return; }
      while (o && o.userData.modIdx === undefined) o = o.parent;
      this.onPick?.(o ? o.userData.modIdx : -1);
    });
  }
  setSelected(idx) {
    this.selected = idx; this.dirty = true;
    if (this.selMesh) { this.selMesh.parent?.remove(this.selMesh); this.selMesh.traverse(o => o.geometry?.dispose()); this.selMesh = null; }
    const R = this.modRoots?.[idx]; if (!R) return;
    const g = new THREE.Group(), geo = new THREE.BoxGeometry(R.w + 0.01, R.h + 0.01, R.d + 0.04);
    const m = new THREE.Mesh(geo, this.mat.sel); m.renderOrder = 998; g.add(m);
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), this.mat.selEdge));
    g.position.set(R.w / 2, R.y0 + R.h / 2, (R.d + 0.04) / 2 - 0.005); R.root.add(g); this.selMesh = g;
  }

  // ---------- вид ----------
  setOpen(on) { this.openTarget = on ? 1 : 0; }
  setDims(on) { this.dimsOn = on; if (this.dims) this.dims.visible = on; this.labels.domElement.style.display = on ? '' : 'none'; }
  setInsets(top, bottom, right = 0) { this.insets = { top, bottom, right }; this.resize(); }
  // «вид от входа»: камера подбирается так, чтобы вся кухня помещалась между верхней и нижней панелями
  entryView() {
    const box = new THREE.Box3().setFromObject(this.kitchen), c = box.getCenter(new THREE.Vector3());
    const target = new THREE.Vector3(c.x, 1.0, c.z);
    const dir = (this.k.shape === 'U' ? new THREE.Vector3(0, 0.36, 1) : new THREE.Vector3(0.66, this.camera.aspect < 0.9 ? 0.5 : 0.3, 0.72)).normalize();
    const xR = 0.92 - 2 * (this.insets.right || 0) / (this.container.clientWidth || 1);
    const H = this.container.clientHeight || 1, yTop = 1 - 2 * this.insets.top / H - 0.04, yBot = -1 + 2 * this.insets.bottom / H + 0.04;
    // точки — углы самих модулей (у Г-кухни пустой угол коробки не учитываем)
    const pts = (this.lay.fitPts || []).map(p => new THREE.Vector3(...p).multiplyScalar(MM));
    if (!this.lay.fitPts) for (const m of this.lay.modules) for (const [aa, zz] of [[m.a, 0], [m.a + m.w, 0], [m.a, m.d + 40], [m.a + m.w, m.d + 40]])
      for (const yy of [m.row === 'up' ? m.y0 : 0, m.y0 + m.h]) pts.push(new THREE.Vector3(...toWorld(this.k, m.wall, aa, yy, zz)).multiplyScalar(MM));
    const cam = this.camera.clone(); let hi = 25;
    const place = dd => { cam.position.copy(target).addScaledVector(dir, dd); cam.lookAt(target); cam.updateMatrixWorld(); };
    for (let pass = 0; pass < 3; pass++) {
      let lo = 1; hi = 25;
      for (let it = 0; it < 30; it++) {
        const dd = (lo + hi) / 2; place(dd);
        const ok = pts.every(p => { const q = p.clone().project(cam); return q.x > -0.92 && q.x < xR && q.y < yTop && q.y > yBot && q.z < 1; });
        if (ok) hi = dd; else lo = dd;
      }
      // сдвиг по вертикали: середина кухни — в середину свободного места
      place(hi); let y0 = Infinity, y1 = -Infinity;
      for (const p of pts) { const q = p.clone().project(cam); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      const d = (y0 + y1) / 2 - (yTop + yBot) / 2;
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      target.addScaledVector(up, d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * hi);
    }
    return { p: target.clone().addScaledVector(dir, hi), t: target };
  }
  setView(name, instant = false) {
    if (name !== 'entry' || !this.kitchen) return;
    const v = this.entryView();
    if (instant) { this.camera.position.copy(v.p); this.controls.target.copy(v.t); this.controls.update(); return; }
    this.camAnim = { from: { p: this.camera.position.clone(), t: this.controls.target.clone() }, to: v, k: 0 };
  }
  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight; if (!w || !h) return;
    this.camera.aspect = w / h; this.camera.fov = this.camera.aspect < 0.9 ? 60 : 46;
    const off = (this.insets.bottom - this.insets.top) / 2, offX = (this.insets.right || 0) / 2;
    if (off || offX) this.camera.setViewOffset(w, h, offX, off, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h); this.labels.setSize(w, h);
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
  }
  tick() {
    if (!this.world || this.paused) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.gapPlanes) for (const g of this.gapPlanes) g.visible = this.openT < 0.01 && !this.fillMode;
    if (this.openT !== this.openTarget) {
      const sp = dt / 0.9; this.openT = this.openTarget > this.openT ? Math.min(1, this.openT + sp) : Math.max(0, this.openT - sp); this.applyOpen();
    }
    if (this.camAnim) {
      const a = this.camAnim; a.k = Math.min(1, a.k + dt / 1.0); const e = 1 - Math.pow(1 - a.k, 3);
      this.camera.position.lerpVectors(a.from.p, a.to.p, e); this.controls.target.lerpVectors(a.from.t, a.to.t, e);
      if (a.k >= 1) this.camAnim = null;
    }
    this.ceilingMesh.visible = this.camera.position.y < this.room.ceiling * MM - 0.05;
    for (const l of this.lamps) l.visible = this.ceilingMesh.visible;
    this.controls.update();
    const cv = this.ceilingMesh.visible; if (cv !== this._cv) { this._cv = cv; this.dirty = true; }
    if (this.dirty) this.refreshStatic();
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
    if (this.dims.visible || this.fillMode) { this.labels.render(this.scene, this.camera); if (this.frameN++ % 6 === 0) this.declutter(); }
  }
  refreshStatic() { this.scene.updateMatrixWorld(); this.renderer.shadowMap.needsUpdate = true; this.dirty = false; }
  // если телефон не тянет (меньше 26 кадр/с) — сами переходим в облегчённый режим: без затенения углов, меньше пикселей
  adapt(dt) {
    if (this.low || !this.composer || this.opts.noAdapt) return;
    const a = this._ad ||= { n: 0, t: 0 }; a.n++; a.t += dt;
    if (a.n === 90) { if (a.n / a.t < 26) { this.composer.dispose?.(); this.composer = null; this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); this.resize(); this.lowered = true; console.info('Конструктор: облегчённый режим'); } a.n = 0; a.t = 0; this._adDone = true; }
  }
  applyOpen(t = this.openT) {
    this.dirty = true;
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    for (const o of this.openables || []) {
      if (o.kind === 'door') o.obj.rotation.y = o.sign * e * THREE.MathUtils.degToRad(100);
      else if (o.kind === 'flap') o.obj.rotation.x = -e * THREE.MathUtils.degToRad(95);
      else if (o.kind === 'drawer') o.obj.position.z = e * o.ext;
      else if (o.kind === 'slide') o.obj.position.x = o.x0 + e * o.dx;   // дверь купе едет по рельсу
    }
  }
  jump(open) { this.openT = this.openTarget = open ? 1 : 0; this.applyOpen(); }
  snapshot() { this.tick(); return this.renderer.domElement.toDataURL('image/png'); }
}

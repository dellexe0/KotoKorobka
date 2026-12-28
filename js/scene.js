/* КотоКоробка — 3D-сцена: коробка, стол, свет, камера, миниатюры. */
(function () {
  'use strict';
  const T = THREE;
  const A = window.WorldArt;
  const C = window.CatFactory.color;
  const SH = window.KotoShaders;
  const UP = new T.Vector3(0, 1, 0);
  const FLOOR_Y = A.FLOOR_Y;
  const CAT_BASE_Y = FLOOR_Y + 0.022;
  const TABLE_Y = -0.145;
  const FOV=24, FILL=.964;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let aimX=0,aimZ=0,px=0,pz=0,distance=10,park=false,lastWorld=null;
  try {park=localStorage.getItem('kotokorobka_scenery')==='park';} catch (_) {}
  function orbit(d,dx=0,dz=0){
    const home=activeLevelId===0;
    const pitch=home?.61+dz*.052:.381;
    const azimuth=home?-.233+dx*.063:0;
    const target=home?.397:.281;
    camera.position.set(Math.sin(azimuth)*d*Math.sin(pitch),target+d*Math.cos(pitch),Math.cos(azimuth)*d*Math.sin(pitch));
    camera.lookAt(0,target,0);camera.updateMatrixWorld(true);
  }
  function scenery(){
    if(lastWorld){park=!park;buildWorld(...lastWorld);fitCamera();}
    try {localStorage.setItem('kotokorobka_scenery',park?'park':'desk');}catch(_){}
    for(const el of document.querySelectorAll('.js-scenery')){
      const title=park?'Перейти в мастерскую':'Перейти в парк';el.title=title;el.setAttribute('aria-label',title);
      el.querySelector('use').setAttribute('href',park?'#i-house':'#i-tree');
    }
    document.body.classList.toggle('in-park',park);
  }

  let renderer, scene, camera, canvas;
  let worldGroup = null, catsGroup = null, frameCb = null;
  let W = 1, H = 1, wallT = 0.34, wallH = 0.6, rimH = 0.075, topBoxY = 0.8;
  let viewW = 1, viewH = 1;
  let stageRect = null, activeLevelId = 0;
  let hemi, key, fillLight;
  let raycaster = new T.Raycaster();
  let thumb = null;
  let v3 = new T.Vector3();
  const lin = (hex) => new T.Color(hex).convertSRGBToLinear();

  /* ------------------------- Геометрия коробки --------------------------- */
  function roundedRectShape(w, h, r) {
    const s = new T.Shape();
    const x = -w / 2, y = -h / 2, rad = Math.min(r, w / 2, h / 2);
    s.moveTo(x + rad, y);
    s.lineTo(x + w - rad, y); s.quadraticCurveTo(x + w, y, x + w, y + rad);
    s.lineTo(x + w, y + h - rad); s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    s.lineTo(x + rad, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rad);
    s.lineTo(x, y + rad); s.quadraticCurveTo(x, y, x + rad, y);
    return s;
  }

  function roundedBlockGeo(sx, sy, sz, radius, bevel) {
    const b = Math.min(bevel == null ? 0.03 : bevel, sy * 0.3, sx * 0.2, sz * 0.2);
    const shape = roundedRectShape(Math.max(0.01, sx - 2 * b), Math.max(0.01, sz - 2 * b), Math.max(0.004, radius - b));
    const g = new T.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, sy - 2 * b), steps: 1, curveSegments: 6,
      bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2
    });
    g.rotateX(-Math.PI / 2);
    g.center();
    g.translate(0, sy / 2, 0);
    return g;
  }

  /* --------------------------- Мир и коробка ----------------------------- */
  function buildWorld(chapter, cols, rows, levelId, seed) {
    disposeWorld();
    lastWorld=[chapter,cols,rows,levelId,seed];
    W = cols; H = rows; activeLevelId = levelId;
    const theme = A.THEMES[chapter.id] || A.THEMES.cardboard;
    const g = new T.Group();
    g.name = 'world';
    scene.add(g);
    worldGroup = g;

    scene.background = lin(theme.bg);
    renderer.setClearColor(lin(theme.bg), 1);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const matCache = new Map();
    const M = (color, opts) => {
      const key = color + JSON.stringify(opts || {});
      if (!matCache.has(key)) {
        matCache.set(key, new T.MeshStandardMaterial(Object.assign({
          color: lin(color), roughness: 0.82, metalness: 0
        }, opts || {})));
      }
      return matCache.get(key);
    };

    /* Город и парк вокруг коробки: подробная карта + дальние кварталы. */
    let layout;
    if (!park) Studio.build(g,theme,cols,rows,TABLE_Y,!levelId);
    else {
    layout = A.layoutCity(theme, cols, rows, seed);
    const mapTex = new T.CanvasTexture(A.drawCityMap(theme, layout));
    mapTex.encoding = T.sRGBEncoding;
    mapTex.anisotropy = maxAniso;
    // Шейдер «живой» карты: плывущие облачные тени и солнечный/лунный блик.
    const mapMat = SH.patchMap(new T.MeshStandardMaterial({ map: mapTex, roughness: 0.96, metalness: 0 }), { night: !!layout.pal.night });
    const mapPlane = new T.Mesh(new T.PlaneGeometry(layout.ext, layout.ext), mapMat);
    mapPlane.rotation.x = -Math.PI / 2;
    mapPlane.position.y = TABLE_Y;
    mapPlane.receiveShadow = true;
    g.add(mapPlane);

    const outTex = new T.CanvasTexture(A.drawOutskirtTexture(theme));
    outTex.wrapS = outTex.wrapT = T.RepeatWrapping;
    outTex.repeat.set(56, 56);
    outTex.encoding = T.sRGBEncoding;
    outTex.anisotropy = Math.min(4, maxAniso);
    const outerSpan = layout.ext * 28;
    const outerPlane = new T.Mesh(new T.PlaneGeometry(outerSpan, outerSpan), new T.MeshStandardMaterial({ map: outTex, roughness: 0.97, metalness: 0 }));
    outerPlane.rotation.x = -Math.PI / 2;
    outerPlane.position.y = TABLE_Y - 0.02;
    outerPlane.receiveShadow = true;
    g.add(outerPlane);
    }

    const b = theme.id==='cardboard' ? {...theme.box,wall:'#d99054',rim:'#edae65',base:'#a25730',wallT:.273,rimH:.105,wallH:.535} : theme.box;
    const t = b.wallT;
    wallT = t; wallH = b.wallH; rimH = b.rimH;
    topBoxY = FLOOR_Y + b.wallH + b.rimH;
    const rimTop = topBoxY;
    const halfW = cols / 2, halfH = rows / 2;

    /* База и пол */
    const baseH = 0.2;
    const base = new T.Mesh(roundedBlockGeo(cols + 2 * t + 0.2, baseH, rows + 2 * t + 0.2, 0.28, 0.045), M(b.base, { roughness: b.roughness }));
    base.position.y = FLOOR_Y - baseH;
    base.castShadow = true; base.receiveShadow = true;
    g.add(base);

    const floorCanvas = Studio.floor(theme, cols, rows, seed);
    const floorTex = new T.CanvasTexture(floorCanvas);
    floorTex.encoding = T.sRGBEncoding;
    floorTex.anisotropy = maxAniso;
    const floor = new T.Mesh(new T.PlaneGeometry(cols, rows), new T.MeshStandardMaterial({ map: floorTex, roughness: 0.93, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR_Y + 0.004;
    floor.receiveShadow = true;
    g.add(floor);

    /* Стенки и ободок */
    const wallMat = M(b.wall, { roughness: b.roughness });
    const rimMat = M(b.rim, { roughness: Math.max(0.45, b.roughness - 0.12) });
    const wallParts = [
      { sx: t, sz: rows + 2 * t, x: -(halfW + t / 2), z: 0 },
      { sx: t, sz: rows + 2 * t, x: halfW + t / 2, z: 0 },
      { sx: cols, sz: t, x: 0, z: -(halfH + t / 2) },
      { sx: cols, sz: t, x: 0, z: halfH + t / 2 }
    ];
    wallParts.forEach((p) => {
      const wm = new T.Mesh(roundedBlockGeo(p.sx, b.wallH, p.sz, 0.1, 0.035), wallMat);
      wm.position.set(p.x, FLOOR_Y, p.z);
      wm.castShadow = true; wm.receiveShadow = true;
      g.add(wm);
      const rimW = p.sx === t ? t + 0.07 : cols + 0.06;
      const rimD = p.sx === t ? rows + 2 * t + 0.07 : t + 0.07;
      const rm = new T.Mesh(roundedBlockGeo(rimW, b.rimH, rimD, 0.09, 0.028), rimMat);
      rm.position.set(p.x, FLOOR_Y + b.wallH, p.z);
      rm.castShadow = true; rm.receiveShadow = true;
      g.add(rm);
    });

    /* Декоративные элементы темы */
    const flatMat = (color, opts) => M(color, Object.assign({
      roughness: 1, transparent: true, opacity: 1,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }, opts || {}));
    const flatPlane = (material, w, d, x, y, z, rot) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, d), material);
      m.rotation.set(-Math.PI / 2, 0, rot || 0);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const topLabel = (text, bg, ink, width, side) => {
      const canvas = A.drawLabelTexture(text, bg, ink);
      const tex = new T.CanvasTexture(canvas);
      tex.encoding = T.sRGBEncoding; tex.anisotropy = maxAniso;
      const lm = new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const lw = Math.min(width, cols - 0.45);
      const mesh = new T.Mesh(new T.PlaneGeometry(lw, lw * 0.25), lm);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, rimTop + 0.009, side === 'bottom' ? halfH + t / 2 : -(halfH + t / 2));
      mesh.receiveShadow = true;
      g.add(mesh);
      return mesh;
    };
    const geoDisposeLater = [];

    if (theme.id === 'cardboard') {
      topLabel(b.label, b.labelBg, b.labelInk, 2.45, 'top');
      const tapeMat = flatMat('#ead3a6', { roughness: 0.45, opacity: 0.88 });
      for (const sx of [-cols * 0.27, cols * 0.27]) {
        flatPlane(tapeMat, 0.27, t + 0.08, sx, rimTop + 0.007, -(halfH + t / 2));
        flatPlane(tapeMat, 0.27, t + 0.08, sx, rimTop + 0.007, halfH + t / 2);
      }
      flatPlane(tapeMat, t + 0.08, 0.27, -(halfW + t / 2), rimTop + 0.007, rows * 0.22);
      flatPlane(tapeMat, t + 0.08, 0.27, halfW + t / 2, rimTop + 0.007, -rows * 0.22);
      // Маленький штамп-лапка на свободном месте ободка.
      const pawCanvas = A.drawNoteTexture('Мяу', b.labelBg, b.labelInk);
      // (открытка остаётся только как отдельный реквизит — ободок не перегружаем)
      void pawCanvas;
    } else if (theme.id === 'wicker') {
      // Плетёная косичка по ободку.
      const sphereGeo = new T.SphereGeometry(1, 8, 6);
      const braidGeoDispose = sphereGeo;
      geoDisposeLater.push(sphereGeo);
      const m1 = flatMat('#e0b77c', { opacity: 1 }); m1.transparent = false; m1.polygonOffset = false;
      const m2 = flatMat('#bd8b51', { opacity: 1 }); m2.transparent = false; m2.polygonOffset = false;
      const items = [];
      const addEdge = (x1, z1, x2, z2, alongX) => {
        const len = Math.hypot(x2 - x1, z2 - z1);
        const n = Math.max(2, Math.round(len / 0.2));
        for (let i = 0; i < n; i++) {
          const tt = (i + 0.5) / n;
          items.push({ x: x1 + (x2 - x1) * tt, z: z1 + (z2 - z1) * tt, alongX });
        }
      };
      const ex = halfW + t / 2, ez = halfH + t / 2;
      addEdge(-ex, -(halfH + t), -ex, halfH + t, false);
      addEdge(ex, -(halfH + t), ex, halfH + t, false);
      addEdge(-halfW, -ez, halfW, -ez, true);
      addEdge(-halfW, ez, halfW, ez, true);
      const lists = [[], []];
      items.forEach((it, i) => lists[i % 2].push(it));
      const dummy = new T.Object3D();
      lists.forEach((list, li) => {
        if (!list.length) return;
        const inst = new T.InstancedMesh(sphereGeo, li ? m2 : m1, list.length);
        list.forEach((it, i) => {
          dummy.position.set(it.x, rimTop + 0.032, it.z);
          if (it.alongX) dummy.scale.set(0.115, 0.062, 0.155); else dummy.scale.set(0.155, 0.062, 0.115);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.receiveShadow = true; inst.castShadow = true;
        g.add(inst);
      });
      topLabel(b.label, b.labelBg, b.labelInk, 2.35, 'top');
    } else if (theme.id === 'wood') {
      // Металлические уголки и швы на ободке.
      const cornerMat = M('#7c8792', { roughness: 0.45, metalness: 0.45 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cap = new T.Mesh(roundedBlockGeo(t + 0.12, 0.035, t + 0.12, 0.05, 0.012), cornerMat);
        cap.position.set(sx * (halfW + t / 2), rimTop - 0.006, sz * (halfH + t / 2));
        cap.castShadow = true;
        g.add(cap);
      }
      const seamMat = flatMat('#3e2615', { opacity: 0.55, roughness: 1 });
      for (const dz of [-0.5, 0.5]) {
        flatPlane(seamMat, cols + 0.06, 0.026, 0, rimTop + 0.006, -(halfH + t / 2) + dz * t);
        flatPlane(seamMat, cols + 0.06, 0.026, 0, rimTop + 0.006, halfH + t / 2 + dz * t);
      }
      for (const dx of [-0.5, 0.5]) {
        flatPlane(seamMat, 0.026, rows + 2 * t + 0.07, -(halfW + t / 2) + dx * t, rimTop + 0.006, 0);
        flatPlane(seamMat, 0.026, rows + 2 * t + 0.07, halfW + t / 2 + dx * t, rimTop + 0.006, 0);
      }
      // Шляпки гвоздей.
      const nailMat = M('#d3d7da', { roughness: 0.35, metalness: 0.55 });
      const nailGeo = new T.SphereGeometry(1, 8, 6); geoDisposeLater.push(nailGeo);
      const nails = [];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) nails.push([sx * (halfW + t / 2) - sx * 0.09, sz * (halfH + t / 2) - sz * 0.09]);
      const ni = new T.InstancedMesh(nailGeo, nailMat, nails.length);
      const dm = new T.Object3D();
      nails.forEach(([x, z], i) => { dm.position.set(x, rimTop + 0.012, z); dm.scale.setScalar(0.045); dm.updateMatrix(); ni.setMatrixAt(i, dm.matrix); });
      g.add(ni);
      topLabel(b.label, b.labelBg, b.labelInk, 2.85, 'top');
    } else if (theme.id === 'gift') {
      // Ленты на полу и бант.
      const ribbonPink = flatMat('#e37f9a', { roughness: 0.7 });
      const ribbonCream = flatMat('#fff0e2', { roughness: 0.7 });
      const ry = FLOOR_Y + 0.017;
      flatPlane(ribbonPink, 0.5, rows, 0, ry, 0);
      flatPlane(ribbonCream, 0.3, rows, 0, ry + 0.002, 0);
      flatPlane(ribbonPink, cols, 0.5, 0, ry, 0);
      flatPlane(ribbonCream, cols, 0.3, 0, ry + 0.002, 0);
      // Лента через ободок.
      flatPlane(ribbonPink, 0.44, t + 0.09, 0, rimTop + 0.007, -(halfH + t / 2));
      flatPlane(ribbonCream, 0.26, t + 0.09, 0, rimTop + 0.009, -(halfH + t / 2));
      flatPlane(ribbonPink, 0.44, t + 0.09, 0, rimTop + 0.007, halfH + t / 2);
      flatPlane(ribbonCream, 0.26, t + 0.09, 0, rimTop + 0.009, halfH + t / 2);
      // Бант на верхней стенке.
      const bowMat = M('#fbe3d3', { roughness: 0.7 });
      const bowPink = M('#e37f9a', { roughness: 0.7 });
      const by = rimTop + 0.085, bz = -(halfH + t / 2);
      [-1, 1].forEach((side) => {
        const loop = new T.Mesh(new T.TorusGeometry(1, 0.28, 8, 20), bowMat);
        loop.scale.set(0.17, 0.115, 0.12);
        loop.position.set(side * 0.17, by, bz);
        loop.rotation.set(-Math.PI / 2, 0, side * 0.55);
        loop.castShadow = true;
        g.add(loop);
        const tail = new T.Mesh(new T.PlaneGeometry(1, 1), bowPink);
        tail.scale.set(0.1, 0.26, 1);
        tail.rotation.set(-Math.PI / 2, 0, -side * 0.5);
        tail.position.set(side * 0.11, rimTop + 0.06, bz + 0.11);
        g.add(tail);
      });
      const knot = new T.Mesh(new T.SphereGeometry(1, 14, 10), bowPink);
      knot.scale.set(0.075, 0.06, 0.07); knot.position.set(0, by + 0.015, bz); knot.castShadow = true;
      g.add(knot);
      topLabel(b.label, b.labelBg, b.labelInk, 2.25, 'bottom');
    } else if (theme.id === 'suitcase') {
      const strapMat = flatMat('#5f3a20', { roughness: 0.62 });
      const strapHi = flatMat('#8a5a32', { roughness: 0.62 });
      const sy = FLOOR_Y + 0.017;
      for (const sx of [-cols * 0.23, cols * 0.23]) {
        flatPlane(strapMat, 0.2, rows, sx, sy, 0);
        flatPlane(strapHi, 0.022, rows, sx - 0.065, sy + 0.002, 0);
        flatPlane(strapHi, 0.022, rows, sx + 0.065, sy + 0.002, 0);
        flatPlane(strapMat, 0.2, t + 0.09, sx, rimTop + 0.007, -(halfH + t / 2));
        flatPlane(strapMat, 0.2, t + 0.09, sx, rimTop + 0.007, halfH + t / 2);
      }
      // Пряжки.
      const buckleMat = M('#e6b34a', { roughness: 0.35, metalness: 0.45 });
      const slotMat = M('#4a2d18', { roughness: 0.6 });
      for (const sx of [-cols * 0.23, cols * 0.23]) for (const sz of [-1, 1]) {
        const zb = sz * (halfH + t / 2);
        const bk = new T.Mesh(roundedBlockGeo(0.3, 0.05, 0.19, 0.04, 0.012), buckleMat);
        bk.position.set(sx, rimTop + 0.006, zb);
        g.add(bk);
        const slot = new T.Mesh(new T.PlaneGeometry(0.16, 0.055), slotMat);
        slot.rotation.x = -Math.PI / 2; slot.position.set(sx, rimTop + 0.06, zb);
        g.add(slot);
      }
      // Уголки-накладки.
      const guardMat = M('#8f5c2c', { roughness: 0.55 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cap = new T.Mesh(roundedBlockGeo(t + 0.11, 0.04, t + 0.11, 0.065, 0.014), guardMat);
        cap.position.set(sx * (halfW + t / 2), rimTop - 0.008, sz * (halfH + t / 2));
        cap.castShadow = true;
        g.add(cap);
      }
      // Наклейки-путешествия на нижнем ободке.
      const stickerCols = ['#ef8164', '#63b2b0', '#f2c04e'];
      for (let i = 0; i < 3; i++) {
        const sx = -halfW + 0.42 + i * 0.42;
        const sz = halfH + t * 0.5;
        const st = new T.Mesh(new T.CircleGeometry(0.115, 24), M(stickerCols[i], { roughness: 0.6 }));
        st.rotation.x = -Math.PI / 2; st.position.set(sx, rimTop + 0.008, sz);
        g.add(st);
      }
      topLabel(b.label, b.labelBg, b.labelInk, 2.75, 'top');
    } else if (theme.id === 'treasure') {
      // Золотые уголки и заклёпки.
      const gold = M('#e2b04a', { roughness: 0.36, metalness: 0.42 });
      const goldDark = M('#a97925', { roughness: 0.45, metalness: 0.35 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cap = new T.Mesh(roundedBlockGeo(t + 0.14, 0.045, t + 0.14, 0.07, 0.016), gold);
        cap.position.set(sx * (halfW + t / 2), rimTop - 0.008, sz * (halfH + t / 2));
        cap.castShadow = true;
        g.add(cap);
      }
      const studGeo = new T.SphereGeometry(1, 8, 6); geoDisposeLater.push(studGeo);
      const positions = [];
      for (let x = -halfW + 0.5; x <= halfW - 0.49; x += 0.52) {
        if (Math.abs(x) < 0.35) continue;
        positions.push([x, -(halfH + t / 2)], [x, halfH + t / 2]);
      }
      for (let z = -halfH + 0.2; z <= halfH - 0.19; z += 0.52) {
        positions.push([-(halfW + t / 2), z], [halfW + t / 2, z]);
      }
      const studs = new T.InstancedMesh(studGeo, gold, positions.length);
      const dm = new T.Object3D();
      positions.forEach(([x, z], i) => { dm.position.set(x, rimTop + 0.012, z); dm.scale.setScalar(0.052); dm.updateMatrix(); studs.setMatrixAt(i, dm.matrix); });
      studs.castShadow = true;
      g.add(studs);
      // Замок на верхнем ободке.
      const lz = -(halfH + t / 2), ly = rimTop + 0.008;
      const plate = new T.Mesh(roundedBlockGeo(0.42, 0.075, 0.32, 0.08, 0.018), gold);
      plate.position.set(0, ly, lz); plate.castShadow = true; g.add(plate);
      const keyMat = M('#2a2018', { roughness: 0.5 });
      const kh = new T.Mesh(new T.CircleGeometry(0.06, 20), keyMat);
      kh.rotation.x = -Math.PI / 2; kh.position.set(0, ly + 0.084, lz - 0.02); g.add(kh);
      const kb = new T.Mesh(new T.PlaneGeometry(0.045, 0.1), keyMat);
      kb.rotation.x = -Math.PI / 2; kb.position.set(0, ly + 0.085, lz + 0.055); g.add(kb);
      // Рубинчики по бокам.
      const ruby = new T.MeshStandardMaterial({ color: lin('#c8324a'), roughness: 0.25, metalness: 0.1, emissive: lin('#5e0f1c'), emissiveIntensity: 0.5 });
      for (const sx of [-1, 1]) {
        const gem = new T.Mesh(new T.SphereGeometry(1, 12, 10), ruby);
        gem.scale.setScalar(0.07); gem.position.set(sx * (halfW + t / 2), rimTop + 0.06, 0); g.add(gem);
      }
      topLabel(b.label, b.labelBg, b.labelInk, 2.65, 'bottom');
    }

    if (park) {
    /* Объёмное окружение парка: деревья, фонари, лавочки, кусты. */
    addEnvironment(g, layout, theme);
    /* Максимальный 2.5D: объёмный пруд, живая изгородь, клумбы, машины, искры. */
    addPond(g, layout, TABLE_Y + 0.004);
    addHedges(g, layout, TABLE_Y + 0.004);
    addFlowerBeds(g, layout, TABLE_Y + 0.004);
    addSparkles(g, layout, TABLE_Y + 0.004);
    addTraffic(g, layout);

    /* Реквизит на площади */
    addProps(g, theme, cols, rows, t, (px, pz) => M, flatMat);

    }
    /* Тени: подгоняем область ключевого света под размер коробки и парка. */
    const span = Math.max(cols, rows) / 2 + 5.2;
    const sc = key.shadow.camera;
    sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span;
    sc.near = 0.5; sc.far = 45;
    sc.updateProjectionMatrix();
    const ldir = new T.Vector3(-.76, 1.2, -.53).normalize();
    key.position.copy(ldir).multiplyScalar(24);
    key.target.position.set(0, 0, 0);
    key.target.updateMatrixWorld();

    /* Применяем отложенную утилизацию геометрий, если что-то создали вручную. */
    return { theme, geoDisposeLater };
  }

  /* --------------- Объёмное окружение: деревья, фонари, лавочки --------- */
  function addEnvironment(g, layout, theme) {
    const P = layout.pal;
    const dummy = new T.Object3D();
    const cLin = (hex) => new T.Color(hex).convertSRGBToLinear();
    const rng = A.seeded((layout.mapSeed ^ 0x51ed270b) >>> 0);
    const baseY = TABLE_Y + 0.004;

    /* Лиственные деревья: ствол + три шарообразных «облака» кроны. */
    const roundTrees = layout.trees3d.filter((t) => !t.conifer);
    const pines = layout.trees3d.filter((t) => t.conifer);
    if (roundTrees.length) {
      const trunks = new T.InstancedMesh(
        new T.CylinderGeometry(0.07, 0.11, 1, 7),
        new T.MeshStandardMaterial({ color: lin(P.trunk), roughness: 0.92, metalness: 0 }),
        roundTrees.length
      );
      // Ветряной шейдер: верхушки крон покачиваются, фаза — от позиции дерева.
      const canopy = new T.InstancedMesh(
        new T.IcosahedronGeometry(1, 1),
        SH.patchSway(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0 }), { amp: 0.06, freq: 1.3 }),
        roundTrees.length * 3
      );
      const hiC = cLin(P.treeHi), shC = cLin(P.treeShade);
      let bi = 0;
      roundTrees.forEach((tr, i) => {
        dummy.position.set(tr.x, baseY + tr.h / 2, tr.z);
        dummy.rotation.set(0, rng() * 6.28, 0);
        dummy.scale.set(1, tr.h, 1);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        const c0 = cLin(tr.color), r = tr.r, top = baseY + tr.h;
        const blobs = [
          { x: tr.x, y: top + r * 0.5, z: tr.z, sx: r, sy: r * 0.8, sz: r, c: c0 },
          { x: tr.x - r * 0.34, y: top + r * 0.6, z: tr.z - r * 0.28, sx: r * 0.64, sy: r * 0.56, sz: r * 0.64, c: c0.clone().lerp(hiC, 0.42) },
          { x: tr.x + r * 0.34, y: top + r * 0.3, z: tr.z + r * 0.28, sx: r * 0.66, sy: r * 0.56, sz: r * 0.66, c: c0.clone().lerp(shC, 0.4) }
        ];
        for (const b of blobs) {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, bi * 1.7, 0);
          dummy.scale.set(b.sx, b.sy, b.sz);
          dummy.updateMatrix();
          canopy.setMatrixAt(bi, dummy.matrix);
          canopy.setColorAt(bi, b.c);
          bi++;
        }
      });
      if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
      trunks.castShadow = true; trunks.receiveShadow = true;
      canopy.castShadow = true; canopy.receiveShadow = true;
      g.add(trunks, canopy);
    }
    if (pines.length) {
      const trunks = new T.InstancedMesh(
        new T.CylinderGeometry(0.06, 0.1, 1, 7),
        new T.MeshStandardMaterial({ color: lin(P.trunk), roughness: 0.92, metalness: 0 }),
        pines.length
      );
      const coneMesh = new T.InstancedMesh(
        new T.ConeGeometry(1, 2.4, 9),
        SH.patchSway(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0, flatShading: true }), { amp: 0.04, freq: 1.55 }),
        pines.length * 2
      );
      const hiC = cLin(P.treeHi), shC = cLin(P.treeShade);
      let ci = 0;
      pines.forEach((tr, i) => {
        dummy.position.set(tr.x, baseY + tr.h / 2, tr.z);
        dummy.rotation.set(0, rng() * 6.28, 0);
        dummy.scale.set(1, tr.h, 1);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        const c0 = cLin(tr.color), r = tr.r, top = baseY + tr.h;
        const tiers = [
          { y: top + r * 1.14, k: r, c: c0.clone().lerp(shC, 0.12) },
          { y: top + r * 1.68, k: r * 0.7, c: c0.clone().lerp(hiC, 0.24) }
        ];
        for (const b of tiers) {
          dummy.position.set(tr.x, b.y, tr.z);
          dummy.rotation.set(0, ci * 2.1, 0);
          dummy.scale.set(b.k, b.k, b.k);
          dummy.updateMatrix();
          coneMesh.setMatrixAt(ci, dummy.matrix);
          coneMesh.setColorAt(ci, b.c);
          ci++;
        }
      });
      if (coneMesh.instanceColor) coneMesh.instanceColor.needsUpdate = true;
      trunks.castShadow = true;
      coneMesh.castShadow = true; coneMesh.receiveShadow = true;
      g.add(trunks, coneMesh);
    }

    /* Кусты и цветущие кустики. */
    if (layout.bushes.length) {
      const list = [];
      layout.bushes.forEach((b) => {
        const c0 = cLin(b.c);
        list.push({ x: b.x, z: b.z, r: b.r, c: c0 });
        list.push({ x: b.x + b.r * 0.5, z: b.z + b.r * 0.28, r: b.r * 0.68, c: c0.clone().lerp(new T.Color('#ffffff'), 0.16) });
      });
      const inst = new T.InstancedMesh(
        new T.IcosahedronGeometry(1, 0),
        SH.patchSway(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, flatShading: true }), { amp: 0.035, freq: 1.8 }),
        list.length
      );
      list.forEach((b, i) => {
        dummy.position.set(b.x, baseY + b.r * 0.5, b.z);
        dummy.rotation.set(0, i * 1.31, 0);
        dummy.scale.set(b.r, b.r * 0.72, b.r);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        inst.setColorAt(i, b.c);
      });
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.castShadow = true; inst.receiveShadow = true;
      g.add(inst);
    }

    /* Фонари: столб, основание, светящийся шар, колпачок. */
    if (layout.lamps.length) {
      const H = 0.92, n = layout.lamps.length;
      const metal = new T.MeshStandardMaterial({ color: lin(P.lampMetal), roughness: 0.55, metalness: 0.35 });
      const poles = new T.InstancedMesh(new T.CylinderGeometry(0.022, 0.038, H, 6), metal, n);
      const bases = new T.InstancedMesh(new T.CylinderGeometry(0.075, 0.095, 0.06, 8), metal, n);
      const globes = new T.InstancedMesh(
        new T.SphereGeometry(0.085, 12, 9),
        new T.MeshStandardMaterial({ color: lin(P.lampGlow), roughness: 0.35, metalness: 0, emissive: lin(P.lampGlow), emissiveIntensity: P.lampIntensity }),
        n
      );
      const caps = new T.InstancedMesh(new T.ConeGeometry(0.1, 0.075, 8), metal, n);
      layout.lamps.forEach((lm, i) => {
        dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
        dummy.position.set(lm.x, baseY + H / 2, lm.z); dummy.updateMatrix(); poles.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lm.x, baseY + 0.03, lm.z); dummy.updateMatrix(); bases.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lm.x, baseY + H + 0.07, lm.z); dummy.updateMatrix(); globes.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lm.x, baseY + H + 0.185, lm.z); dummy.updateMatrix(); caps.setMatrixAt(i, dummy.matrix);
      });
      poles.castShadow = true; caps.castShadow = true;
      g.add(poles, bases, globes, caps);

      // Шейдерные ореолы-билборды вокруг фонарей (ночью ярче, днём — лёгкое тепло).
      const glows = g.userData.glows || (g.userData.glows = []);
      const night = !!P.night;
      layout.lamps.forEach((lm, i) => {
        const gm = SH.makeGlow({
          color: P.lampGlow,
          strength: night ? 1.15 : 0.22 + 0.08 * P.lampIntensity,
          seed: i + 1.37
        });
        const q = new T.Mesh(new T.PlaneGeometry(1.05, 1.05), gm);
        q.position.set(lm.x, baseY + H + 0.07, lm.z);
        q.renderOrder = 5;
        q.frustumCulled = false;
        q.userData.basePos = q.position.clone();
        g.add(q);
        glows.push(q);
      });
    }

    /* Лавочки на площади. */
    if (layout.benches.length) {
      const woodMat = new T.MeshStandardMaterial({ color: lin(P.benchWood), roughness: 0.82, metalness: 0 });
      const metalMat = new T.MeshStandardMaterial({ color: lin(P.benchMetal), roughness: 0.55, metalness: 0.35 });
      const addBox = (grp, w, h, d, x, y, z, mat) => {
        const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
        mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh);
      };
      layout.benches.forEach((b) => {
        const grp = new T.Group();
        grp.position.set(b.x, baseY, b.z);
        grp.rotation.y = b.rot;
        addBox(grp, 0.6, 0.045, 0.2, 0, 0.2, 0.0, woodMat);
        addBox(grp, 0.6, 0.045, 0.045, 0, 0.3, -0.105, woodMat);
        addBox(grp, 0.6, 0.045, 0.045, 0, 0.38, -0.105, woodMat);
        for (const sx of [-1, 1]) {
          addBox(grp, 0.045, 0.2, 0.045, sx * 0.25, 0.1, 0.06, metalMat);
          addBox(grp, 0.045, 0.42, 0.045, sx * 0.25, 0.21, -0.105, metalMat);
        }
        g.add(grp);
      });
    }
  }

  /* ------------- 2.5D-детали: пруд, изгородь, клумбы, машины ------------ */
  // Точка на скруглённом прямоугольнике (обход по часовой стрелке, s — длина дуги).
  function rrLane(hx, hz, rc, s) {
    const ax = Math.max(0.01, hx - rc), az = Math.max(0.01, hz - rc);
    const a = 2 * ax, c = 2 * az, b = Math.PI * rc / 2, perim = 2 * a + 2 * c + 4 * b;
    s = ((s % perim) + perim) % perim;
    if (s < a) return { x: -ax + s, z: -hz, tx: 1, tz: 0 };
    s -= a;
    if (s < b) { const th = -Math.PI / 2 + s / rc; return { x: ax + Math.cos(th) * rc, z: -az + Math.sin(th) * rc, tx: -Math.sin(th), tz: Math.cos(th) }; }
    s -= b;
    if (s < c) return { x: hx, z: -az + s, tx: 0, tz: 1 };
    s -= c;
    if (s < b) { const th = s / rc; return { x: ax + Math.cos(th) * rc, z: az + Math.sin(th) * rc, tx: -Math.sin(th), tz: Math.cos(th) }; }
    s -= b;
    if (s < a) return { x: ax - s, z: hz, tx: -1, tz: 0 };
    s -= a;
    if (s < b) { const th = Math.PI / 2 + s / rc; return { x: -ax + Math.cos(th) * rc, z: az + Math.sin(th) * rc, tx: -Math.sin(th), tz: Math.cos(th) }; }
    s -= b;
    if (s < c) return { x: -hx, z: az - s, tx: 0, tz: -1 };
    s -= c;
    const th = Math.PI + s / rc;
    return { x: -ax + Math.cos(th) * rc, z: -az + Math.sin(th) * rc, tx: -Math.sin(th), tz: Math.cos(th) };
  }
  function rrLanePerim(hx, hz, rc) {
    return 4 * (Math.max(0.01, hx - rc) + Math.max(0.01, hz - rc)) + 2 * Math.PI * rc;
  }

  const carTmp = {
    m: new T.Matrix4(), l: new T.Matrix4(), p: new T.Vector3(), q: new T.Quaternion(), s: new T.Vector3(1, 1, 1),
    e: new T.Euler()
  };
  function carLocal(x, y, z, sx, sy, sz, rx, ry, rz) {
    carTmp.e.set(rx || 0, ry || 0, rz || 0);
    carTmp.q.setFromEuler(carTmp.e);
    carTmp.p.set(x, y, z);
    carTmp.s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    return new T.Matrix4().compose(carTmp.p, carTmp.q, carTmp.s);
  }

  /* Машинки едут по кольцевой дороге: внутренняя полоса — по часовой стрелке,
     внешняя — против. Кузова, стёкла, крыши, колёса и фары — InstancedMesh. */
  function addTraffic(g, layout) {
    const P = layout.pal;
    const cLin = (hex) => new T.Color(hex).convertSRGBToLinear();
    const rng = A.seeded((layout.mapSeed ^ 0x3c6ef372) >>> 0);
    const inset = 0.31, laneR = 0.925;
    const lanes = [
      { hx: layout.parkX + laneR - inset, hz: layout.parkZ + laneR - inset, rc: layout.rPark + laneR - inset, dir: 1 },
      { hx: layout.parkX + laneR + inset, hz: layout.parkZ + laneR + inset, rc: layout.rPark + laneR + inset, dir: -1 }
    ];
    lanes.forEach((l) => { l.perim = rrLanePerim(l.hx, l.hz, l.rc); });
    const count = Math.max(6, Math.min(10, Math.round((lanes[0].perim + lanes[1].perim) / 9.0)));
    const baseY = TABLE_Y + 0.005;

    const bodyGeo = roundedBlockGeo(0.42, 0.085, 0.2, 0.075, 0.022);
    const cabinGeo = roundedBlockGeo(0.225, 0.064, 0.172, 0.06, 0.018);
    const roofGeo = roundedBlockGeo(0.19, 0.02, 0.146, 0.05, 0.007);
    const wheelGeo = new T.CylinderGeometry(0.045, 0.045, 0.034, 10);
    wheelGeo.rotateX(Math.PI / 2);
    const lampGeo = new T.SphereGeometry(1, 8, 6);

    const bodyMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.12 });
    const roofMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.12 });
    const glassMat = new T.MeshStandardMaterial({ color: cLin(P.carGlass), roughness: 0.18, metalness: 0.25 });
    const tireMat = new T.MeshStandardMaterial({ color: cLin('#23262c'), roughness: 0.92 });
    const headMat = new T.MeshStandardMaterial({ color: cLin(P.carLight), emissive: cLin(P.carLight), emissiveIntensity: P.night ? 1.8 : 0.65, roughness: 0.3 });
    const tailMat = new T.MeshStandardMaterial({ color: cLin('#ff5546'), emissive: cLin('#c73025'), emissiveIntensity: P.night ? 1.5 : 0.5, roughness: 0.4 });

    const body = new T.InstancedMesh(bodyGeo, bodyMat, count);
    const roof = new T.InstancedMesh(roofGeo, roofMat, count);
    const cabin = new T.InstancedMesh(cabinGeo, glassMat, count);
    const wheels = new T.InstancedMesh(wheelGeo, tireMat, count * 4);
    const heads = new T.InstancedMesh(lampGeo, headMat, count * 2);
    const tails = new T.InstancedMesh(lampGeo, tailMat, count * 2);
    [body, roof, cabin, wheels].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    [body, roof, cabin, wheels, heads, tails].forEach((m) => { m.frustumCulled = false; g.add(m); });

    const local = {
      body: carLocal(0, 0.034, 0),
      cabin: carLocal(-0.035, 0.112, 0),
      roof: carLocal(-0.04, 0.172, 0),
      wheels: [
        carLocal(0.135, 0.045, 0.094), carLocal(0.135, 0.045, -0.094),
        carLocal(-0.135, 0.045, 0.094), carLocal(-0.135, 0.045, -0.094)
      ],
      heads: [carLocal(0.206, 0.078, 0.058, 0.016, 0.02, 0.028), carLocal(0.206, 0.078, -0.058, 0.016, 0.02, 0.028)],
      tails: [carLocal(-0.206, 0.082, 0.06, 0.012, 0.018, 0.028), carLocal(-0.206, 0.082, -0.06, 0.012, 0.018, 0.028)]
    };
    const list = [], perLane = [Math.ceil(count / 2), Math.floor(count / 2)], idxLane = [0, 0];
    const carColors = P.cars && P.cars.length ? P.cars : ['#e2644f', '#5a9bc9', '#f5c453', '#f4efe6', '#6bb38a'];
    for (let i = 0; i < count; i++) {
      const li = i % 2, lane = lanes[li];
      const n = perLane[li], k = idxLane[li]++;
      list.push({
        i, lane: li, dir: lane.dir,
        s: lane.perim * ((k + (li ? 0.2 : 0.56)) / n),
        speed: 0.62 + rng() * 0.3
      });
      const col = cLin(carColors[(i + Math.floor(rng() * 2)) % carColors.length]);
      body.setColorAt(i, col);
      roof.setColorAt(i, col.clone().lerp(new T.Color(0xffffff), 0.16));
    }
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (roof.instanceColor) roof.instanceColor.needsUpdate = true;

    g.userData.cars = { list, lanes, body, roof, cabin, wheels, heads, tails, local, baseY };
    updateCars(g.userData.cars, 0);
  }

  function updateCars(cars, dt) {
    const { list, lanes, body, roof, cabin, wheels, heads, tails, local, baseY } = cars;
    const B = carTmp.m, Lm = carTmp.l, p = carTmp.p, q = carTmp.q, s = carTmp.s;
    const put = (mesh, index, loc) => { Lm.multiplyMatrices(B, loc); mesh.setMatrixAt(index, Lm); };
    for (const car of list) {
      const lane = lanes[car.lane];
      car.s += car.dir * car.speed * dt;
      const out = rrLane(lane.hx, lane.hz, lane.rc, car.s);
      const dx = out.tx * car.dir, dz = out.tz * car.dir;
      p.set(out.x, baseY, out.z);
      q.setFromAxisAngle(UP, Math.atan2(-dz, dx));
      s.set(1, 1, 1);
      B.compose(p, q, s);
      put(body, car.i, local.body);
      put(roof, car.i, local.roof);
      put(cabin, car.i, local.cabin);
      for (let w = 0; w < 4; w++) put(wheels, car.i * 4 + w, local.wheels[w]);
      put(heads, car.i * 2, local.heads[0]); put(heads, car.i * 2 + 1, local.heads[1]);
      put(tails, car.i * 2, local.tails[0]); put(tails, car.i * 2 + 1, local.tails[1]);
    }
    body.instanceMatrix.needsUpdate = true;
    roof.instanceMatrix.needsUpdate = true;
    cabin.instanceMatrix.needsUpdate = true;
    wheels.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    tails.instanceMatrix.needsUpdate = true;
  }

  /* Пруд: шейдерная вода, камни по берегу, кувшинки и камыши. */
  function addPond(g, layout, baseY) {
    const pd = layout.pond;
    if (!pd) return;
    const P = layout.pal, night = !!P.night;
    const cLin = (hex) => new T.Color(hex).convertSRGBToLinear();
    const rng = A.seeded((layout.mapSeed ^ 0x9e3779b9) >>> 0);
    const d = new T.Object3D();

    const waterMat = SH.makeWater({ night, water: P.water, waterDeep: P.waterDeep, waterHi: P.waterHi });
    const water = new T.Mesh(new T.CircleGeometry(1, 44), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.scale.set(pd.rx * 0.985, pd.rz * 0.985, 1);
    water.position.set(pd.x, baseY + 0.012, pd.z);
    water.renderOrder = 2;
    g.add(water);

    // Камни по кромке (с просветом слева-сверху под камыши).
    const stones = [];
    const nStones = 20;
    for (let k = 0; k < nStones; k++) {
      const a = (k / nStones) * Math.PI * 2 + (rng() - 0.5) * 0.1;
      if (a > Math.PI * 2 - 2.7 && a < Math.PI * 2 - 1.3) continue;
      const rr0 = 0.06 + rng() * 0.035;
      stones.push({
        x: pd.x + Math.cos(a) * (pd.rx * 0.985 + 0.015), z: pd.z + Math.sin(a) * (pd.rz * 0.985 + 0.015),
        y: baseY + 0.022 + rng() * 0.008, sx: rr0 * (0.9 + rng() * 0.35), sy: 0.03 + rng() * 0.018, sz: rr0 * (0.8 + rng() * 0.3),
        rot: rng() * 6.28
      });
    }
    if (stones.length) {
      const stoneMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0, flatShading: true });
      const inst = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), stoneMat, stones.length);
      const baseC = cLin(P.waterEdge), midC = cLin(P.curb), darkC = cLin(P.road);
      stones.forEach((st, i) => {
        d.position.set(st.x, st.y, st.z);
        d.rotation.set(0, st.rot, 0.15 * (rng() - 0.5));
        d.scale.set(st.sx, st.sy, st.sz);
        d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
        inst.setColorAt(i, baseC.clone().lerp(i % 2 ? midC : darkC, 0.22 + rng() * 0.25));
      });
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.castShadow = true; inst.receiveShadow = true;
      g.add(inst);
    }

    // Кувшинки с цветами.
    const lilyDefs = [[-0.42, 0.18, 0.062], [0.3, -0.34, 0.052], [0.16, 0.3, 0.044]];
    const pads = new T.InstancedMesh(
      new T.CylinderGeometry(1, 1, 1, 12),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0 }),
      lilyDefs.length
    );
    const lilyFl = new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 6),
      new T.MeshStandardMaterial({ color: cLin(P.lilyFlower), roughness: 0.6, emissive: cLin(P.lilyFlower), emissiveIntensity: night ? 0.25 : 0.0 }),
      lilyDefs.length
    );
    const lilyCol = cLin(P.lily);
    lilyDefs.forEach(([dx, dz, lr], i) => {
      const lx = pd.x + dx * pd.rx, lz = pd.z + dz * pd.rz;
      d.position.set(lx, baseY + 0.021, lz);
      d.rotation.set(0, i * 1.7, 0);
      d.scale.set(lr, 0.007, lr);
      d.updateMatrix(); pads.setMatrixAt(i, d.matrix);
      pads.setColorAt(i, lilyCol.clone().lerp(new T.Color(0xffffff), 0.06 + i * 0.05));
      d.position.set(lx - lr * 0.2, baseY + 0.033, lz - lr * 0.15);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(lr * 0.34);
      d.updateMatrix(); lilyFl.setMatrixAt(i, d.matrix);
    });
    if (pads.instanceColor) pads.instanceColor.needsUpdate = true;
    pads.receiveShadow = true;
    g.add(pads, lilyFl);

    // Камыши (с ветряным шейдером).
    const reedGeo = new T.CylinderGeometry(0.011, 0.017, 1, 5);
    reedGeo.translate(0, 0.5, 0);
    const reedMat = SH.patchSway(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 }), { amp: 0.04, freq: 1.7 });
    const nReeds = 7;
    const reeds = new T.InstancedMesh(reedGeo, reedMat, nReeds);
    const reedCol = cLin(P.lily).lerp(cLin(P.treeShade), 0.25), reedHi = cLin(P.treeHi);
    for (let k = 0; k < nReeds; k++) {
      const a = -2.48 + k * 0.14 + (rng() - 0.5) * 0.04;
      const h = 0.2 + rng() * 0.17;
      d.position.set(pd.x + Math.cos(a) * (pd.rx * 0.98 + 0.02), baseY + 0.012, pd.z + Math.sin(a) * (pd.rz * 0.98 + 0.02));
      d.rotation.set((rng() - 0.5) * 0.18, rng() * 6.28, (rng() - 0.5) * 0.18);
      d.scale.set(1, h, 1);
      d.updateMatrix(); reeds.setMatrixAt(k, d.matrix);
      reeds.setColorAt(k, reedCol.clone().lerp(reedHi, rng() * 0.3));
    }
    if (reeds.instanceColor) reeds.instanceColor.needsUpdate = true;
    reeds.castShadow = true;
    g.add(reeds);
  }

  /* Стриженая живая изгородь по периметру парка (с разрывами у дорожек). */
  function addHedges(g, layout, baseY) {
    const P = layout.pal;
    const cLin = (hex) => new T.Color(hex).convertSRGBToLinear();
    const rng = A.seeded((layout.mapSeed ^ 0x2545f491) >>> 0);
    const hx = layout.parkX - 0.085, hz = layout.parkZ - 0.085, rc = Math.max(0.2, layout.rPark - 0.02);
    const perim = rrLanePerim(hx, hz, rc);
    const n = Math.max(24, Math.round(perim / 0.2));
    const pts = [];
    for (let i = 0; i < n; i++) {
      const p = rrLane(hx, hz, rc, ((i + 0.5) / n) * perim);
      if (Math.abs(p.z) < 0.44) continue; // проходы-дорожки слева и справа
      pts.push({
        x: p.x + (rng() - 0.5) * 0.03, z: p.z + (rng() - 0.5) * 0.03,
        r: 0.125 + rng() * 0.032, h: 0.105 + rng() * 0.036, rot: rng() * 6.28
      });
    }
    if (!pts.length) return;
    const mesh = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }),
      pts.length
    );
    const d = new T.Object3D();
    const cols = P.bushes && P.bushes.length ? P.bushes : P.trees;
    pts.forEach((p, i) => {
      d.position.set(p.x, baseY + p.h * 0.42, p.z);
      d.rotation.set(0, p.rot, 0);
      d.scale.set(p.r, p.h, p.r);
      d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
      const c = cLin(cols[(i + Math.floor(rng() * 2)) % cols.length]);
      c.lerp(new T.Color(1, 1, 1), 0.03 + rng() * 0.09);
      mesh.setColorAt(i, c);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
  }

  /* Объёмные цветы на клумбах парка. */
  function addFlowerBeds(g, layout, baseY) {
    const P = layout.pal;
    const cLin = (hex) => new T.Color(hex).convertSRGBToLinear();
    const rng = A.seeded((layout.mapSeed ^ 0x85ebca6b) >>> 0);
    const items = [];
    layout.flowers.forEach((fl) => {
      const n = Math.max(3, Math.min(8, fl.n - 1));
      const c0 = Math.floor(rng() * P.flowers.length);
      for (let k = 0; k < n; k++) {
        const a = rng() * Math.PI * 2, dist = Math.sqrt(rng()) * fl.r * 0.74;
        items.push({
          x: fl.x + Math.cos(a) * dist, z: fl.z + Math.sin(a) * dist * 0.84,
          h0: 0.075 + rng() * 0.055, s: 0.034 + rng() * 0.014,
          c: P.flowers[(c0 + k) % P.flowers.length]
        });
      }
    });
    if (!items.length) return;
    const stemGeo = new T.CylinderGeometry(0.006, 0.009, 1, 5);
    stemGeo.translate(0, 0.5, 0);
    const stems = new T.InstancedMesh(
      stemGeo,
      new T.MeshStandardMaterial({ color: cLin(P.lily).lerp(cLin(P.treeShade), 0.3), roughness: 0.9 }),
      items.length
    );
    const heads = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0 }),
      items.length
    );
    const d = new T.Object3D();
    items.forEach((it, i) => {
      d.position.set(it.x, baseY + 0.004, it.z);
      d.rotation.set(0, i * 0.9, 0);
      d.scale.set(1, it.h0, 1);
      d.updateMatrix(); stems.setMatrixAt(i, d.matrix);
      d.position.set(it.x, baseY + 0.004 + it.h0, it.z);
      d.rotation.set(i * 0.6, i * 1.3, 0.2);
      d.scale.set(it.s, it.s * 0.72, it.s);
      d.updateMatrix(); heads.setMatrixAt(i, d.matrix);
      heads.setColorAt(i, cLin(it.c));
    });
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    heads.castShadow = true;
    g.add(stems, heads);
  }

  /* Искры: ночью — золотые светлячки, днём — белая цветочная пыльца. */
  function addSparkles(g, layout, baseY) {
    const P = layout.pal, night = !!P.night;
    const rng = A.seeded((layout.mapSeed ^ 0x6c8e9cf5) >>> 0);
    const count = night ? 150 : 80;
    const pos = new Float32Array(count * 3), phase = new Float32Array(count), size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const m = rng();
      let x, z, y;
      if (m < 0.58) {
        x = (rng() * 2 - 1) * (layout.parkX - 0.15); z = (rng() * 2 - 1) * (layout.parkZ - 0.15);
        y = baseY + 0.1 + rng() * 0.5;
        if (Math.abs(x) < layout.plazaX && Math.abs(z) < layout.plazaZ) y += 0.35;
      } else if (m < 0.82) {
        x = (rng() * 2 - 1) * layout.plazaX; z = (rng() * 2 - 1) * layout.plazaZ;
        y = baseY + 0.12 + rng() * 0.42;
      } else {
        const sx = rng() < 0.5 ? -1 : 1, sz = rng() < 0.5 ? -1 : 1;
        x = sx * (layout.parkX + 0.45 + rng() * 1.7); z = sz * (layout.parkZ + 0.45 + rng() * 1.7);
        y = baseY + 0.14 + rng() * 0.5;
      }
      if (Math.abs(x) < layout.hw + 0.12 && Math.abs(z) < layout.hh + 0.12) { x += (x < 0 ? -1 : 1) * 0.55; z += (z < 0 ? -1 : 1) * 0.35; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      phase[i] = rng();
      size[i] = night ? 0.075 + rng() * 0.09 : 0.03 + rng() * 0.045;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new T.BufferAttribute(phase, 1));
    geo.setAttribute('aSize', new T.BufferAttribute(size, 1));
    const mat = SH.makeSparkles({ color: night ? '#ffe08a' : '#fffbe6', opacity: night ? 0.9 : 0.55 });
    const pts = new T.Points(geo, mat);
    pts.name = 'sparkles'; pts.renderOrder = 3; pts.frustumCulled = false;
    g.add(pts);
    g.userData.sparkles = mat;
  }

  /* Покадровое обновление шейдерного мира: машины, ореолы фонарей, размер искр. */
  const _toCam = new T.Vector3();
  function tickWorld(dt) {
    const g = worldGroup;
    if (!g) return;
    const u = g.userData;
    const eased=1-Math.exp(-dt*4.4);
    px+=(aimX-px)*eased;pz+=(aimZ-pz)*eased;
    if(!activeLevelId) orbit(distance,reduced.matches?0:px,reduced.matches?0:pz);
    if(!reduced.matches) for(const m of catsGroup.children){
      if(m.visible && m.userData.animate)m.userData.animate(SH.time.value,px,pz);
    }
    if (u.cars) updateCars(u.cars, dt);
    if (u.glows && camera) {
      for (const q of u.glows) {
        q.quaternion.copy(camera.quaternion);
        _toCam.copy(camera.position).sub(q.userData.basePos).normalize();
        q.position.copy(q.userData.basePos).addScaledVector(_toCam, 0.24);
      }
    }
    if (u.sparkles) u.sparkles.uniforms.uScale.value = Math.max(520, viewH * renderer.getPixelRatio() * 0.95);
  }

  /* ----------------------------- Реквизит ------------------------------- */
  function addProps(g, theme, cols, rows, t, getMat, flatMat) {
    const props = theme.props || [];
    const pts = [
      { x: -(cols / 2 + t + 0.58), z: -(rows / 2 + t + 0.58), rot: 0.35 },
      { x: cols / 2 + t + 0.58, z: rows / 2 + t + 0.58, rot: -0.55 }
    ];
    props.slice(0, 2).forEach((prop, i) => {
      const p = pts[i];
      const root = new T.Group();
      root.position.set(p.x, TABLE_Y + 0.008, p.z);
      root.rotation.y = p.rot;
      root.scale.setScalar(0.95);
      g.add(root);
      buildProp(root, prop);
    });
  }

  function buildProp(root, prop) {
    const linC = (hex) => new T.Color(hex).convertSRGBToLinear();
    const sm = (hex, opts) => new T.MeshStandardMaterial(Object.assign({ color: linC(hex), roughness: 0.85, metalness: 0 }, opts || {}));
    const add = (geo, mat, x, y, z, opts) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (opts) {
        if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
        if (opts.scale) { if (typeof opts.scale === 'number') m.scale.setScalar(opts.scale); else m.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]); }
        if (opts.cast) m.castShadow = true;
      }
      root.add(m);
      return m;
    };
    if (prop.type === 'yarn') {
      const ballMat = sm(prop.color, { roughness: 0.96 });
      const lineMat = sm(C.shade(prop.color, 0.76), { roughness: 0.95 });
      const tipMat = sm(prop.secondary, { roughness: 0.95 });
      add(new T.SphereGeometry(0.25, 20, 14), ballMat, 0, 0.25, 0, { cast: true });
      for (let i = 0; i < 3; i++) {
        const ring = add(new T.TorusGeometry(0.252, 0.013, 6, 28), i === 1 ? tipMat : lineMat, 0, 0.25, 0, { rot: [Math.PI / 2 + (i - 1) * 0.62, 0.5 * i, 0.35 * i] });
        ring.castShadow = false;
      }
      const pts = [
        new T.Vector3(0.2, 0.1, 0.14), new T.Vector3(0.44, 0.022, 0.26), new T.Vector3(0.68, 0.018, 0.08),
        new T.Vector3(0.58, 0.018, -0.18), new T.Vector3(0.82, 0.018, -0.34)
      ];
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 22, 0.018, 6, false), lineMat);
      tube.castShadow = true; root.add(tube);
    } else if (prop.type === 'fish') {
      const bodyMat = sm(prop.color, { roughness: 0.92 });
      const bellyMat = sm(prop.secondary, { roughness: 0.9 });
      const dark = sm('#2c2a2e', { roughness: 0.4 });
      add(new T.SphereGeometry(1, 20, 12), bodyMat, 0.02, 0.135, 0, { scale: [0.3, 0.135, 0.16], cast: true });
      add(new T.SphereGeometry(1, 14, 8), bellyMat, 0.04, 0.15, 0, { scale: [0.22, 0.105, 0.162] });
      add(new T.ConeGeometry(1, 1, 4), bodyMat, 0.35, 0.14, 0.085, { scale: [0.11, 0.24, 0.07], rot: [0.5, 0, -Math.PI / 2 + 0.35] });
      add(new T.ConeGeometry(1, 1, 4), bodyMat, 0.35, 0.14, -0.085, { scale: [0.11, 0.24, 0.07], rot: [-0.5, 0, -Math.PI / 2 - 0.35] });
      add(new T.ConeGeometry(1, 1, 4), bodyMat, -0.02, 0.28, 0, { scale: [0.09, 0.16, 0.045], rot: [0, 0, -0.35] });
      for (const sz of [-1, 1]) add(new T.SphereGeometry(0.033, 10, 8), dark, 0.2, 0.2, sz * 0.115);
    } else if (prop.type === 'note') {
      const canvas = A.drawNoteTexture(prop.text, prop.bg, prop.ink);
      const tex = new T.CanvasTexture(canvas); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
      const w = 0.86, h = w * 360 / 512;
      const paper = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95 }));
      paper.rotation.set(-Math.PI / 2, 0, 0);
      paper.position.set(0, 0.012, 0);
      paper.receiveShadow = true;
      root.add(paper);
      const tape = new T.Mesh(new T.PlaneGeometry(0.26, 0.085), new T.MeshStandardMaterial({ color: linC('#f0cf96'), roughness: 0.5, transparent: true, opacity: 0.8 }));
      tape.rotation.set(-Math.PI / 2, 0, 0.12);
      tape.position.set(0, 0.02, -h * 0.36);
      root.add(tape);
    } else if (prop.type === 'flower') {
      const petal = sm(prop.color, { roughness: 0.9 });
      const center = sm(prop.secondary, { roughness: 0.8 });
      const green = sm('#6ba05c', { roughness: 0.9 });
      const cx = -0.05, cz = 0.02;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        add(new T.SphereGeometry(1, 12, 8), petal, cx + Math.cos(a) * 0.13, 0.055, cz + Math.sin(a) * 0.13, { scale: [0.115, 0.04, 0.07], rot: [0, -a, 0] });
      }
      add(new T.SphereGeometry(1, 12, 8), center, cx, 0.085, cz, { scale: [0.075, 0.05, 0.075] });
      add(new T.CylinderGeometry(0.018, 0.018, 0.5, 8), green, 0.22, 0.024, 0.06, { rot: [Math.PI / 2, 0, -1.15] });
      add(new T.SphereGeometry(1, 10, 6), green, 0.26, 0.028, -0.06, { scale: [0.08, 0.018, 0.04], rot: [0, 0.7, 0] });
      add(new T.SphereGeometry(1, 10, 6), green, 0.38, 0.028, -0.15, { scale: [0.07, 0.018, 0.035], rot: [0, -0.5, 0] });
    } else if (prop.type === 'star' || prop.type === 'heart') {
      let shape;
      if (prop.type === 'star') {
        shape = new T.Shape();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? 1 : 0.46, a = Math.PI / 2 + i * Math.PI / 5;
          const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
          if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
        }
        shape.closePath();
      } else {
        shape = new T.Shape();
        shape.moveTo(0, -0.5);
        shape.bezierCurveTo(-0.16, -0.34, -0.92, -0.04, -0.72, 0.33);
        shape.bezierCurveTo(-0.57, 0.6, -0.16, 0.52, 0, 0.25);
        shape.bezierCurveTo(0.16, 0.52, 0.57, 0.6, 0.72, 0.33);
        shape.bezierCurveTo(0.92, -0.04, 0.16, -0.34, 0, -0.5);
        shape.closePath();
      }
      const mk = (size, matColor, x, y, z, rz) => {
        const geo = new T.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 5 });
        geo.rotateX(-Math.PI / 2);
        const m = add(geo, sm(matColor, { roughness: 0.55 }), x, y, z, { scale: [size, 1, size], rot: [0, rz || 0, 0], cast: true });
        return m;
      };
      mk(0.3, prop.color, 0, 0.045, 0, 0.2);
      mk(0.17, prop.secondary, 0.26, 0.035, 0.18, -0.5);
    } else if (prop.type === 'coin') {
      const gold = sm(prop.color, { roughness: 0.32, metalness: 0.45 });
      const dark = sm(prop.secondary, { roughness: 0.4, metalness: 0.4 });
      const coinGeo = new T.CylinderGeometry(0.19, 0.19, 0.055, 24);
      add(coinGeo, gold, 0, 0.03, 0, { cast: true });
      add(coinGeo, gold, 0.05, 0.087, 0.025, { rot: [0, 0.4, 0], cast: true });
      add(coinGeo, gold, -0.03, 0.143, -0.02, { rot: [0, 0.9, 0], cast: true });
      add(new T.TorusGeometry(0.13, 0.016, 6, 24), dark, -0.03, 0.175, -0.02, { rot: [Math.PI / 2, 0, 0] });
      add(new T.CylinderGeometry(0.1, 0.1, 0.055, 20), gold, 0.24, 0.03, -0.16, { rot: [0, 0.5, 0], cast: true });
    }
  }

  /* --------------------------- Миниатюры -------------------------------- */
  function initThumb() {
    const c = document.createElement('canvas');
    c.width = 224; c.height = 224;
    const r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(224, 224, false);
    r.outputEncoding = T.sRGBEncoding;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    const s = new T.Scene();
    const hl = new T.HemisphereLight(0xfff2ff, 0xcea393, 0.46);
    s.add(hl);
    const dl = new T.DirectionalLight(0xfff0d8, 0.86);
    dl.position.set(-3.2, 5.2, -2.2); dl.castShadow = true;
    dl.shadow.mapSize.set(512, 512);
    dl.shadow.camera.left = -3.6; dl.shadow.camera.right = 3.6; dl.shadow.camera.top = 3.6; dl.shadow.camera.bottom = -3.6;
    dl.shadow.camera.near = 0.5; dl.shadow.camera.far = 16; dl.shadow.bias = -0.0008; dl.shadow.normalBias = 0.025;
    s.add(dl); s.add(dl.target);
    const fl = new T.DirectionalLight(0xcfe2ff, 0.19); fl.position.set(3.2, 2.5, 3.2); s.add(fl);
    const plane = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: 0.24 }));
    plane.rotation.x = -Math.PI / 2; plane.position.y = 0.001; plane.receiveShadow = true; s.add(plane);
    const cam = new T.PerspectiveCamera(27, 1, 0.1, 60);
    thumb = { renderer: r, scene: s, camera: cam, light: dl };
  }

  function makeThumbnail(model) {
    if (!thumb) initThumb();
    const profile = model.userData.profile;
    thumb.scene.add(model);
    model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.scale.set(1, 1, 1);
    model.updateMatrixWorld(true);
    // Габариты модели для кадрирования.
    const box = new T.Box3().setFromObject(model);
    const center = box.getCenter(new T.Vector3());
    center.y = Math.max(center.y * 0.85, 0.14);
    const corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new T.Vector3(x, y, z));
    const dir = new T.Vector3(-0.107, 1, 0.43).normalize();
    const cam = thumb.camera;
    cam.aspect = 1; cam.fov = 27;
    cam.updateProjectionMatrix();
    const metric = (D) => {
      cam.position.copy(center).addScaledVector(dir, D);
      cam.lookAt(center);
      cam.updateMatrixWorld();
      cam.updateProjectionMatrix();
      let m = 0;
      for (const c of corners) {
        v3.copy(c).project(cam);
        m = Math.max(m, Math.abs(v3.x), Math.abs(v3.y));
      }
      return m;
    };
    let lo = 1.5, hi = 30;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (metric(mid) > 0.945) lo = mid; else hi = mid;
    }
    metric((lo + hi) / 2);
    // Свет и теневая камера всегда охватывают кота.
    thumb.light.position.set(-2.8, 6, -2.2);
    thumb.renderer.render(thumb.scene, cam);
    const url = thumb.renderer.domElement.toDataURL('image/png');
    thumb.scene.remove(model);
    return { url, aspect: profile.w / profile.h };
  }

  /* ---------------------------- Камера ---------------------------------- */
  function fitCamera() {
    if (!renderer || !camera || !stageRect) return;
    const w = viewW, h = viewH;
    const rect = stageRect;
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    camera.aspect = w / h;
    camera.fov = FOV;
    camera.near = 0.1; camera.far = 160;
    const offX = w / 2 - cx;
    const offY = h / 2 - cy;
    camera.setViewOffset(w, h, offX, offY, w, h);
    camera.updateProjectionMatrix();

    const hx = W / 2 + wallT + 0.08, hz = H / 2 + wallT + 0.08;
    const y0 = -0.14, y1 = Math.max(0.9, topBoxY + 0.1);
    const corners = [];
    for (const x of [-hx, hx]) for (const y of [y0, y1]) for (const z of [-hz, hz]) corners.push(new T.Vector3(x, y, z));
    const fx = rect.w * 0.5 * FILL, fy = rect.h * 0.5 * FILL;
    const metric = (D) => {
      orbit(D);
      camera.updateMatrixWorld(true);
      camera.updateProjectionMatrix();
      let m = 0;
      for (const c of corners) {
        v3.copy(c).project(camera);
        const px = (v3.x + 1) * 0.5 * w, py = (1 - v3.y) * 0.5 * h;
        m = Math.max(m, Math.abs(px - cx) / fx, Math.abs(py - cy) / fy);
      }
      return m;
    };
    let lo = 3.5, hi = 110;
    for (let i = 0; i < 34; i++) {
      const mid = (lo + hi) / 2;
      if (metric(mid) > 1) lo = mid; else hi = mid;
    }
    distance=(lo+hi)/2;metric(distance);
    if(worldGroup && worldGroup.userData.arrange)worldGroup.userData.arrange(pointerToGrid,w,h);
  }

  function setStageRect(rect) {
    stageRect = rect ? { x: rect.x, y: rect.y, w: rect.w, h: rect.h } : null;
    fitCamera();
  }

  function resize() {
    viewW = Math.max(320, window.innerWidth);
    viewH = Math.max(320, window.innerHeight);
    if (!renderer) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(viewW, viewH, false);
    if (camera) { camera.aspect = viewW / viewH; camera.updateProjectionMatrix(); }
    fitCamera();
  }

  /* --------------------------- Преобразования --------------------------- */
  function gridToWorldCenter(col, row) {
    return { x: col - (W - 1) / 2, z: row - (H - 1) / 2 };
  }
  function placeModelAtCell(model, topRow, topCol, rot) {
    const p = model.userData.profile;
    const r = p.rotations[rot];
    const cx = topCol + (r.w - 1) / 2;
    const cy = topRow + (r.h - 1) / 2;
    setModelCenter(model, cx, cy, rot, 0, 0);
  }
  function setModelCenter(model, cx, cy, rot, lift, extraRotY) {
    const w = gridToWorldCenter(cx, cy);
    model.position.set(w.x, CAT_BASE_Y + (lift || 0), w.z);
    model.rotation.set(0, -rot * Math.PI / 2 + (extraRotY || 0), 0);
  }
  function modelPlacementCells(profile, rot, topRow, topCol) {
    const r = profile.rotations[((rot % 4) + 4) % 4];
    return r.cells.map(([dr, dc]) => [topRow + dr, topCol + dc]);
  }

  function ndcFromClient(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    return new T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  }
  function pointerToGrid(clientX, clientY, planeY) {
    if (!camera) return null;
    raycaster.setFromCamera(ndcFromClient(clientX, clientY), camera);
    const o = raycaster.ray.origin, d = raycaster.ray.direction;
    const py = planeY == null ? FLOOR_Y + 0.2 : planeY;
    const t = (py - o.y) / d.y;
    if (!(t > 0) || !isFinite(t)) return null;
    const x = o.x + d.x * t, z = o.z + d.z * t;
    return { x, z, col: x + (W - 1) / 2, row: z + (H - 1) / 2 };
  }
  function pickObject(clientX, clientY, meshes) {
    if (!camera || !meshes || !meshes.length) return null;
    raycaster.setFromCamera(ndcFromClient(clientX, clientY), camera);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;
    return { id: hits[0].object.userData.catId, point: hits[0].point, object: hits[0].object };
  }
  function projectCell(row, col, y) {
    v3.set(col - (W - 1) / 2, y == null ? FLOOR_Y + 0.1 : y, row - (H - 1) / 2).project(camera);
    return { x: (v3.x + 1) * 0.5 * viewW, y: (1 - v3.y) * 0.5 * viewH };
  }
  function isInBox(clientX, clientY) {
    const g = pointerToGrid(clientX, clientY, FLOOR_Y + 0.2);
    if (!g) return false;
    return g.col >= -0.5 && g.col <= W - 0.5 && g.row >= -0.5 && g.row <= H - 0.5;
  }

  /* ------------------------------ Сцена --------------------------------- */
  function init(canvasEl) {
    canvas = canvasEl;
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.NoToneMapping;
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(FOV, 1, 0.1, 160);
    camera.up.set(0, 1, 0);
    hemi = new T.HemisphereLight(0xfff5fe, 0xd18d81, 0.418);
    scene.add(hemi);
    key = new T.DirectionalLight(0xffebce, 0.91);
    key.position.set(-6, 16, -5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.028;
    key.shadow.radius = 2.5;
    scene.add(key); scene.add(key.target);
    fillLight = new T.DirectionalLight(0xb9d6ff, 0.222);
    fillLight.position.set(7, 3, 6);
    scene.add(fillLight);
    const edge=new T.DirectionalLight(0xffd586,.432); edge.position.set(1.1,1,-5);scene.add(edge);
    window.addEventListener('pointermove',ev=>{aimX=2*ev.clientX/viewW-1;aimZ=2*ev.clientY/viewH-1;},{passive:true});
    window.addEventListener('blur',()=>{aimX=aimZ=0;});
    scenery(); for(const el of document.querySelectorAll('.js-scenery'))el.addEventListener('click',scenery);
    catsGroup = new T.Group();
    catsGroup.name = 'cats';
    scene.add(catsGroup);
    resize();
  }

  function start(cb) {
    frameCb = cb;
    let last = performance.now();
    renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      SH.time.value += dt;
      tickWorld(dt);
      if (frameCb) frameCb(dt, now / 1000);
      renderer.render(scene, camera);
    });
  }

  function disposeWorld() {
    if (!worldGroup) return;
    scene.remove(worldGroup);
    const geos = new Set(), mats = new Set(), texs = new Set();
    worldGroup.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) {
        const arr = Array.isArray(o.material) ? o.material : [o.material];
        arr.forEach((m) => mats.add(m));
      }
    });
    geos.forEach((g) => { if (!g.userData.shared) g.dispose(); });
    mats.forEach((m) => {
      for (const k in m) { if (m[k] && m[k].isTexture) texs.add(m[k]); }
      m.dispose();
    });
    texs.forEach((t) => t.dispose());
    worldGroup = null;
  }

  window.Scene3D = {
    FLOOR_Y, CAT_BASE_Y, TABLE_Y,
    init, start, resize, buildWorld, setStageRect, fitCamera,
    gridToWorldCenter, placeModelAtCell, setModelCenter, modelPlacementCells,
    pointerToGrid, pickObject, projectCell, isInBox, makeThumbnail,
    get renderer() { return renderer; },
    get scene() { return scene; },
    get camera() { return camera; },
    get catsGroup() { return catsGroup; },
    get cols() { return W; },
    get rows() { return H; },
    get wallT() { return wallT; },
    get wallH() { return wallH; }
  };
})();

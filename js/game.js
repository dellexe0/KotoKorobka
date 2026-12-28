/* КотоКоробка — игровая логика: уровни, лоток, перетаскивание, подсказки, победа. */
(function () {
  'use strict';
  const T = window.THREE;
  const L = window.KOTO_LEVELS;
  const LEVELS = L.levels;
  const CHAPTERS = L.chapters;
  const TOTAL = L.meta.totalLevels;
  const TOTAL_STARS = TOTAL * 3;
  const SAVE_KEY = 'kotokorobka_v1';
  const THEMES = window.WorldArt.THEMES;
  const Scene3D = window.Scene3D;
  const CatData = window.CatData;
  const CatFactory = window.CatFactory;
  const Sound = window.KotoSound;
  const FLOOR_Y = Scene3D.FLOOR_Y;
  const BOX_ICONS = { cardboard: '📦', wicker: '🧺', wood: '🗃️', gift: '🎁', suitcase: '🧳', treasure: '👑' };

  /* ------------------------------ Утилиты ------------------------------- */
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function plural(n, forms) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }
  const catWord = (n) => n + ' ' + plural(n, ['кот', 'кота', 'котов']);
  const cellWord = (n) => n + ' ' + plural(n, ['клетка', 'клетки', 'клеток']);
  const cellShort = (n) => n + ' кл.';
  const starWord = (n) => n + ' ' + plural(n, ['звезда', 'звезды', 'звёзд']);
  const fmtTime = (sec) => String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
  const chapterById = (id) => CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  const levelById = (id) => LEVELS.find((l) => l.id === id);
  const nowMs = () => performance.now();

  /* ------------------------------- Данные -------------------------------- */
  const save = { unlocked: 1, results: {}, sound: true };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return;
      save.unlocked = clamp(parseInt(p.unlocked, 10) || 1, 1, TOTAL);
      save.sound = p.sound !== false;
      save.results = {};
      if (p.results && typeof p.results === 'object') {
        for (const k of Object.keys(p.results)) {
          const id = parseInt(k, 10);
          if (!(id >= 1 && id <= TOTAL)) continue;
          const r = p.results[k] || {};
          save.results[id] = {
            stars: clamp(parseInt(r.stars, 10) || 0, 0, 3),
            bestTime: Math.max(0, parseInt(r.bestTime, 10) || 0),
            bestMoves: Math.max(0, parseInt(r.bestMoves, 10) || 0)
          };
        }
      }
      resumeSession = sanitizeResume(p.resume);
    } catch (e) { /* localStorage может быть недоступен */ }
  }
  function sanitizeResume(r) {
    if (!r || typeof r !== 'object') return null;
    const id = parseInt(r.levelId, 10);
    const lv = id >= 1 && id <= TOTAL ? levelById(id) : null;
    if (!lv) return null;
    const n = lv.shapes.length;
    const normPlace = (q) => {
      if (!q || typeof q !== 'object') return null;
      const rot = ((parseInt(q.rot, 10) || 0) % 4 + 4) % 4;
      const row = parseInt(q.row, 10) || 0, col = parseInt(q.col, 10) || 0;
      return (row >= 0 && col >= 0 && row < lv.rows && col < lv.cols) ? { rot, row, col } : null;
    };
    const normList = (arr) => {
      const out = (Array.isArray(arr) ? arr.slice(0, n) : []).map(normPlace);
      while (out.length < n) out.push(null);
      return out;
    };
    const placements = normList(r.placements);
    const rotations = [];
    for (let i = 0; i < n; i++) {
      const v = Array.isArray(r.rotations) ? parseInt(r.rotations[i], 10) || 0 : 0;
      rotations.push(((v % 4) + 4) % 4);
    }
    const h = r.hint && typeof r.hint === 'object' ? r.hint : null;
    const hint = h && h.catIndex >= 0 && h.catIndex < n
      ? { catIndex: h.catIndex | 0, rot: ((((h.rot | 0) % 4) + 4) % 4), row: h.row | 0, col: h.col | 0 }
      : null;
    const undoStack = (Array.isArray(r.undoStack) ? r.undoStack : []).filter((s) => s && typeof s === 'object' && Array.isArray(s.placements) && Array.isArray(s.rotations)).slice(-80).map((s) => {
      const sel = parseInt(s.selected, 10);
      const uh = s.hint && typeof s.hint === 'object' && s.hint.catIndex >= 0 && s.hint.catIndex < n ? s.hint : null;
      return {
        placements: normList(s.placements),
        rotations: Array.from({ length: n }, (_, i) => (((parseInt(s.rotations[i], 10) || 0) % 4) + 4) % 4),
        moves: Math.max(0, parseInt(s.moves, 10) || 0),
        selected: sel >= 0 && sel < n ? sel : -1,
        hint: uh
      };
    });
    const sel = parseInt(r.selected, 10);
    return {
      levelId: id, placements, rotations,
      moves: Math.max(0, parseInt(r.moves, 10) || 0),
      hintsUsed: Math.max(0, parseInt(r.hintsUsed, 10) || 0),
      hint, undoStack,
      selected: sel >= 0 && sel < n ? sel : -1,
      elapsedMs: Math.max(0, Number(r.elapsedMs) || 0),
      won: false
    };
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ок */ }
  }
  function completedCount() { return LEVELS.reduce((n, l) => n + (save.results[l.id] ? 1 : 0), 0); }
  function totalStars() { return LEVELS.reduce((n, l) => n + (save.results[l.id] ? save.results[l.id].stars : 0), 0); }

  /* ------------------------------- Состояние ----------------------------- */
  const ui = {};
  let screen = 'home';
  const overlays = { levels: false, help: false, win: false };
  let levelsReturnOverlay = null;
  let uiChapter = 0;

  let level = null, chapter = null, theme = null;
  let currentLevelId = 0;
  let profiles = [], models = [], placements = [], rotations = [];
  let selected = -1, moves = 0, hintsUsed = 0, hint = null;
  let undoStack = [], sessionWon = false;
  let resumeSession = null;
  let showcaseModels = [];
  let levelKey = '';
  let thumbCache = new Map();
  let modelIndexById = new Map();
  let worldReady = false;

  let ghost = { model: null, modelCat: -1, visible: false, anchor: null, valid: false, cells: [], opacity: 0, mat: null };
  let hlGeo = null, hlPool = [], hlActive = [];
  let invalidFlash = null, winTimer = 0, winRevealTimer = 0, confettiTimer = 0, toastTimer = 0, resizeRaf = 0, suppressClickUntil = 0, lastWheelAt = 0;
  let lastTimeText = '', lastHomeStars = null;
  let drag = null, press = null, hoverActive = false, lastHover = null;
  let anims = [];
  let phys = []; // физика котов: удержание на курсоре, падение в клетку, возврат, подпрыгивания
  const timer = { elapsedMs: 0, running: false, startedAt: 0 };

  function anyOverlay() { return overlays.levels || overlays.help || overlays.win; }
  function overlayBlocksGame() { return overlays.levels || overlays.help || overlays.win; }

  /* ------------------------------- Таймер -------------------------------- */
  function readTimer() {
    if (timer.running) {
      const n = nowMs();
      timer.elapsedMs += Math.max(0, n - timer.startedAt);
      timer.startedAt = n;
    }
  }
  function syncTimer() {
    readTimer();
    const should = screen === 'game' && !!level && !sessionWon && !anyOverlay() && !document.hidden;
    if (should && !timer.running) { timer.startedAt = nowMs(); timer.running = true; }
    else if (!should) timer.running = false;
  }
  function updateTimerDisplay() {
    readTimer();
    const text = fmtTime(Math.floor(timer.elapsedMs / 1000));
    if (text !== lastTimeText) { lastTimeText = text; if (ui.statTime) ui.statTime.textContent = text; }
  }

  /* ------------------------------- Звук ---------------------------------- */
  function updateSoundUI() {
    ui.soundBtns.forEach((btn) => {
      const use = btn.querySelector('use');
      if (use) use.setAttribute('href', save.sound ? '#i-sound' : '#i-muted');
      btn.setAttribute('aria-label', save.sound ? 'Звук включён' : 'Звук выключен');
      btn.setAttribute('aria-pressed', save.sound ? 'true' : 'false');
      btn.title = save.sound ? 'Звук включён (M)' : 'Звук выключен (M)';
      btn.classList.toggle('is-muted', !save.sound);
    });
  }
  function toggleSound() {
    save.sound = !save.sound;
    Sound.setEnabled(save.sound);
    persist();
    updateSoundUI();
    if (save.sound) Sound.play('click');
    showToast(save.sound ? 'Звук включён' : 'Звук выключен', 'info');
  }

  /* ------------------------------- Тост ---------------------------------- */
  function showToast(text, type) {
    if (!ui.toast) return;
    ui.toast.textContent = text;
    ui.toast.className = 'toast is-show' + (type ? ' is-' + type : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { ui.toast.classList.remove('is-show'); }, 2200);
  }

  /* ------------------------------ Главная -------------------------------- */
  function updateHomeUI() {
    const done = completedCount();
    const stars = totalStars();
    ui.homeProgressLabel.textContent = `Пройдено ${done} из ${TOTAL} уровней`;
    if (stars !== lastHomeStars) { lastHomeStars = stars; ui.homeStars.textContent = String(stars); }
    ui.homeProgressFill.style.width = ((done / TOTAL) * 100).toFixed(2) + '%';
    const resumable = !!(resumeSession && !resumeSession.won);
    ui.btnPlayLabel.textContent = resumable ? 'Продолжить' : 'Играть';
    const lv = resumable ? levelById(resumeSession.levelId) : null;
    ui.btnPlay.title = lv ? `Продолжить уровень ${lv.id}: «${lv.title}»` : 'Начать игру';
    ui.btnPlay.classList.toggle('is-continue', resumable);
  }

  function snapshotSession() {
    return {
      levelId: currentLevelId,
      placements: clone(placements),
      rotations: rotations.slice(),
      moves, hintsUsed, hint: clone(hint),
      undoStack: clone(undoStack),
      selected, elapsedMs: timer.elapsedMs,
      won: false
    };
  }

  /* ------------------------------ HUD и лоток ---------------------------- */
  function updateLevelInfo() {
    if (!level) return;
    ui.chipBoxIcon.textContent = BOX_ICONS[chapter.id] || '📦';
    ui.chipChapter.textContent = chapter.name;
    ui.chipLevel.textContent = `Уровень ${level.id} · ${level.title}`;
    ui.gameHud.dataset.chapter = chapter.id;
  }
  function updateHUD() {
    if (!level) return;
    const total = placements.length;
    const placed = placements.reduce((n, p) => n + (p ? 1 : 0), 0);
    ui.progressText.textContent = `${placed} / ${total} ${plural(total, ['кот', 'кота', 'котов'])}`;
    ui.progressFill.style.width = total ? ((placed / total) * 100).toFixed(1) + '%' : '0%';
    ui.statMoves.textContent = String(moves);
    ui.hintBadge.textContent = String(hintsUsed);
    ui.hintBadge.classList.toggle('is-show', hintsUsed > 0);
    ui.btnUndo.disabled = undoStack.length === 0 || sessionWon;
    updateTimerDisplay();
  }
  function updateRotateUI() {
    const on = selected >= 0 && !sessionWon;
    ui.btnRotate.disabled = !on;
    ui.rotateFab.classList.toggle('hidden', !on);
    ui.trayCards.classList.toggle('has-selection', selected >= 0);
  }
  function coachDefaultHtml() {
    const remaining = placements.reduce((n, p) => n + (p ? 0 : 1), 0);
    if (remaining === 0) return '<svg class="ico"><use href="#i-paw"/></svg><span><b>Все коты в коробке!</b> Считаем звёзды…</span>';
    if (selected >= 0) {
      if (placements[selected]) return '<svg class="ico"><use href="#i-rotate"/></svg><span><b>Кот выбран.</b> Крути <kbd>R</kbd> или тяни за собой. <kbd>Esc</kbd> — вернуть в лоток.</span>';
      return '<svg class="ico"><use href="#i-paw"/></svg><span><b>Крути:</b> <kbd>R</kbd>, колесо мыши или «Повернуть». Кликни по клетке коробки или перетащи кота.</span>';
    }
    return '<svg class="ico"><use href="#i-paw"/></svg><span><b>Перетащи кота в коробку.</b> Крути: <kbd>R</kbd>, колесо мыши или кнопка «Повернуть».</span>';
  }
  function activeHint() {
    if (!hint || !level) return null;
    const p = placements[hint.catIndex];
    if (p && p.rot === hint.rot && p.row === hint.row && p.col === hint.col) return null;
    return hint;
  }
  function updateCoach() {
    if (!level) return;
    ui.coach.classList.remove('hidden');
    const h = activeHint();
    ui.coach.classList.toggle('is-hint', !!h);
    if (h) {
      const prof = profiles[h.catIndex];
      const pl = placements[h.catIndex];
      const text = pl
        ? `<b>Подсказка:</b> «${esc(prof.name)}» сейчас не на своём месте. Верни его в лоток (<kbd>Esc</kbd>) и поставь на жёлтые клетки.`
        : `<b>Подсказка:</b> поставь «${esc(prof.name)}» на жёлтые клетки — поворот ${h.rot === 0 ? 'как в лотке' : (h.rot === 1 ? '1 раз по часовой' : h.rot + ' раза по часовой')}.`;
      ui.coach.innerHTML = '<svg class="ico"><use href="#i-bulb"/></svg><span>' + text + '</span>';
    } else {
      ui.coach.innerHTML = coachDefaultHtml();
    }
  }

  function applySelectionLift() {
    models.forEach((m, i) => {
      if (!placements[i]) return;
      if (drag && drag.catIndex === i) return;
      if (phys[i]) { phys[i].baseLift = i === selected ? 0.06 : 0; return; }
      m.visible = true;
      m.position.y = Scene3D.CAT_BASE_Y + (i === selected ? 0.06 : 0);
    });
  }
  function selectCat(i) {
    if (i < 0 || i >= profiles.length) return;
    selected = i;
    hoverActive = false;
    hideGhost(false);
    invalidFlash = null;
    applySelectionLift();
    refreshTray();
    refreshOverlay();
    updateRotateUI();
    updateCoach();
  }
  function deselect() {
    if (selected < 0) return;
    selected = -1;
    hoverActive = false;
    hideGhost(false);
    applySelectionLift();
    refreshTray();
    refreshOverlay();
    updateRotateUI();
    updateCoach();
  }
  function centerOffsetFor(i, rot) {
    const r = profiles[i].rotations[((rot % 4) + 4) % 4];
    let best = { r: 0, c: 0 }, bestScore = Infinity;
    for (const [rr, cc] of r.cells) {
      const s = Math.abs(rr + 0.5 - r.h / 2) + Math.abs(cc + 0.5 - r.w / 2);
      if (s < bestScore - 1e-9) { bestScore = s; best = { r: rr, c: cc }; }
    }
    return best;
  }
  function renderMini(card, i, rot) {
    const mini = card.querySelector('.cat-card__mini');
    if (!mini) return;
    const r = profiles[i].rotations[rot];
    const set = new Set(r.cells.map(([a, b]) => a + ',' + b));
    mini.innerHTML = '';
    mini.style.gridTemplateColumns = `repeat(${r.w}, 4px)`;
    mini.style.gridTemplateRows = `repeat(${r.h}, 4px)`;
    for (let rr = 0; rr < r.h; rr++) for (let cc = 0; cc < r.w; cc++) {
      const dot = document.createElement('i');
      if (set.has(rr + ',' + cc)) dot.className = 'on';
      mini.appendChild(dot);
    }
  }
  function refreshTray() {
    if (!level) return;
    const placedCount = placements.reduce((n, p) => n + (p ? 1 : 0), 0);
    const remaining = placements.length - placedCount;
    const cards = ui.trayCards.children;
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const isSel = selected === i;
      const isPlaced = !!placements[i];
      card.classList.toggle('is-selected', isSel);
      card.classList.toggle('is-placed', isPlaced);
      card.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      const status = card.querySelector('.cat-card__status');
      if (status) status.textContent = isPlaced ? 'в коробке' : '';
      if (card._miniRot !== rotations[i]) { card._miniRot = rotations[i]; renderMini(card, i, rotations[i]); }
    }
    ui.trayCounter.textContent = String(remaining);
    ui.trayEmpty.classList.toggle('hidden', remaining > 0);
    ui.trayTitle.textContent = remaining === 0 ? 'Все на месте!' : 'Котята ждут';
    ui.traySub.textContent = remaining === 0
      ? 'Все коты уже в коробке!'
      : (selected >= 0 ? 'Поверни и поставь выбранного кота в коробку' : 'Перетащи кота в коробку или кликни по нему');
    ui.trayCards.classList.toggle('is-empty', remaining === 0);
    updateTrayArrows();
  }
  function updateTrayArrows() {
    if (!ui.trayCards) return;
    const sc = ui.trayCards;
    const max = sc.scrollWidth - sc.clientWidth;
    if(sc.scrollHeight>sc.clientHeight+2){
      ui.trayPrev.disabled=sc.scrollTop<=2; ui.trayNext.disabled=sc.scrollTop+sc.clientHeight>=sc.scrollHeight-2;return;
    }
    ui.trayPrev.disabled = sc.scrollLeft <= 2;
    ui.trayNext.disabled = sc.scrollLeft >= max - 2;
  }
  function scrollTray(dir) {
    const sc=ui.trayCards;
    if(sc.scrollHeight>sc.clientHeight+2){sc.scrollBy({top:dir*sc.clientHeight*.75,behavior:'smooth'});return;}
    ui.trayCards.scrollBy({ left: dir * Math.max(160, ui.trayCards.clientWidth * 0.68), behavior: 'smooth' });
  }

  /* --------------------------- Геометрия сцены --------------------------- */
  function updateStageRect() {
    if (!level && screen !== 'home') return;
    const w = window.innerWidth, h = window.innerHeight;
    let rect;
    if (screen === 'home') {
      const portrait=matchMedia('(max-aspect-ratio: 10/11)').matches;
      rect = portrait ? {x:w*.012, y:h*.25, w:w*.976, h:h*.487}
        : { x:w*.422, y:h*.045, w:w*.557, h:h*.91 };
    } else {
      const tb = ui.topbar.getBoundingClientRect();
      const co = !ui.coach.classList.contains('hidden') ? ui.coach.getBoundingClientRect() : null;
      const trayRect = ui.tray.getBoundingClientRect();
      const top = Math.max(tb.bottom, co ? co.bottom : tb.bottom) + 2;
      const bottom = trayRect.top - 2;
      if (trayRect.left > w * 0.52) {
        // При боковом лотке резервируем правую колонку.
        rect = { x: 8, y: top, w: Math.max(220, trayRect.left - 18), h: Math.max(130, h - top - 10) };
      } else {
        rect = { x: 8, y: top, w: w - 16, h: Math.max(130, bottom - top) };
      }
      ui.rotateFab.style.bottom = Math.max(12, h - trayRect.top + 12) + 'px';
    }
    Scene3D.setStageRect(rect);
    ui.trayCards.style.setProperty('--stage-h', rect.h + 'px');
  }
  function scheduleResize() {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      Scene3D.resize();
      updateStageRect();
      updateTrayArrows();
    });
  }

  /* ------------------------- Модели и мир -------------------------------- */
  function clearShowcaseModels() {
    showcaseModels.forEach((m) => { Scene3D.catsGroup.remove(m); CatFactory.disposeModel(m); });
    showcaseModels = [];
  }
  function clearGameModels() {
    hideGhost(false);
    clearGhostModel();
    anims = [];
    phys = [];
    models.forEach((m) => { Scene3D.catsGroup.remove(m); CatFactory.disposeModel(m); });
    models = [];
    modelIndexById = new Map();
  }

  function buildHomeShowcase() {
    clearGameModels();
    clearShowcaseModels();
    // Специальная витрина. В игровом режиме раскладку определяет только levels.js.
    const tiles=['AABB','ACCB','DCEE','DDEE'];
    const shapes=[...'ABCDE'].map(k=>tiles.flatMap((line,r)=>[...line].flatMap((v,c)=>v===k?[[r,c]]:[])));
    const showLevel={id:0,cols:4,rows:4,shapes,seed:74501};
    Scene3D.buildWorld(THEMES.cardboard,4,4,0,showLevel.seed);
    levelKey='home';
    const portraits=[
      [[0,0],[0,1],'#f39039','#a34318','#fff1cd','#ed9843','tabby','round','none',-.14],
      [[0,1],[1,1],'#fff2d8','#3f3542','#fff9ed','#e99544','calico','sleepy','flower',.16],
      [[0,0],[1,0],'#657da0','#35435d','#e8eef5','#f9c352','tuxedo','wide','glasses',.06],
      [[1,0],[0,0],'#ffcd97','#bb632b','#fff6e3','#ff785e','spots','wink','bow',-.21],
      [[.58,.27],[1,1],'#3a3245','#251f32','#fff1d9','#ffc247','stars','sparkle','bell',.13]
    ];
    CatData.createProfiles(showLevel).forEach((p,i)=>{
      const [head,tail,base,dark,light,accent,pattern,eyeStyle,accessory,pose]=portraits[i];
      Object.assign(p,{head,tail,palette:{base,dark,light,accent},pattern,eyeStyle,accessory,pose,portrait:true,
        accentColor:i===3?'#e64446':'#2a9e90',earStyle:'pointed',tailStyle:i%2?'fluffy':'curl',eyeColor:i?'#efa343':'#569c82'});
      const m=CatFactory.buildCatModel(p); Scene3D.catsGroup.add(m);
      Scene3D.placeModelAtCell(m,Math.min(...shapes[i].map(v=>v[0])),Math.min(...shapes[i].map(v=>v[1])),0);
      showcaseModels.push(m);
    });
  }

  /* --------------------------- Подсветка клеток -------------------------- */
  function roundedPlateGeo(w, r) {
    const s = new T.Shape();
    const h = w / 2, rad = Math.min(r, h);
    s.moveTo(-h + rad, -h);
    s.lineTo(h - rad, -h); s.quadraticCurveTo(h, -h, h, -h + rad);
    s.lineTo(h, h - rad); s.quadraticCurveTo(h, h, h - rad, h);
    s.lineTo(-h + rad, h); s.quadraticCurveTo(-h, h, -h, h - rad);
    s.lineTo(-h, -h + rad); s.quadraticCurveTo(-h, -h, -h + rad, -h);
    const g = new T.ShapeGeometry(s, 5);
    g.rotateX(-Math.PI / 2);
    // UV 0..1 по пластине — нужно шейдеру подсветки (у ShapeGeometry UV в мировых координатах).
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + h) / (2 * h), (pos.getZ(i) + h) / (2 * h));
    uv.needsUpdate = true;
    return g;
  }
  function initHighlights() {
    hlGeo = roundedPlateGeo(0.88, 0.18);
    const SH = window.KotoShaders;
    for (let i = 0; i < 64; i++) {
      // Шейдерная подсветка: бегущая волна, скруглённая рамка, кольцо-пульс.
      const mat = SH.makeHighlight();
      const m = new T.Mesh(hlGeo, mat);
      m.visible = false; m.renderOrder = 4; m.frustumCulled = false;
      Scene3D.scene.add(m);
      hlPool.push(m);
    }
  }
  function clearHighlights() {
    hlActive = [];
    hlPool.forEach((m) => { m.visible = false; });
  }
  function addHighlight(row, col, colorHex, opacity, pulse, phase) {
    if (!level) return;
    if (row < 0 || col < 0 || row >= level.rows || col >= level.cols) return;
    if (hlActive.length >= hlPool.length) return;
    const idx = hlActive.length;
    const m = hlPool[idx];
    const w = Scene3D.gridToWorldCenter(col, row);
    m.position.set(w.x, FLOOR_Y + 0.032 + idx * 0.0016, w.z);
    const u = m.material.uniforms;
    u.uColor.value.set(colorHex); // цвет в sRGB — шейдер выводит его напрямую
    u.uOpacity.value = opacity;
    u.uPulse.value = pulse ? 1 : 0;
    u.uPhase.value = phase || 0;
    m.userData.baseOpacity = opacity;
    m.userData.pulse = !!pulse;
    m.userData.phase = phase || 0;
    m.visible = true;
    hlActive.push(m);
  }
  function placementCells(i, p) {
    if (!p) return [];
    const pr = profiles[i].rotations[((p.rot % 4) + 4) % 4];
    return pr.cells.map(([dr, dc]) => [p.row + dr, p.col + dc]);
  }
  function refreshOverlay() {
    clearHighlights();
    if (!level || screen !== 'game' || !profiles.length) return;
    const now = nowMs();
    if (invalidFlash && now < invalidFlash.until) {
      invalidFlash.cells.forEach(([r, c]) => addHighlight(r, c, '#ff4d3d', 0.55, true, 0));
    }
    if (selected >= 0 && placements[selected] && !(drag && drag.catIndex === selected)) {
      placementCells(selected, placements[selected]).forEach(([r, c]) => addHighlight(r, c, '#5fb2ff', 0.34, false, 0));
    }
    const h = activeHint();
    if (h && !sessionWon) {
      const pr = profiles[h.catIndex].rotations[h.rot];
      pr.cells.forEach(([dr, dc], k) => addHighlight(h.row + dr, h.col + dc, '#ffc53d', 0.6, true, k * 0.45));
    }
    if (ghost.visible && ghost.anchor) {
      const col = ghost.valid ? '#58d377' : '#ff5748';
      ghost.cells.forEach(([r, c], k) => addHighlight(r, c, col, ghost.valid ? 0.58 : 0.52, !ghost.valid, k * 0.5));
    }
  }

  /* ------------------------------ Призрак --------------------------------- */
  function clearGhostModel() {
    ghost.visible = false; ghost.anchor = null; ghost.valid = false; ghost.cells = [];
    if (ghost.model) { Scene3D.scene.remove(ghost.model); CatFactory.disposeModel(ghost.model); }
    ghost.model = null; ghost.modelCat = -1; ghost.opacity = 0; ghost.mat = null;
  }
  // Прозрачность «призрака»-голограммы: при перетаскивании виден настоящий кот в «лапе»,
  // поэтому призрак-подсказка становится почти невесомым; при наведении — заметнее.
  function setGhostOpacity(op) {
    if (!ghost.model || !ghost.mat || ghost.opacity === op) return;
    ghost.opacity = op;
    ghost.mat.uniforms.uOpacity.value = op;
  }
  function hideGhost(refresh) {
    ghost.visible = false; ghost.anchor = null; ghost.valid = false; ghost.cells = [];
    if (ghost.model) ghost.model.visible = false;
    if (refresh) refreshOverlay();
  }
  function ensureGhostModel(i) {
    if (ghost.model && ghost.modelCat === i) return;
    if (ghost.model) { Scene3D.scene.remove(ghost.model); CatFactory.disposeModel(ghost.model); }
    const m = CatFactory.buildCatModel(profiles[i], true);
    // Голограмма: френель, сканлайны и сетка (работает и на клочьях меха-инстансах).
    const hm = window.KotoShaders.makeHologram({ color: '#58d377', opacity: 0.62 });
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = false; o.renderOrder = 6;
      o.material.dispose(); o.material = hm;
    });
    m.visible = false;
    Scene3D.scene.add(m);
    ghost.model = m; ghost.modelCat = i; ghost.opacity = 0.62; ghost.mat = hm;
  }
  function showGhostAt(i, rot, anchor) {
    const rot4 = ((rot % 4) + 4) % 4;
    if (ghost.visible && ghost.modelCat === i && ghost.anchor && ghost.anchor.row === anchor.row && ghost.anchor.col === anchor.col && ghost.anchor.rot === rot4) {
      setGhostOpacity(drag ? 0.28 : 0.62);
      return;
    }
    ensureGhostModel(i);
    setGhostOpacity(drag ? 0.28 : 0.62);
    const p = profiles[i].rotations[rot4];
    ghost.anchor = { row: anchor.row, col: anchor.col, rot: rot4 };
    ghost.valid = canPlace(i, rot4, anchor.row, anchor.col, i);
    ghost.mat.uniforms.uColor.value.set(ghost.valid ? '#58d377' : '#ff5748');
    ghost.cells = p.cells.map(([dr, dc]) => [anchor.row + dr, anchor.col + dc]);
    ghost.visible = true;
    Scene3D.setModelCenter(ghost.model, anchor.col + (p.w - 1) / 2, anchor.row + (p.h - 1) / 2, rot4, 0.1);
    ghost.model.visible = true;
    refreshOverlay();
  }

  /* ------------------------------- Лоток --------------------------------- */
  function buildTray() {
    ui.trayCards.innerHTML = '';
    ui.trayCards.scrollLeft = 0; ui.trayCards.scrollTop = 0;
    ui.trayEmpty.classList.add('hidden');
    profiles.forEach((p, i) => {
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'cat-card'; card.dataset.cat = String(i);
      card.style.setProperty('--tint', p.palette.base);
      card.setAttribute('aria-pressed', 'false');
      card.title = `${p.fullName} · ${cellWord(p.size)}`;

      const fig = document.createElement('span'); fig.className = 'cat-card__fig';
      const num = document.createElement('span'); num.className = 'cat-card__num'; num.textContent = String(i + 1).padStart(2, '0');
      const size = document.createElement('span'); size.className = 'cat-card__size'; size.textContent = cellShort(p.size);
      const img = document.createElement('img'); img.src = models[i].userData.thumb.url; img.alt = 'Кот ' + p.name; img.draggable = false; img.decoding = 'async';
      fig.append(num, img, size);

      const meta = document.createElement('span'); meta.className = 'cat-card__meta';
      const nm = document.createElement('strong'); nm.textContent = p.name;
      const tl = document.createElement('small'); tl.textContent = p.title;
      meta.append(nm, tl);

      const foot = document.createElement('span'); foot.className = 'cat-card__foot';
      const mini = document.createElement('span'); mini.className = 'cat-card__mini'; mini.setAttribute('aria-hidden', 'true');
      const status = document.createElement('span'); status.className = 'cat-card__status';
      foot.append(mini, status);

      card.append(fig, meta, foot);
      ui.trayCards.appendChild(card);
      card._miniRot = rotations[i];
      renderMini(card, i, rotations[i]);
    });
    requestAnimationFrame(updateTrayArrows);
  }

  /* ------------------------------ Правила -------------------------------- */
  function canPlace(i, rot, row, col, ignoreIndex) {
    const r = profiles[i].rotations[((rot % 4) + 4) % 4];
    for (const [dr, dc] of r.cells) {
      const rr = row + dr, cc = col + dc;
      if (rr < 0 || cc < 0 || rr >= level.rows || cc >= level.cols) return false;
    }
    const occ = new Set();
    for (let j = 0; j < placements.length; j++) {
      if (j === ignoreIndex || !placements[j]) continue;
      const pj = placements[j];
      for (const [rr, cc] of placementCells(j, pj)) occ.add(rr + ',' + cc);
    }
    for (const [dr, dc] of r.cells) if (occ.has((row + dr) + ',' + (col + dc))) return false;
    return true;
  }
  function placementEquals(a, b) {
    return !!a && !!b && a.rot === b.rot && a.row === b.row && a.col === b.col;
  }
  function allPlaced() {
    return placements.length > 0 && placements.every((p) => !!p);
  }
  function pushUndo() {
    undoStack.push(clone({ placements, moves, rotations, selected, hint }));
    if (undoStack.length > 80) undoStack.shift();
  }

  function startPop(m) {
    const idx = anims.findIndex((a) => a.model === m);
    if (idx >= 0) anims.splice(idx, 1);
    anims.push({ model: m, start: nowMs(), dur: 360 });
  }
  function syncModelsFromState(animateIndex, doAnimate) {
    phys = [];
    for (let i = 0; i < models.length; i++) {
      const m = models[i], p = placements[i];
      const ai = anims.findIndex((a) => a.model === m);
      if (ai >= 0) anims.splice(ai, 1);
      if (p) {
        m.visible = true;
        Scene3D.placeModelAtCell(m, p.row, p.col, p.rot);
        m.scale.set(1, 1, 1);
        if (i === selected && !drag) m.position.y += 0.06;
        if (doAnimate !== false && i === animateIndex) startPop(m);
      } else {
        m.visible = false; m.scale.set(1, 1, 1);
      }
    }
  }

  /* --------------------------- Физика котов ------------------------------
     Лёгкая процедурная физика без внешних библиотек:
       hold  — кот «в лапе»: пружинка к курсору, наклон по инерции, покачивание;
       drop  — падение в клетку: гравитация, отскок, «желейное» сжатие и доворот;
       hop   — победные подпрыгивания всех котов;
       tray  — возврат в лоток (уменьшается и улетает к карточке);
       toss  — неверное место из лотка: подпрыгивает и исчезает.
     Состояние хранится по индексу кота; пока phys[i] активна, моделью
     управляет только физика (syncModelsFromState/applySelectionLift её не ломают). */
  const PHYS = {
    G: 11.5, HOLD_LIFT: 0.44, DROP_ABOVE: 0.52,
    HOLD_K: 120, HOLD_C: 15.5,
    REST: 0.36, MIN_BOUNCE: 0.6
  };
  const yawForRot = (rot) => -rot * Math.PI / 2;
  function angDiff(target, cur) {
    let d = (target - cur) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    else if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function basePhys(i, mode) {
    return {
      idx: i, mode, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, yawV: 0,
      tx: 0, tz: 0, tyaw: 0, baseLift: 0, rest: PHYS.REST,
      tiltX: 0, tiltZ: 0, tiltVX: 0, tiltVZ: 0,
      squash: 0, squashV: 0, age: 0, landed: false, hops: 0, delay: 0,
      phase: (i * 1.7) % 6.283, x0: 0, z0: 0, y0: 0, yaw0: 0, dir: 1, dur: 0.4
    };
  }
  function snapPose(x, z, y, yaw) {
    return {
      x, z, y: Math.max(0, y || 0), vx: 0, vz: 0, vy: 0, yaw: yaw || 0, yawV: 0,
      tiltX: 0, tiltZ: 0, tiltVX: 0, tiltVZ: 0, squash: 0, squashV: 0
    };
  }
  // Снимок текущего положения кота (из физики или из модели) — чтобы передать его
  // следующему состоянию без рывка (drag → drop, drag → tray и т. п.).
  function snapshotPose(i) {
    const p = phys[i], m = models[i];
    if (p && p.mode !== 'tray' && p.mode !== 'toss') {
      return {
        x: p.x, z: p.z, y: p.y, vx: p.vx, vy: p.vy, vz: p.vz, yaw: p.yaw, yawV: p.yawV,
        tiltX: p.tiltX, tiltZ: p.tiltZ, tiltVX: p.tiltVX, tiltVZ: p.tiltVZ,
        squash: p.squash, squashV: p.squashV
      };
    }
    if (m) return snapPose(m.position.x, m.position.z, m.position.y - Scene3D.CAT_BASE_Y, m.rotation.y);
    return null;
  }
  function startHold(i, start) {
    const p = basePhys(i, 'hold');
    p.x = p.tx = start.x; p.z = p.tz = start.z; p.y = start.y; p.yaw = start.yaw;
    p.vy = start.vy || 0; p.squash = start.squash || 0;
    phys[i] = p;
  }
  // Пружина наклона: кот наклоняется в сторону, противоположную ускорению,
  // в своей локальной системе координат (движение вперёд — назад, вбок — крен).
  function stepTilt(p, dt, gain) {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    const vF = p.vx * s + p.vz * c;   // вперёд по «морде»
    const vR = p.vx * c - p.vz * s;   // вправо
    const tX = clamp(-vF * gain, -0.55, 0.55);
    const tZ = clamp(vR * gain, -0.55, 0.55);
    p.tiltVX += ((tX - p.tiltX) * 150 - p.tiltVX * 11.5) * dt;
    p.tiltVZ += ((tZ - p.tiltZ) * 150 - p.tiltVZ * 11.5) * dt;
    p.tiltX += p.tiltVX * dt;
    p.tiltZ += p.tiltVZ * dt;
  }
  function stepSquash(p, dt) {
    p.squashV += (-p.squash * 230 - p.squashV * 11) * dt;
    p.squash += p.squashV * dt;
    if (p.squash > 0.4) { p.squash = 0.4; if (p.squashV > 0) p.squashV = 0; }
    else if (p.squash < -0.4) { p.squash = -0.4; if (p.squashV < 0) p.squashV = 0; }
  }
  // Падение/возврат в клетку. from — снимок позы (например, из «лапы»), иначе бросок сверху.
  function startDrop(i, pl, opts) {
    if (!pl || i < 0 || i >= profiles.length) return;
    const o = opts || {};
    const r = profiles[i].rotations[((pl.rot % 4) + 4) % 4];
    const w = Scene3D.gridToWorldCenter(pl.col + (r.w - 1) / 2, pl.row + (r.h - 1) / 2);
    const p = basePhys(i, o.mode || 'drop');
    p.tx = w.x; p.tz = w.z; p.tyaw = yawForRot(pl.rot);
    p.baseLift = o.baseLift || 0;
    p.rest = o.rest == null ? PHYS.REST : o.rest;
    const s = o.from;
    if (s) {
      p.x = s.x; p.z = s.z; p.y = Math.max(0, s.y); p.vx = s.vx || 0; p.vy = s.vy || 0; p.vz = s.vz || 0;
      p.yaw = s.yaw || 0; p.yawV = s.yawV || 0;
      p.tiltX = s.tiltX || 0; p.tiltZ = s.tiltZ || 0; p.tiltVX = s.tiltVX || 0; p.tiltVZ = s.tiltVZ || 0;
      p.squash = s.squash || 0; p.squashV = s.squashV || 0;
      // Если кот «доворачивается» в клетку — добавляем ему немного угловой инерции.
      const dY = angDiff(p.tyaw, p.yaw);
      if (Math.abs(dY) > 0.12) { p.yaw += dY * 0.22; p.yawV += dY * 1.4; }
      const sp = Math.hypot(p.vx, p.vz);
      if (sp > 12) { p.vx *= 12 / sp; p.vz *= 12 / sp; }
      if (p.vy > 6) p.vy = 6;
    } else {
      p.x = w.x; p.z = w.z; p.y = o.y == null ? PHYS.DROP_ABOVE : o.y;
      p.vy = o.vy || 0;
      p.yaw = p.tyaw + (o.spin == null ? 0.6 : o.spin); p.yawV = o.spinV == null ? -3.6 : o.spinV;
      p.squash = -0.07;
    }
    phys[i] = p;
  }
  // Победные подпрыгивания: все коты на месте радостно скачут, сжимаясь при приземлении.
  function startVictoryHops() {
    anims = [];
    for (let i = 0; i < models.length; i++) {
      if (!placements[i]) continue;
      const cur = snapshotPose(i) || snapPose(0, 0, 0, 0);
      const p = basePhys(i, 'hop');
      p.x = cur.x; p.z = cur.z; p.y = cur.y; p.vx = cur.vx * 0.25; p.vz = cur.vz * 0.25; p.vy = cur.vy;
      p.yaw = cur.yaw; p.yawV = 0; p.tyaw = yawForRot(placements[i].rot);
      p.tiltX = cur.tiltX; p.tiltZ = cur.tiltZ; p.tiltVX = cur.tiltVX; p.tiltVZ = cur.tiltVZ;
      p.squash = cur.squash; p.squashV = cur.squashV;
      p.baseLift = 0;
      const airborne = p.y > 0.02;
      p.hops = airborne ? 1 : 1 + (i % 2);
      p.delay = airborne ? 0 : 0.03 + (i % 4) * 0.055;
      phys[i] = p;
    }
  }
  // Возврат в лоток: кот улетает к своей карточке и уменьшается.
  function startTrayReturn(i, held) {
    const m = models[i];
    if (!m || !held) return;
    const p = basePhys(i, 'tray');
    p.x0 = p.x = p.tx = held.x; p.z0 = p.z = p.tz = held.z; p.y0 = p.y = Math.max(0, held.y);
    p.yaw0 = p.yaw = held.yaw || 0; p.tiltX = held.tiltX || 0; p.tiltZ = held.tiltZ || 0;
    const card = ui.trayCards.querySelector('.cat-card[data-cat="' + i + '"]');
    if (card) {
      const r = card.getBoundingClientRect();
      const g = Scene3D.pointerToGrid(r.left + r.width / 2, Math.min(window.innerHeight - 10, r.top + r.height * 0.42), FLOOR_Y + 0.25);
      if (g) { p.tx = g.x; p.tz = g.z; }
    }
    p.dir = p.tx >= p.x ? 1 : -1;
    p.dur = 0.3 + Math.min(0.16, Math.hypot(p.tx - p.x, p.tz - p.z) * 0.05);
    phys[i] = p;
    m.visible = true;
    m.scale.set(1, 1, 1);
    m.position.set(p.x, Scene3D.CAT_BASE_Y + p.y, p.z);
    m.rotation.set(p.tiltX, p.yaw, p.tiltZ);
  }
  // Неверное место, кот из лотка: подпрыгивает, кувыркается и исчезает.
  function startToss(i, held) {
    const m = models[i];
    if (!m || !held) return;
    const p = basePhys(i, 'toss');
    p.x = held.x; p.z = held.z; p.y = Math.max(0.05, held.y);
    p.vx = (held.vx || 0) * 0.55; p.vz = (held.vz || 0) * 0.55;
    p.vy = Math.max(1.3, (held.vy || 0) + 1.7);
    p.yaw = held.yaw || 0; p.yawV = (held.yawV || 0) * 0.5 + 1.8;
    p.tiltX = held.tiltX || 0; p.tiltZ = held.tiltZ || 0; p.tiltVX = 1.6;
    p.dur = 0.46;
    phys[i] = p;
    m.visible = true;
  }
  // Один шаг интеграции (вызывается мелкими подшагами). true — состояние завершено.
  function stepPhysics(p, dt) {
    p.age += dt;
    if (p.mode === 'hold') {
      p.vx += ((p.tx - p.x) * PHYS.HOLD_K - p.vx * PHYS.HOLD_C) * dt;
      p.vz += ((p.tz - p.z) * PHYS.HOLD_K - p.vz * PHYS.HOLD_C) * dt;
      const sp = Math.hypot(p.vx, p.vz);
      if (sp > 12) { p.vx *= 12 / sp; p.vz *= 12 / sp; }
      p.x += p.vx * dt; p.z += p.vz * dt;
      p.vy += ((PHYS.HOLD_LIFT - p.y) * 95 - p.vy * 10.5) * dt;
      p.y += p.vy * dt;
      if (p.y < 0.06) { p.y = 0.06; if (p.vy < 0) p.vy *= -0.22; }
      stepTilt(p, dt, 0.055);
      stepSquash(p, dt);
      return false;
    }
    if (p.mode === 'drop') {
      const ground = p.y <= 0.0001;
      const k = ground ? 130 : 80, c = ground ? 17 : 13;
      p.vx += ((p.tx - p.x) * k - p.vx * c) * dt;
      p.vz += ((p.tz - p.z) * k - p.vz * c) * dt;
      p.x += p.vx * dt; p.z += p.vz * dt;
      p.vy -= PHYS.G * dt; p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        if (p.vy < 0) {
          const impact = -p.vy;
          if (impact > PHYS.MIN_BOUNCE) {
            p.vy = impact * p.rest;
            p.squashV -= impact * 0.6;
            if (!p.landed) { p.landed = true; Sound.play('land'); }
          } else {
            p.vy = 0;
          }
        }
      }
      p.yawV += (angDiff(p.tyaw, p.yaw) * 170 - p.yawV * 23) * dt;
      p.yaw += p.yawV * dt;
      stepTilt(p, dt, p.y > 0.012 ? 0.05 : 0);
      stepSquash(p, dt);
      return p.y === 0 && Math.abs(p.vy) < 0.05
        && Math.abs(p.tx - p.x) + Math.abs(p.tz - p.z) < 0.004
        && Math.abs(p.vx) + Math.abs(p.vz) < 0.06
        && Math.abs(angDiff(p.tyaw, p.yaw)) < 0.008 && Math.abs(p.yawV) < 0.3
        && Math.abs(p.squash) < 0.012 && Math.abs(p.squashV) < 0.25;
    }
    if (p.mode === 'hop') {
      if (p.delay > 0) {
        p.delay -= dt;
        if (p.delay <= 0) { p.vy = 2.35 + (p.idx % 3) * 0.22; p.squashV = 0.85; }
        stepSquash(p, dt);
        return false;
      }
      p.vy -= PHYS.G * dt; p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        if (p.vy < 0) {
          const impact = -p.vy;
          p.squashV -= impact * 0.5;
          if (impact > 1.2 && p.hops > 0) {
            p.hops--; p.vy = 2.05 + (p.idx % 2) * 0.2;
          } else if (impact > 1.3) {
            p.vy = impact * 0.26;
          } else {
            p.vy = 0;
          }
        }
      }
      const dY = angDiff(p.tyaw, p.yaw);
      p.yawV += (dY * 150 - p.yawV * 22) * dt; p.yaw += p.yawV * dt;
      stepTilt(p, dt, p.y > 0.012 ? 0.022 : 0);
      stepSquash(p, dt);
      return p.y === 0 && p.vy === 0 && Math.abs(p.squash) < 0.012 && Math.abs(p.squashV) < 0.25;
    }
    if (p.mode === 'tray') {
      const k = clamp(p.age / p.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      p.x = p.x0 + (p.tx - p.x0) * e;
      p.z = p.z0 + (p.tz - p.z0) * e;
      p.y = p.y0 * (1 - e) + Math.sin(e * Math.PI) * 0.24;
      p.yaw = p.yaw0 + e * 1.15 * p.dir;
      p.tiltX *= (1 - e * 0.7);
      p.tiltZ = Math.sin(e * Math.PI) * 0.3 * p.dir;
      return k >= 1;
    }
    if (p.mode === 'toss') {
      p.vy -= PHYS.G * 0.92 * dt;
      p.y += p.vy * dt; p.x += p.vx * dt; p.z += p.vz * dt;
      p.tiltVX += 1.2 * dt; p.tiltX += p.tiltVX * dt;
      p.yaw += p.yawV * dt;
      return p.age >= p.dur;
    }
    return true;
  }
  function finishPhysics(i, p) {
    phys[i] = null;
    const m = models[i];
    if (!m) return;
    if (p.mode === 'tray' || p.mode === 'toss') {
      m.visible = false;
      m.scale.set(1, 1, 1);
      m.rotation.set(0, yawForRot(rotations[i] || 0), 0);
      m.position.y = Scene3D.CAT_BASE_Y;
      return;
    }
    // drop / hop: аккуратно ставим в точную позу покоя.
    m.visible = true;
    m.scale.set(1, 1, 1);
    const pl = placements[i];
    if (pl) {
      Scene3D.placeModelAtCell(m, pl.row, pl.col, pl.rot);
      if (i === selected && !drag) m.position.y += 0.06;
    } else {
      m.position.set(p.tx, Scene3D.CAT_BASE_Y + p.baseLift, p.tz);
      m.rotation.set(0, p.tyaw, 0);
    }
  }
  function applyPhysicsPose(m, p) {
    if (p.mode === 'hold') {
      const bob = Math.sin(p.age * 4.6 + p.phase) * 0.013;
      m.visible = true;
      m.position.set(p.x, Scene3D.CAT_BASE_Y + p.y + bob, p.z);
      m.rotation.set(p.tiltX, p.yaw, p.tiltZ);
      const sy = clamp(1 + p.squash + clamp(p.vy * 0.03, -0.09, 0.12), 0.72, 1.28);
      const sxz = 1 / Math.sqrt(sy);
      m.scale.set(sxz, sy, sxz);
      return;
    }
    if (p.mode === 'drop' || p.mode === 'hop') {
      m.position.set(p.x, Scene3D.CAT_BASE_Y + p.baseLift + p.y, p.z);
      const wig = p.mode === 'hop' ? Math.sin(p.age * 11 + p.phase) * 0.11 * clamp(p.y * 7, 0, 1) : 0;
      m.rotation.set(p.tiltX, p.yaw + wig, p.tiltZ);
      const air = clamp(p.vy * 0.028, -0.1, 0.11);
      const sy = clamp(1 + p.squash + air, 0.7, 1.3);
      const sxz = 1 / Math.sqrt(sy);
      m.scale.set(sxz, sy, sxz);
      return;
    }
    if (p.mode === 'tray' || p.mode === 'toss') {
      const k = clamp(p.age / p.dur, 0, 1);
      m.position.set(p.x, Scene3D.CAT_BASE_Y + p.y, p.z);
      m.rotation.set(p.tiltX, p.yaw, p.tiltZ);
      const s = p.mode === 'tray' ? Math.max(0.06, 1 - 0.88 * Math.pow(k, 1.5)) : Math.max(0.05, 1 - k * k * 0.96);
      m.scale.set(s, s, s);
    }
  }
  function updatePhysics(dt) {
    if (!phys.length) return;
    const step = 0.008;
    const n = Math.max(1, Math.min(7, Math.ceil(dt / step)));
    const h = dt / n;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < phys.length; i++) {
        const p = phys[i];
        if (!p) continue;
        if (stepPhysics(p, h)) finishPhysics(i, p);
      }
    }
    for (let i = 0; i < phys.length; i++) {
      const p = phys[i];
      if (!p) continue;
      const m = models[i];
      if (!m) { phys[i] = null; continue; }
      applyPhysicsPose(m, p);
    }
  }

  function commitPlacement(i, rot, row, col, opts) {
    if (!level || sessionWon) return false;
    if (!canPlace(i, rot, row, col, i)) return false;
    pushUndo();
    const wasPlaced = !!placements[i];
    placements[i] = { rot, row, col };
    rotations[i] = rot;
    moves++;
    selected = -1;
    hoverActive = false;
    invalidFlash = null;
    hideGhost(false);
    if (hint && hint.catIndex === i && placementEquals(placements[i], hint)) hint = null;
    const o = opts || {};
    if (o.sound !== false) Sound.play('place');
    const from = o.physFrom || null;
    syncModelsFromState(-1, false);
    // Кот не «телепортируется», а падает в клетку: из «лапы» (после перетаскивания)
    // или сверху с лёгким доворотом (при клике/подсказке).
    startDrop(i, placements[i], { from, baseLift: 0, rest: o.rest });
    refreshTray();
    updateHUD();
    updateRotateUI();
    updateCoach();
    refreshOverlay();
    scheduleWinCheck();
    return true;
  }

  function cancelWinCheck() { clearTimeout(winTimer); winTimer = 0; }
  function cancelWinReveal() { clearTimeout(winRevealTimer); winRevealTimer = 0; }
  function scheduleWinCheck() {
    cancelWinCheck();
    winTimer = setTimeout(() => {
      winTimer = 0;
      if (screen !== 'game' || !level || sessionWon) return;
      if (drag || press) { scheduleWinCheck(); return; } // не побеждаем посреди перетаскивания
      if (allPlaced()) triggerWin();
    }, 520);
  }

  /* ---------------------------- Кадр и анимации -------------------------- */
  function frame(dt, tSec) {
    const now = nowMs();
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i];
      const p = clamp((now - a.start) / a.dur, 0, 1);
      if (p >= 1) { a.model.scale.set(1, 1, 1); anims.splice(i, 1); }
      else {
        const k = Math.exp(-5.5 * p) * Math.sin(p * 13);
        a.model.scale.set(1 + k * 0.11, 1 - k * 0.13, 1 + k * 0.11);
      }
    }
    if (hlActive.length) {
      for (const m of hlActive) {
        if (m.userData.pulse) {
          const base = m.userData.baseOpacity;
          const u = m.material.uniforms;
          u.uOpacity.value = clamp(base + Math.sin(tSec * 6 + m.userData.phase) * 0.16, 0.08, 0.92);
          u.uPhase.value = (m.userData.phase || 0) + tSec * 0.35;
        }
      }
    }
    if (invalidFlash && now >= invalidFlash.until) { invalidFlash = null; refreshOverlay(); }
    if (screen === 'game') {
      updatePhysics(dt);
      updateTimerDisplay();
    }
  }

  /* ------------------------------ Старт уровня --------------------------- */
  function startLevel(id, opts) {
    const lv = levelById(id);
    if (!lv) return;
    const options = opts || {};
    const useResume = !!(resumeSession && resumeSession.levelId === id && !options.fresh && !resumeSession.won);
    const res = useResume ? resumeSession : null;
    resumeSession = null;
    if (save.resume) { save.resume = null; persist(); }

    clearTimeout(winTimer); winTimer = 0;
    cancelWinReveal();
    if (overlayBlocksGame() || overlays.win) hideAllOverlays();
    cancelInteractionSilently();
    hideGhost(false); clearGhostModel(); clearHighlights(); invalidFlash = null;
    clearGameModels();
    clearShowcaseModels();

    level = lv; currentLevelId = id; chapter = chapterById(lv.chapterId); theme = THEMES[lv.chapterId] || THEMES.cardboard;
    profiles = CatData.createProfiles(level);
    Scene3D.buildWorld(theme, level.cols, level.rows, level.id, level.seed);
    levelKey = 'level:' + id;

    profiles.forEach((p) => {
      const m = CatFactory.buildCatModel(p);
      let th = thumbCache.get(p.id);
      if (!th) { th = Scene3D.makeThumbnail(m); thumbCache.set(p.id, th); }
      m.userData.thumb = th;
      m.visible = false;
      Scene3D.catsGroup.add(m);
      models.push(m);
    });
    modelIndexById = new Map(profiles.map((p, i) => [p.id, i]));

    const n = profiles.length;
    if (res) {
      placements = (res.placements || []).slice(0, n).map((p) => (p ? { rot: p.rot | 0, row: p.row | 0, col: p.col | 0 } : null));
      while (placements.length < n) placements.push(null);
      rotations = (res.rotations || []).slice(0, n).map((r) => ((r | 0) + 4) % 4);
      while (rotations.length < n) rotations.push(0);
      moves = res.moves || 0; hintsUsed = res.hintsUsed || 0;
      hint = res.hint && res.hint.catIndex >= 0 && res.hint.catIndex < n ? clone(res.hint) : null;
      undoStack = Array.isArray(res.undoStack) ? clone(res.undoStack) : [];
      selected = res.selected >= 0 && res.selected < n ? res.selected : -1;
      timer.elapsedMs = Math.max(0, res.elapsedMs || 0);
    } else {
      placements = Array(n).fill(null); rotations = Array(n).fill(0);
      moves = 0; hintsUsed = 0; hint = null; undoStack = []; selected = -1; timer.elapsedMs = 0;
    }
    timer.running = false; timer.startedAt = 0; lastTimeText = '';
    sessionWon = false;

    screen = 'game';
    ui.home.classList.add('hidden');
    ui.gameHud.classList.remove('hidden');
    document.body.dataset.screen = 'game';
    document.body.dataset.chapter = chapter.id;

    buildTray();
    syncModelsFromState(-1, false);
    updateLevelInfo();
    refreshTray();
    updateHUD();
    updateRotateUI();
    updateCoach();
    refreshOverlay();
    syncTimer();
    updateTimerDisplay();
    updateStageRect();
    requestAnimationFrame(() => { if (screen === 'game' && currentLevelId === id) updateStageRect(); });
  }

  /* ------------------------------ Оверлеи -------------------------------- */
  function hideAllOverlays() {
    cancelWinReveal();
    overlays.levels = false; overlays.help = false; overlays.win = false;
    levelsReturnOverlay = null;
    if (ui.overlayLevels) ui.overlayLevels.classList.add('hidden');
    if (ui.overlayHelp) ui.overlayHelp.classList.add('hidden');
    if (ui.overlayWin) ui.overlayWin.classList.add('hidden');
    syncTimer();
  }
  function openHelp() {
    if (overlays.help) return;
    cancelInteractionSilently();
    ui.overlayHelp.classList.remove('hidden');
    overlays.help = true;
    Sound.play('click');
    syncTimer();
  }
  function closeHelp() {
    if (!overlays.help) return;
    ui.overlayHelp.classList.add('hidden');
    overlays.help = false;
    Sound.play('click');
    syncTimer();
  }
  function openLevels(preferredChapter) {
    cancelInteractionSilently();
    let ch = preferredChapter;
    if (typeof ch !== 'number') {
      if (screen === 'game' && level) ch = level.chapterIndex;
      else {
        const rid = resumeSession ? resumeSession.levelId : clamp(save.unlocked, 1, TOTAL);
        const rl = levelById(rid);
        ch = rl ? rl.chapterIndex : 0;
      }
    }
    uiChapter = clamp(ch | 0, 0, CHAPTERS.length - 1);
    levelsReturnOverlay = null;
    ui.overlayLevels.classList.remove('hidden');
    overlays.levels = true;
    renderChapterTabs();
    renderChapterPanel();
    updateLevelsFoot();
    Sound.play('click');
    syncTimer();
  }
  function closeLevels() {
    if (!overlays.levels) return;
    ui.overlayLevels.classList.add('hidden');
    overlays.levels = false;
    Sound.play('click');
    if (levelsReturnOverlay === 'win') {
      levelsReturnOverlay = null;
      overlays.win = true;
      ui.overlayWin.classList.remove('hidden');
    }
    syncTimer();
  }
  function openLevelsFromWin() {
    if (!overlays.win) { openLevels(); return; }
    ui.overlayWin.classList.add('hidden');
    overlays.win = false;
    levelsReturnOverlay = 'win';
    uiChapter = level ? level.chapterIndex : 0;
    ui.overlayLevels.classList.remove('hidden');
    overlays.levels = true;
    renderChapterTabs();
    renderChapterPanel();
    updateLevelsFoot();
    Sound.play('click');
    syncTimer();
  }
  function renderChapterTabs() {
    ui.chapterTabs.innerHTML = '';
    CHAPTERS.forEach((ch, idx) => {
      const done = ch.levels.filter((lid) => !!save.results[lid]).length;
      const locked = ch.levels[0] > save.unlocked;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-tab' + (idx === uiChapter ? ' is-active' : '') + (done === ch.levels.length ? ' is-done' : '') + (locked ? ' is-locked' : '');
      btn.dataset.chapter = String(idx);
      btn.title = `${ch.name} — ${ch.tagline}`;
      btn.innerHTML = `<span class="chapter-tab__icon" aria-hidden="true">${BOX_ICONS[ch.id] || '📦'}</span>` +
        `<span class="chapter-tab__body"><strong>${esc(ch.short)}</strong><small>${esc(ch.tagline)}</small></span>` +
        `<span class="chapter-tab__count">${done}/${ch.levels.length}</span>`;
      ui.chapterTabs.appendChild(btn);
    });
  }
  function renderChapterPanel() {
    const ch = CHAPTERS[uiChapter];
    const done = ch.levels.filter((lid) => !!save.results[lid]).length;
    const stars = ch.levels.reduce((n, lid) => n + (save.results[lid] ? save.results[lid].stars : 0), 0);
    ui.chapterName.textContent = ch.name;
    ui.chapterDesc.textContent = ch.description;
    ui.chapterProgress.innerHTML = `<span><b>${done} / ${ch.levels.length}</b> пройдено</span><span>★ ${stars} из ${ch.levels.length * 3}</span>`;
    ui.levelsGrid.innerHTML = '';
    ch.levels.forEach((id) => {
      const lv = levelById(id);
      const res = save.results[id];
      const unlocked = id <= save.unlocked;
      const isNext = unlocked && !res && id === save.unlocked;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-card' + (unlocked ? '' : ' is-locked') + (res ? ' is-done' : '') + (isNext ? ' is-next' : '');
      btn.dataset.level = String(id);
      btn.setAttribute('aria-disabled', unlocked ? 'false' : 'true');
      btn.setAttribute('aria-label', `Уровень ${id}: ${lv.title}` + (unlocked ? '' : ', закрыт'));
      const mark = unlocked
        ? (res ? '<svg class="ico"><use href="#i-check"/></svg>' : '<svg class="ico"><use href="#i-play"/></svg>')
        : '<svg class="ico"><use href="#i-lock"/></svg>';
      const starsHtml = [1, 2, 3].map((k) => `<svg class="ico${res && res.stars >= k ? ' is-on' : ''}"><use href="#i-star"/></svg>`).join('');
      btn.innerHTML = `<span class="level-card__top"><span class="level-num">${id}</span><span class="level-card__mark">${mark}</span></span>` +
        `<span class="level-card__title">${esc(lv.title)}</span>` +
        `<span class="level-card__meta">${lv.cols}×${lv.rows} · ${catWord(lv.shapes.length)}</span>` +
        `<span class="level-card__stars" aria-hidden="true">${starsHtml}</span>`;
      ui.levelsGrid.appendChild(btn);
    });
  }
  function updateLevelsFoot() {
    ui.levelsStars.textContent = String(totalStars());
  }

  /* --------------------------- Переходы экранов -------------------------- */
  function goHome() {
    cancelInteractionSilently();
    if (screen === 'game' && level) {
      readTimer();
      resumeSession = sessionWon ? null : snapshotSession();
      save.resume = resumeSession ? clone(resumeSession) : null;
      persist();
    }
    hideAllOverlays();
    screen = 'home';
    timer.running = false;
    hideGhost(false); clearHighlights(); invalidFlash = null;
    clearGameModels();
    ui.gameHud.classList.add('hidden');
    ui.home.classList.remove('hidden');
    document.body.dataset.screen = 'home';
    document.body.dataset.chapter = 'cardboard';
    buildHomeShowcase();
    updateHomeUI();
    refreshOverlay();
    updateStageRect();
    requestAnimationFrame(() => { if (screen === 'home') updateStageRect(); });
  }
  function onPlay() {
    if (resumeSession && !resumeSession.won) { Sound.play('click'); startLevel(resumeSession.levelId); }
    else { Sound.play('click'); startLevel(clamp(save.unlocked, 1, TOTAL), { fresh: true }); }
  }

  /* -------------------------------- Победа ------------------------------- */
  function populateWin(stars, timeSec, prev) {
    const isLast = level.id === TOTAL;
    ui.winRibbon.textContent = `Уровень ${level.id} из ${TOTAL} пройден`;
    ui.winTitle.textContent = isLast ? 'Все 36 коробок собраны!' : (stars === 3 ? 'Мур-р-р! Идеально!' : 'Мур-р-р! Все коты в коробке!');
    if (isLast) ui.winSub.textContent = 'Ты расселил всех котов — от первого котёнка в картонке до сокровищ сундука. Ты настоящий Повелитель коробок!';
    else if (stars === 3) ui.winSub.textContent = 'Ни одной подсказки — все коты на своих местах. Безупречно!';
    else if (stars === 2) ui.winSub.textContent = 'Отличная работа! Одна подсказка — и все коты уже довольно мурчат.';
    else ui.winSub.textContent = 'Победа! Коты довольны, а без подсказок в следующий раз получится ещё звёзднее.';
    ui.winStars.innerHTML = [1, 2, 3].map((k) => `<span class="win-star${k <= stars ? ' is-on' : ''}" style="--d:${(0.18 + (k - 1) * 0.17).toFixed(2)}s"><svg class="ico"><use href="#i-star"/></svg></span>`).join('');
    ui.winStars.setAttribute('aria-label', `${stars} из 3 звёзд`);
    ui.winTime.textContent = fmtTime(timeSec);
    ui.winMoves.textContent = String(moves);
    ui.winHints.textContent = String(hintsUsed);
    let note = '';
    const next = levelById(level.id + 1);
    if (isLast) {
      note = `36 коробок, 282 кота! Звёзд собрано: ${totalStars()} из ${TOTAL_STARS}.`;
    } else if (prev) {
      if (stars > prev.stars) note = `Новый рекорд: ${starWord(stars)}!`;
      else if (prev.bestTime && timeSec < prev.bestTime) note = 'Новое лучшее время!';
      else note = 'Уровень пройден ещё раз — попробуй собрать три звезды без подсказок.';
    } else if (next) {
      if (next.chapterIndex !== level.chapterIndex) note = `Новая коробка: «${chapterById(next.chapterId).name}»!`;
      else note = `Открыт уровень ${next.id}: «${next.title}».`;
    }
    ui.winNote.textContent = note;
    ui.winNote.classList.toggle('hidden', !note);
    if (isLast) { ui.winNext.dataset.action = 'home'; ui.winNextLabel.textContent = 'На главную'; }
    else { ui.winNext.dataset.action = 'next'; ui.winNextLabel.textContent = 'Следующий уровень'; }
    const use = ui.winNext.querySelector('use');
    if (use) use.setAttribute('href', isLast ? '#i-paw' : '#i-arrow-right');
  }

  function launchConfetti() {
    if (!ui.confetti) return;
    const host = ui.confetti;
    host.innerHTML = '';
    const colors = ['#f27a2e', '#f6c453', '#56a064', '#5aa9d6', '#e86f92', '#8d72c9', '#fff3da'];
    const n = window.innerWidth < 600 ? 56 : 96;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.setProperty('--x', (Math.random() * 100).toFixed(2) + 'vw');
      s.style.setProperty('--w', (6 + Math.random() * 6).toFixed(1) + 'px');
      s.style.setProperty('--h', (10 + Math.random() * 9).toFixed(1) + 'px');
      s.style.setProperty('--r', Math.random() < 0.3 ? '50%' : '2px');
      s.style.setProperty('--c', colors[i % colors.length]);
      s.style.setProperty('--dur', (2.5 + Math.random() * 1.9).toFixed(2) + 's');
      s.style.setProperty('--delay', (Math.random() * 0.55).toFixed(2) + 's');
      s.style.setProperty('--dx', ((Math.random() - 0.5) * 26).toFixed(1) + 'vw');
      s.style.setProperty('--rot', ((Math.random() - 0.5) * 900).toFixed(0) + 'deg');
      host.appendChild(s);
    }
    clearTimeout(confettiTimer);
    confettiTimer = setTimeout(() => { host.innerHTML = ''; }, 5400);
  }

  function triggerWin() {
    if (!level || sessionWon || !allPlaced()) return;
    sessionWon = true;
    cancelWinCheck();
    readTimer();
    const timeSec = Math.floor(timer.elapsedMs / 1000);
    timer.running = false;
    const stars = hintsUsed === 0 ? 3 : (hintsUsed === 1 ? 2 : 1);
    const id = level.id;
    const prev = save.results[id] ? { stars: save.results[id].stars, bestTime: save.results[id].bestTime, bestMoves: save.results[id].bestMoves } : null;
    save.results[id] = {
      stars: Math.max(stars, prev ? prev.stars : 0),
      bestTime: Math.min(timeSec, prev && prev.bestTime ? prev.bestTime : timeSec),
      bestMoves: Math.min(moves, prev && prev.bestMoves ? prev.bestMoves : moves)
    };
    if (id === save.unlocked && id < TOTAL) save.unlocked = id + 1;
    save.unlocked = clamp(save.unlocked, 1, TOTAL);
    persist();

    selected = -1; hint = null; invalidFlash = null; hoverActive = false;
    hideGhost(false);
    startVictoryHops();
    applySelectionLift();
    refreshTray();
    refreshOverlay();
    updateHUD();
    updateRotateUI();
    updateCoach();
    updateTimerDisplay();
    // Сначала коты радостно подпрыгивают на местах (видно заставку-«хопы»),
    // и только потом поверх выезжает окно победы.
    winRevealTimer = setTimeout(() => {
      winRevealTimer = 0;
      if (screen !== 'game' || !level || level.id !== id || !sessionWon || overlays.win) return;
      populateWin(stars, timeSec, prev);
      ui.overlayWin.classList.remove('hidden');
      overlays.win = true;
      syncTimer();
      refreshOverlay();
      Sound.play('win');
      launchConfetti();
    }, 640);
  }

  /* ----------------------------- Взаимодействие -------------------------- */
  function cancelInteractionSilently() {
    if (!drag && !press) return;
    drag = null; press = null;
    document.body.classList.remove('is-dragging');
    if (level && profiles.length && screen === 'game') {
      hideGhost(false); invalidFlash = null;
      syncModelsFromState(-1, false);
      refreshTray(); updateRotateUI(); refreshOverlay();
    }
    suppressClickUntil = nowMs() + 220;
  }
  function cancelDrag() {
    if (!drag) { press = null; return; }
    // Отмена перетаскивания (Esc): кот не телепортируется, а физически возвращается
    // в свою клетку или улетает обратно в лоток.
    const d = drag;
    const held = snapshotPose(d.catIndex);
    drag = null;
    document.body.classList.remove('is-dragging');
    invalidFlash = null; hoverActive = false; lastHover = null;
    hideGhost(false);
    const i = d.catIndex;
    if (d.origin === 'placed' && placements[i]) {
      selected = i;
      startDrop(i, placements[i], { from: held, baseLift: 0.06, rest: 0.3 });
      applySelectionLift();
      Sound.play('return');
    } else {
      selected = i;
      syncModelsFromState(-1, false);
      startTrayReturn(i, held);
      Sound.play('return');
    }
    suppressClickUntil = nowMs() + 220;
    refreshTray(); updateRotateUI(); updateCoach(); refreshOverlay();
  }
  function pickPlacedCat(clientX, clientY) {
    const meshes = [];
    for (let i = 0; i < models.length; i++) {
      if (placements[i] && models[i].visible && models[i].userData.bodyMesh) meshes.push(models[i].userData.bodyMesh, models[i].userData.faceMesh);
    }
    const hit = Scene3D.pickObject(clientX, clientY, meshes);
    if (!hit) return -1;
    const idx = modelIndexById.get(hit.id);
    return idx == null ? -1 : idx;
  }
  function onCardPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (screen !== 'game' || !level || overlayBlocksGame() || sessionWon || drag || press) return;
    const card = e.target.closest ? e.target.closest('.cat-card') : null;
    if (!card) return;
    const i = Number(card.dataset.cat);
    if (!(i >= 0 && i < profiles.length)) return;
    const origin = placements[i] ? 'placed' : 'tray';
    press = {
      kind: 'card', catIndex: i, pointerId: e.pointerId, x: e.clientX, y: e.clientY,
      origin, origPlacement: clone(placements[i]), offset: centerOffsetFor(i, rotations[i]), activated: false
    };
  }
  function onCardClick(e) {
    if (nowMs() < suppressClickUntil) return;
    if (screen !== 'game' || !level || overlayBlocksGame() || sessionWon) return;
    const card = e.target.closest ? e.target.closest('.cat-card') : null;
    if (!card) return;
    const i = Number(card.dataset.cat);
    if (!(i >= 0 && i < profiles.length)) return;
    if (selected === i) { rotateSelected(1); return; }
    selectCat(i);
    Sound.play('select');
  }
  function onStagePointerDown(e) {
    if (screen !== 'game' || !level || sessionWon || overlayBlocksGame() || drag || press) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const hit = pickPlacedCat(e.clientX, e.clientY);
    if (hit >= 0) {
      const wasSelected = selected === hit;
      const g = Scene3D.pointerToGrid(e.clientX, e.clientY, FLOOR_Y + 0.25);
      let offset = centerOffsetFor(hit, rotations[hit]);
      if (g && placements[hit]) offset = { r: Math.round(g.row) - placements[hit].row, c: Math.round(g.col) - placements[hit].col };
      press = {
        kind: 'canvas', catIndex: hit, wasSelected, pointerId: e.pointerId, x: e.clientX, y: e.clientY,
        origin: 'placed', origPlacement: clone(placements[hit]), offset, activated: false
      };
    } else {
      press = { kind: 'canvas', catIndex: -1, wasSelected: false, pointerId: e.pointerId, x: e.clientX, y: e.clientY, activated: false };
    }
  }
  function beginDrag(e) {
    if (!press) return;
    const i = press.catIndex;
    const origin = press.origin;
    const origPlacement = clone(press.origPlacement);
    const offset = press.offset;
    const pointerId = press.pointerId;
    press = null;
    selected = i; hoverActive = false; lastHover = null; invalidFlash = null;
    hideGhost(false);
    drag = { catIndex: i, origin, origPlacement, offset, pointerId, anchor: null, valid: false };
    const m = models[i];
    const prevAnim = anims.findIndex((a) => a.model === m);
    if (prevAnim >= 0) anims.splice(prevAnim, 1);
    if (m) m.scale.set(1, 1, 1);
    if (origin === 'placed' && placements[i]) {
      // Кот «отрывается» от клетки: стартуем из её центра, пружинка поднимает его к курсору.
      const pl = placements[i];
      const r = profiles[i].rotations[pl.rot];
      const wp = Scene3D.gridToWorldCenter(pl.col + (r.w - 1) / 2, pl.row + (r.h - 1) / 2);
      startHold(i, { x: wp.x, z: wp.z, y: 0.06, yaw: yawForRot(pl.rot), vy: 0.4 });
    } else {
      // Кот из лотка «выпрыгивает» в лапу.
      const g = Scene3D.pointerToGrid(e.clientX, e.clientY, FLOOR_Y + 0.25);
      startHold(i, {
        x: g ? g.x : 0, z: g ? g.z : 0, y: 0.12, yaw: yawForRot(rotations[i]),
        vy: 1.7, squash: -0.14
      });
    }
    applySelectionLift();
    if (m) m.visible = true;
    document.body.classList.add('is-dragging');
    refreshTray(); updateRotateUI(); updateCoach();
    Sound.play('select');
    updateDragTo(e.clientX, e.clientY);
  }
  function overPlayArea(x,y) {
    const r=ui.tray.getBoundingClientRect();
    return x>=0 && y>=0 && x<=innerWidth && y<=innerHeight && (r.left>innerWidth*.52 ? x<r.left : y<r.top);
  }
  function updateDragTo(cx, cy) {
    if (!drag || screen !== 'game' || !level) return;
    const i = drag.catIndex, rot = rotations[i];
    const g = Scene3D.pointerToGrid(cx, cy, FLOOR_Y + 0.05);
    // Настоящий кот в «лапе» тянется за курсором (пружинка в updatePhysics).
    const hp = phys[i];
    if (g && hp && hp.mode === 'hold') { hp.tx = g.x; hp.tz = g.z; }
    let anchor = null;
    if (g && overPlayArea(cx,cy)) {
      const cr = Math.round(g.row), cc = Math.round(g.col);
      if (cr >= -1 && cr <= level.rows && cc >= -1 && cc <= level.cols) anchor = { row: cr - drag.offset.r, col: cc - drag.offset.c };
    }
    if (!anchor) {
      drag.anchor = null; drag.valid = false;
      ghost.visible = false; ghost.anchor = null; ghost.cells = [];
      if (ghost.model) ghost.model.visible = false;
      refreshOverlay();
      return;
    }
    drag.anchor = anchor;
    drag.valid = canPlace(i, rot, anchor.row, anchor.col, i);
    showGhostAt(i, rot, anchor);
  }
  function finishDrag(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    document.body.classList.remove('is-dragging');
    const i = d.catIndex;
    suppressClickUntil = nowMs() + 260;
    if (d.anchor && d.valid) {
      const held = snapshotPose(i);
      commitPlacement(i, rotations[i], d.anchor.row, d.anchor.col, { sound: true, physFrom: held });
      return;
    }
    if (d.anchor && !d.valid) {
      Sound.play('invalid');
      showToast('Сюда не помещается: клетки заняты или край коробки', 'warn');
      const cells = (ghost.visible ? ghost.cells : []).filter(([r, c]) => r >= 0 && c >= 0 && r < level.rows && c < level.cols);
      invalidFlash = cells.length ? { cells, until: nowMs() + 560 } : null;
      selected = i;
      hideGhost(false);
      const held = snapshotPose(i);
      if (d.origin === 'placed' && placements[i]) {
        // Занято/край: кот физически «отскакивает» обратно в свою клетку.
        startDrop(i, placements[i], { from: held, baseLift: 0.06, rest: 0.3 });
      } else {
        // Из лотка в неверное место: подпрыгивает и исчезает.
        startToss(i, held);
      }
      applySelectionLift();
      refreshTray(); updateRotateUI(); updateCoach(); refreshOverlay();
      return;
    }
    invalidFlash = null;
    hideGhost(false);
    const held = snapshotPose(i);
    if (d.origin === 'placed') {
      cancelWinCheck();
      pushUndo();
      placements[i] = null;
      moves++;
      selected = i;
      Sound.play('return');
      syncModelsFromState(-1, false);
      startTrayReturn(i, held);
      refreshTray(); updateHUD(); updateRotateUI(); updateCoach(); refreshOverlay();
    } else {
      selected = i;
      syncModelsFromState(-1, false);
      startTrayReturn(i, held);
      Sound.play('return');
      refreshTray(); updateRotateUI(); updateCoach(); refreshOverlay();
    }
  }
  function onWindowPointerMove(e) {
    if (press && e.pointerId === press.pointerId && !drag) {
      const dx = e.clientX - press.x, dy = e.clientY - press.y;
      const dist = Math.hypot(dx, dy);
      if (press.catIndex >= 0 && dist > 7) {
        if (e.cancelable) e.preventDefault();
        beginDrag(e);
        if (drag) updateDragTo(e.clientX, e.clientY);
        return;
      }
      if (press.kind === 'canvas' && press.catIndex < 0 && dist > 12) press = null;
    }
    if (drag) {
      if (e.pointerId === drag.pointerId) {
        if (e.cancelable) e.preventDefault();
        updateDragTo(e.clientX, e.clientY);
      }
      return;
    }
    if (press) return;
    if (screen === 'game' && level && !overlayBlocksGame() && !sessionWon) {
      if (e.target === ui.stage) {
        hoverActive = true; lastHover = { x: e.clientX, y: e.clientY };
        updateHoverGhost(e.clientX, e.clientY);
      } else if (hoverActive || ghost.visible) {
        hoverActive = false; lastHover = null;
        if (ghost.visible) hideGhost(true);
      }
    }
  }
  function onWindowPointerUp(e) {
    if (drag) {
      if (e.pointerId === drag.pointerId) finishDrag(e);
      return;
    }
    if (press && e.pointerId === press.pointerId) {
      const p = press;
      press = null;
      if (p.kind === 'canvas' && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= 12) handleCanvasClick(p, e);
    }
  }
  function onWindowPointerCancel(e) {
    if (drag || press) cancelInteractionSilently();
  }
  function handleCanvasClick(p, e) {
    if (screen !== 'game' || !level || overlayBlocksGame() || sessionWon) return;
    if (p.catIndex >= 0) {
      const i = p.catIndex;
      hoverActive = false; lastHover = null;
      if (p.wasSelected) rotateSelected(1);
      else { selectCat(i); Sound.play('select'); }
      return;
    }
    const g = Scene3D.pointerToGrid(e.clientX, e.clientY, FLOOR_Y + 0.05);
    // Небольшой запас у стенок: клик по краю клетки не должен считаться «мимо коробки».
    const inside = !!g && g.col > -0.5 && g.col < level.cols - 0.5 && g.row > -0.5 && g.row < level.rows - 0.5;
    if (selected < 0) return;
    if (placements[selected]) { deselect(); Sound.play('click'); }
    else if (inside) tryClickPlacement(selected, g, e.clientX, e.clientY);
    else { deselect(); Sound.play('click'); }
  }
  function findClickPlacement(i, rot, g) {
    // Если открыта подсказка и клик пришёлся по жёлтой клетке её фигуры —
    // ставим кота ровно туда, куда подсказывает решение.
    if (hint && hint.catIndex === i && hint.rot === rot && canPlace(i, rot, hint.row, hint.col, i)) {
      const hr = profiles[i].rotations[rot];
      for (const [dr, dc] of hr.cells) {
        if (Math.round(g.row) === hint.row + dr && Math.round(g.col) === hint.col + dc) {
          return { row: hint.row, col: hint.col };
        }
      }
    }
    // «Центральный» якорь: точка клика совпадает с той клеткой фигуры, что ближе всего к её центру.
    const off = centerOffsetFor(i, rot);
    const rawF = { row: g.row - off.r, col: g.col - off.c };
    const raw = { row: Math.round(rawF.row), col: Math.round(rawF.col) };
    if (canPlace(i, rot, raw.row, raw.col, i)) return raw;
    // Иначе ищем ближайший к идеалу валидный якорь, чья фигура накрывает кликнутую клетку.
    const r = profiles[i].rotations[rot];
    let best = null, bestA = Infinity, bestB = Infinity;
    for (const [dr, dc] of r.cells) {
      const fr = g.row - dr, fc = g.col - dc;
      const rCands = Math.abs(fr - Math.round(fr)) < 1e-6 ? [Math.round(fr)] : [Math.floor(fr), Math.ceil(fr)];
      const cCands = Math.abs(fc - Math.round(fc)) < 1e-6 ? [Math.round(fc)] : [Math.floor(fc), Math.ceil(fc)];
      for (const r0 of rCands) for (const c0 of cCands) {
        const a = Math.abs(r0 - rawF.row) + Math.abs(c0 - rawF.col);
        const b = Math.abs(r0 - fr) + Math.abs(c0 - fc);
        if (a > bestA + 1e-9 || (Math.abs(a - bestA) < 1e-9 && b >= bestB - 1e-9)) continue;
        if (!canPlace(i, rot, r0, c0, i)) continue;
        bestA = a; bestB = b; best = { row: r0, col: c0 };
      }
    }
    return best;
  }
  function tryClickPlacement(i, g, x, y) {
    const rot = rotations[i];
    const pos = findClickPlacement(i, rot, g);
    if (pos) { commitPlacement(i, rot, pos.row, pos.col, { sound: true }); return true; }
    Sound.play('invalid');
    showToast('Сюда кот не помещается. Поверни его (R) или выбери другое место.', 'warn');
    const off = centerOffsetFor(i, rot);
    const raw = { row: Math.round(g.row - off.r), col: Math.round(g.col - off.c) };
    const cells = profiles[i].rotations[rot].cells.map(([dr, dc]) => [raw.row + dr, raw.col + dc])
      .filter(([r, c]) => r >= 0 && c >= 0 && r < level.rows && c < level.cols);
    invalidFlash = cells.length ? { cells, until: nowMs() + 560 } : null;
    hoverActive = false; lastHover = null;
    hideGhost(false);
    refreshOverlay();
    return false;
  }
  function updateHoverGhost(cx, cy) {
    if (screen !== 'game' || !level || sessionWon || overlayBlocksGame() || drag) return;
    if (selected < 0 || placements[selected]) { if (ghost.visible) hideGhost(true); return; }
    if (!overPlayArea(cx,cy)) { if (ghost.visible) hideGhost(true); return; }
    const g = Scene3D.pointerToGrid(cx, cy, FLOOR_Y + 0.05);
    if (!g) { if (ghost.visible) hideGhost(true); return; }
    const cr = Math.round(g.row), cc = Math.round(g.col);
    if (cr < -1 || cr > level.rows || cc < -1 || cc > level.cols) { if (ghost.visible) hideGhost(true); return; }
    const rot = rotations[selected];
    const off = centerOffsetFor(selected, rot);
    const raw = { row: Math.round(g.row - off.r), col: Math.round(g.col - off.c) };
    const anchor = canPlace(selected, rot, raw.row, raw.col, selected) ? raw : (findClickPlacement(selected, rot, g) || raw);
    showGhostAt(selected, rot, anchor);
  }

  function rotateSelected(dir) {
    if (screen !== 'game' || !level || sessionWon || overlayBlocksGame() || drag || press || selected < 0) return;
    const i = selected;
    const d = dir === -1 ? -1 : 1;
    const newRot = ((rotations[i] + d) % 4 + 4) % 4;
    if (placements[i]) {
      const old = placements[i];
      const oldR = profiles[i].rotations[old.rot], newR = profiles[i].rotations[newRot];
      const cR = old.row + (oldR.h - 1) / 2, cC = old.col + (oldR.w - 1) / 2;
      const idealRow = Math.round(cR - (newR.h - 1) / 2), idealCol = Math.round(cC - (newR.w - 1) / 2);
      let best = null, bestScore = Infinity;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const r0 = idealRow + dr, c0 = idealCol + dc;
        if (!canPlace(i, newRot, r0, c0, i)) continue;
        const nr = r0 + (newR.h - 1) / 2, nc = c0 + (newR.w - 1) / 2;
        const score = Math.abs(nr - cR) + Math.abs(nc - cC) + Math.hypot(dr, dc) * 0.02;
        if (score < bestScore) { bestScore = score; best = { row: r0, col: c0 }; }
      }
      if (!best) {
        Sound.play('invalid');
        showToast('Здесь негде повернуть. Верни кота в лоток (Esc) и поверни там.', 'warn');
        invalidFlash = { cells: placementCells(i, old), until: nowMs() + 560 };
        refreshOverlay();
        return;
      }
      pushUndo();
      placements[i] = { rot: newRot, row: best.row, col: best.col };
      rotations[i] = newRot;
      moves++;
      invalidFlash = null;
      if (hint && hint.catIndex === i && placementEquals(placements[i], hint)) hint = null;
      Sound.play('rotate');
      syncModelsFromState(i, true);
      refreshTray(); updateHUD(); updateCoach(); refreshOverlay();
      scheduleWinCheck();
      return;
    }
    rotations[i] = newRot;
    invalidFlash = null;
    Sound.play('rotate');
    refreshTray(); updateRotateUI(); updateCoach();
    if (hoverActive && lastHover && ghost.visible) updateHoverGhost(lastHover.x, lastHover.y);
    else { hideGhost(false); refreshOverlay(); }
  }

  function undoMove() {
    if (screen !== 'game' || !level || sessionWon || overlayBlocksGame() || drag || press || !undoStack.length) return;
    cancelWinCheck();
    invalidFlash = null; hideGhost(false);
    const s = undoStack.pop();
    placements = clone(s.placements);
    rotations = s.rotations.slice();
    moves = s.moves;
    selected = s.selected >= 0 && s.selected < profiles.length ? s.selected : -1;
    hint = s.hint ? clone(s.hint) : null;
    if (hint && (hint.catIndex < 0 || hint.catIndex >= profiles.length)) hint = null;
    hoverActive = false; lastHover = null;
    Sound.play('undo');
    syncModelsFromState(-1, false);
    refreshTray(); updateHUD(); updateRotateUI(); updateCoach(); refreshOverlay();
  }
  function returnSelectedToTray() {
    if (screen !== 'game' || selected < 0 || placements[selected] == null || sessionWon) return;
    const i = selected;
    cancelWinCheck();
    pushUndo();
    placements[i] = null;
    moves++;
    invalidFlash = null; hoverActive = false; lastHover = null;
    hideGhost(false);
    Sound.play('return');
    const held = snapshotPose(i);
    syncModelsFromState(-1, false);
    startTrayReturn(i, held);
    refreshTray(); updateHUD(); updateRotateUI(); updateCoach(); refreshOverlay();
  }

  function useHint() {
    if (screen !== 'game' || !level || sessionWon || overlayBlocksGame() || drag || press) return;
    if (allPlaced()) return;
    const correct = (i) => !!placements[i] && placementEquals(placements[i], level.solution[i]);
    let target = -1;
    if (selected >= 0 && !correct(selected)) target = selected;
    if (target < 0) { for (let i = 0; i < profiles.length; i++) { if (!correct(i)) { target = i; break; } } }
    if (target < 0) return;
    const sol = level.solution[target];
    const same = !!hint && hint.catIndex === target && hint.rot === sol.rot && hint.row === sol.row && hint.col === sol.col;
    if (!same) {
      hintsUsed++;
      hint = { catIndex: target, rot: sol.rot, row: sol.row, col: sol.col };
      invalidFlash = null;
      Sound.play('hint');
      showToast(`Подсказка: «${profiles[target].name}» — в жёлтые клетки`, 'info');
    } else {
      Sound.play('click');
      showToast('Подсказка уже на столе — жёлтые клетки ждут кота', 'info');
    }
    if (selected !== target) {
      selected = target; hoverActive = false; lastHover = null;
      hideGhost(false);
      applySelectionLift();
    }
    refreshTray(); updateHUD(); updateRotateUI(); updateCoach(); refreshOverlay();
  }

  function onWheel(e) {
    if(ui.trayCards.contains(e.target) && ui.trayCards.scrollHeight>ui.trayCards.clientHeight+2) return;
    if (screen !== 'game' || !level || sessionWon || overlayBlocksGame() || drag) return;
    e.preventDefault();
    if (selected < 0) return;
    const now = nowMs();
    if (now - lastWheelAt < 100) return;
    lastWheelAt = now;
    rotateSelected(e.deltaY >= 0 ? 1 : -1);
  }
  function onContextMenu(e) {
    if (screen !== 'game' || !level) return;
    e.preventDefault();
    if (sessionWon || overlayBlocksGame() || drag || press) return;
    if (selected >= 0) rotateSelected(1);
  }

  function onKeyDown(e) {
    if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!e.repeat) toggleSound(); return; }
    if (e.key === 'Escape') {
      if (overlays.help) { e.preventDefault(); closeHelp(); return; }
      if (overlays.levels) { e.preventDefault(); closeLevels(); return; }
      if (overlays.win) return;
      if (screen === 'game') {
        if (drag || press) { e.preventDefault(); cancelDrag(); return; }
        if (selected >= 0) { e.preventDefault(); if (placements[selected]) returnSelectedToTray(); else deselect(); }
      }
      return;
    }
    if (overlays.help || overlays.levels || overlays.win) return;
    if (screen !== 'game' || !level) return;
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey && !e.altKey) { e.preventDefault(); undoMove(); }
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyR') { if (!drag) { e.preventDefault(); rotateSelected(1); } }
    else if (e.code === 'KeyZ') { e.preventDefault(); undoMove(); }
    else if (e.code === 'KeyH') { e.preventDefault(); useHint(); }
  }

  /* ------------------------------- UI-ссылки ------------------------------ */
  function initUI() {
    ui.stage = $('stage');
    ui.home = $('home');
    ui.homeCopy = $('homeCopy');
    ui.btnPlay = $('btnPlay');
    ui.btnPlayLabel = $('btnPlayLabel');
    ui.btnLevelsHome = $('btnLevelsHome');
    ui.homeProgressLabel = $('homeProgressLabel');
    ui.homeStars = $('homeStars');
    ui.homeProgressFill = $('homeProgressFill');
    ui.gameHud = $('gameHud');
    ui.topbar = $('topbar');
    ui.btnBack = $('btnBack');
    ui.btnOpenLevels = $('btnOpenLevels');
    ui.chipBoxIcon = $('chipBoxIcon');
    ui.chipChapter = $('chipChapter');
    ui.chipLevel = $('chipLevel');
    ui.progressText = $('progressText');
    ui.progressFill = $('progressFill');
    ui.statTime = $('statTime');
    ui.statMoves = $('statMoves');
    ui.btnUndo = $('btnUndo');
    ui.btnHint = $('btnHint');
    ui.hintBadge = $('hintBadge');
    ui.btnHelp = $('btnHelp');
    ui.coach = $('coach');
    ui.rotateFab = $('rotateFab');
    ui.tray = $('tray');
    ui.trayTitle = $('trayTitle');
    ui.traySub = $('traySub');
    ui.trayCounter = $('trayCounter');
    ui.trayCards = $('trayCards');
    ui.trayPrev = $('trayPrev');
    ui.trayNext = $('trayNext');
    ui.trayEmpty = $('trayEmpty');
    ui.btnRotate = $('btnRotate');
    ui.overlayLevels = $('overlayLevels');
    ui.levelsClose = $('levelsClose');
    ui.levelsBack = $('levelsBack');
    ui.chapterTabs = $('chapterTabs');
    ui.chapterName = $('chapterName');
    ui.chapterDesc = $('chapterDesc');
    ui.chapterProgress = $('chapterProgress');
    ui.levelsGrid = $('levelsGrid');
    ui.levelsStars = $('levelsStars');
    ui.overlayHelp = $('overlayHelp');
    ui.helpClose = $('helpClose');
    ui.helpOk = $('helpOk');
    ui.overlayWin = $('overlayWin');
    ui.winRibbon = $('winRibbon');
    ui.winTitle = $('winTitle');
    ui.winSub = $('winSub');
    ui.winStars = $('winStars');
    ui.winTime = $('winTime');
    ui.winMoves = $('winMoves');
    ui.winHints = $('winHints');
    ui.winNote = $('winNote');
    ui.winNext = $('winNext');
    ui.winNextLabel = document.querySelector('#winNext span');
    ui.winReplay = $('winReplay');
    ui.winLevels = $('winLevels');
    ui.toast = $('toast');
    ui.confetti = $('confetti');
    ui.loading = $('loading');
    ui.soundBtns = Array.from(document.querySelectorAll('.js-sound'));
  }

  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); }

  /* ------------------------------ События -------------------------------- */
  function bindEvents() {
    on(ui.stage, 'pointerdown', onStagePointerDown);
    on(ui.trayCards, 'pointerdown', onCardPointerDown);
    on(ui.trayCards, 'click', onCardClick);
    on(ui.trayCards, 'scroll', updateTrayArrows, { passive: true });
    on(window, 'pointermove', onWindowPointerMove, { passive: false });
    on(window, 'pointerup', onWindowPointerUp);
    on(window, 'pointercancel', onWindowPointerCancel);
    on(window, 'blur', () => { if (drag || press) cancelInteractionSilently(); syncTimer(); });
    on(window, 'wheel', onWheel, { passive: false });
    on(window, 'contextmenu', onContextMenu);
    on(window, 'keydown', onKeyDown);
    on(window, 'resize', scheduleResize);
    on(window, 'orientationchange', scheduleResize);
    on(document, 'visibilitychange', syncTimer);

    on(ui.btnPlay, 'click', onPlay);
    on(ui.btnLevelsHome, 'click', () => openLevels());
    on(ui.btnBack, 'click', () => { Sound.play('click'); goHome(); });
    on(ui.btnOpenLevels, 'click', () => openLevels());
    on(ui.btnUndo, 'click', () => undoMove());
    on(ui.btnHint, 'click', () => useHint());
    on(ui.btnHelp, 'click', () => openHelp());
    on($('homeHelp'), 'click', openHelp);
    on(ui.btnRotate, 'click', () => rotateSelected(1));
    on(ui.rotateFab, 'click', () => rotateSelected(1));
    on(ui.trayPrev, 'click', () => { Sound.play('click'); scrollTray(-1); });
    on(ui.trayNext, 'click', () => { Sound.play('click'); scrollTray(1); });

    on(ui.levelsClose, 'click', closeLevels);
    on(ui.levelsBack, 'click', closeLevels);
    on(ui.overlayLevels, 'click', (e) => { if (e.target === ui.overlayLevels) closeLevels(); });
    on(ui.chapterTabs, 'click', (e) => {
      const tab = e.target.closest ? e.target.closest('.chapter-tab') : null;
      if (!tab) return;
      const idx = clamp(Number(tab.dataset.chapter) | 0, 0, CHAPTERS.length - 1);
      if (idx === uiChapter) return;
      uiChapter = idx;
      Sound.play('click');
      renderChapterTabs();
      renderChapterPanel();
      updateLevelsFoot();
    });
    on(ui.levelsGrid, 'click', (e) => {
      const card = e.target.closest ? e.target.closest('.level-card') : null;
      if (!card) return;
      const id = Number(card.dataset.level);
      const lv = levelById(id);
      if (!lv) return;
      if (id > save.unlocked) {
        Sound.play('invalid');
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
        showToast(`Уровень ${id} закрыт. Сначала пройди предыдущий!`, 'warn');
        return;
      }
      Sound.play('click');
      startLevel(id);
    });

    on(ui.helpClose, 'click', closeHelp);
    on(ui.helpOk, 'click', closeHelp);
    on(ui.overlayHelp, 'click', (e) => { if (e.target === ui.overlayHelp) closeHelp(); });

    on(ui.winNext, 'click', () => {
      if (!level) return;
      if (ui.winNext.dataset.action === 'home') { Sound.play('click'); goHome(); return; }
      const nextId = Math.min(TOTAL, level.id + 1);
      Sound.play('click');
      startLevel(nextId > level.id ? nextId : level.id, { fresh: true });
    });
    on(ui.winReplay, 'click', () => { if (level) { Sound.play('click'); startLevel(level.id, { fresh: true }); } });
    on(ui.winLevels, 'click', openLevelsFromWin);

    ui.soundBtns.forEach((btn) => on(btn, 'click', toggleSound));

    on(window, 'keydown', (e) => {
      if (overlays.win && !overlays.levels && !overlays.help && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
        e.preventDefault();
        ui.winNext.click();
      }
    });
    on(ui.trayCards, 'dragstart', (e) => e.preventDefault());
  }

  /* -------------------------------- Кадр --------------------------------- */
  function onFrame(dt, tSec) { frame(dt, tSec); }

  /* ------------------------------- Загрузка ------------------------------- */
  let started = false;
  async function boot() {
    initUI();
    loadSave();
    Sound.init(save.sound);
    updateSoundUI();
    bindEvents();
    document.body.dataset.screen = 'home';
    document.body.dataset.chapter = 'cardboard';
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2600))]);
      }
    } catch (e) { /* шрифты не критичны */ }
    try {
      Scene3D.init(ui.stage);
      initHighlights();
      Scene3D.start(onFrame);
    } catch (err) {
      if (ui.loading) ui.loading.querySelector('.loading__sub').textContent = 'Не удалось запустить 3D. Попробуй открыть игру в другом браузере (Chrome, Edge, Firefox).';
      console.error(err);
      return;
    }
    buildHomeShowcase();
    updateHomeUI();
    updateStageRect();
    requestAnimationFrame(() => { Scene3D.resize(); updateStageRect(); });
    const done = () => {
      if (!ui.loading) return;
      ui.loading.classList.add('loading--done');
      setTimeout(() => ui.loading.classList.add('hidden'), 620);
    };
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 90)));
    started = true;
  }

  /* ---------------------------- Отладочный API ---------------------------- */
  window.KOTO = {
    get state() {
      return {
        started, screen, levelId: currentLevelId, selected, moves, hintsUsed, sessionWon,
        placements: clone(placements), rotations: rotations.slice(), hint: clone(hint),
        overlays: clone(overlays), save: clone(save), resume: clone(resumeSession),
        elapsedMs: timer.elapsedMs, timerRunning: timer.running, dragging: !!drag,
        physics: phys.filter(Boolean).map((p) => ({ i: p.idx, mode: p.mode, y: +p.y.toFixed(3), vx: +p.vx.toFixed(2), vy: +p.vy.toFixed(2), vz: +p.vz.toFixed(2), dx: +(p.tx - p.x).toFixed(3), dz: +(p.tz - p.z).toFixed(3), dyaw: +(angDiff(p.tyaw, p.yaw)).toFixed(3), yawV: +p.yawV.toFixed(2), sq: +p.squash.toFixed(3), sqV: +p.squashV.toFixed(2) })),
        levelsCount: TOTAL, chaptersCount: CHAPTERS.length
      };
    },
    startLevel(id, opts) { Sound.play('click'); startLevel(id, opts); },
    goHome, openLevels, closeLevels, openHelp, closeHelp, undoMove, useHint, rotateSelected, deselect, toggleSound,
    getItem(i) { return level ? { level: clone(level), profile: profiles[i] ? profiles[i].name : null } : null; },
    cellScreen(row, col, y) { return Scene3D.projectCell(row, col, y == null ? FLOOR_Y + 0.25 : y); },
    cardEl(i) { return ui.trayCards ? ui.trayCards.querySelector('.cat-card[data-cat="' + i + '"]') : null; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

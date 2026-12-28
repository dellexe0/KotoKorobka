#!/usr/bin/env node
/*
 * Генератор уровней для «КотоКоробки».
 * Запуск:  node tools/generate-levels.js
 * Результат: js/levels.js
 *
 * Каждый уровень — это точное разбиение прямоугольной коробки на уникальные
 * полиомино-«котов». Мы сначала придумываем формы котов, а затем точным
 * перебором (exact cover) находим их укладку. Поэтому у каждого уровня
 * гарантированно есть решение, а все коты в уровне разные по форме.
 */
'use strict';

const fs = require('fs');
const path = require('path');

/* ----------------------------- ГПСЧ ------------------------------------ */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------- Полиомино -------------------------------- */

function normalize(cells) {
  let minR = Infinity, minC = Infinity;
  for (const [r, c] of cells) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }
  return cells
    .map(([r, c]) => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function bbox(cells) {
  let h = 0, w = 0;
  for (const [r, c] of cells) {
    h = Math.max(h, r + 1);
    w = Math.max(w, c + 1);
  }
  return { h, w };
}

function cellsKey(cells) {
  return cells.map(([r, c]) => `${r},${c}`).join(';');
}

function rotateCW(cells) {
  // (r, c) -> (c, maxR - r) — поворот на 90° по часовой стрелке
  const { h } = bbox(cells);
  return normalize(cells.map(([r, c]) => [c, h - 1 - r]));
}

function allRotations(cells) {
  const out = [];
  let cur = normalize(cells);
  for (let i = 0; i < 4; i++) {
    out.push(cur);
    cur = rotateCW(cur);
  }
  return out;
}

/** Уникальные формы с точностью до поворота (без отражения). */
function canonical(cells) {
  const keys = allRotations(cells).map(cellsKey);
  keys.sort();
  return keys[0];
}

/**
 * Проверяем, что у фигуры нет дырок и «точек касания» (vertex pinch),
 * чтобы её контур был одной простой петлёй. Это нужно для красивого
 * 3D-контура кота.
 */
function isRenderable(cells) {
  const set = new Set(cells.map(([r, c]) => `${r},${c}`));
  const has = (r, c) => set.has(`${r},${c}`);

  // 1. Нет «пережатий» в вершинах решётки.
  for (const [r, c] of cells) {
    for (const [dr, dc] of [[0, 0], [0, -1], [-1, 0], [-1, -1]]) {
      const y = r + dr, x = c + dc;
      const a = has(y, x);       // верх-лево
      const b = has(y, x + 1);   // верх-право
      const d = has(y + 1, x);   // низ-лево
      const e = has(y + 1, x + 1);// низ-право
      const cnt = (a ? 1 : 0) + (b ? 1 : 0) + (d ? 1 : 0) + (e ? 1 : 0);
      if (cnt === 2 && ((a && e) || (b && d))) return false;
    }
  }

  // 2. Ровно одна граница (нет дырок).
  const edges = new Map(); // "x,y" -> ["x2,y2", ...]
  const add = (x1, y1, x2, y2) => {
    const k = `${x1},${y1}`;
    if (!edges.has(k)) edges.set(k, []);
    edges.get(k).push([x2, y2]);
  };
  for (const [r, c] of cells) {
    if (!has(r - 1, c)) add(c, r, c + 1, r);         // верх
    if (!has(r, c + 1)) add(c + 1, r, c + 1, r + 1); // право
    if (!has(r + 1, c)) add(c + 1, r + 1, c, r + 1); // низ
    if (!has(r, c - 1)) add(c, r + 1, c, r);         // лево
  }
  // При отсутствии пережатий у каждой вершины ровно одна исходящая дуга.
  for (const [, outs] of edges) if (outs.length !== 1) return false;

  let loops = 0;
  const visited = new Set();
  for (const startKey of edges.keys()) {
    if (visited.has(startKey)) continue;
    loops++;
    let cur = startKey;
    let guard = 0;
    while (cur && !visited.has(cur)) {
      visited.add(cur);
      const outs = edges.get(cur);
      if (!outs) break;
      const [nx, ny] = outs[0];
      cur = `${nx},${ny}`;
      if (++guard > 1000) return false;
    }
  }
  return loops === 1;
}

function randomShape(n, rng, maxDim) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const cells = [[0, 0]];
    const set = new Set(['0,0']);
    while (cells.length < n) {
      const frontier = [];
      const fset = new Set();
      for (const [r, c] of cells) {
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nr = r + dr, nc = c + dc;
          const k = `${nr},${nc}`;
          if (set.has(k) || fset.has(k)) continue;
          fset.add(k);
          frontier.push([nr, nc]);
        }
      }
      if (!frontier.length) break;
      const pick = frontier[Math.floor(rng() * frontier.length)];
      set.add(`${pick[0]},${pick[1]}`);
      cells.push(pick);
    }
    if (cells.length !== n) continue;
    const norm = normalize(cells);
    const { h, w } = bbox(norm);
    if (Math.max(h, w) > maxDim) continue;
    // Совсем скучные палки и квадраты тоже иногда допустимы, но не постоянно.
    if (!isRenderable(norm)) continue;
    return norm;
  }
  throw new Error(`Не удалось сгенерировать фигуру размера ${n}`);
}

/* --------------------------- Точное покрытие --------------------------- */

function solveTiling(shapes, W, H, nodeLimit = 180000) {
  const n = shapes.length;
  const area = W * H;
  const full = (1n << BigInt(area)) - 1n;
  const byCell = Array.from({ length: area }, () => []);
  const piecePlacements = Array.from({ length: n }, () => []);
  let totalPlacements = 0;

  for (let p = 0; p < n; p++) {
    const seen = new Set();
    for (let rot = 0; rot < 4; rot++) {
      let cur = shapes[p];
      for (let k = 0; k < rot; k++) cur = rotateCW(cur);
      const key = cellsKey(cur);
      if (seen.has(key)) continue;
      seen.add(key);
      const { h, w } = bbox(cur);
      if (h > H || w > W) continue;
      for (let r = 0; r <= H - h; r++) {
        for (let c = 0; c <= W - w; c++) {
          let mask = 0n;
          const bits = [];
          for (const [dr, dc] of cur) {
            const bit = (r + dr) * W + (c + dc);
            mask |= 1n << BigInt(bit);
            bits.push(bit);
          }
          const pl = { p, rot, row: r, col: c, mask, bits };
          piecePlacements[p].push(pl);
          for (const bit of bits) byCell[bit].push(pl);
          totalPlacements++;
        }
      }
    }
  }

  const solution = new Array(n).fill(null);
  let nodes = 0;
  let aborted = false;
  const failed = new Set();

  function dfs(occupied, usedMask) {
    if (occupied === full) return true;
    if (++nodes > nodeLimit) { aborted = true; return false; }

    const stateKey = `${occupied.toString(36)}|${usedMask.toString(36)}`;
    if (failed.has(stateKey)) return false;

    // Ищем самую ограниченную пустую клетку (MRV).
    let bestList = null;
    let bestFree = Infinity;
    const empties = full ^ occupied;
    let bitsLeft = empties;
    while (bitsLeft) {
      // индекс младшего установленного бита
      let idx = 0;
      let tmp = bitsLeft;
      while ((tmp & 1n) === 0n) { tmp >>= 1n; idx++; }
      bitsLeft &= bitsLeft - 1n;
      let free = 0;
      const list = byCell[idx];
      for (let i = 0; i < list.length; i++) {
        const pl = list[i];
        if ((usedMask & (1 << pl.p)) !== 0) continue;
        if ((pl.mask & occupied) !== 0n) continue;
        free++;
      }
      if (free === 0) { failed.add(stateKey); return false; }
      if (free < bestFree) {
        bestFree = free;
        bestList = byCell[idx];
        if (free === 1) break;
      }
    }

    // Сначала пробуем ходы, которые оставляют максимум свободных клеток
    // «сложным» кускам — эвристика: большие фигуры вперёд.
    const candidates = [];
    for (const pl of bestList) {
      if ((usedMask & (1 << pl.p)) !== 0) continue;
      if ((pl.mask & occupied) !== 0n) continue;
      candidates.push(pl);
    }
    candidates.sort((a, b) => shapes[b.p].length - shapes[a.p].length);

    for (const pl of candidates) {
      solution[pl.p] = pl;
      if (dfs(occupied | pl.mask, usedMask | (1 << pl.p))) return true;
      solution[pl.p] = null;
      if (aborted) return false;
    }
    failed.add(stateKey);
    return false;
  }

  const ok = dfs(0n, 0);
  return { ok, solution, nodes, aborted, totalPlacements };
}

/* ------------------------------ Уровни --------------------------------- */

const CHAPTERS = [
  {
    id: 'cardboard',
    name: 'Картонная коробка',
    short: 'Картонка',
    tagline: 'Тёплое начало',
    description: 'Уютная картонка на кухонном столе. Здесь живут самые первые котята.',
  },
  {
    id: 'wicker',
    name: 'Плетёная корзинка',
    short: 'Корзинка',
    tagline: 'Солнце и сено',
    description: 'Корзинка пахнет летом, а коты стали чуть крупнее и хитрее.',
  },
  {
    id: 'wood',
    name: 'Деревянный ящик',
    short: 'Ящик',
    tagline: 'Мастерская кота',
    description: 'Крепкий ящик из мастерской. Чтобы всё уместить, придётся подумать.',
  },
  {
    id: 'gift',
    name: 'Подарочная коробка',
    short: 'Подарок',
    tagline: 'Праздник с бантиком',
    description: 'Праздничная коробка с лентами. Коты уже предвкушают сюрприз.',
  },
  {
    id: 'suitcase',
    name: 'Кожаный чемодан',
    short: 'Чемодан',
    tagline: 'Далеко и пушисто',
    description: 'Старый чемодан в поездку. Места мало, зато котов много!',
  },
  {
    id: 'treasure',
    name: 'Сундук сокровищ',
    short: 'Сундук',
    tagline: 'Золотая лапа',
    description: 'Самый загадочный сундук. Настоящее сокровище — коты внутри.',
  },
];

/*
 * cols × rows, sizes — размеры котов в клетках. Сумма размеров обязана
 * совпадать с площадью коробки. Числа подобраны так, чтобы сложность
 * росла плавно: от 4 котов в коробке 4×4 до 10 котов в коробке 8×8.
 */
const LEVEL_PLAN = [
  // Глава 1 — Картонная коробка
  { cols: 4, rows: 4, sizes: [5, 4, 4, 3], titles: ['Первые лапки', 'Утро на кухне', 'Клубок шерсти', 'Тёплый плед', 'Коробка с сюрпризом', 'Полный дом котят'] },
  { cols: 4, rows: 5, sizes: [5, 4, 4, 4, 3] },
  { cols: 5, rows: 5, sizes: [6, 5, 5, 5, 4] },
  { cols: 5, rows: 5, sizes: [6, 5, 5, 4, 3, 2] },
  { cols: 5, rows: 6, sizes: [6, 6, 5, 5, 4, 4] },
  { cols: 5, rows: 6, sizes: [7, 6, 5, 5, 4, 3] },
  // Глава 2 — Плетёная корзинка
  { cols: 5, rows: 5, sizes: [7, 6, 5, 4, 3], titles: ['Пикник у окна', 'Сено и солнце', 'Летний полдень', 'Ягодный сбор', 'Сладкая дрёма', 'Корзина доверху'] },
  { cols: 5, rows: 6, sizes: [7, 6, 5, 5, 4, 3] },
  { cols: 6, rows: 6, sizes: [7, 6, 5, 5, 5, 4, 4] },
  { cols: 6, rows: 6, sizes: [8, 7, 6, 5, 4, 3, 3] },
  { cols: 6, rows: 6, sizes: [8, 6, 6, 5, 5, 4, 2] },
  { cols: 6, rows: 7, sizes: [7, 6, 6, 5, 5, 5, 4, 4] },
  // Глава 3 — Деревянный ящик
  { cols: 6, rows: 6, sizes: [8, 7, 6, 5, 5, 3, 2], titles: ['Мастерская кота', 'Опилки и гвозди', 'Чертёж с усами', 'Стройка века', 'Ящик-крепыш', 'Всё по полочкам'] },
  { cols: 6, rows: 7, sizes: [8, 7, 6, 6, 5, 5, 3, 2] },
  { cols: 6, rows: 7, sizes: [8, 8, 7, 6, 5, 4, 4] },
  { cols: 7, rows: 7, sizes: [8, 8, 7, 6, 6, 5, 5, 4] },
  { cols: 7, rows: 7, sizes: [8, 8, 7, 7, 6, 5, 4, 4] },
  { cols: 7, rows: 7, sizes: [8, 7, 7, 7, 6, 5, 5, 4] },
  // Глава 4 — Подарочная коробка
  { cols: 6, rows: 7, sizes: [8, 7, 7, 6, 6, 5, 3], titles: ['С днём рождения!', 'Лента и бантик', 'Секретный подарок', 'Конфетти', 'Праздничный переполох', 'Подарок для мамы'] },
  { cols: 7, rows: 7, sizes: [8, 8, 7, 6, 6, 5, 5, 4] },
  { cols: 7, rows: 7, sizes: [8, 8, 8, 7, 6, 5, 4, 3] },
  { cols: 7, rows: 8, sizes: [8, 8, 8, 7, 7, 6, 5, 4, 3] },
  { cols: 7, rows: 8, sizes: [8, 8, 7, 7, 7, 6, 5, 4, 4] },
  { cols: 7, rows: 8, sizes: [8, 8, 8, 7, 6, 6, 5, 4, 4] },
  // Глава 5 — Кожаный чемодан
  { cols: 7, rows: 7, sizes: [8, 8, 7, 7, 6, 5, 4, 4], titles: ['Пора в дорогу', 'Билеты и мыши', 'Курортный чемодан', 'Поезд на закате', 'Чемоданное настроение', 'Далеко и пушисто'] },
  { cols: 7, rows: 8, sizes: [8, 8, 8, 7, 7, 6, 5, 4, 3] },
  { cols: 7, rows: 8, sizes: [8, 8, 7, 7, 7, 6, 5, 4, 4] },
  { cols: 8, rows: 7, sizes: [8, 8, 8, 7, 6, 6, 5, 5, 3] },
  { cols: 8, rows: 8, sizes: [8, 8, 8, 7, 7, 7, 6, 5, 4, 4] },
  { cols: 8, rows: 8, sizes: [8, 8, 8, 8, 7, 6, 6, 5, 4, 4] },
  // Глава 6 — Сундук сокровищ
  { cols: 8, rows: 7, sizes: [8, 8, 8, 7, 7, 6, 5, 4, 3], titles: ['Карта сокровищ', 'Золотая лапа', 'Пещера мурлык', 'Пиратский клад', 'Тайна старого сундука', 'Сокровища всех котов'] },
  { cols: 8, rows: 8, sizes: [8, 8, 8, 8, 7, 7, 6, 5, 4, 3] },
  { cols: 8, rows: 8, sizes: [8, 8, 8, 7, 7, 7, 6, 6, 4, 3] },
  { cols: 8, rows: 8, sizes: [8, 8, 8, 8, 7, 6, 6, 5, 5, 3] },
  { cols: 8, rows: 8, sizes: [8, 8, 8, 7, 7, 6, 6, 5, 5, 4] },
  { cols: 8, rows: 8, sizes: [8, 8, 7, 7, 7, 6, 6, 5, 5, 5] },
];

/* ------------------------------ Генерация ------------------------------ */

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeLevelCandidates(cfg, rng) {
  const maxDim = Math.min(5, Math.max(cfg.cols, cfg.rows));
  const used = new Set();
  const shapes = [];
  // Крупные коты идут первыми — так проще генерировать и интереснее играть.
  for (const size of cfg.sizes) {
    let found = null;
    for (let attempt = 0; attempt < 400; attempt++) {
      const shape = randomShape(size, rng, Math.min(maxDim, size === 2 ? 2 : 5));
      const { h, w } = bbox(shape);
      if (h > cfg.rows || w > cfg.cols) continue;
      // Учитываем и повёрнутые варианты: если фигура не влезает ни в одном повороте — мимо.
      const rots = allRotations(shape);
      if (!rots.some((r) => {
        const b = bbox(r);
        return b.h <= cfg.rows && b.w <= cfg.cols;
      })) continue;
      const canon = canonical(shape);
      if (used.has(canon)) continue;
      // Отсекаем слишком «прямые» коты (палку 1×N) для больших размеров —
      // они красивы изредка, но не в каждом уровне.
      const b = bbox(shape);
      if (size >= 6 && (b.h === 1 || b.w === 1) && rng() < 0.8) continue;
      // Отсекаем полные квадраты для больших размеров (скучно).
      if (size >= 6 && b.h * b.w === size) continue;
      found = shape;
      used.add(canon);
      break;
    }
    if (!found) return null;
    shapes.push(found);
  }
  return shapes;
}

function generateLevel(cfg, levelId, seedBase) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const seed = (seedBase + attempt * 7919 + levelId * 104729) >>> 0;
    const rng = mulberry32(seed);
    const shapes = makeLevelCandidates(cfg, rng);
    if (!shapes) continue;
    const res = solveTiling(shapes, cfg.cols, cfg.rows, 120000);
    if (res.ok) {
      return {
        level: {
          id: levelId,
          cols: cfg.cols,
          rows: cfg.rows,
          shapes,
          solution: res.solution.map((p) => ({ rot: p.rot, row: p.row, col: p.col })),
          seed,
        },
        attempt,
        nodes: res.nodes,
        placements: res.totalPlacements,
      };
    }
  }
  throw new Error(`Не удалось собрать уровень ${levelId} (${cfg.cols}×${cfg.rows}, [${cfg.sizes}])`);
}

function validateLevel(level) {
  const { cols, rows, shapes, solution } = level;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(-1));
  for (let i = 0; i < shapes.length; i++) {
    const s = solution[i];
    let cells = normalize(shapes[i]);
    for (let k = 0; k < s.rot; k++) cells = rotateCW(cells);
    const { h, w } = bbox(cells);
    if (s.row < 0 || s.col < 0 || s.row + h > rows || s.col + w > cols) {
      throw new Error(`Уровень ${level.id}: кот ${i} вне коробки`);
    }
    for (const [dr, dc] of cells) {
      const r = s.row + dr, c = s.col + dc;
      if (grid[r][c] !== -1) throw new Error(`Уровень ${level.id}: наложение в (${r},${c})`);
      grid[r][c] = i;
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (grid[r][c] === -1) throw new Error(`Уровень ${level.id}: пустая клетка (${r},${c})`);
  }
  const canons = new Set(shapes.map((s) => canonical(s)));
  if (canons.size !== shapes.length) throw new Error(`Уровень ${level.id}: повторяются формы котов`);
}

function main() {
  const levels = [];
  const chapters = [];
  let levelId = 1;
  const t0 = Date.now();
  for (let ch = 0; ch < 6; ch++) {
    const chapterMeta = CHAPTERS[ch];
    const chapterOut = { ...chapterMeta, levels: [] };
    for (let i = 0; i < 6; i++) {
      const idx = ch * 6 + i;
      const cfg = LEVEL_PLAN[idx];
      const area = cfg.cols * cfg.rows;
      const sum = cfg.sizes.reduce((a, b) => a + b, 0);
      if (area !== sum) {
        throw new Error(`План уровня ${levelId}: площадь ${area} ≠ сумме размеров ${sum}`);
      }
      const sizes = cfg.sizes.slice().sort((a, b) => b - a);
      const { level, attempt, nodes, placements } = generateLevel(
        { ...cfg, sizes },
        levelId,
        ch * 100003 + i * 9973 + 2026
      );
      level.chapterId = chapterMeta.id;
      level.chapterIndex = ch;
      level.number = i + 1;
      level.title = cfg.titles ? cfg.titles[i] : LEVEL_PLAN[ch * 6].titles[i];
      level.sizes = shapesSizes(level.shapes);
      validateLevel(level);
      const count = level.shapes.length;
      const cells = level.shapes.reduce((a, s) => a + s.length, 0);
      console.log(
        `#${String(level.id).padStart(2, '0')} ${chapterMeta.short.padEnd(8)} ` +
        `${level.cols}×${level.rows}  котов: ${String(count).padStart(2)}  клеток: ${cells}  ` +
        `попытка ${String(attempt + 1).padStart(2)}  узлов ${String(nodes).padStart(5)}  ` +
        `«${level.title}»`
      );
      levels.push(level);
      chapterOut.levels.push(level.id);
      levelId++;
    }
    chapters.push(chapterOut);
  }

  const out = {
    meta: {
      generatedBy: 'tools/generate-levels.js',
      version: 1,
      totalLevels: levels.length,
      totalCats: levels.reduce((a, l) => a + l.shapes.length, 0),
      totalBoxes: chapters.length,
    },
    chapters,
    levels,
  };

  const target = path.join(__dirname, '..', 'js', 'levels.js');
  const body =
    '/* Файл создан автоматически: node tools/generate-levels.js. Не редактируй вручную. */\n' +
    'window.KOTO_LEVELS = ' + JSON.stringify(out) + ';\n';
  fs.writeFileSync(target, body, 'utf8');
  console.log(`\nГотово: ${levels.length} уровней, ${out.meta.totalCats} котов, ${chapters.length} коробок.`);
  console.log(`Время: ${((Date.now() - t0) / 1000).toFixed(1)} с. Файл: ${target}`);
}

function shapesSizes(shapes) {
  return shapes.map((s) => s.length);
}

main();

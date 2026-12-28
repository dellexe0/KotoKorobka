/* КотоКоробка — данные котов: имена, характеры, окрасы и профили уровня. */
(function () {
  'use strict';

  /* ----------------------------- ГПСЧ ---------------------------------- */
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

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* ----------------------------- Имена --------------------------------- */
  const MALE_NAMES = (
    'Барсик Мурзик Рыжик Пушок Снежок Васька Кузя Тишка Бублик Батон Персик Мандарин Апельсин ' +
    'Леопольд Матроскин Симба Тимка Том Феликс Оскар Луи Марсель Мурчик Пряник Пончик Кекс Эклер ' +
    'Наполеон Сырник Тефтель Шарик Борис Арчи Беня Веник Гоша Дымок Ёжик Жорик Зефир Кляксик Космос ' +
    'Лунтик Макс Мирон Морис Норд Орео Патрик Пиксель Пломбир Рафинад Рокки Ромео Сахарок Семён ' +
    'Сникерс Спайк Теодор Тобик Томас Уголёк Фантик Феникс Фунтик Хвостик Цезарь Чип Шерлок Шустрик ' +
    'Элвис Юпитер Яша Абрикос Боб Гром Джаз Зевс Коржик Тимоша Уголёк'
  ).split(' ');

  const FEMALE_NAMES = (
    'Мурка Мурзилка Муся Мася Мила Милана Лапка Плюшка Булочка Карамелька Конфетка Ириска Зефирка ' +
    'Мармеладка Клёпа Клякса Кнопка Крошка Бусинка Жемчужина Розочка Лилия Фиалка Ромашка Мия Мэри ' +
    'Молли Луна Веста Ника Герда Ася Алиса Багира Бетси Боня Василиса Венера Глаша Груша Дейзи Джема ' +
    'Дымка Ева Жужа Зайка Злата Зося Изюминка Искра Кассандра Китти Коко Лада Лейла Лиззи Лола Люся ' +
    'Мандаринка Матильда Миледи Мирабель Ночка Офелия Пандора Патти Пенелопа Перси Пиппа Пуся Радуга ' +
    'Рита Рокси Сакура Селеста Соня Софа Стеша Тася Тесса Тося Фаня Фея Фрида Хлоя Циля Чапа Шуша ' +
    'Эмма Эльза Юкка Юся Яся Ася'
  ).split(' ');

  const NAMES = [];
  MALE_NAMES.forEach((n) => NAMES.push({ name: n, gender: 'm' }));
  FEMALE_NAMES.forEach((n) => NAMES.push({ name: n, gender: 'f' }));

  const TITLES = [
    ['Повелитель подушек', 'Повелительница подушек'],
    ['Мастер уюта', 'Мастерица уюта'],
    ['Гроза мышей', 'Гроза мышей'],
    ['Сонный мыслитель', 'Сонная мыслительница'],
    ['Душа компании', 'Душа компании'],
    ['Хранитель тайн', 'Хранительница тайн'],
    ['Легенда двора', 'Легенда двора'],
    ['Любитель коробок', 'Любительница коробок'],
    ['Охотник за тенями', 'Охотница за тенями'],
    ['Король подоконника', 'Королева подоконника'],
    ['Принц уюта', 'Принцесса уюта'],
    ['Великий мыслитель', 'Великая мыслительница'],
    ['Тихий завоеватель', 'Тихая завоевательница'],
    ['Пушистый дипломат', 'Пушистая дипломатка'],
    ['Знаток сметаны', 'Знаток сметаны'],
    ['Профессор мурчания', 'Профессор мурчания'],
    ['Рыцарь клубка', 'Леди клубка'],
    ['Барон дивана', 'Баронесса дивана'],
    ['Шеф по сосискам', 'Шеф по сосискам'],
    ['Эксперт по пижамам', 'Эксперт по пижамам'],
    ['Главный по обнимашкам', 'Главная по обнимашкам'],
    ['Малыш-непоседа', 'Малышка-непоседа'],
    ['Мудрый созерцатель', 'Мудрая созерцательница'],
    ['Быстрый лазутчик', 'Быстрая лазутчица'],
    ['Усатый стратег', 'Усатая стратегиня'],
    ['Командир пледов', 'Командир пледов'],
    ['Звезда подоконника', 'Звезда подоконника'],
    ['Хозяин кладовки', 'Хозяйка кладовки'],
    ['Смотритель крыши', 'Смотрительница крыши'],
    ['Ловец солнечных зайчиков', 'Ловец солнечных зайчиков'],
    ['Почётный лежебока', 'Почётная лежебока'],
    ['Ворчливый философ', 'Ворчливая философиня'],
    ['Тайный повелитель вкусняшек', 'Тайная повелительница вкусняшек'],
    ['Хранитель тепла', 'Хранительница тепла'],
    ['Нежный богатырь', 'Нежная богатырша'],
    ['Гений уютных коробок', 'Гений уютных коробок'],
    ['Хитрый шпион', 'Хитрая шпионка'],
    ['Величество Мурчащее', 'Величество Мурчащее'],
    ['Первый кот на деревне', 'Первая кошка на деревне'],
    ['Сладкий сон наяву', 'Сладкий сон наяву'],
    ['Берегиня окошка', 'Берегиня окошка'],
    ['Юный натуралист', 'Юная натуралистка'],
    ['Капитан тапок', 'Капитан тапок'],
    ['Владыка одеяла', 'Владычица одеяла']
  ];

  /* --------------------------- Окрасы (палитры) ------------------------- */
  // base — основной цвет, dark — полоски/пятна, light — животик и лапки,
  // accent — второй цвет узора и аксессуаров.
  const PALETTES = [
    { id: 'ginger', base: '#e8934a', dark: '#b45f27', light: '#ffe4c4', accent: '#f6c15c' },
    { id: 'cream', base: '#f0dcc0', dark: '#b89062', light: '#fffaf0', accent: '#e7a66b' },
    { id: 'charcoal', base: '#50505e', dark: '#2f2f3a', light: '#ebe5db', accent: '#f0a24a' },
    { id: 'bluegray', base: '#8fa3b8', dark: '#586b83', light: '#eef3f8', accent: '#f2b66d' },
    { id: 'snow', base: '#f6f1e8', dark: '#bfb7ab', light: '#ffffff', accent: '#f3a9a9' },
    { id: 'chocolate', base: '#8a5a3c', dark: '#573421', light: '#f4ddc0', accent: '#e6a55a' },
    { id: 'cinnamon', base: '#c97b4a', dark: '#8c4b29', light: '#ffe1c2', accent: '#f1c27b' },
    { id: 'lilac', base: '#b9a5d9', dark: '#846cae', light: '#f2eafc', accent: '#ffd27a' },
    { id: 'calico', base: '#f5ede0', dark: '#6b5140', light: '#fffaf2', accent: '#e88a3f' },
    { id: 'tuxedo', base: '#404452', dark: '#252831', light: '#fff8ed', accent: '#f2b45a' },
    { id: 'siamese', base: '#e8d2b5', dark: '#684838', light: '#fff7eb', accent: '#d7a574' },
    { id: 'peach', base: '#f2b094', dark: '#bd755e', light: '#ffece3', accent: '#f8d59c' },
    { id: 'mint', base: '#a6d4c1', dark: '#5f9a86', light: '#eefaf4', accent: '#ffcf87' },
    { id: 'sky', base: '#9cc8e6', dark: '#5e93b8', light: '#eff8ff', accent: '#ffd077' },
    { id: 'butter', base: '#f3d374', dark: '#bd9633', light: '#fff7da', accent: '#f1935c' },
    { id: 'rose', base: '#e8a4b1', dark: '#ad6878', light: '#ffe9ee', accent: '#f9d38e' },
    { id: 'olive', base: '#a2aa68', dark: '#6c7540', light: '#eff0d2', accent: '#e8b35f' },
    { id: 'terracotta', base: '#cd785c', dark: '#954834', light: '#ffe1d3', accent: '#f2c37c' },
    { id: 'blueberry', base: '#7182c9', dark: '#485791', light: '#e9edff', accent: '#ffd07c' },
    { id: 'cocoa', base: '#b78a70', dark: '#7c5640', light: '#fbe8d7', accent: '#f1aa6a' },
    { id: 'salmon', base: '#ee987f', dark: '#b9624c', light: '#ffe6da', accent: '#ffe08a' },
    { id: 'lavgray', base: '#b5b1c8', dark: '#7b7694', light: '#f4f2fa', accent: '#f5b46c' },
    { id: 'moss', base: '#8ca678', dark: '#5a744b', light: '#eef4e5', accent: '#f4c777' },
    { id: 'caramel', base: '#d89c60', dark: '#9e6535', light: '#ffe8ca', accent: '#fff0c9' },
    { id: 'cloud', base: '#dfe6ea', dark: '#a2b0b9', light: '#ffffff', accent: '#f4b3c2' },
    { id: 'pumpkin', base: '#ed8839', dark: '#af571a', light: '#ffe6c8', accent: '#ffd56a' },
    { id: 'plum', base: '#8d618c', dark: '#5b395e', light: '#f1e1f1', accent: '#f7c46c' },
    { id: 'lagoon', base: '#60b2ac', dark: '#367c78', light: '#e2f7f5', accent: '#ffd27d' },
    { id: 'sand', base: '#e5c48d', dark: '#a9854f', light: '#fff4dd', accent: '#e98657' },
    { id: 'ink', base: '#343947', dark: '#1b1e27', light: '#f5ead9', accent: '#f3a64a' },
    { id: 'apricot', base: '#f4c09a', dark: '#c18358', light: '#fff1e3', accent: '#e97d56' },
    { id: 'forest', base: '#506f5e', dark: '#30473c', light: '#e8f0e3', accent: '#f2c56d' },
    { id: 'raspberry', base: '#d76a86', dark: '#9b3d59', light: '#ffe5ec', accent: '#ffd27a' },
    { id: 'frost', base: '#c3dce8', dark: '#7da3b8', light: '#f6fcff', accent: '#f6a78b' }
  ];

  const PATTERNS = ['tabby', 'spots', 'calico', 'tuxedo', 'mask', 'socks', 'stars', 'hearts', 'cloud', 'marble'];
  const EYE_STYLES = ['round', 'sleepy', 'wide', 'grumpy', 'sparkle', 'wink', 'round', 'sleepy', 'wide', 'sparkle'];
  const EYE_COLORS = ['#7fb24c', '#f2a52f', '#4d9ed8', '#b96a3f', '#46b59b', '#e06c8a', '#8d72e8', '#e8c23e'];
  const EAR_STYLES = ['pointed', 'round', 'folded', 'tufted', 'wide', 'tiny', 'pointed', 'round', 'folded', 'tiny'];
  const TAIL_STYLES = ['curl', 'straight', 'fluffy', 'ring', 'curl', 'straight', 'fluffy', 'ring', 'curl', 'straight'];
  const ACCESSORIES = ['none', 'bell', 'bow', 'flower', 'glasses', 'crown', 'beanie', 'headphones', 'leaf', 'eyepatch'];
  const ACCENT_COLORS = ['#ef6f5b', '#3d8f8a', '#f2b544', '#7a63c9', '#e85d8a', '#4f8fd9', '#5ba36b'];

  /* ------------------------ Геометрия полиомино ------------------------- */
  function normalize(cells) {
    let minR = Infinity, minC = Infinity;
    for (const [r, c] of cells) { if (r < minR) minR = r; if (c < minC) minC = c; }
    return cells.map(([r, c]) => [r - minR, c - minC]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  function dims(cells) {
    let h = 0, w = 0;
    for (const [r, c] of cells) { if (r + 1 > h) h = r + 1; if (c + 1 > w) w = c + 1; }
    return { h, w };
  }

  /** Поворот на 90° по часовой стрелке. */
  function rotateCW(cells) {
    const { h } = dims(cells);
    return normalize(cells.map(([r, c]) => [c, h - 1 - r]));
  }

  /** Все 4 поворота: [{cells, w, h}]. */
  function rotations(cells) {
    const out = [];
    let cur = normalize(cells);
    for (let i = 0; i < 4; i++) {
      const d = dims(cur);
      out.push({ cells: cur, w: d.w, h: d.h });
      cur = rotateCW(cur);
    }
    return out;
  }

  /** Контур фигуры (одна простая петля) в координатах клеток (y вниз). */
  function boundaryLoop(cells) {
    const set = new Set(cells.map(([r, c]) => r + ',' + c));
    const has = (r, c) => set.has(r + ',' + c);
    const edges = new Map();
    const add = (x1, y1, x2, y2) => edges.set(x1 + ',' + y1, [x2, y2]);
    for (const [r, c] of cells) {
      if (!has(r - 1, c)) add(c, r, c + 1, r);
      if (!has(r, c + 1)) add(c + 1, r, c + 1, r + 1);
      if (!has(r + 1, c)) add(c + 1, r + 1, c, r + 1);
      if (!has(r, c - 1)) add(c, r + 1, c, r);
    }
    const keys = Array.from(edges.keys()).sort((a, b) => {
      const [ax, ay] = a.split(',').map(Number);
      const [bx, by] = b.split(',').map(Number);
      return ay - by || ax - bx;
    });
    let loop = [];
    let cur = keys[0];
    for (let guard = 0; guard < 500; guard++) {
      const [x, y] = cur.split(',').map(Number);
      loop.push([x, y]);
      const nx = edges.get(cur);
      if (!nx) break;
      cur = nx[0] + ',' + nx[1];
      if (cur === keys[0]) break;
    }
    // Убираем коллинеарные точки.
    let pts = loop;
    for (let pass = 0; pass < 4; pass++) {
      const out = [];
      const n = pts.length;
      for (let i = 0; i < n; i++) {
        const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
        const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (Math.abs(cross) > 1e-9) out.push(b);
      }
      if (out.length === pts.length) break;
      pts = out;
    }
    return pts;
  }

  /** Смещает контур внутрь на gap и возвращает углы для скругления. */
  function insetPolygon(pts, gap) {
    const n = pts.length;
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
      const d1x = b[0] - a[0], d1y = b[1] - a[1], l1 = Math.hypot(d1x, d1y);
      const d2x = c[0] - b[0], d2y = c[1] - b[1], l2 = Math.hypot(d2x, d2y);
      const inx = d1x / l1, iny = d1y / l1, outx = d2x / l2, outy = d2y / l2;
      const n1x = -iny, n1y = inx, n2x = -outy, n2y = outx;
      out.push({
        x: b[0] + (n1x + n2x) * gap,
        y: b[1] + (n1y + n2y) * gap,
        tx: inx, ty: iny, ox: outx, oy: outy
      });
    }
    return out;
  }

  /* --------------------------- Профили уровня --------------------------- */
  function countBefore(levelId) {
    const all = (window.KOTO_LEVELS && window.KOTO_LEVELS.levels) || [];
    let n = 0;
    for (const l of all) { if (l.id >= levelId) break; n += l.shapes.length; }
    return n;
  }

  function makeFullName(globalIndex) {
    const entry = NAMES[globalIndex % NAMES.length];
    const cycle = Math.floor(globalIndex / NAMES.length);
    const t = TITLES[(globalIndex * 7 + cycle * 11) % TITLES.length];
    const title = entry.gender === 'm' ? t[0] : t[1];
    return { name: entry.name, title, gender: entry.gender, fullName: entry.name + ' — ' + title };
  }

  function createProfiles(level) {
    const rng = mulberry32((level.seed ^ 0x9e3779b9) >>> 0);
    const start = countBefore(level.id);
    const n = level.shapes.length;

    // Колоды без повторов: в одном уровне не встретятся два одинаковых
    // окраса, узора, аксессуара и т. д.
    const palettes = shuffle(PALETTES, rng).slice(0, n);
    const patterns = shuffle(PATTERNS, rng).slice(0, n);
    const accessories = shuffle(ACCESSORIES, rng).slice(0, n);
    const eyeStyles = shuffle(EYE_STYLES, rng).slice(0, n);
    const eyeColors = shuffle(EYE_COLORS, rng).slice(0, n);
    const earStyles = shuffle(EAR_STYLES, rng).slice(0, n);
    const tailStyles = shuffle(TAIL_STYLES, rng).slice(0, n);

    const profiles = [];
    for (let i = 0; i < n; i++) {
      const cells = normalize(level.shapes[i]);
      const d = dims(cells);
      const key = (r, c) => r + ',' + c;
      const set = new Set(cells.map(([r, c]) => key(r, c)));
      const deg = (r, c) => {
        let k = 0;
        if (set.has(key(r - 1, c))) k++;
        if (set.has(key(r + 1, c))) k++;
        if (set.has(key(r, c - 1))) k++;
        if (set.has(key(r, c + 1))) k++;
        return k;
      };
      // Голова — на «свободном» конце фигуры, ближе к верху.
      const ranked = cells.slice().sort((a, b) => {
        const da = deg(a[0], a[1]), db = deg(b[0], b[1]);
        return da - db || a[0] - b[0] || a[1] - b[1];
      });
      const head = [ranked[0][0], ranked[0][1]];
      // Хвост — самый дальний по клеткам «конец» фигуры.
      const dist = new Map();
      const queue = [head];
      dist.set(key(head[0], head[1]), 0);
      while (queue.length) {
        const [r, c] = queue.shift();
        const dd = dist.get(key(r, c));
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nr = r + dr, nc = c + dc;
          if (set.has(key(nr, nc)) && !dist.has(key(nr, nc))) {
            dist.set(key(nr, nc), dd + 1);
            queue.push([nr, nc]);
          }
        }
      }
      let tail = head;
      let best = -1;
      for (const [r, c] of cells) {
        if (key(r, c) === key(head[0], head[1])) continue;
        const score = dist.get(key(r, c)) * 10 - deg(r, c) * 3 - r * 0.1;
        if (score > best) { best = score; tail = [r, c]; }
      }

      const nameInfo = makeFullName(start + i);
      const palette = palettes[i] || PALETTES[i % PALETTES.length];
      const eyeCol = eyeColors[i] || EYE_COLORS[i % EYE_COLORS.length];
      const accent = ACCENT_COLORS[Math.floor(rng() * ACCENT_COLORS.length)];
      const bodyH = 0.225 + rng() * 0.07;
      const eyeLook = eyeStyles[i] || 'round';
      const accessory = accessories[i] || 'none';

      profiles.push({
        id: 'c' + level.id + '_' + i,
        index: i,
        globalIndex: start + i,
        name: nameInfo.name,
        title: nameInfo.title,
        fullName: nameInfo.fullName,
        gender: nameInfo.gender,
        cells,
        size: cells.length,
        w: d.w,
        h: d.h,
        rotations: rotations(cells),
        head,
        tail,
        deg,
        set,
        palette,
        pattern: patterns[i] || PATTERNS[i % PATTERNS.length],
        accessory,
        accentColor: accent,
        eyeStyle: eyeLook,
        eyeColor: eyeCol,
        earStyle: earStyles[i] || EAR_STYLES[i % EAR_STYLES.length],
        tailStyle: tailStyles[i] || TAIL_STYLES[i % TAIL_STYLES.length],
        bodyH,
        detailsSeed: Math.floor(rng() * 1e9),
        tint: palette.base
      });
    }
    return profiles;
  }

  window.CatData = {
    mulberry32, shuffle, createProfiles, boundaryLoop, insetPolygon,
    normalize, dims, rotateCW, rotations, NAMES, TITLES
  };
})();

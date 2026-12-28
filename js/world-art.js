/* КотоКоробка — оформление коробок и столов: темы, текстуры, наклейки. */
(function () {
  'use strict';
  const T = THREE;
  const Art = window.CatFactory.color;

  const FLOOR_Y = 0.06;

  const THEMES = {
    cardboard: {
      id: 'cardboard',
      bg: '#ecc9a2',
      table: { base: '#f0d2ae', type: 'paws', c1: '#e0b98f', c2: '#f8e4ca', ink: '#d2a578' },
      uiTint: '#f6e1c8',
      floor: { type: 'cardboard', base: '#e9cda6', c1: '#f2dcc0', c2: '#c9a170', ink: '#8b5a33' },
      box: {
        base: '#a77448', wall: '#c18b59', rim: '#94633b', rimH: 0.075,
        wallH: 0.61, wallT: 0.34, roughness: 0.92,
        grid: '#694428', gridOpacity: 0.28, label: 'КОТИКИ ↑', labelBg: '#fff5e3', labelInk: '#7c4b2a',
        labelSide: 'top'
      },
      props: [
        { type: 'yarn', color: '#ef7f52', secondary: '#ffd6a6' },
        { type: 'fish', color: '#7fb7c9', secondary: '#f6e3c2' },
        { type: 'note', text: 'Мяу!', bg: '#fff3da', ink: '#84512f' }
      ]
    },
    wicker: {
      id: 'wicker',
      bg: '#b9cfa5',
      table: { base: '#c9d9b4', type: 'weave', c1: '#b4c99e', c2: '#dbe7c8', ink: '#8fa87c' },
      uiTint: '#eef2db',
      floor: { type: 'wicker', base: '#d3a667', c1: '#c29155', c2: '#e2bd86', ink: '#8d663a' },
      box: {
        base: '#9d6f40', wall: '#c7985c', rim: '#a87944', rimH: 0.075,
        wallH: 0.59, wallT: 0.36, roughness: 0.88,
        grid: '#7a552c', gridOpacity: 0.22, label: 'РУЧНАЯ РАБОТА', labelBg: '#fff4dc', labelInk: '#7a522c',
        labelSide: 'top'
      },
      props: [
        { type: 'flower', color: '#fff6e6', secondary: '#f4b648' },
        { type: 'yarn', color: '#e98a6c', secondary: '#fff0d0' },
        { type: 'note', text: 'Лето!', bg: '#fff6df', ink: '#7c5a2e' }
      ]
    },
    wood: {
      id: 'wood',
      bg: '#9aa7b5',
      table: { base: '#a9b6c3', type: 'planks', c1: '#95a3b1', c2: '#c3ced8', ink: '#6f7f8e' },
      uiTint: '#eef2f5',
      floor: { type: 'wood', base: '#b17e4f', c1: '#a06f43', c2: '#c2925f', ink: '#52331c' },
      box: {
        base: '#5d3d27', wall: '#8a5c3b', rim: '#6f482d', rimH: 0.08,
        wallH: 0.62, wallT: 0.38, roughness: 0.86,
        grid: '#3c2414', gridOpacity: 0.3, label: 'ОСТОРОЖНО, КОТЫ', labelBg: '#f6e5c6', labelInk: '#5d3a22',
        labelSide: 'top'
      },
      props: [
        { type: 'note', text: 'Не будить!', bg: '#f8e7c8', ink: '#5e3c24' },
        { type: 'yarn', color: '#5f9e9a', secondary: '#f3dfbd' },
        { type: 'coin', color: '#e9b64a', secondary: '#b88128' }
      ]
    },
    gift: {
      id: 'gift',
      bg: '#eed3db',
      table: { base: '#f4dfe4', type: 'confetti', c1: '#eb9fb2', c2: '#9ccfc9', ink: '#d9859c' },
      uiTint: '#fff0f3',
      floor: { type: 'gift', base: '#f7dfe2', c1: '#ffffff', c2: '#ee9bb0', ink: '#c96d88' },
      box: {
        base: '#d87992', wall: '#f2a7b7', rim: '#e78ea2', rimH: 0.075,
        wallH: 0.61, wallT: 0.35, roughness: 0.82,
        grid: '#b66078', gridOpacity: 0.24, label: 'С ЛЮБОВЬЮ', labelBg: '#fff8f0', labelInk: '#bf4e70',
        labelSide: 'bottom'
      },
      props: [
        { type: 'heart', color: '#f27f9b', secondary: '#ffd6df' },
        { type: 'star', color: '#f6c453', secondary: '#e9a23b' },
        { type: 'note', text: 'Сюрприз!', bg: '#fff6ec', ink: '#b64e6d' }
      ]
    },
    suitcase: {
      id: 'suitcase',
      bg: '#a9c5d6',
      table: { base: '#b7d0de', type: 'stripes', c1: '#a5c2d3', c2: '#d3e4ed', ink: '#f7f0e3' },
      uiTint: '#eef5f9',
      floor: { type: 'suitcase', base: '#e9d9bc', c1: '#d5b98c', c2: '#b98f5e', ink: '#8b6845' },
      box: {
        base: '#734421', wall: '#b0743b', rim: '#8a572b', rimH: 0.075,
        wallH: 0.56, wallT: 0.35, roughness: 0.7,
        grid: '#5a3a20', gridOpacity: 0.26, label: 'МЯУ-ЭКСПРЕСС', labelBg: '#f8e6c8', labelInk: '#694222',
        labelSide: 'top'
      },
      props: [
        { type: 'star', color: '#f4c257', secondary: '#d99a2f' },
        { type: 'note', text: 'Куда глаза глядят', bg: '#f9ecd4', ink: '#6d4a2c' },
        { type: 'fish', color: '#ef8d6d', secondary: '#fff0d8' }
      ]
    },
    treasure: {
      id: 'treasure',
      bg: '#1b2740',
      table: { base: '#22314d', type: 'stars', c1: '#f4ca65', c2: '#7f94c4', ink: '#f7dc94' },
      uiTint: '#1f2d48',
      floor: { type: 'treasure', base: '#24344f', c1: '#f1c45c', c2: '#4c6591', ink: '#f7d37a' },
      box: {
        base: '#16202f', wall: '#34485e', rim: '#d6a340', rimH: 0.08,
        wallH: 0.64, wallT: 0.42, roughness: 0.78,
        grid: '#f0c35d', gridOpacity: 0.24, label: 'СОКРОВИЩА', labelBg: '#f4c95f', labelInk: '#3b2910',
        labelSide: 'bottom'
      },
      props: [
        { type: 'coin', color: '#f5c554', secondary: '#b47c24' },
        { type: 'star', color: '#f6ca5e', secondary: '#d69b32' },
        { type: 'note', text: 'Кла-а-ад!', bg: '#f5e3ba', ink: '#4a3216' }
      ]
    }
  };

  /* --------------------------- Холст-помощники --------------------------- */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function paw(ctx, x, y, s, rot, color) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, 7, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
    for (const [dx, dy, rx, ry, a] of [[-13, -5, 4.6, 6, -0.4], [-5, -14, 4.8, 6.4, -0.12], [5, -14, 4.8, 6.4, 0.12], [13, -5, 4.6, 6, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, rx, ry, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function star(ctx, x, y, r, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function heart(ctx, x, y, s, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s); ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-22, -4, -15, -18, 0, -7);
    ctx.bezierCurveTo(15, -18, 22, -4, 0, 12);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function seeded(seed) { return window.CatData.mulberry32(seed >>> 0); }

  /* ---------------------------- Текстура стола --------------------------- */
  function drawTableTexture(theme) {
    const c = makeCanvas(512, 512), ctx = c.getContext('2d');
    const tb = theme.table;
    const rng = seeded(theme.id.length * 7919 + 17);
    ctx.fillStyle = tb.base; ctx.fillRect(0, 0, 512, 512);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    if (tb.type === 'paws') {
      for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 4; gx++) {
        const x = gx * 128 + 64 + (rng() - 0.5) * 46 + (gy % 2 ? 32 : 0);
        const y = gy * 128 + 64 + (rng() - 0.5) * 40;
        paw(ctx, x, y, 1.35 + rng() * 0.35, (rng() - 0.5) * 1.3, (gx + gy) % 3 === 0 ? tb.c2 : tb.c1);
      }
      ctx.globalAlpha = 0.5; ctx.strokeStyle = tb.c2; ctx.lineWidth = 3; ctx.setLineDash([14, 16]);
      ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(512, 256); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    } else if (tb.type === 'weave') {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? tb.c2 : tb.c1;
        for (let j = 0; j < 4; j++) {
          if ((i + j) % 2 === 0) ctx.fillRect(j * 128, i * 128, 128, 128);
        }
      }
      ctx.globalAlpha = 0.28; ctx.strokeStyle = tb.ink; ctx.lineWidth = 3;
      for (let i = 0; i <= 16; i++) {
        ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * 32); ctx.lineTo(512, i * 32); ctx.stroke();
      }
      ctx.globalAlpha = 0.35; ctx.strokeStyle = tb.c2; ctx.lineWidth = 8;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath(); ctx.moveTo(i * 64 + 32, 0); ctx.lineTo(i * 64 + 32, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * 64 + 32); ctx.lineTo(512, i * 64 + 32); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (tb.type === 'planks') {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? tb.c1 : tb.base;
        ctx.fillRect(0, i * 128, 512, 128);
        ctx.fillStyle = tb.c2; ctx.globalAlpha = 0.45; ctx.fillRect(0, i * 128 + 4, 512, 5); ctx.globalAlpha = 1;
        ctx.fillStyle = tb.ink; ctx.globalAlpha = 0.45; ctx.fillRect(0, i * 128 + 127, 512, 4); ctx.globalAlpha = 1;
        ctx.strokeStyle = tb.ink; ctx.globalAlpha = 0.2; ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          const yy = i * 128 + 26 + k * 32 + rng() * 8;
          ctx.moveTo(-10, yy); ctx.bezierCurveTo(120, yy - 9, 260, yy + 10, 522, yy - 3); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const jx = (i * 197 + 90) % 512; ctx.fillStyle = tb.ink; ctx.globalAlpha = 0.5; ctx.fillRect(jx, i * 128, 4, 128); ctx.globalAlpha = 1;
      }
    } else if (tb.type === 'confetti') {
      for (let i = 0; i < 70; i++) {
        const x = rng() * 512, y = rng() * 512, r = rng();
        const col = [tb.c1, tb.c2, tb.ink, '#ffffff'][Math.floor(rng() * 4)];
        if (r < 0.38) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 5 + rng() * 7, 0, 6.3); ctx.fill(); }
        else if (r < 0.62) { star(ctx, x, y, 8 + rng() * 8, rng() * 3, col); }
        else if (r < 0.8) { heart(ctx, x, y, 0.75 + rng() * 0.5, (rng() - 0.5) * 0.9, col); }
        else {
          ctx.save(); ctx.translate(x, y); ctx.rotate(rng() * 3); ctx.fillStyle = col;
          rr(ctx, -16, -4, 32, 8, 4); ctx.fill(); ctx.restore();
        }
      }
    } else if (tb.type === 'stripes') {
      ctx.save();
      for (let i = -512; i < 1024; i += 128) {
        ctx.fillStyle = (i / 128) % 2 === 0 ? tb.c1 : tb.c2;
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 64, 0); ctx.lineTo(i + 64 + 512, 512); ctx.lineTo(i + 512, 512); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 16; i++) paw(ctx, rng() * 512, rng() * 512, 0.9, rng() * 6, tb.ink);
    } else if (tb.type === 'stars') {
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, tb.base); grad.addColorStop(1, '#18243f');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = i % 5 === 0 ? tb.c1 : tb.c2;
        ctx.globalAlpha = 0.35 + rng() * 0.6;
        ctx.beginPath(); ctx.arc(rng() * 512, rng() * 512, 1 + rng() * 2.4, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 10; i++) star(ctx, rng() * 512, rng() * 512, 6 + rng() * 10, rng(), i % 2 ? tb.c1 : tb.ink);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = tb.c2; ctx.globalAlpha = 0.22; ctx.lineWidth = 2;
      const pts = [[60, 140], [180, 80], [300, 190], [420, 120], [460, 340], [330, 420], [160, 360], [70, 440]];
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.globalAlpha = 1;
      // Полумесяцы.
      for (const [x, y, r] of [[390, 70, 26], [90, 310, 20]]) {
        ctx.fillStyle = '#f7dc94'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#1b2740'; ctx.beginPath(); ctx.arc(x + r * 0.42, y - r * 0.22, r * 0.86, 0, 6.3); ctx.fill();
      }
    }
    return c;
  }

  /* --------------------------- Текстура пола ---------------------------- */
  function drawFloorTexture(theme, cols, rows, seed) {
    const S = 96;
    const c = makeCanvas(cols * S, rows * S), ctx = c.getContext('2d');
    const f = theme.floor, rng = seeded(seed + cols * 37 + rows * 101);
    const W = c.width, H = c.height;
    ctx.fillStyle = f.base; ctx.fillRect(0, 0, W, H);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    if (f.type === 'cardboard') {
      // Лёгкая шахматная подложка по клеткам.
      for (let r = 0; r < rows; r++) for (let cc = 0; cc < cols; cc++) {
        if ((r + cc) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(cc * S, r * S, S, S); }
        else { ctx.fillStyle = 'rgba(90,55,25,.035)'; ctx.fillRect(cc * S, r * S, S, S); }
      }
      // Крафтовая крошка.
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = i % 2 ? f.c2 : '#fff8ea';
        ctx.globalAlpha = 0.12 + rng() * 0.18;
        ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 3, 1 + rng() * 2);
      }
      ctx.globalAlpha = 1;
      // Большая лапа-штамп по центру.
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.12); ctx.globalAlpha = 0.12;
      paw(ctx, 0, 0, Math.min(W, H) / 42, 0, f.ink); ctx.restore();
      ctx.globalAlpha = 0.3; ctx.strokeStyle = f.ink; ctx.lineWidth = 4; ctx.setLineDash([16, 14]);
      rr(ctx, 16, 16, W - 32, H - 32, 18); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    } else if (f.type === 'wicker') {
      const size = 48;
      for (let y = 0; y < H / size; y++) for (let x = 0; x < W / size; x++) {
        const horiz = (x + y * 2) % 4 < 2;
        ctx.fillStyle = (x + y) % 2 === 0 ? f.c1 : f.c2;
        ctx.fillRect(x * size, y * size, size, size);
        ctx.fillStyle = 'rgba(255,255,255,.08)';
        if (horiz) ctx.fillRect(x * size + 3, y * size + 8, size - 6, size - 16);
        else ctx.fillRect(x * size + 8, y * size + 3, size - 16, size - 6);
        ctx.strokeStyle = 'rgba(105,72,35,.25)'; ctx.lineWidth = 2;
        ctx.strokeRect(x * size + 1, y * size + 1, size - 2, size - 2);
      }
      ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff4dc';
      for (let i = 0; i <= W; i += S) ctx.fillRect(i - 3, 0, 6, H);
      for (let i = 0; i <= H; i += S) ctx.fillRect(0, i - 3, W, 6);
      ctx.globalAlpha = 1;
    } else if (f.type === 'wood') {
      for (let r = 0; r < rows; r++) {
        const y = r * S;
        ctx.fillStyle = r % 3 === 0 ? f.c1 : (r % 3 === 1 ? f.base : f.c2);
        ctx.fillRect(0, y, W, S);
        // Границы досок.
        ctx.fillStyle = f.ink; ctx.globalAlpha = 0.6; ctx.fillRect(0, y, W, 4); ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(0, y + 4, W, 3);
        // Стыки.
        for (let x = ((r * 173) % 220) + 30; x < W; x += 220 + ((r * 53) % 70)) {
          ctx.fillStyle = f.ink; ctx.globalAlpha = 0.55; ctx.fillRect(x, y + 2, 4, S - 2); ctx.globalAlpha = 1;
          ctx.fillStyle = '#4a3a2c';
          for (const dy of [18, S - 18]) { ctx.beginPath(); ctx.arc(x + 16, y + dy, 4, 0, 6.3); ctx.beginPath(); ctx.arc(x - 12, y + dy, 4, 0, 6.3); ctx.fill(); }
        }
        // Волокна.
        ctx.strokeStyle = f.ink; ctx.lineWidth = 2.5;
        for (let k = 0; k < 5; k++) {
          ctx.globalAlpha = 0.12 + rng() * 0.12;
          const yy = y + 14 + k * (S - 26) / 4 + (rng() - 0.5) * 8;
          ctx.beginPath(); ctx.moveTo(-20, yy);
          ctx.bezierCurveTo(W * 0.25, yy + (rng() - 0.5) * 22, W * 0.6, yy + (rng() - 0.5) * 22, W + 20, yy + (rng() - 0.5) * 12);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // Сучек.
        if (r % 2 === 1 && W > 300) {
          const kx = W * 0.66 + ((r * 97) % 140), ky = y + S * 0.55;
          ctx.strokeStyle = f.ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(kx, ky, 24, 11, 0.1, 0, 6.3); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(kx, ky, 12, 5, 0.1, 0, 6.3); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
    } else if (f.type === 'gift') {
      // Пастельный фон с белым горошком.
      for (let y = 0; y <= H / 48; y++) for (let x = 0; x <= W / 48; x++) {
        const ox = (y % 2 ? 24 : 0);
        ctx.fillStyle = f.c1; ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.arc(x * 48 + ox + 12, y * 48 + 24, 8, 0, 6.3); ctx.fill();
        ctx.fillStyle = f.c2; ctx.globalAlpha = 0.22;
        ctx.beginPath(); ctx.arc(x * 48 + ox + 36, y * 48 + 48, 4, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (W > 250) {
        ctx.save(); ctx.translate(W * 0.28, H * 0.7); ctx.rotate(-0.2); ctx.globalAlpha = 0.22;
        star(ctx, 0, 0, 54, 0, '#ffffff'); ctx.restore();
        ctx.save(); ctx.translate(W * 0.75, H * 0.28); ctx.rotate(0.2); ctx.globalAlpha = 0.28;
        heart(ctx, 0, 0, 2.4, 0, '#ffffff'); ctx.restore();
      }
      ctx.globalAlpha = 1;
    } else if (f.type === 'suitcase') {
      // Полосатая подкладка чемодана.
      for (let x = 0; x < W; x += 72) {
        ctx.fillStyle = f.c1; ctx.globalAlpha = 0.42; ctx.fillRect(x, 0, 34, H);
        ctx.fillStyle = f.c2; ctx.globalAlpha = 0.28; ctx.fillRect(x + 44, 0, 5, H);
        ctx.fillRect(x + 54, 0, 2, H);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = '#fff7e8'; ctx.globalAlpha = 0.12;
        ctx.beginPath(); ctx.arc(rng() * W, rng() * H, 2 + rng() * 2, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (f.type === 'treasure') {
      const grad = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, Math.max(W, H) * 0.72);
      grad.addColorStop(0, '#2d4368'); grad.addColorStop(0.6, f.base); grad.addColorStop(1, '#17233c');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // Золотая звёздная пыль.
      for (let i = 0; i < 220; i++) {
        ctx.fillStyle = i % 3 === 0 ? f.c1 : f.c2;
        ctx.globalAlpha = 0.2 + rng() * 0.55;
        ctx.beginPath(); ctx.arc(rng() * W, rng() * H, 1 + rng() * 2.4, 0, 6.3); ctx.fill();
      }
      ctx.globalAlpha = 0.55;
      for (let i = 0; i < 18; i++) star(ctx, rng() * W, rng() * H, 5 + rng() * 10, rng() * 3, i % 2 ? f.c1 : '#fff1c2');
      ctx.globalAlpha = 1;
      // Компас-роза в центре.
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.globalAlpha = 0.2; ctx.strokeStyle = f.ink;
      for (const rr0 of [Math.min(W, H) * 0.32, Math.min(W, H) * 0.24, Math.min(W, H) * 0.1]) {
        ctx.lineWidth = rr0 > 60 ? 4 : 3; ctx.beginPath(); ctx.arc(0, 0, rr0, 0, 6.3); ctx.stroke();
      }
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, len = Math.min(W, H) * (i % 2 ? 0.26 : 0.38);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      // Золотые монетки-блики по углам.
      for (const [x, y, rad] of [[52, H - 58, 26], [W - 64, 56, 22], [W - 98, H - 48, 16]]) {
        ctx.fillStyle = '#d9a33c'; ctx.globalAlpha = 0.42; ctx.beginPath(); ctx.arc(x, y + 4, rad, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#f6cf6a'; ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.3); ctx.fill();
        ctx.strokeStyle = '#b68026'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, rad * 0.68, 0, 6.3); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    // Общая лёгкая виньетка по краям пола.
    const vg = ctx.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(40,20,5,.12)'); vg.addColorStop(0.14, 'rgba(40,20,5,0)');
    vg.addColorStop(0.86, 'rgba(40,20,5,0)'); vg.addColorStop(1, 'rgba(40,20,5,.12)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    return c;
  }

  /* -------------------------- Этикетки и записки ------------------------- */
  function drawLabelTexture(text, bg, ink, seed) {
    const c = makeCanvas(768, 192), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 768, 192);
    ctx.save();
    ctx.shadowColor = 'rgba(30,15,5,.28)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    ctx.fillStyle = bg; rr(ctx, 16, 22, 736, 146, 26); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
    rr(ctx, 32, 37, 704, 116, 18); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    let size = 82;
    ctx.font = '800 ' + size + 'px Comfortaa, Nunito, Segoe UI, sans-serif';
    while (ctx.measureText(text).width > 660 && size > 38) {
      size -= 4; ctx.font = '800 ' + size + 'px Comfortaa, Nunito, Segoe UI, sans-serif';
    }
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 384, 98);
    return c;
  }

  function drawNoteTexture(text, bg, ink) {
    const c = makeCanvas(512, 360), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 360);
    ctx.save(); ctx.shadowColor = 'rgba(40,20,5,.25)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    ctx.fillStyle = bg; rr(ctx, 16, 16, 480, 328, 22); ctx.fill(); ctx.restore();
    // Линейки.
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.16; ctx.lineWidth = 3;
    for (let y = 150; y < 330; y += 44) { ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(468, y); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // Двустрочный текст.
    const words = String(text).split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > 12) { if (cur) lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
    }
    if (cur) lines.push(cur);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fs = lines.length > 1 ? 66 : 78;
    ctx.font = '800 ' + fs + 'px Nunito, Segoe UI, sans-serif';
    const startY = 180 - (lines.length - 1) * 40;
    lines.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, 256, startY + i * 82));
    // Лапка в уголке.
    paw(ctx, 422, 286, 1.25, 0.25, ink);
    return c;
  }

  /* ------------------- Город и парк вокруг коробки ---------------------- */
  const CITY_BASE = {
    night: false,
    yard: '#c2cf9a', yardAlt: '#b8c78f',
    grass: '#a9c57f', grassAlt: '#9dbb74', grassLine: 'rgba(255,255,255,.07)',
    plaza: '#f1e0be', plazaAlt: '#e7d2ac', joint: 'rgba(140,100,55,.28)', curb: '#d6bd92', plazaEdge: 'rgba(130,95,55,.5)',
    path: '#f8ecd2', pathEdge: 'rgba(140,105,60,.4)', pawPrint: '#c59562',
    water: '#88c6d0', waterHi: '#c4ebec', waterDeep: '#69aebc', waterEdge: '#ecdcbc', lily: '#6ea95a', lilyFlower: '#ffd9e2',
    road: '#8d9099', roadNoise: 'rgba(255,255,255,.045)', lane: '#f8eed8', roadEdge: 'rgba(40,40,50,.25)',
    sidewalk: '#eadcc1', sidewalkJoint: 'rgba(135,105,70,.30)', curbLight: '#fbf3e3',
    roofs: ['#d07a4f', '#e09a5f', '#b96a47', '#e3b06b', '#c98a5d'],
    walls: ['#f3e3c8', '#ecd5b2', '#f7ead2'],
    roofShadow: 'rgba(30,20,10,.30)', ridgeHi: 'rgba(255,244,220,.5)', ridgeLo: 'rgba(70,35,15,.32)',
    window: '#ffe9b0', windowLit: false,
    trees: ['#7fb35a', '#6ba24d', '#93c368', '#5c9646'], treeHi: '#b6dd86', treeShade: '#3f7a35', trunk: '#80593a',
    conifer: false, bushes: ['#6fa54d', '#82b65c', '#5c9445'],
    flowers: ['#ff8a5c', '#ffd166', '#fff1d6', '#f58aa1'],
    benchWood: '#b6794a', benchMetal: '#4f4a46',
    lampMetal: '#4a4038', lampGlow: '#ffe3a1', lampIntensity: 0.85, lampGlowAlpha: 0,
    cars: ['#e2644f', '#5a9bc9', '#f5c453', '#f4efe6', '#6bb38a'], carGlass: '#35424e', carLight: '#fff3c4',
    mapLabel: 'ПАРК «КОТОКОРОБКА»', mapLabelInk: '#5c6f3a', mapLabelShadow: 'rgba(255,250,230,.5)',
    yardTrees: ['#7fb35a', '#6ba24d', '#93c368', '#5c9646']
  };

  const CITY_THEMES = {
    cardboard: {
      yard: '#c8c896', yardAlt: '#bfc08c', grass: '#b7c47c', grassAlt: '#aab96f',
      plaza: '#f3e3c2', plazaAlt: '#e9d3ac', curb: '#d9bf93', path: '#f9edd4', pawPrint: '#c89258',
      roofs: ['#cf7a4e', '#dd955a', '#b96644', '#e2ac66', '#c98758'],
      walls: ['#f6e6ca', '#eed7b2', '#f9edd8'],
      trees: ['#e8b24a', '#e59a3e', '#d98a33', '#efc463'], treeHi: '#f8d88c', treeShade: '#b9732c', trunk: '#7b5330',
      bushes: ['#d99a3f', '#e7b24c', '#b97c36'],
      flowers: ['#ff8a5c', '#ffd166', '#fff1d6', '#f7a8c4'],
      mapLabel: 'ПАРК «КОТОКОРОБКА»', mapLabelInk: '#5f6b36',
      yardTrees: ['#e0a84a', '#d6933c', '#e8b95a', '#c98538']
    },
    wicker: {
      yard: '#c1d4a4', yardAlt: '#b7cb9a', grass: '#9fc57c', grassAlt: '#92ba70',
      plaza: '#f2e6c8', plazaAlt: '#e8d6b1', curb: '#d8c094', path: '#faf0d8', pawPrint: '#c49862',
      water: '#79c3d4', waterDeep: '#5aa9be', waterHi: '#b9e6ea', waterEdge: '#efe4c8',
      roofs: ['#e07e5a', '#f0a35f', '#6fa7a0', '#e6b866', '#c96f55'],
      walls: ['#f8ead2', '#efdab8', '#fbf1de'],
      trees: ['#6fae58', '#5f9f4e', '#8cc264', '#4f9145'], treeHi: '#a6d67c', treeShade: '#3f7a3a', trunk: '#7a5a3a',
      bushes: ['#5f9f4e', '#7ab55c', '#4f9145'],
      flowers: ['#ff8d7a', '#ffd166', '#ffffff', '#f7a8c4'],
      mapLabel: 'ЛЕТНИЙ ПАРК', mapLabelInk: '#4c6a32',
      yardTrees: ['#6fae58', '#5f9f4e', '#8cc264', '#4f9145']
    },
    wood: {
      yard: '#a8b9b3', yardAlt: '#9fb0ab', grass: '#8fae8c', grassAlt: '#83a281', grassLine: 'rgba(240,250,255,.07)',
      plaza: '#e3e0d8', plazaAlt: '#d5d2c9', joint: 'rgba(80,85,95,.3)', curb: '#bfc2c0', plazaEdge: 'rgba(70,80,90,.5)',
      path: '#eef0ea', pathEdge: 'rgba(80,90,100,.35)', pawPrint: '#7b8990',
      water: '#7fb2c7', waterDeep: '#5d94ad', waterHi: '#c3e5ee', waterEdge: '#e2e4e2',
      road: '#7f8892', sidewalk: '#dfe2e3', sidewalkJoint: 'rgba(80,90,100,.28)', curbLight: '#f4f5f4',
      roofs: ['#8a5a3b', '#a06a44', '#b07c50', '#6d7f8e', '#955a42', '#7d5b47'],
      walls: ['#ece7dc', '#ddd6c8', '#f4f0e8'],
      trees: ['#4f7d5f', '#3f6b50', '#5f8f6e', '#2f5a45'], treeHi: '#82b08e', treeShade: '#24483a', trunk: '#5a4030',
      conifer: true, bushes: ['#3f6b50', '#4f7d5f', '#5f8f6e'],
      flowers: ['#f0e9d8', '#9fc7e0', '#f4d27a'],
      benchWood: '#9a6a45', benchMetal: '#4a5058',
      cars: ['#c95b4e', '#5a86ad', '#e3c05a', '#e9e6df', '#6b9a86'],
      mapLabel: 'СОСНОВЫЙ КВАРТАЛ', mapLabelInk: '#3d5550', mapLabelShadow: 'rgba(240,250,250,.45)',
      yardTrees: ['#3f6b50', '#4f7d5f', '#5f8f6e', '#356050']
    },
    gift: {
      yard: '#dfe7d3', yardAlt: '#d5dfc9', grass: '#c6deba', grassAlt: '#bad5ad',
      plaza: '#fff1f3', plazaAlt: '#f8dde3', joint: 'rgba(190,120,140,.28)', curb: '#efc4cf', plazaEdge: 'rgba(190,110,130,.45)',
      path: '#fff7f2', pathEdge: 'rgba(200,120,140,.35)', pawPrint: '#ec9db1',
      water: '#a9dbe6', waterDeep: '#7fc3d4', waterHi: '#dcf4f7', waterEdge: '#fbe7ec', lily: '#7fc38f', lilyFlower: '#ffd9e2',
      road: '#b9aebf', sidewalk: '#fbeef0', sidewalkJoint: 'rgba(190,120,140,.25)', curbLight: '#fff8f8', lane: '#fff7f2',
      roofs: ['#ee9bb0', '#f4b6c4', '#c7a6dc', '#f6c98f', '#e78aa6'],
      walls: ['#fff6ee', '#fdeae6', '#fbeef7'],
      roofShadow: 'rgba(120,60,90,.25)', ridgeHi: 'rgba(255,255,255,.55)', ridgeLo: 'rgba(150,80,110,.28)',
      trees: ['#f3a6bd', '#f7bccb', '#e98aa8', '#f9c9d6'], treeHi: '#ffe0e8', treeShade: '#cf7d97', trunk: '#8a5e58',
      bushes: ['#f3a6bd', '#e98aa8', '#f9c9d6'],
      flowers: ['#ffffff', '#ffd166', '#ff9bb6', '#c7a6dc'],
      benchWood: '#f0b6c2', benchMetal: '#b4879b',
      cars: ['#ee9bb0', '#f6c98f', '#9ccfc9', '#fff6ee', '#c7a6dc'],
      mapLabel: 'ПАРК СЛАДОСТЕЙ', mapLabelInk: '#b0567a', mapLabelShadow: 'rgba(255,255,255,.6)',
      yardTrees: ['#f3a6bd', '#e98aa8', '#f9c9d6', '#f7bccb']
    },
    suitcase: {
      yard: '#bfd3a8', yardAlt: '#b4c99d', grass: '#a9cfa4', grassAlt: '#9cc397',
      plaza: '#f4e3c2', plazaAlt: '#ead2a9', curb: '#d8bd92', path: '#fbf0d8', pawPrint: '#c98b54',
      water: '#69c1d5', waterDeep: '#45a4be', waterHi: '#b7e9f0', waterEdge: '#f3e3c4', lily: '#58a86a', lilyFlower: '#fff0c2',
      roofs: ['#e9765b', '#f2a85a', '#5aa9b9', '#f4d06f', '#7fbf8a', '#ef8f6c'],
      walls: ['#fbf1dd', '#f3e2c6', '#fff7e8'],
      trees: ['#5fae62', '#4e9c5a', '#7cc272', '#448c54'], treeHi: '#a7db8a', treeShade: '#357a4a', trunk: '#9a7650',
      bushes: ['#5fae62', '#7cc272', '#4e9c5a'],
      flowers: ['#ff8d7a', '#ffd166', '#ffffff', '#6fc3d6'],
      benchWood: '#c88a56', benchMetal: '#56636b',
      cars: ['#e9765b', '#5aa9b9', '#f4d06f', '#f7f0e2', '#7fbf8a'],
      mapLabel: 'КУРОРТНЫЙ БУЛЬВАР', mapLabelInk: '#40674a',
      yardTrees: ['#5fae62', '#4e9c5a', '#7cc272', '#448c54']
    },
    treasure: {
      night: true,
      yard: '#22304a', yardAlt: '#1e2a42', grass: '#2c5450', grassAlt: '#264b47', grassLine: 'rgba(255,220,140,.06)',
      plaza: '#44547a', plazaAlt: '#3a496c', joint: 'rgba(240,195,93,.22)', curb: '#2b3854', plazaEdge: 'rgba(240,195,93,.5)',
      path: '#4e5e80', pathEdge: 'rgba(240,195,93,.4)', pawPrint: '#f0c35d',
      water: '#2b6d8b', waterDeep: '#1d5470', waterHi: '#7bc3da', waterEdge: '#c9a24a', lily: '#3f8f7e', lilyFlower: '#ffd97a',
      road: '#1f2a3f', roadNoise: 'rgba(255,220,140,.04)', lane: '#f0c35d', roadEdge: 'rgba(0,0,0,.35)',
      sidewalk: '#2f3e5a', sidewalkJoint: 'rgba(0,0,0,.32)', curbLight: '#56658a',
      roofs: ['#3c5177', '#4c6591', '#584a80', '#7c4a5a', '#2f4166', '#415a86'],
      walls: ['#2a3954', '#33425f', '#263450'],
      roofShadow: 'rgba(0,0,0,.45)', ridgeHi: 'rgba(255,220,140,.42)', ridgeLo: 'rgba(0,0,0,.45)',
      window: '#ffd97a', windowLit: true,
      trees: ['#2f6f68', '#3a8078', '#28605b', '#448c7e'], treeHi: '#6fb3a8', treeShade: '#1b3d3d', trunk: '#3c3444',
      bushes: ['#2f6f68', '#3a8078', '#28605b'],
      flowers: ['#ffd97a', '#f1c45c', '#f7e3a0', '#ffb45c'],
      benchWood: '#6b4a34', benchMetal: '#2a2f3d',
      lampMetal: '#1a2335', lampGlow: '#ffd97a', lampIntensity: 1.7, lampGlowAlpha: 0.34,
      cars: ['#e2b04a', '#c84f5c', '#5a7fb5', '#d9d2c0', '#4f9a86'], carGlass: '#131d30', carLight: '#fff0b8',
      mapLabel: 'ОСТРОВ СОКРОВИЩ', mapLabelInk: '#f0c35d', mapLabelShadow: 'rgba(0,0,0,.5)',
      yardTrees: ['#2f6f68', '#3a8078', '#448c7e', '#28605b']
    }
  };

  function cityPalette(themeId) {
    return Object.assign({}, CITY_BASE, CITY_THEMES[themeId] || {});
  }
  function mixHex(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ar = pa >> 16, ag = (pa >> 8) & 255, ab = pa & 255;
    const br = pb >> 16, bg = (pb >> 8) & 255, bb = pb & 255;
    const r = Math.round(ar + (br - ar) * t), g = Math.round(ag + (bg - ag) * t), bl = Math.round(ab + (bb - ab) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  /* Планировка: где стоят деревья, фонари, лавочки, пруд и дорожки. */
  function layoutCity(theme, cols, rows, seed) {
    const pal = cityPalette(theme.id);
    const wallT = theme.box.wallT;
    const hw = cols / 2 + wallT, hh = rows / 2 + wallT;
    const plazaX = hw + 0.82, plazaZ = hh + 0.82;
    const parkX = plazaX + 1.05, parkZ = plazaZ + 1.05;
    const walkIn = 0.30, roadW = 1.25, walkOut = 0.26;
    const roadOutX = parkX + walkIn + roadW, roadOutZ = parkZ + walkIn + roadW;
    const sideX = roadOutX + walkOut, sideZ = roadOutZ + walkOut;
    const blockX = sideX + 0.24, blockZ = sideZ + 0.24;
    const ext = 24, half = 12;
    const rng = seeded((seed ^ (cols * 73856093) ^ (rows * 19349663)) >>> 0);
    const labelHalf = Math.min(plazaX - 0.4, Math.max(1.45, pal.mapLabel.length * 0.118 + 0.35));
    const L = {
      pal, ext, half, hw, hh, wallT, plazaX, plazaZ, parkX, parkZ, roadOutX, roadOutZ, sideX, sideZ, blockX, blockZ,
      rPlaza: 0.65, rPark: 0.95, labelHalf, conifer: !!pal.conifer,
      mapSeed: (seed * 2654435761 + cols * 97 + rows * 131) >>> 0,
      pond: null, trees3d: [], treesFlat: [], bushes: [], flowers: [], lamps: [], benches: []
    };
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    const addSlot = (x, z) => {
      const r = rng();
      if (r < 0.56) {
        L.trees3d.push({ x, z, r: 0.34 + rng() * 0.1, h: 0.40 + rng() * 0.14, color: pick(pal.trees), conifer: L.conifer });
      } else if (r < 0.74) {
        L.treesFlat.push({ x, z, r: 0.28 + rng() * 0.08, conifer: L.conifer });
      } else if (r < 0.9) {
        const n = 1 + (rng() < 0.5 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          L.bushes.push({
            x: x + (rng() - 0.5) * 0.26, z: z + (rng() - 0.5) * 0.26, r: 0.115 + rng() * 0.06,
            c: rng() < 0.55 ? pick(pal.bushes) : pick(pal.flowers)
          });
        }
      } else {
        L.flowers.push({ x, z, r: 0.24 + rng() * 0.08, n: 7 + Math.floor(rng() * 4) });
      }
    };

    /* Уголки парка: два заняты реквизитом (СЗ и ЮВ), в двух других — пруд и дерево. */
    L.propCorners = [[-1, -1], [1, 1]];
    L.propCorners.forEach(([sx, sz]) => {
      L.flowers.push({ x: sx * (plazaX - 0.26), z: sz * (plazaZ - 0.26), r: 0.36, n: 9, pad: true });
    });
    const openCorners = rng() < 0.5 ? [[-1, 1], [1, -1]] : [[1, -1], [-1, 1]];
    const pc = openCorners[0], tc = openCorners[1];
    L.pond = { x: pc[0] * (plazaX + 0.28), z: pc[1] * (plazaZ + 0.28), rx: 0.27, rz: 0.25 };
    L.trees3d.push({ x: tc[0] * (plazaX + 0.28), z: tc[1] * (plazaZ + 0.28), r: 0.4, h: 0.5, color: pick(pal.trees), conifer: L.conifer, corner: true });
    L.bushes.push({ x: L.pond.x - pc[0] * 0.34, z: L.pond.z + pc[1] * 0.1, r: 0.14, c: pick(pal.bushes) });
    L.bushes.push({ x: L.pond.x + pc[0] * 0.1, z: L.pond.z - pc[1] * 0.34, r: 0.12, c: pick(pal.bushes) });
    L.flowers.push({ x: L.pond.x - pc[0] * 0.38, z: L.pond.z - pc[1] * 0.34, r: 0.2, n: 5 });

    /* Деревья вдоль левой и правой сторон парка (юг/север от дорожки). */
    const xBand = plazaX + 0.53;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const z0 = 0.72, z1 = plazaZ - 0.34;
        const n = Math.max(1, Math.round((z1 - z0) / 1.28) + 1);
        for (let k = 0; k < n; k++) {
          const t = n === 1 ? 0.5 : k / (n - 1);
          const z = sz * (z0 + (z1 - z0) * t + (rng() - 0.5) * 0.14);
          const x = sx * (xBand + (rng() - 0.5) * 0.08);
          addSlot(x, z);
        }
      }
    }
    /* Деревья вдоль верхней и нижней сторон парка. */
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) {
        const xStart = sz < 0 ? Math.min(labelHalf + 0.38, plazaX - 0.55) : 0.95;
        const xEnd = plazaX - 0.52;
        if (xEnd - xStart < 0.3) continue;
        const n = Math.max(1, Math.round((xEnd - xStart) / 1.28));
        for (let k = 0; k < n; k++) {
          const t = n === 1 ? 0.5 : k / (n - 1);
          const x = sx * (xStart + (xEnd - xStart) * t + (rng() - 0.5) * 0.12);
          const z = sz * (plazaZ + 0.53 + (rng() - 0.5) * 0.08);
          addSlot(x, z);
        }
      }
    }

    /* Фонари и лавочки на площади вокруг коробки. */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      L.lamps.push({ x: sx * (plazaX - 0.17), z: sz * plazaZ * 0.44 });
      L.benches.push({ x: sx * plazaX * 0.5, z: sz * (plazaZ - 0.25), rot: sz < 0 ? 0 : Math.PI });
    }
    return L;
  }

  /* --------------- Рисуем карту: кварталы, парк, площадь --------------- */
  function drawCityMap(theme, L) {
    const P = L.pal;
    const EXT = L.ext, SIZE = 2048, S = SIZE / EXT, HALF = SIZE / 2;
    const c = makeCanvas(SIZE, SIZE), ctx = c.getContext('2d');
    const X = (x) => HALF + x * S, Y = (z) => HALF + z * S, U = (u) => u * S;
    const rg = seeded(L.mapSeed >>> 0);
    const pick = (arr) => arr[Math.floor(rg() * arr.length)];
    const hexA = (hex, a) => { const p = parseInt(hex.slice(1), 16); return 'rgba(' + (p >> 16) + ',' + ((p >> 8) & 255) + ',' + (p & 255) + ',' + a + ')'; };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    /* Помощники в мировых координатах (x — вправо, z — вниз по экрану). */
    function rrPath(x0, z0, w, h, r) {
      const px = X(x0), py = Y(z0), pw = U(w), ph = U(h);
      const rad = Math.min(U(r), pw / 2, ph / 2);
      ctx.beginPath();
      ctx.moveTo(px + rad, py);
      ctx.arcTo(px + pw, py, px + pw, py + ph, rad);
      ctx.arcTo(px + pw, py + ph, px, py + ph, rad);
      ctx.arcTo(px, py + ph, px, py, rad);
      ctx.arcTo(px, py, px + pw, py, rad);
      ctx.closePath();
    }
    function rrFill(x0, z0, w, h, r, fill) { rrPath(x0, z0, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
    function rrCenterFill(cx, cz, w, h, r, fill) { rrFill(cx - w / 2, cz - h / 2, w, h, r, fill); }
    function rrCenterStroke(cx, cz, w, h, r, stroke, lw) {
      rrPath(cx - w / 2, cz - h / 2, w, h, r);
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, U(lw)); ctx.stroke();
    }
    function ellipseFill(x, z, rx, rz, fill, rot) {
      ctx.beginPath(); ctx.ellipse(X(x), Y(z), U(rx), U(rz), rot || 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    }
    function circleFill(x, z, r, fill) {
      ctx.beginPath(); ctx.arc(X(x), Y(z), U(r), 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    }
    function lineW(x1, z1, x2, z2, stroke, lw) {
      ctx.beginPath(); ctx.moveTo(X(x1), Y(z1)); ctx.lineTo(X(x2), Y(z2));
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, U(lw)); ctx.stroke();
    }
    function pawW(x, z, scale, rot, color, alpha) {
      ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
      paw(ctx, X(x), Y(z), scale, rot || 0, color); ctx.restore();
    }
    function flowerDots(x, z, r, n) {
      for (let i = 0; i < n; i++) {
        const a = rg() * Math.PI * 2, d = Math.sqrt(rg()) * r;
        const fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d * 0.86;
        const col = pick(P.flowers), rr0 = 0.042 + rg() * 0.032;
        circleFill(fx + 0.02, fz + 0.028, rr0 * 1.08, 'rgba(15,25,10,.22)');
        circleFill(fx, fz, rr0, col);
        circleFill(fx - rr0 * 0.26, fz - rr0 * 0.26, rr0 * 0.38, mixHex(col, '#ffffff', 0.6));
        circleFill(fx, fz, rr0 * 0.27, P.night ? '#fff3c4' : '#ffd166');
      }
    }
    function flatTree(x, z, r, forceConifer) {
      const conifer = forceConifer == null ? L.conifer : forceConifer;
      const base = pick(P.trees);
      ellipseFill(x + 0.13, z + 0.16, r * 1.02, r * 0.9, 'rgba(20,30,10,.2)');
      if (conifer) {
        circleFill(x, z, r, mixHex(base, P.treeShade, 0.35));
        circleFill(x - 0.02, z - 0.04, r * 0.7, mixHex(base, P.treeHi, 0.16));
        circleFill(x - 0.07, z - 0.09, r * 0.4, mixHex(base, P.treeHi, 0.42));
        ctx.strokeStyle = 'rgba(15,35,20,.28)'; ctx.lineWidth = Math.max(1, U(0.024));
        for (let k = 0; k < 5; k++) {
          const a = k * Math.PI * 2 / 5 + 0.3;
          ctx.beginPath(); ctx.moveTo(X(x), Y(z)); ctx.lineTo(X(x + Math.cos(a) * r * 0.92), Y(z + Math.sin(a) * r * 0.92)); ctx.stroke();
        }
      } else {
        circleFill(x, z, r, mixHex(base, P.treeShade, 0.16));
        circleFill(x - r * 0.16, z - r * 0.16, r * 0.8, base);
        circleFill(x - r * 0.28, z - r * 0.26, r * 0.46, mixHex(base, P.treeHi, 0.4));
        circleFill(x - r * 0.36, z - r * 0.34, r * 0.2, P.treeHi);
        circleFill(x + r * 0.1, z + r * 0.1, r * 0.1, mixHex(P.treeShade, '#000000', 0.1));
      }
      circleFill(x, z, r * 0.11, P.trunk);
    }
    function drawHouse(cx, cz, lx, lz, ridgeAxis) {
      const roof = pick(P.roofs), wall = pick(P.walls);
      const night = !!P.night;
      const hgt = 0.15 + rg() * 0.05;          // высота стен (2.5D-объём)
      const dx = hgt * 0.58, dz = hgt * 0.94;   // крыша сдвинута вверх-влево от основания
      const rcx = cx - dx / 2, rcz = cz - dz / 2;
      // 1. Мягкая длинная тень на землю (свет — сверху-слева).
      ctx.save();
      ctx.shadowColor = night ? 'rgba(0,0,0,.55)' : 'rgba(55,32,10,.36)';
      ctx.shadowBlur = U(0.10 + hgt * 0.45);
      ctx.shadowOffsetX = U(0.10 + dx * 0.7);
      ctx.shadowOffsetY = U(0.12 + dz * 0.8);
      rrCenterFill(cx, cz, lx + 0.02, lz + 0.02, 0.1, night ? 'rgba(12,18,36,.9)' : 'rgba(105,75,45,.9)');
      ctx.restore();

      // 2. Стены-основание: из-под крыши видны полосы снизу и справа.
      rrCenterFill(cx, cz, lx + 0.06, lz + 0.06, 0.11, wall);
      ctx.save();
      rrPath(cx - (lx + 0.06) / 2, cz - (lz + 0.06) / 2, lx + 0.06, lz + 0.06, 0.11);
      ctx.clip();
      // правая (восточная) стена в тени
      ctx.fillStyle = night ? 'rgba(0,0,0,.32)' : 'rgba(45,25,10,.22)';
      ctx.fillRect(X(cx + lx / 2 - dx * 0.75), Y(cz - lz / 2 - 0.08), U(dx * 0.75 + 0.14), U(lz + 0.2));
      // южная стена: тень от карниза сверху, светлее к низу
      const sg = ctx.createLinearGradient(0, Y(cz + lz / 2 - dz * 0.62), 0, Y(cz + lz / 2 + 0.04));
      sg.addColorStop(0, night ? 'rgba(0,0,0,.4)' : 'rgba(55,32,12,.34)');
      sg.addColorStop(0.62, 'rgba(0,0,0,0)');
      sg.addColorStop(1, night ? 'rgba(255,235,190,.10)' : 'rgba(255,250,235,.22)');
      ctx.fillStyle = sg;
      ctx.fillRect(X(cx - lx / 2 - 0.04), Y(cz + lz / 2 - dz * 0.62), U(lx + 0.12), U(dz * 0.62 + 0.08));
      ctx.restore();
      // цоколь
      rrCenterStroke(cx, cz, lx + 0.035, lz + 0.035, 0.1, night ? 'rgba(0,0,0,.45)' : 'rgba(60,40,25,.34)', 0.026);

      // 3. Окна и дверь на южной стене.
      const sh = (cz + lz / 2 + 0.03) - (rcz + lz / 2);
      if (sh > 0.05) {
        const wy = rcz + lz / 2 + sh * 0.52;
        const nw = Math.max(1, Math.round(lx / 0.5));
        const door = Math.floor(rg() * nw);
        const dd = mixHex(roof, '#2c1a10', 0.66);
        for (let k = 0; k < nw; k++) {
          const wx = cx - lx * 0.37 + (k + 0.5) * (lx * 0.74 / nw);
          if (k === door && rg() < 0.82) {
            rrCenterFill(wx, wy - sh * 0.06, 0.112, sh * 0.84, 0.02, dd);
            rrCenterStroke(wx, wy - sh * 0.06, 0.112, sh * 0.84, 0.02, 'rgba(20,12,8,.45)', 0.016);
            circleFill(wx + 0.03, wy - sh * 0.06, 0.013, P.window);
          } else {
            rrCenterFill(wx, wy, 0.1, sh * 0.6, 0.018, P.window);
            rrCenterStroke(wx, wy, 0.1, sh * 0.6, 0.018, 'rgba(35,22,12,.52)', 0.017);
            if (P.windowLit) circleFill(wx, wy, 0.13, hexA(P.window, 0.18));
          }
        }
      }

      // 4. Крыша с черепицей и скатами.
      rrCenterFill(rcx, rcz, lx, lz, 0.09, roof);
      ctx.save();
      rrPath(rcx - lx / 2, rcz - lz / 2, lx, lz, 0.09);
      ctx.clip();
      ctx.lineWidth = Math.max(1, U(0.018));
      if (ridgeAxis === 'x') {
        // ряды черепицы поперёк ската
        ctx.strokeStyle = 'rgba(35,18,8,.11)';
        for (let zz = rcz - lz / 2 + 0.2; zz < rcz + lz / 2; zz += 0.2) {
          ctx.beginPath(); ctx.moveTo(X(rcx - lx / 2), Y(zz)); ctx.lineTo(X(rcx + lx / 2), Y(zz)); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(35,18,8,.08)';
        let row = 0;
        for (let zz = rcz - lz / 2; zz < rcz + lz / 2 - 0.02; zz += 0.2, row++) {
          for (let xx = rcx - lx / 2 + (row % 2 ? 0.13 : 0.26); xx < rcx + lx / 2; xx += 0.26) {
            ctx.beginPath(); ctx.moveTo(X(xx), Y(Math.max(rcz - lz / 2, zz))); ctx.lineTo(X(xx), Y(Math.min(rcz + lz / 2, zz + 0.2))); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(X(rcx - lx / 2), Y(rcz - lz / 2), U(lx), U(lz / 2));
        ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(X(rcx - lx / 2), Y(rcz), U(lx), U(lz / 2));
        lineW(rcx - lx / 2 + 0.05, rcz, rcx + lx / 2 - 0.05, rcz, P.ridgeHi, 0.045);
        lineW(rcx - lx / 2 + 0.05, rcz + 0.042, rcx + lx / 2 - 0.05, rcz + 0.042, P.ridgeLo, 0.024);
      } else {
        ctx.strokeStyle = 'rgba(35,18,8,.11)';
        for (let xx = rcx - lx / 2 + 0.2; xx < rcx + lx / 2; xx += 0.2) {
          ctx.beginPath(); ctx.moveTo(X(xx), Y(rcz - lz / 2)); ctx.lineTo(X(xx), Y(rcz + lz / 2)); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(35,18,8,.08)';
        let row = 0;
        for (let xx = rcx - lx / 2; xx < rcx + lx / 2 - 0.02; xx += 0.2, row++) {
          for (let zz = rcz - lz / 2 + (row % 2 ? 0.13 : 0.26); zz < rcz + lz / 2; zz += 0.26) {
            ctx.beginPath(); ctx.moveTo(X(Math.max(rcx - lx / 2, xx)), Y(zz)); ctx.lineTo(X(Math.min(rcx + lx / 2, xx + 0.2)), Y(zz)); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(X(rcx - lx / 2), Y(rcz - lz / 2), U(lx / 2), U(lz));
        ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(X(rcx), Y(rcz - lz / 2), U(lx / 2), U(lz));
        lineW(rcx, rcz - lz / 2 + 0.05, rcx, rcz + lz / 2 - 0.05, P.ridgeHi, 0.045);
        lineW(rcx + 0.042, rcz - lz / 2 + 0.05, rcx + 0.042, rcz + lz / 2 - 0.05, P.ridgeLo, 0.024);
      }
      // объёмный градиент крыши (свет слева-сверху, тень справа-снизу)
      const hg = ctx.createLinearGradient(X(rcx - lx / 2), Y(rcz - lz / 2), X(rcx + lx / 2), Y(rcz + lz / 2));
      hg.addColorStop(0, 'rgba(255,255,255,.20)'); hg.addColorStop(0.4, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(0,0,0,.18)');
      ctx.fillStyle = hg; ctx.fillRect(X(rcx - lx / 2), Y(rcz - lz / 2), U(lx), U(lz));
      ctx.restore();
      rrCenterStroke(rcx, rcz, lx, lz, 0.09, 'rgba(30,20,10,.44)', 0.028);
      // светлая кромка карниза по верхнему краю крыши
      lineW(rcx - lx / 2 + 0.06, rcz - lz / 2 + 0.022, rcx + lx / 2 - 0.06, rcz - lz / 2 + 0.022, 'rgba(255,255,255,.24)', 0.03);

      // 5. Труба с объёмом и тенью.
      const chx = rcx + (rg() - 0.5) * lx * 0.44, chz = rcz + (rg() < 0.5 ? -1 : 1) * lz * 0.2;
      rrCenterFill(chx + 0.045, chz + 0.055, 0.17, 0.17, 0.03, 'rgba(0,0,0,.26)');
      rrCenterFill(chx, chz, 0.16, 0.16, 0.03, mixHex(roof, wall, 0.6));
      rrCenterFill(chx - 0.018, chz - 0.018, 0.105, 0.105, 0.022, 'rgba(0,0,0,.3)');
      rrCenterStroke(chx, chz, 0.16, 0.16, 0.03, 'rgba(30,20,10,.42)', 0.02);

      // 6. Световые окна на скатах + переплёт.
      const winN = lx * lz > 4.6 ? 2 : 1;
      for (let k = 0; k < winN; k++) {
        const wx = rcx + (ridgeAxis === 'x' ? (k ? 1 : -1) * lx * 0.24 : (rg() < 0.5 ? -1 : 1) * lx * 0.21);
        const wz = rcz + (ridgeAxis === 'x' ? (rg() < 0.5 ? -1 : 1) * lz * 0.21 : (k ? 1 : -1) * lz * 0.24);
        const sw = ridgeAxis === 'x' ? 0.2 : 0.135, sd = ridgeAxis === 'x' ? 0.135 : 0.2;
        if (P.windowLit) circleFill(wx, wz, 0.19, hexA(P.window, 0.22));
        rrCenterFill(wx + 0.016, wz + 0.022, sw + 0.035, sd + 0.035, 0.035, 'rgba(25,15,8,.28)');
        rrCenterFill(wx, wz, sw, sd, 0.035, P.window);
        rrCenterStroke(wx, wz, sw, sd, 0.035, 'rgba(40,25,15,.42)', 0.022);
        lineW(wx - sw * 0.46, wz, wx + sw * 0.46, wz, 'rgba(90,60,35,.45)', 0.018);
        lineW(wx, wz - sd * 0.46, wx, wz + sd * 0.46, 'rgba(90,60,35,.45)', 0.018);
      }
      // вентиляционная «нашлёпка» на крыше
      if (rg() < 0.6) {
        const vx = rcx + (rg() - 0.5) * lx * 0.46, vz = rcz + (rg() - 0.5) * lz * 0.4;
        circleFill(vx + 0.022, vz + 0.03, 0.062, 'rgba(0,0,0,.2)');
        circleFill(vx, vz, 0.058, mixHex(roof, '#ffffff', 0.34));
        circleFill(vx - 0.014, vz - 0.014, 0.03, mixHex(roof, '#000000', 0.28));
      }
    }
    // Стрелка разметки по направлению (dx, dz).
    function drawLaneArrow(x, z, dx, dz, color) {
      const px = -dz, pz = dx, L = 0.32, W = 0.115;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(X(x + dx * L), Y(z + dz * L));
      ctx.lineTo(X(x + dx * L * 0.12 + px * W), Y(z + dz * L * 0.12 + pz * W));
      ctx.lineTo(X(x + dx * L * 0.12 + px * W * 0.4), Y(z + dz * L * 0.12 + pz * W * 0.4));
      ctx.lineTo(X(x - dx * L * 0.82 + px * W * 0.4), Y(z - dz * L * 0.82 + pz * W * 0.4));
      ctx.lineTo(X(x - dx * L * 0.82 - px * W * 0.4), Y(z - dz * L * 0.82 - pz * W * 0.4));
      ctx.lineTo(X(x + dx * L * 0.12 - px * W * 0.4), Y(z + dz * L * 0.12 - pz * W * 0.4));
      ctx.lineTo(X(x + dx * L * 0.12 - px * W), Y(z + dz * L * 0.12 - pz * W));
      ctx.closePath(); ctx.fill();
    }
    // Светофорная тумба на углу перехода.
    function drawSignal(x, z, greenOn) {
      circleFill(x + 0.035, z + 0.045, 0.09, 'rgba(20,15,10,.3)');
      circleFill(x, z, 0.072, P.lampMetal);
      circleFill(x - 0.016, z - 0.016, 0.052, mixHex(P.lampMetal, '#ffffff', 0.3));
      circleFill(x, z, 0.038, greenOn ? '#6fe08a' : '#ff6b5e');
      circleFill(x, z, 0.072, hexA(greenOn ? '#6fe08a' : '#ff6b5e', greenOn ? 0.22 : 0.16));
      circleFill(x - 0.01, z - 0.01, 0.014, 'rgba(255,255,255,.6)');
    }
    // Крышка люка.
    function drawManhole(x, z) {
      circleFill(x + 0.028, z + 0.034, 0.115, 'rgba(0,0,0,.26)');
      circleFill(x, z, 0.105, mixHex(P.road, '#000000', 0.3));
      ctx.strokeStyle = hexA(P.lane, 0.34); ctx.lineWidth = Math.max(1, U(0.022));
      ctx.beginPath(); ctx.arc(X(x), Y(z), U(0.08), 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 3; k++) lineW(x - 0.055, z - 0.03 + k * 0.03, x + 0.055, z - 0.03 + k * 0.03, hexA(P.lane, 0.22), 0.016);
    }
    // Пучок травы.
    function grassTuft(x, z, s, tone) {
      ctx.strokeStyle = tone; ctx.lineWidth = Math.max(1, U(0.022));
      ctx.beginPath();
      for (let k = -1; k <= 1; k++) {
        ctx.moveTo(X(x + k * s * 0.28), Y(z + s * 0.22));
        ctx.lineTo(X(x + k * s * 0.55), Y(z - s * (0.55 - Math.abs(k) * 0.18)));
      }
      ctx.stroke();
    }

    /* --- 1. Земля кварталов и дома --- */
    ctx.fillStyle = P.yard; ctx.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 80; i++) {
      ctx.globalAlpha = 0.4;
      ellipseFill((rg() - 0.5) * EXT, (rg() - 0.5) * EXT, 0.7 + rg() * 1.3, 0.5 + rg() * 0.9, P.yardAlt);
    }
    ctx.globalAlpha = 1;
    const yardTreesFlat = [];
    const mapPt = (u, v, vertical, sign) => (vertical ? { x: sign * u, z: v } : { x: v, z: sign * u });
    function strip(vertical, sign) {
      const edge = vertical ? L.blockX : L.blockZ;
      const maxU = L.half - 0.22, limit = L.half - 0.3;
      for (let col = 0; col < 4; col++) {
        const u0 = edge + col * 2.86;
        if (u0 + 1.55 > maxU) break;
        const d = Math.min(2.14 + rg() * 0.3, maxU - u0);
        const segs = (vertical && col === 0) ? [[-limit, -0.52], [0.52, limit]] : [[-limit, limit]];
        for (const seg of segs) {
          let v = seg[0] + rg() * 0.35, guard = 0;
          while (v < seg[1] - 0.95 && guard++ < 40) {
            const w = 1.26 + rg() * 0.62;
            if (v + w > seg[1]) break;
            if (col === 0 && rg() < 0.12) {
              const p = mapPt(edge + 0.62, v + w / 2, vertical, sign);
              yardTreesFlat.push({ x: p.x, z: p.z, r: 0.3 + rg() * 0.08 });
              v += w + 0.3 + rg() * 0.2;
              continue;
            }
            const uc = u0 + d / 2 + (rg() - 0.5) * 0.08, vc = v + w / 2;
            const p = mapPt(uc, vc, vertical, sign);
            const ridge = vertical ? (rg() < 0.7 ? 'x' : 'z') : (rg() < 0.7 ? 'z' : 'x');
            drawHouse(p.x, p.z, vertical ? d : w, vertical ? w : d, ridge);
            if (col === 0) {
              const a = mapPt(edge + 0.02, vc, vertical, sign), b = mapPt(u0 + 0.1, vc, vertical, sign);
              rrFill(Math.min(a.x, b.x) - 0.11, Math.min(a.z, b.z) - 0.11, Math.abs(b.x - a.x) + 0.22, Math.abs(b.z - a.z) + 0.22, 0.07, P.path);
            }
            v += w + 0.3 + rg() * 0.34;
            if (v < seg[1] - 0.5 && rg() < 0.62) {
              const gv = v - 0.16 - rg() * 0.06;
              const gu = col === 0 ? edge + 0.52 + rg() * 0.12 : u0 + d + 0.2;
              const p2 = mapPt(gu, gv, vertical, sign);
              if (Math.abs(p2.x) < L.half - 0.35 && Math.abs(p2.z) < L.half - 0.35) yardTreesFlat.push({ x: p2.x, z: p2.z, r: 0.2 + rg() * 0.1 });
            }
          }
        }
      }
    }
    strip(true, -1); strip(true, 1); strip(false, -1); strip(false, 1);

    /* --- 2. Дороги, тротуары, разметка, машины --- */
    const R = L.rPark;
    rrCenterFill(0, 0, 2 * L.sideX, 2 * L.sideZ, R + 1.81, P.sidewalk);
    rrCenterFill(0, 0, 2 * L.roadOutX, 2 * L.roadOutZ, R + 1.55, P.road);
    // Тротуарная плитка на внешнем кольце.
    const straightZ = L.parkZ - R - 0.02, straightX = L.parkX - R - 0.02;
    for (let z = -straightZ; z <= straightZ + 1e-6; z += 0.44) {
      for (const sx of [-1, 1]) lineW(sx * L.roadOutX, z, sx * L.sideX, z, P.sidewalkJoint, 0.024);
    }
    for (let x = -straightX; x <= straightX + 1e-6; x += 0.44) {
      for (const sz of [-1, 1]) lineW(x, sz * L.roadOutZ, x, sz * L.sideZ, P.sidewalkJoint, 0.024);
    }
    // Внутренний тротуар (между парком и дорогой).
    rrCenterFill(0, 0, 2 * (L.parkX + 0.30), 2 * (L.parkZ + 0.30), R + 0.30, P.sidewalk);
    for (let z = -straightZ; z <= straightZ + 1e-6; z += 0.44) {
      for (const sx of [-1, 1]) lineW(sx * L.parkX, z, sx * (L.parkX + 0.3), z, P.sidewalkJoint, 0.024);
    }
    for (let x = -straightX; x <= straightX + 1e-6; x += 0.44) {
      for (const sz of [-1, 1]) lineW(x, sz * L.parkZ, x, sz * (L.parkZ + 0.3), P.sidewalkJoint, 0.024);
    }
    // Бордюры.
    rrCenterStroke(0, 0, 2 * L.roadOutX + 0.02, 2 * L.roadOutZ + 0.02, R + 1.57, P.curbLight, 0.05);
    rrCenterStroke(0, 0, 2 * (L.parkX + 0.31), 2 * (L.parkZ + 0.31), R + 0.32, P.curbLight, 0.05);
    rrCenterStroke(0, 0, 2 * L.roadOutX, 2 * L.roadOutZ, R + 1.55, P.roadEdge, 0.03);
    rrCenterStroke(0, 0, 2 * (L.parkX + 0.30), 2 * (L.parkZ + 0.30), R + 0.30, P.roadEdge, 0.03);
    // Осевая прерывистая линия.
    ctx.save();
    rrPath(-(L.parkX + 0.925), -(L.parkZ + 0.925), 2 * (L.parkX + 0.925), 2 * (L.parkZ + 0.925), R + 0.925);
    ctx.setLineDash([U(0.34), U(0.3)]); ctx.lineWidth = U(0.055); ctx.strokeStyle = P.lane; ctx.globalAlpha = 0.9; ctx.stroke();
    ctx.restore();
    // Зебры.
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = -0.315 + i * 0.14;
        const xa = L.parkX + 0.4, xb = L.roadOutX - 0.07;
        rrFill(sx > 0 ? xa : -xb, z, xb - xa, 0.072, 0.025, P.lane);
      }
    }
    for (const sz of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = -0.315 + i * 0.14;
        const za = L.parkZ + 0.4, zb = L.roadOutZ - 0.07;
        rrFill(x, sz > 0 ? za : -zb, 0.072, zb - za, 0.025, P.lane);
      }
    }
    // Стоп-линии перед переходами.
    ctx.save();
    ctx.globalAlpha = 0.82;
    for (const sx of [-1, 1]) {
      const xa = L.parkX + 0.36, xw = L.roadOutX - 0.07 - xa;
      for (const zz of [-0.44, 0.345]) rrFill(sx > 0 ? xa : -(xa + xw), zz, xw, 0.055, 0.02, P.lane);
    }
    for (const sz of [-1, 1]) {
      const za = L.parkZ + 0.36, zh = L.roadOutZ - 0.07 - za;
      for (const xx of [-0.44, 0.345]) rrFill(xx, sz > 0 ? za : -(za + zh), 0.055, zh, 0.02, P.lane);
    }
    ctx.restore();

    // Разметка-стрелки по полосам (внутренняя — по часовой, внешняя — против).
    const hxLane = L.parkX + 0.925, hzLane = L.parkZ + 0.925;
    ctx.save();
    ctx.globalAlpha = 0.7;
    for (const sgn of [-1, 1]) {
      for (const tt of [-2.2, 2.0]) {
        if (Math.abs(tt) < 1.2 || Math.abs(tt) > straightZ - 0.6) continue;
        drawLaneArrow(sgn * (hxLane - 0.31), tt, 0, sgn, P.lane);
        drawLaneArrow(sgn * (hxLane + 0.31), tt, 0, -sgn, P.lane);
      }
      for (const tt of [-2.0, 2.2]) {
        if (Math.abs(tt) < 1.2 || Math.abs(tt) > straightX - 0.6) continue;
        drawLaneArrow(tt, sgn * (hzLane - 0.31), -sgn, 0, P.lane);
        drawLaneArrow(tt, sgn * (hzLane + 0.31), sgn, 0, P.lane);
      }
    }
    ctx.restore();

    // Заплатки и потёртости асфальта.
    for (let i = 0; i < 9; i++) {
      const side = i % 4;
      const sgn = side === 0 || side === 2 ? -1 : 1;
      const span = side < 2 ? straightZ : straightX;
      const tt = (rg() * 2 - 1) * span * 0.86;
      if (Math.abs(tt) < 1.3) continue;
      const lane = (side < 2 ? hxLane : hzLane) + (rg() < 0.5 ? -0.31 : 0.31);
      const px = side < 2 ? sgn * lane : tt, pz = side < 2 ? tt : sgn * lane;
      const along = 0.7 + rg() * 0.55, across = 0.3 + rg() * 0.14;
      rrCenterFill(px, pz, side < 2 ? across : along, side < 2 ? along : across, 0.1, rg() < 0.55 ? P.roadNoise : 'rgba(0,0,0,.10)');
    }
    // Люки на проезжей части.
    for (const sgn of [-1, 1]) {
      const tz = Math.min(straightZ - 0.8, 2.6);
      drawManhole(sgn * (hxLane + 0.31), -sgn * tz);
      drawManhole(sgn * 0.62, sgn * (hzLane - 0.31));
    }
    // Дождеприёмники у внутренних бордюров.
    for (const side of [-1, 1]) {
      for (let tt = -straightZ + 0.8; tt < straightZ - 0.6; tt += 2.3) {
        if (Math.abs(tt) < 0.7) continue;
        const dxc = side * (L.parkX + 0.37);
        rrCenterFill(dxc, tt, 0.15, 0.3, 0.035, 'rgba(18,20,26,.5)');
        for (let k = -1; k <= 1; k++) lineW(dxc + k * 0.036, tt - 0.11, dxc + k * 0.036, tt + 0.11, 'rgba(200,200,205,.28)', 0.016);
      }
      for (let tt = -straightX + 0.8; tt < straightX - 0.6; tt += 2.3) {
        if (Math.abs(tt) < 0.7) continue;
        const dzc = side * (L.parkZ + 0.37);
        rrCenterFill(tt, dzc, 0.3, 0.15, 0.035, 'rgba(18,20,26,.5)');
        for (let k = -1; k <= 1; k++) lineW(tt - 0.11, dzc + k * 0.036, tt + 0.11, dzc + k * 0.036, 'rgba(200,200,205,.28)', 0.016);
      }
    }
    // Светофоры у переходов.
    for (const sgn of [-1, 1]) {
      drawSignal(sgn * (L.parkX + 0.2), -0.62, sgn > 0);
      drawSignal(sgn * (L.roadOutX + 0.13), 0.52, sgn < 0);
      drawSignal(-0.62, sgn * (L.parkZ + 0.2), sgn > 0);
      drawSignal(0.52, sgn * (L.roadOutZ + 0.13), sgn < 0);
    }
    for (const tr of yardTreesFlat) flatTree(tr.x, tr.z, tr.r);

    /* --- 3. Парк: газон, пруд, деревья, клумбы, надпись --- */
    rrCenterFill(0, 0, 2 * L.parkX, 2 * L.parkZ, R, P.grass);
    ctx.save();
    rrPath(-L.parkX, -L.parkZ, 2 * L.parkX, 2 * L.parkZ, R); ctx.clip();
    for (let x = -L.parkX; x < L.parkX; x += 0.62) { ctx.fillStyle = P.grassLine; ctx.fillRect(X(x), Y(-L.parkZ), U(0.31), U(2 * L.parkZ)); }
    // Мягкие пятна газона.
    for (let i = 0; i < 16; i++) {
      ctx.globalAlpha = 0.35;
      ellipseFill((rg() - 0.5) * 2 * L.parkX, (rg() - 0.5) * 2 * L.parkZ, 0.3 + rg() * 0.45, 0.22 + rg() * 0.32, P.grassAlt);
    }
    ctx.globalAlpha = 1;
    rrPath(-L.parkX, -L.parkZ, 2 * L.parkX, 2 * L.parkZ, R);
    ctx.strokeStyle = 'rgba(20,45,15,.18)'; ctx.lineWidth = U(0.14); ctx.stroke();
    ctx.restore();

    // Травяные пучки по газону парка (живая фактура газона).
    (function drawGrassTufts() {
      const tuftDark = hexA(mixHex(P.grass, P.treeShade || '#3f6b35', 0.42), 0.62);
      const tuftLight = hexA('#ffffff', 0.17);
      for (let i = 0; i < 95; i++) {
        const x = (rg() * 2 - 1) * (L.parkX - 0.16), z = (rg() * 2 - 1) * (L.parkZ - 0.16);
        if (Math.abs(x) < L.plazaX + 0.16 && Math.abs(z) < L.plazaZ + 0.16) continue;
        if (L.pond) { const qx = (x - L.pond.x) / (L.pond.rx + 0.15), qz = (z - L.pond.z) / (L.pond.rz + 0.15); if (qx * qx + qz * qz < 1) continue; }
        let onBed = false;
        for (const fl of L.flowers) { if (Math.hypot(x - fl.x, z - fl.z) < fl.r + 0.05) { onBed = true; break; } }
        if (onBed) continue;
        grassTuft(x, z, 0.085 + rg() * 0.055, rg() < 0.5 ? tuftDark : tuftLight);
      }
    })();

    // Пруд в одном из уголков парка.
    if (L.pond) {
      const pd = L.pond;
      ellipseFill(pd.x + 0.04, pd.z + 0.06, pd.rx + 0.1, pd.rz + 0.1, 'rgba(15,25,10,.2)');
      ellipseFill(pd.x, pd.z, pd.rx + 0.075, pd.rz + 0.075, P.waterEdge);
      ellipseFill(pd.x, pd.z, pd.rx, pd.rz, P.water);
      const g = ctx.createRadialGradient(X(pd.x - pd.rx * 0.3), Y(pd.z - pd.rz * 0.3), U(pd.rx * 0.08), X(pd.x), Y(pd.z), U(pd.rx * 1.18));
      g.addColorStop(0, P.waterHi); g.addColorStop(0.5, P.water); g.addColorStop(1, P.waterDeep);
      ctx.save(); ctx.beginPath(); ctx.ellipse(X(pd.x), Y(pd.z), U(pd.rx), U(pd.rz), 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(15,45,55,.28)'; ctx.lineWidth = U(0.028); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = U(0.034);
      ctx.beginPath(); ctx.ellipse(X(pd.x - pd.rx * 0.16), Y(pd.z - pd.rz * 0.14), U(pd.rx * 0.5), U(pd.rz * 0.44), 0, Math.PI * 1.05, Math.PI * 1.62); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = U(0.026);
      ctx.beginPath(); ctx.ellipse(X(pd.x + pd.rx * 0.2), Y(pd.z + pd.rz * 0.2), U(pd.rx * 0.36), U(pd.rz * 0.3), 0, 0.1, 0.8); ctx.stroke();
      ctx.restore();
      for (const [dx, dz, lr] of [[-0.42, 0.18, 0.068], [0.3, -0.34, 0.055], [0.16, 0.3, 0.045]]) {
        const lx = pd.x + dx * pd.rx, lz = pd.z + dz * pd.rz;
        circleFill(lx, lz, lr, P.lily);
        ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.moveTo(X(lx), Y(lz)); ctx.arc(X(lx), Y(lz), U(lr), 0.2, 0.9); ctx.closePath(); ctx.fill();
        circleFill(lx - lr * 0.2, lz - lr * 0.15, lr * 0.34, P.lilyFlower);
      }
      // Камыши.
      for (let k = 0; k < 5; k++) {
        const a = -2.4 + k * 0.22;
        const rx0 = pd.x + Math.cos(a) * (pd.rx + 0.04), rz0 = pd.z + Math.sin(a) * (pd.rz + 0.04);
        lineW(rx0, rz0, rx0 + (rg() - 0.5) * 0.04, rz0 - 0.1, P.lily, 0.03);
      }
    }

    // Клумбы и цветы в парке.
    for (const fl of L.flowers) {
      if (fl.pad) {
        ellipseFill(fl.x + 0.04, fl.z + 0.05, fl.r * 1.02, fl.r * 0.9, 'rgba(15,25,10,.2)');
        ellipseFill(fl.x, fl.z, fl.r, fl.r * 0.88, mixHex(P.grass, P.grassAlt, 0.7));
        ctx.beginPath(); ctx.ellipse(X(fl.x), Y(fl.z), U(fl.r), U(fl.r * 0.88), 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = U(0.03); ctx.stroke();
        flowerDots(fl.x, fl.z, fl.r * 0.82, fl.n);
      } else {
        ellipseFill(fl.x, fl.z, fl.r * 0.9, fl.r * 0.72, 'rgba(30,55,20,.16)');
        flowerDots(fl.x, fl.z, fl.r, fl.n);
      }
    }
    // Плоские деревья парка (нарисованные) и тени объёмных деревьев.
    for (const tr of L.treesFlat) flatTree(tr.x, tr.z, tr.r);
    for (const tr of L.trees3d) ellipseFill(tr.x + 0.13, tr.z + 0.16, tr.r * 0.95, tr.r * 0.82, 'rgba(15,25,10,.24)');

    // Название парка на верхней лужайке.
    (function drawMapLabel() {
      const text = P.mapLabel;
      const availW = Math.min(2 * L.labelHalf, 6.4) * S;
      let fs = Math.round(U(0.36));
      const font = (sz) => '800 ' + sz + 'px Comfortaa, Nunito, "Segoe UI", sans-serif';
      ctx.save();
      ctx.font = font(fs);
      while (ctx.measureText(text).width > availW && fs > 11) { fs -= 1; ctx.font = font(fs); }
      if ('letterSpacing' in ctx) ctx.letterSpacing = Math.round(fs * 0.07) + 'px';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const zt = -(L.plazaZ + 0.53);
      ctx.fillStyle = P.mapLabelShadow; ctx.fillText(text, X(0) + 1.5, Y(zt) + 2.5);
      ctx.fillStyle = P.mapLabelInk; ctx.globalAlpha = 0.94; ctx.fillText(text, X(0), Y(zt));
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.restore();
    })();

    /* --- 4. Дорожки и кошачьи следы от коробки к городу --- */
    // Дорожки от площади через парк к переходам.
    for (const sx of [-1, 1]) {
      const xa = L.plazaX - 0.04, xb = L.parkX + 0.34;
      rrFill(sx > 0 ? xa : -xb, -0.2, xb - xa, 0.4, 0.1, P.path);
      rrCenterStroke(sx * (xa + xb) / 2, 0, xb - xa, 0.4, 0.1, P.pathEdge, 0.028);
      // Дорожка по внешнему тротуару и переулок в квартале.
      const stA = L.roadOutX, stB = L.sideX + 0.24;
      rrFill(sx > 0 ? stA - 0.04 : -stB, -0.2, stB - stA + 0.04, 0.4, 0.08, P.path);
      const laneXa = L.sideX - 0.02, laneXb = L.half;
      rrFill(sx > 0 ? laneXa : -laneXb, -0.2, laneXb - laneXa, 0.4, 0.06, P.path);
      lineW(sx * laneXa, 0.2, sx * laneXb, 0.2, P.pathEdge, 0.028);
      lineW(sx * laneXa, -0.2, sx * laneXb, -0.2, P.pathEdge, 0.028);
    }
    // Следы лап: от дверей коробки по дорожкам наружу (и к городу).
    for (const sx of [-1, 1]) {
      let k = 0;
      const rot = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (let d = L.hw + 0.02; d < L.half - 0.45; d += 0.5, k++) {
        if (d > L.plazaX - 0.3 && d < L.plazaX + 0.16) continue;
        if (d > L.parkX - 0.22 && d < L.parkX + 0.42) continue;
        if (d > L.roadOutX - 0.5 && d < L.roadOutX + 0.16) continue;
        pawW(sx * d, k % 2 ? 0.055 : -0.055, 0.74, rot, P.pawPrint, 0.78);
      }
      // «Вход» на площадь у стенки коробки.
      pawW(sx * (L.hw + 0.34), 0.34, 0.7, rot + 0.5 * sx, P.pawPrint, 0.6);
      pawW(sx * (L.hw + 0.52), -0.36, 0.7, rot - 0.4 * sx, P.pawPrint, 0.6);
    }

    /* --- 5. Площадь вокруг коробки (коробка — часть карты) --- */
    rrCenterFill(0, 0, 2 * L.plazaX, 2 * L.plazaZ, L.rPlaza, P.plaza);
    ctx.save();
    rrPath(-L.plazaX, -L.plazaZ, 2 * L.plazaX, 2 * L.plazaZ, L.rPlaza); ctx.clip();
    const tile = 0.56;
    for (let ix = 0, x = -L.plazaX + 0.22; x < L.plazaX; x += tile, ix++) {
      for (let iz = 0, z = -L.plazaZ + 0.22; z < L.plazaZ; z += tile, iz++) {
        if ((ix + iz) % 2 === 0) { ctx.fillStyle = P.plazaAlt; ctx.globalAlpha = 0.42; ctx.fillRect(X(x), Y(z), U(tile), U(tile)); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = P.joint; ctx.lineWidth = Math.max(1, U(0.026));
    for (let x = -L.plazaX + 0.22; x < L.plazaX; x += tile) { ctx.beginPath(); ctx.moveTo(X(x), Y(-L.plazaZ)); ctx.lineTo(X(x), Y(L.plazaZ)); ctx.stroke(); }
    for (let z = -L.plazaZ + 0.22; z < L.plazaZ; z += tile) { ctx.beginPath(); ctx.moveTo(X(-L.plazaX), Y(z)); ctx.lineTo(X(L.plazaX), Y(z)); ctx.stroke(); }
    // Свет сверху-слева и мягкая тень снизу.
    const pg = ctx.createLinearGradient(X(0), Y(-L.plazaZ), X(0), Y(L.plazaZ));
    pg.addColorStop(0, 'rgba(255,255,255,.18)'); pg.addColorStop(0.45, 'rgba(255,255,255,0)'); pg.addColorStop(1, 'rgba(0,0,0,.10)');
    ctx.fillStyle = pg; ctx.fillRect(X(-L.plazaX), Y(-L.plazaZ), U(2 * L.plazaX), U(2 * L.plazaZ));
    // Дорожки-въезды: соединяем дорожки с площадью.
    for (const sx of [-1, 1]) {
      ctx.fillStyle = P.path; ctx.globalAlpha = 0.85;
      ctx.fillRect(X(sx > 0 ? L.plazaX - 0.34 : -L.plazaX), Y(-0.2), U(0.34), U(0.4));
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Бортик площади.
    rrCenterStroke(0, 0, 2 * L.plazaX - 0.06, 2 * L.plazaZ - 0.06, L.rPlaza, P.curb, 0.13);
    rrCenterStroke(0, 0, 2 * L.plazaX, 2 * L.plazaZ, L.rPlaza, P.plazaEdge, 0.04);
    rrCenterStroke(0, 0, 2 * L.plazaX - 0.22, 2 * L.plazaZ - 0.22, Math.max(0.2, L.rPlaza - 0.11), P.plazaEdge, 0.026);
    // Декоративные отпечатки лап на плитке у коробки.
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      pawW(sx * (L.hw + 0.48), sz * (L.hh + 0.48), 1.25, (sz > 0 ? 0 : Math.PI) + sx * 0.42, P.pawPrint, 0.24);
    }

    /* --- 6. Свет фонарей (ночью), контактная тень коробки, зерно --- */
    if (P.lampGlowAlpha > 0) {
      for (const lm of L.lamps) {
        const gg = ctx.createRadialGradient(X(lm.x), Y(lm.z), 1, X(lm.x), Y(lm.z), U(1.05));
        gg.addColorStop(0, hexA(P.lampGlow, P.lampGlowAlpha));
        gg.addColorStop(0.45, hexA(P.lampGlow, P.lampGlowAlpha * 0.45));
        gg.addColorStop(1, hexA(P.lampGlow, 0));
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(X(lm.x), Y(lm.z), U(1.05), 0, Math.PI * 2); ctx.fill();
      }
      // Тёплые блики на воде пруда.
      if (L.pond) for (let k = 0; k < 3; k++) circleFill(L.pond.x + (rg() - 0.5) * 0.2, L.pond.z + (rg() - 0.5) * 0.16, 0.02 + rg() * 0.02, hexA('#fff1c0', 0.7));
    }
    // Контактная тень под коробкой (ложится на площадь).
    ctx.save();
    ctx.shadowColor = P.night ? 'rgba(0,5,15,.6)' : 'rgba(25,15,5,.42)';
    ctx.shadowBlur = U(0.42); ctx.shadowOffsetX = U(0.12); ctx.shadowOffsetY = U(0.18);
    rrCenterFill(0, 0, 2 * L.hw + 0.1, 2 * L.hh + 0.1, 0.16, P.night ? 'rgba(10,15,30,.6)' : 'rgba(60,40,20,.5)');
    ctx.restore();
    // Лёгкое зерно бумаги.
    for (let i = 0; i < 1400; i++) {
      const gx = rg() * SIZE, gy = rg() * SIZE, gr = 0.6 + rg() * 1.6;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)';
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  }

  /* Дальние кварталы за пределами подробной карты (тайл). */
  function drawOutskirtTexture(theme) {
    const P = cityPalette(theme.id);
    const c = makeCanvas(256, 256), ctx = c.getContext('2d');
    const rng = seeded(theme.id.length * 7919 + 5);
    ctx.fillStyle = P.yard; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = P.road; ctx.fillRect(0, 0, 11, 256); ctx.fillRect(0, 0, 256, 11);
    ctx.fillStyle = P.sidewalk; ctx.fillRect(11, 0, 4, 256); ctx.fillRect(0, 11, 256, 4);
    ctx.strokeStyle = P.lane; ctx.lineWidth = 2; ctx.setLineDash([10, 9]);
    ctx.beginPath(); ctx.moveTo(5.5, 0); ctx.lineTo(5.5, 256); ctx.moveTo(0, 5.5); ctx.lineTo(256, 5.5); ctx.stroke(); ctx.setLineDash([]);
    for (let iy = 0; iy < 3; iy++) for (let ix = 0; ix < 3; ix++) {
      const w = 48 + rng() * 14, h = 42 + rng() * 12;
      const x = 22 + ix * 78 + (rng() - 0.5) * 8, y = 24 + iy * 77 + (rng() - 0.5) * 8;
      const roof = P.roofs[Math.floor(rng() * P.roofs.length)], wall = P.walls[Math.floor(rng() * P.walls.length)];
      ctx.fillStyle = P.roofShadow; ctx.fillRect(x + 4, y + 5, w, h);
      ctx.fillStyle = wall; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      ctx.fillStyle = roof; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(x, y, w, h / 2);
      ctx.fillStyle = 'rgba(0,0,0,.13)'; ctx.fillRect(x, y + h / 2, w, h / 2);
      ctx.strokeStyle = P.ridgeHi; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 3, y + h / 2); ctx.lineTo(x + w - 3, y + h / 2); ctx.stroke();
      if (rng() < 0.75) {
        const tx = Math.min(244, x + w + 13), ty = y + rng() * h;
        ctx.fillStyle = P.treeShade; ctx.beginPath(); ctx.arc(tx + 2, ty + 3, 9, 0, 6.3); ctx.fill();
        ctx.fillStyle = P.trees[Math.floor(rng() * P.trees.length)]; ctx.beginPath(); ctx.arc(tx, ty, 9, 0, 6.3); ctx.fill();
        ctx.fillStyle = P.treeHi; ctx.beginPath(); ctx.arc(tx - 3, ty - 3, 3.4, 0, 6.3); ctx.fill();
      }
    }
    return c;
  }

  window.WorldArt = { THEMES, CITY_THEMES, cityPalette, layoutCity, drawCityMap, drawOutskirtTexture, FLOOR_Y, drawTableTexture, drawFloorTexture, drawLabelTexture, drawNoteTexture, seeded, paw };
})();

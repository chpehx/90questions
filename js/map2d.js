/**
 * High-res 1280x800 Tactical Map Texture & Coordinate Atlas for 3D Map Table Mode.
 */
window.KazakhstanMap = (function () {
  // Normalized coordinates [x: 0..1 west->east, y: 0..1 north->south]
  // Kazakhstan occupies roughly x: 0.22..0.78, y: 0.24..0.78
  const PLACES = {
    'Москва': [0.08, 0.14],
    'Европа': [0.05, 0.24],
    'Волга': [0.16, 0.42],
    'Сарай-Бату': [0.15, 0.48],
    'Сарайчик': [0.24, 0.49],
    'Букеевская Орда': [0.19, 0.47],
    'Уральск': [0.24, 0.38],
    'Оренбург': [0.27, 0.28],
    'Атырау': [0.24, 0.52],
    'Мангыстау': [0.25, 0.68],
    'Устюрт': [0.29, 0.65],
    'Актобе': [0.33, 0.42],
    'Майтобе (Иргиз)': [0.37, 0.48],
    'Тургай': [0.42, 0.44],
    'Костанай': [0.41, 0.28],
    'Петропавловск': [0.51, 0.22],
    'Ботай': [0.49, 0.26],
    'Омск': [0.58, 0.20],
    'Астана / Акмола': [0.53, 0.34],
    'Каркаралинск': [0.60, 0.41],
    'Караганда / Карлаг': [0.55, 0.43],
    'Темиртау': [0.54, 0.41],
    'Жезказган / Кенгир': [0.49, 0.50],
    'Степлаг': [0.49, 0.52],
    'Улытау': [0.48, 0.48],
    'Экибастуз': [0.60, 0.32],
    'Семипалатинск': [0.68, 0.36],
    'Полигон': [0.66, 0.39],
    'Усть-Каменогорск': [0.74, 0.37],
    'Алтай / Берель': [0.77, 0.34],
    'Зайсан / Шиликты': [0.75, 0.44],
    'Балхаш': [0.60, 0.54],
    'Джунгария': [0.83, 0.52],
    'Китай (Хань)': [0.90, 0.62],
    'Кашгар': [0.79, 0.80],
    'Семиречье': [0.67, 0.62],
    'Капшагай': [0.67, 0.63],
    'Алматы / Верное': [0.68, 0.68],
    'Иссык': [0.70, 0.67],
    'Козыбасы (р. Чу)': [0.63, 0.68],
    'Баласагун': [0.65, 0.72],
    'Иссык-Куль / Чигучен': [0.69, 0.74],
    'Тараз': [0.59, 0.70],
    'Талас': [0.58, 0.71],
    'Ордабасы': [0.54, 0.73],
    'Шымкент': [0.54, 0.74],
    'Испиджаб (Сайрам)': [0.55, 0.74],
    'Туркестан / Яссы': [0.52, 0.68],
    'Отрар / Фараб': [0.51, 0.70],
    'Сыгнак': [0.49, 0.65],
    'Кызылорда': [0.46, 0.63],
    'Янгикент': [0.41, 0.60],
    'Казалинск (Раим)': [0.41, 0.59],
    'Аральское море': [0.38, 0.61],
    'Чирик-Рабат': [0.42, 0.66],
    'Ташкент': [0.54, 0.79],
    'Коканд': [0.58, 0.82],
    'Самарканд': [0.49, 0.86],
    'Бухара': [0.45, 0.85],
    'Хива': [0.36, 0.78],
    'Сибирь': [0.66, 0.14],
    'Кавказ / Иран': [0.15, 0.84],
  };

  // Stylized Kazakhstan mainland polygon in normalized [0..1] space
  const KZ_BORDER = [
    [0.21, 0.44], [0.24, 0.35], [0.29, 0.33], [0.35, 0.35], [0.39, 0.25],
    [0.46, 0.23], [0.51, 0.20], [0.56, 0.23], [0.63, 0.26], [0.71, 0.31],
    [0.77, 0.32], [0.78, 0.40], [0.76, 0.46], [0.72, 0.51], [0.74, 0.60],
    [0.72, 0.69], [0.64, 0.70], [0.57, 0.72], [0.55, 0.77], [0.50, 0.75],
    [0.46, 0.68], [0.40, 0.64], [0.37, 0.69], [0.31, 0.69], [0.26, 0.73],
    [0.23, 0.66], [0.25, 0.56], [0.21, 0.51],
  ];

  function createMapTexture(mapCfg) {
    const W = 1280;
    const H = 800;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    const px = (nx) => nx * W;
    const py = (ny) => ny * H;

    // 1. Parchment / Tactical dark slate background
    const dark = mapCfg && mapCfg.theme === 'dark';
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (dark) {
      bgGrad.addColorStop(0, '#0f172a');
      bgGrad.addColorStop(1, '#1e293b');
    } else {
      bgGrad.addColorStop(0, '#263829');
      bgGrad.addColorStop(1, '#1c2a24');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle tactical lat/lon grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1.5;
    for (let gx = 0; gx <= W; gx += 80) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let gy = 0; gy <= H; gy += 80) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    // Neighbor context labels (muted)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.font = '700 22px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('РОССИЯ / СИБИРЬ', px(0.45), py(0.11));
    ctx.fillText('КИТАЙ', px(0.88), py(0.55));
    ctx.fillText('СРЕДНЯЯ АЗИЯ', px(0.47), py(0.92));

    // 2. Seas (Caspian, Aral, Balkhash, Issyk-Kul)
    const drawWater = (cx, cy, rx, ry, rot, label) => {
      ctx.save();
      ctx.translate(px(cx), py(cy));
      ctx.rotate(rot);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (label) {
        ctx.fillStyle = '#bae6fd';
        ctx.font = '700 14px "Segoe UI", sans-serif';
        ctx.fillText(label, px(cx), py(cy) + 4);
      }
    };

    drawWater(0.20, 0.68, 42, 125, -0.1, 'Каспий');
    drawWater(0.38, 0.61, 34, 42, 0.2, 'Арал');
    drawWater(0.61, 0.56, 62, 16, -0.2, 'Балхаш');
    drawWater(0.69, 0.74, 24, 10, 0.05, '');

    // 3. Kazakhstan Polygon Fill + Glow Border
    ctx.save();
    ctx.beginPath();
    KZ_BORDER.forEach(([bx, by], i) => {
      if (i === 0) ctx.moveTo(px(bx), py(by));
      else ctx.lineTo(px(bx), py(by));
    });
    ctx.closePath();
    ctx.fillStyle = dark ? 'rgba(30, 58, 138, 0.35)' : 'rgba(74, 222, 128, 0.16)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();
    ctx.restore();

    // 4. Optional Historical Region Overlays
    const regions = (mapCfg && mapCfg.regions) || [];
    regions.forEach((reg) => {
      ctx.save();
      ctx.fillStyle = reg.color || 'rgba(250, 204, 21, 0.28)';
      ctx.strokeStyle = reg.border || '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px(reg.x), py(reg.y), px(reg.rx || 0.11), py(reg.ry || 0.11), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (reg.label) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 20px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(reg.label, px(reg.x), py(reg.y));
      }
      ctx.restore();
    });

    // 5. Major Rivers (Syr Darya, Irtysh, Ural)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    [
      // Ural (Zhaiyk)
      [[0.29, 0.26], [0.24, 0.38], [0.24, 0.53]],
      // Syr Darya
      [[0.57, 0.80], [0.52, 0.70], [0.46, 0.63], [0.40, 0.59]],
      // Irtysh
      [[0.77, 0.43], [0.68, 0.35], [0.58, 0.20]],
      // Chu / Talas
      [[0.66, 0.71], [0.58, 0.67], [0.51, 0.60]],
    ].forEach((pts) => {
      ctx.beginPath();
      pts.forEach(([rx, ry], idx) => {
        if (idx === 0) ctx.moveTo(px(rx), py(ry));
        else ctx.lineTo(px(rx), py(ry));
      });
      ctx.stroke();
    });

    // 6. Routes / Arrows (e.g., migrations, Silk Road, capital shifts)
    const routes = (mapCfg && mapCfg.routes) || [];
    routes.forEach((rt) => {
      const fromPt = Array.isArray(rt.from) ? rt.from : PLACES[rt.from || rt[0]];
      const toPt = Array.isArray(rt.to) ? rt.to : PLACES[rt.to || rt[1]];
      if (!fromPt || !toPt) return;

      const x1 = px(fromPt[0]);
      const y1 = py(fromPt[1]);
      const x2 = px(toPt[0]);
      const y2 = py(toPt[1]);
      const col = rt.color || '#ef4444';

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 6;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Arrowhead
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.setLineDash([]);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 22 * Math.cos(angle - 0.4), y2 - 22 * Math.sin(angle - 0.4));
      ctx.lineTo(x2 - 22 * Math.cos(angle + 0.4), y2 - 22 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // 7. Map Title Header Strip
    if (mapCfg && mapCfg.title) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(24, 18, 620, 50);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 18, 620, 50);
      ctx.fillStyle = '#facc15';
      ctx.font = '800 24px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('🗺️ ' + mapCfg.title, 40, 51, 590);
    }

    return new THREE.CanvasTexture(c);
  }

  function resolvePlace(nameOrCoord) {
    if (Array.isArray(nameOrCoord)) return nameOrCoord;
    return PLACES[nameOrCoord] || [0.5, 0.5];
  }

  return { createMapTexture, resolvePlace, PLACES };
})();

// 픽셀 UI 스킨: 9-slice 틀과 로고를 캔버스로 직접 찍어 CSS 변수(border-image)로 쓴다. 안티앨리어싱 없음, 1칸 = 게임 픽셀 1개
(function () {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const dot = (x, X, Y, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  // 틀: 바깥 검정 1칸 · 밝은 면(위·왼) / 어두운 면(아래·오른) · 안쪽 금선 · 모서리 징
  function frame(size, c) {
    const [cv, x] = mk(size, size), n = size, E = n - 1;
    dot(x, 0, 0, c.fill, n, n);
    dot(x, 0, 0, c.o, n, 1); dot(x, 0, E, c.o, n, 1); dot(x, 0, 0, c.o, 1, n); dot(x, E, 0, c.o, 1, n);
    dot(x, 1, 1, c.hi, n - 2, 1); dot(x, 1, 1, c.hi, 1, n - 2);                       // 밝은 면
    dot(x, 1, E - 1, c.lo, n - 2, 1); dot(x, E - 1, 1, c.lo, 1, n - 2);               // 어두운 면
    dot(x, 2, 2, c.mid, n - 4, 1); dot(x, 2, 2, c.mid, 1, n - 4);                     // 안쪽 줄 (면 전환)
    dot(x, 2, E - 2, c.line, n - 4, 1); dot(x, E - 2, 2, c.line, 1, n - 4); dot(x, 2, 2, c.line, n - 4, 1); dot(x, 2, 2, c.line, 1, n - 4);
    for (const [a, b] of [[0, 0], [E, 0], [0, E], [E, E]]) dot(x, a, b, '#00000000');
    for (const [a, b] of [[0, 0], [E, 0], [0, E], [E, E]]) x.clearRect(a, b, 1, 1);
    // 모서리 징
    for (const [a, b] of [[3, 3], [E - 4, 3], [3, E - 4], [E - 4, E - 4]]) { dot(x, a, b, c.rivet, 2, 2); dot(x, a, b, c.rivetHi); }
    return cv;
  }
  const SK = (BB.Skin = {
    urls: {},
    build() {
      const base = { o: '#0b0d16' };
      const sets = {
        btn:     Object.assign({ fill: '#3a2216', hi: '#8e5c36', lo: '#1c0f09', mid: '#552f1c', line: '#552f1c', rivet: '#b8863a', rivetHi: '#ffe08a' }, base),
        btnHot:  Object.assign({ fill: '#5c3720', hi: '#ffe08a', lo: '#2a170d', mid: '#b8863a', line: '#e8b44a', rivet: '#ffe08a', rivetHi: '#ffffff' }, base),
        btnOff:  Object.assign({ fill: '#221a1a', hi: '#4a4040', lo: '#120d0d', mid: '#2e2626', line: '#2e2626', rivet: '#4a4040', rivetHi: '#5a5050' }, base),
        btnSel:  Object.assign({ fill: '#263a52', hi: '#9ad0ff', lo: '#101c2c', mid: '#4a7aa8', line: '#6aa6d8', rivet: '#9ad0ff', rivetHi: '#ffffff' }, base),
        panel:   Object.assign({ fill: '#1a1218', hi: '#71452a', lo: '#0b0708', mid: '#3a2216', line: '#e8b44a', rivet: '#e8b44a', rivetHi: '#ffe08a' }, base),
        slot:    Object.assign({ fill: '#2e1e16', hi: '#8e5c36', lo: '#150d0a', mid: '#552f1c', line: '#552f1c', rivet: '#b8863a', rivetHi: '#ffe08a' }, base),
      };
      for (const k in sets) SK.urls[k] = `url(${frame(k === 'panel' ? 16 : 14, sets[k]).toDataURL()})`;
      SK.slice = { btn: 6, panel: 7, slot: 6 };
    },
    apply(ui, z) {
      for (const k in SK.urls) ui.style.setProperty('--sk-' + k, SK.urls[k]);
      ui.style.setProperty('--z', z);
    },
    // BITTERBLOOM 로고: 갈무리 글꼴을 정수 크기로 찍은 뒤 외곽선 · 위아래 색띠 · 그림자
    logo() {
      const txt = 'BITTERBLOOM', fs = 20, pad = 5;
      const [t, tx] = mk(260, 36); tx.font = `${fs}px Galmuri11, monospace`; tx.textBaseline = 'top'; tx.fillStyle = '#fff';
      let ls = 1, X = 0; for (const ch of txt) { tx.fillText(ch, X, 4); X += Math.ceil(tx.measureText(ch).width) + ls; }
      const w = X + pad * 2, h = 36 + pad * 2;
      const src = tx.getImageData(0, 0, 260, 36), [cv, x] = mk(w, h), out = x.createImageData(w, h);
      const on = (px, py) => px >= 0 && py >= 0 && px < 260 && py < 36 && src.data[(py * 260 + px) * 4 + 3] > 100;
      const put = (px, py, col) => { const i = (py * w + px) * 4; out.data[i] = col[0]; out.data[i + 1] = col[1]; out.data[i + 2] = col[2]; out.data[i + 3] = 255; };
      const bands = [[255, 238, 160], [255, 224, 138], [240, 190, 90], [216, 150, 62], [181, 106, 52], [138, 64, 44]];
      let top = 99, bot = 0; for (let py = 0; py < 36; py++) for (let px = 0; px < 260; px++) if (on(px, py)) { top = Math.min(top, py); bot = Math.max(bot, py); }
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const sx = px - pad, sy = py - pad;
        if (on(sx, sy)) { const k = Math.min(bands.length - 1, Math.floor(((sy - top) / (bot - top + 1)) * bands.length)); put(px, py, bands[k]); }
      }
      // 아래 면 어둡게(두께) · 외곽선 · 그림자
      const base = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) base[i] = out.data[i * 4 + 3] ? 1 : 0;
      const dark = [90, 36, 36];
      for (let py = h - 2; py >= 0; py--) for (let px = 0; px < w; px++) if (!base[py * w + px] && base[(py - 1) * w + px] === 1 && py > 0) { /* 두께 */ }
      const solid = (px, py) => px >= 0 && py >= 0 && px < w && py < h && out.data[(py * w + px) * 4 + 3] > 0;
      const snap = Uint8ClampedArray.from(out.data);
      const has = (px, py) => px >= 0 && py >= 0 && px < w && py < h && snap[(py * w + px) * 4 + 3] > 0;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        if (has(px, py)) continue;
        if (has(px, py - 1) || has(px, py - 2)) put(px, py, dark);                       // 2칸 두께(아래쪽)
      }
      const snap2 = Uint8ClampedArray.from(out.data);
      const has2 = (px, py) => px >= 0 && py >= 0 && px < w && py < h && snap2[(py * w + px) * 4 + 3] > 0;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        if (has2(px, py)) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (has2(px + dx, py + dy)) { put(px, py, [11, 13, 22]); break; }
      }
      const snap3 = Uint8ClampedArray.from(out.data);
      for (let py = h - 1; py > 0; py--) for (let px = 1; px < w; px++) {   // 오른쪽 아래 그림자
        const i = (py * w + px) * 4; if (snap3[i + 3]) continue;
        const j = ((py - 2) * w + (px - 2)) * 4; if (py >= 2 && px >= 2 && snap3[j + 3] && snap3[j] < 20) { out.data[i] = 4; out.data[i + 1] = 5; out.data[i + 2] = 10; out.data[i + 3] = 180; }
      }
      x.putImageData(out, 0, 0);
      return { url: cv.toDataURL(), w, h };
    },
  });
})();

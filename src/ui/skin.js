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
        btn:     Object.assign({ fill: '#243146', hi: '#6a88ac', lo: '#0c121c', mid: '#34475f', line: '#34475f', rivet: '#8fb0d0', rivetHi: '#dff2ff' }, base),
        btnHot:  Object.assign({ fill: '#35527a', hi: '#bfe6ff', lo: '#101a2a', mid: '#6aa6d8', line: '#9ad0ff', rivet: '#dff2ff', rivetHi: '#ffffff' }, base),
        btnOff:  Object.assign({ fill: '#1a212c', hi: '#3a4656', lo: '#0e1218', mid: '#242c38', line: '#242c38', rivet: '#3a4656', rivetHi: '#4a5666' }, base),
        btnSel:  Object.assign({ fill: '#1f5a70', hi: '#aef0ff', lo: '#0c202c', mid: '#4aa0c0', line: '#7ad0e8', rivet: '#aef0ff', rivetHi: '#ffffff' }, base),
        panel:   Object.assign({ fill: '#101822', hi: '#46607f', lo: '#06090e', mid: '#1c2a3c', line: '#6fb4e0', rivet: '#6fb4e0', rivetHi: '#bfe6ff' }, base),
        slot:    Object.assign({ fill: '#1c2838', hi: '#5a7898', lo: '#0c121a', mid: '#2e4058', line: '#2e4058', rivet: '#7898b8', rivetHi: '#cfe8ff' }, base),
      };
      for (const k in sets) SK.urls[k] = `url(${frame(k === 'panel' ? 16 : 14, sets[k]).toDataURL()})`;
      SK.slice = { btn: 6, panel: 7, slot: 6 };
    },
    apply(ui, z) {
      for (const k in SK.urls) ui.style.setProperty('--sk-' + k, SK.urls[k]);
      ui.style.setProperty('--z', z);
    },
    // 톱니바퀴 아이콘 18×18: 위쪽 왼쪽 빛, 아래쪽 오른쪽 그림자, 검정 외곽선
    gear() {
      const n = 18, [cv, x] = mk(n, n), c = (n - 1) / 2, img = x.createImageData(n, n);
      const put = (px, py, col) => { const i = (py * n + px) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255; };
      const inside = (px, py) => {
        const dx = px - c, dy = py - c, r = Math.hypot(dx, dy), ang = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
        const tooth = Math.abs(((ang + 22.5) % 45) - 22.5) < 11;
        return r <= (tooth ? 7.6 : 5.9) && r >= 2.6;
      };
      const mask = []; for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) mask[py * n + px] = inside(px, py);
      const at = (px, py) => px >= 0 && py >= 0 && px < n && py < n && mask[py * n + px];
      for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
        if (at(px, py)) {
          const lit = !at(px - 1, py - 1) || !at(px, py - 1) || !at(px - 1, py), sh = !at(px + 1, py + 1) || !at(px + 1, py) || !at(px, py + 1);
          put(px, py, lit && !sh ? [223, 242, 255] : sh && !lit ? [70, 96, 130] : (px + py < c * 2 ? [159, 184, 216] : [118, 146, 182]));
        }
      }
      const snap = Uint8ClampedArray.from(img.data), has = (px, py) => px >= 0 && py >= 0 && px < n && py < n && snap[(py * n + px) * 4 + 3] > 0;
      for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) if (!has(px, py)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (has(px + dx, py + dy)) { put(px, py, [8, 11, 20]); break; }
      x.putImageData(img, 0, 0); return cv.toDataURL();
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
      const bands = [[246, 252, 255], [208, 236, 255], [154, 204, 240], [104, 156, 214], [66, 104, 170], [44, 66, 122]];
      let top = 99, bot = 0; for (let py = 0; py < 36; py++) for (let px = 0; px < 260; px++) if (on(px, py)) { top = Math.min(top, py); bot = Math.max(bot, py); }
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const sx = px - pad, sy = py - pad;
        if (on(sx, sy)) { const k = Math.min(bands.length - 1, Math.floor(((sy - top) / (bot - top + 1)) * bands.length)); put(px, py, bands[k]); }
      }
      // 아래 면 어둡게(두께) · 외곽선 · 그림자
      const base = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) base[i] = out.data[i * 4 + 3] ? 1 : 0;
      const dark = [24, 36, 76];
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

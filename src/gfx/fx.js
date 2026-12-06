// 조명 마스크 · 광원 · 불꽃 애니메이션 · 그림자 (코드 생성 임시 에셋)
(function () {
  const P = BB.px, C = BB.C;

  function sheet(scene, key, fw, fh, frames, draw) {
    const g = P.make(fw * frames, fh);
    for (let f = 0; f < frames; f++) { const fg = P.make(fw, fh); draw(fg, f); P.blit(g, fg, f * fw, 0); }
    const tex = P.register(scene, key, g, 'placeholder-fx');
    for (let f = 0; f < frames; f++) tex.add(f, 0, f * fw, 0, fw, fh);
  }

  BB.buildFx = function (scene) {
    const sh = P.make(24, 10); P.ellipse(sh, 12, 5, 11, 4, '#000000'); P.register(scene, 'shadow', sh, 'fx');
    const px = P.make(2, 2); P.rect(px, 0, 0, 2, 2, '#ffffff'); P.register(scene, 'px', px, 'fx');
    const px1 = P.make(1, 1); P.rect(px1, 0, 0, 1, 1, '#ffffff'); P.register(scene, 'px1', px1, 'fx');
    // 어둠을 지우는 마스크(단계형 그라디언트)와 더해지는 빛
    for (const r of [28, 40, 56, 80]) {
      const m = P.make(r * 2, r * 2); P.radial(m, r, r, r, '#ffffff', [1, 0.8, 0.55, 0.3, 0.12]); P.register(scene, 'lightmask' + r, m, 'fx');
      const w = P.make(r * 2, r * 2); P.radial(w, r, r, r, '#ffb44a', [0.2, 0.14, 0.09, 0.05, 0.02]); P.register(scene, 'glow' + r, w, 'fx');
      const t = P.make(r * 2, r * 2); P.radial(t, r, r, r, '#5fb3a8', [0.14, 0.1, 0.06, 0.03, 0.01]); P.register(scene, 'coldglow' + r, t, 'fx');
    }
    // 촛불: 작은 흔들림 (높이 1px, 좌우 1px 차이만)
    const cand = [[0, 7], [0, 8], [1, 7], [0, 6]];
    sheet(scene, 'flame_c', 6, 11, 4, (g, f) => {
      const [dx, ht] = cand[f], base = 10;
      P.fill(g, (x, y) => { const k = (base - y) / ht; if (k < 0 || k > 1) return false; const w = Math.sin(k * Math.PI) * 1.7 + (k < 0.4 ? 0.5 : 0); return Math.abs(x - 3 - dx * k) <= w; },
        (x, y) => { const k = (base - y) / ht; return k < 0.35 ? C.y3 : k < 0.7 ? C.y2 : C.f2; });
    });
    // 화덕/벽난로 불: 혀 모양 3개가 천천히 일렁임
    const tongues = [[5, 9, 7], [6, 8, 9], [7, 9, 8], [6, 10, 7]];
    sheet(scene, 'flame_f', 14, 13, 4, (g, f) => {
      const hs = tongues[f];
      [[3.5, hs[0]], [7, hs[1]], [10.5, hs[2]]].forEach(([cx, ht]) => P.fill(g, (x, y) => { const k = (12 - y) / ht; return k >= 0 && k <= 1 && Math.abs(x - cx) <= (1 - k) * 2.8; }, (x, y) => { const k = (12 - y) / ht; return k < 0.3 ? C.y3 : k < 0.6 ? C.f2 : C.f1; }));
      P.rect(g, 1, 11, 12, 2, (x) => (x % 3 ? C.r2 : C.f0));
    });
    // 가스 화구: 푸른 고리 불꽃
    sheet(scene, 'flame_g', 18, 8, 4, (g, f) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, x = 9 + Math.cos(a) * 6, y = 5 + Math.sin(a) * 2, ht = 2 + ((i + f) % 3 === 0 ? 1 : 0);
        for (let k = 0; k < ht; k++) P.set(g, x, y - k, k === ht - 1 ? C.f2 : k ? C.t4 : '#5aa0e0');
      }
    });
    // 싱크대 물방울
    sheet(scene, 'drip', 8, 12, 3, (g, f) => { for (let i = 0; i < 3; i++) P.set(g, 3 + (i % 2), (f * 4 + i * 4) % 12, i ? C.t4 : C.c2); });
    // 빛 깜빡임 속도: 촛불 · 불 · 가스 각각 다르게 (느리게)
    scene.anims.create({ key: 'flame_c', frames: [0, 1, 2, 1, 0, 3].map((f) => ({ key: 'flame_c', frame: f })), frameRate: 4, repeat: -1 });
    scene.anims.create({ key: 'flame_f', frames: [0, 1, 2, 3].map((f) => ({ key: 'flame_f', frame: f })), frameRate: 6, repeat: -1 });
    scene.anims.create({ key: 'flame_g', frames: [0, 1, 2, 3].map((f) => ({ key: 'flame_g', frame: f })), frameRate: 8, repeat: -1 });
    scene.anims.create({ key: 'drip', frames: [0, 1, 2].map((f) => ({ key: 'drip', frame: f })), frameRate: 10, repeat: -1 });
  };
})();

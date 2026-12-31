// 사운드: Web Audio API 로 배경음악 · 효과음 · 환경음을 즉석 합성한다 (외부 파일 없음 → 없는 파일을 참조하지 않음)
// 믹서: 마스터 / BGM / 효과음 / 환경음 + 전체 음소거 / BGM 음소거. 첫 입력(키·클릭) 뒤에 잠금 해제
(function () {
  const S = BB.State;
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);        // MIDI → Hz
  const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ── 음악 트랙 정의: 화음(근음 MIDI + 구성음), 박자, 악기 ──
  const CH = { Am: [57, 0, 3, 7], F: [53, 0, 4, 7], C: [48, 0, 4, 7], G: [55, 0, 4, 7], E: [52, 0, 4, 7], Dm: [50, 0, 3, 7], Bb: [46, 0, 4, 7],
    A: [57, 0, 4, 7], Em: [52, 0, 3, 7], D: [50, 0, 4, 7], B7: [47, 0, 4, 10], Fm7: [53, 0, 4, 7, 11], Em7: [52, 0, 3, 7, 10], Dm7: [50, 0, 3, 7, 10],
    Cm7: [48, 0, 4, 7, 11], Gs: [55, 0, 5, 7], Bm: [47, 0, 3, 7] };
  const TRACKS = {
    title:      { name: '타이틀 — 비 오는 골목', bpm: 64, beats: 4, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'E', 'E'], lead: 'bell', pad: true, bass: 'soft', density: 0.35, seed: 7, oct: 12 },
    town:       { name: '골목 — 쓴꽃 거리', bpm: 88, beats: 4, chords: ['Dm', 'C', 'Bb', 'A', 'Dm', 'C', 'Bb', 'A'], lead: 'flute', arp: 'lute', bass: 'pluck', density: 0.45, seed: 21, oct: 12 },
    restaurant: { name: '식당 — 등불 아래 왈츠', bpm: 108, beats: 3, chords: ['Em', 'Am', 'D', 'G', 'C', 'Am', 'B7', 'Em'], lead: 'bell', arp: 'lute', bass: 'pluck', waltz: true, density: 0.5, seed: 3, oct: 12 },
    home:       { name: '집 — 벽난로 곁', bpm: 58, beats: 4, chords: ['Fm7', 'Em7', 'Dm7', 'Cm7'], lead: 'bell', pad: true, bass: 'soft', density: 0.25, seed: 11, oct: 12 },
    forest:     { name: '숲 — 이끼 낀 길', bpm: 78, beats: 4, chords: ['Dm', 'Gs', 'Dm', 'C'], lead: 'flute', arp: 'lute', pad: true, density: 0.4, seed: 33, oct: 12 },
    event:      { name: '특별 이벤트 — 붐비는 밤', bpm: 128, beats: 4, chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D'], lead: 'flute', arp: 'lute', bass: 'pluck', perc: true, density: 0.6, seed: 5, oct: 12 },
  };
  // 트랙마다 정해진 선율(씨앗 고정 → 매번 같은 곡이 반복)
  function compose(tr) {
    const r = rnd(tr.seed * 9973 + 1), steps = tr.beats * 2, mel = [];
    let last = 2;
    tr.chords.forEach((c) => {
      const ch = CH[c], bar = [];
      for (let s = 0; s < steps; s++) {
        const strong = s % 2 === 0;
        if (r() < (strong ? tr.density + 0.2 : tr.density * 0.6)) {
          last = Math.max(0, Math.min(ch.length * 2 - 2, last + Math.floor(r() * 3) - 1));
          const tone = ch[1 + (last % (ch.length - 1))] + (last >= ch.length - 1 ? 12 : 0);
          bar.push({ n: ch[0] + tone + tr.oct, len: r() < 0.3 ? 2 : 1 });
        } else bar.push(null);
      }
      mel.push(bar);
    });
    return mel;
  }

  const A = (BB.Audio = {
    ctx: null, unlocked: false, TRACKS, track: null, want: null,
    // 잠금 해제: 브라우저 정책상 사용자 입력 이후에만 소리를 낼 수 있다
    unlock() {
      // 페이지를 열 때 미리 만들어 둔 경우: 브라우저가 멈춰 둔 소리를 첫 입력에서 다시 켠다
      if (A.unlocked) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { A.ctx = new AC(); } catch (e) { return; }
      const c = A.ctx;
      A.master = c.createGain(); A.master.connect(c.destination);
      A.bus = {}; for (const k of ['bgm', 'sfx', 'amb', 'weather']) { A.bus[k] = c.createGain(); A.bus[k].connect(A.master); }
      A.music = c.createGain(); A.music.connect(A.bus.bgm);
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      A.noise = buf;
      for (const k in TRACKS) TRACKS[k].mel = compose(TRACKS[k]);
      A.buildAmbience();
      A.unlocked = true; A.apply();
      if (c.state === 'suspended') c.resume();
      A.timer = setInterval(A.tick, 50);
      if (A.want) A.play(A.want, true);
      A.setAmb(A.ambWant || {});
    },
    // 믹서 적용: 설정 값이 바뀌면 즉시 반영
    apply() {
      if (!A.unlocked) return;
      const s = S.settings, t = A.ctx.currentTime;
      A.master.gain.setTargetAtTime(s.muteAll ? 0 : s.master, t, 0.03);
      A.bus.bgm.gain.setTargetAtTime(s.muteBgm ? 0 : s.bgm * 0.55, t, 0.03);
      A.bus.sfx.gain.setTargetAtTime(s.sfx * 0.9, t, 0.03);
      A.bus.amb.gain.setTargetAtTime(s.amb * 0.8, t, 0.03);
      A.bus.weather.gain.setTargetAtTime((s.weather ?? 0.5) * 0.8, t, 0.03);   // 날씨 소리(비)는 환경음과 따로
    },

    // ── 배경음악: 미리 스케줄하는 간단한 시퀀서 ──
    play(id, force) {
      A.want = id;
      if (!A.unlocked || (!force && A.track && A.track.id === id)) return;
      const c = A.ctx, t = c.currentTime;
      // 흐르는 곡이 없으면(첫 곡) 줄이는 단계 없이 바로 시작
      if (!A.track && !A.nextId) { A.switchAt = t; A.nextId = id; A.fadeIn = 0.4; return; }
      A.music.gain.cancelScheduledValues(t); A.music.gain.setValueAtTime(A.music.gain.value, t);
      A.music.gain.linearRampToValueAtTime(0, t + 0.9);
      A.switchAt = t + 0.95; A.nextId = id; A.fadeIn = 1.5;
    },
    tick() {
      const c = A.ctx, now = c.currentTime;
      if (A.nextId && now >= A.switchAt) {
        const tr = TRACKS[A.nextId];
        A.track = { id: A.nextId, tr, bar: 0, step: 0, next: now + 0.05 };
        A.nextId = null;
        A.music.gain.cancelScheduledValues(now); A.music.gain.setValueAtTime(0, now); A.music.gain.linearRampToValueAtTime(1, now + (A.fadeIn || 1.5));
      }
      const k = A.track;
      if (k && !A.nextId) {
        const tr = k.tr, stepDur = 60 / tr.bpm / 2, steps = tr.beats * 2;
        while (k.next < now + 0.25) {
          A.playStep(tr, k.bar, k.step, k.next, stepDur);
          k.next += stepDur; k.step++;
          if (k.step >= steps) { k.step = 0; k.bar = (k.bar + 1) % tr.chords.length; }
        }
      }
      A.ambTick(now);
    },
    playStep(tr, bar, s, t, sd) {
      const ch = CH[tr.chords[bar]], root = ch[0], out = A.music;
      if (s === 0 && tr.pad) A.inst.pad(ch.slice(1).map((x) => NOTE(root + x)), t, sd * tr.beats * 2 + 0.2, 0.05, out);
      if (tr.bass) {
        const on = tr.waltz ? s === 0 : s % 4 === 0;
        if (on) A.inst[tr.bass === 'soft' ? 'softbass' : 'bass'](NOTE(root - 12 + (s === 4 && !tr.waltz ? 7 : 0)), t, sd * (tr.waltz ? 2 : 3), 0.16, out);
      }
      if (tr.arp) {
        if (tr.waltz) { if (s === 2 || s === 4) ch.slice(1, 4).forEach((x, i) => A.inst.lute(NOTE(root + x + 12), t + i * 0.012, sd * 1.6, 0.05, out)); }
        else if (s % 1 === 0) A.inst.lute(NOTE(root + ch[1 + (s % (ch.length - 1))] + 12), t, sd * 1.8, 0.055, out);
      }
      if (tr.perc && s % 2 === 1) A.inst.shaker(t, 0.05, out);
      const m = tr.mel[bar][s];
      if (m) A.inst[tr.lead](NOTE(m.n), t, sd * (m.len + 0.6), tr.lead === 'flute' ? 0.07 : 0.09, out);
    },

    // ── 악기 ──
    env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); },
    osc(type, f, t, dur, peak, out, a = 0.005, detune = 0) {
      const c = A.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
      A.env(g, t, a, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
      return o;
    },
    // 천둥: 낮게 우르릉 (실내면 더 먹먹하게)
    thunder(muffled) {
      if (!A.ctx || !A.unlocked) return;
      const t = A.ctx.currentTime, v = muffled ? 0.25 : 0.5;
      A.noiseBurst(t, 2.6, v, A.bus.weather, 'lowpass', muffled ? 90 : 160, 0.8, 0.05);
      A.noiseBurst(t + 0.15, 1.2, v * 0.6, A.bus.weather, 'lowpass', muffled ? 160 : 320, 0.7, 0.02);
    },
    noiseBurst(t, dur, peak, out, type = 'highpass', freq = 1000, q = 0.7, a = 0.002) {
      const c = A.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      n.buffer = A.noise; n.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
      A.env(g, t, a, peak, dur); n.connect(f); f.connect(g); g.connect(out);
      const off = Math.random() * 1.5; n.start(t, off); n.stop(t + dur + 0.05);
      return f;
    },
    inst: {
      bell(f, t, d, v, out) { A.osc('sine', f, t, Math.max(1.2, d), v, out); A.osc('sine', f * 2.76, t, 0.5, v * 0.25, out); A.osc('triangle', f * 2, t, 0.3, v * 0.15, out); },
      lute(f, t, d, v, out) { A.osc('triangle', f, t, Math.min(0.9, d), v, out); A.osc('square', f, t, 0.08, v * 0.25, out); },
      flute(f, t, d, v, out) {
        const o = A.osc('sine', f, t, d + 0.15, v, out, 0.07);
        const c = A.ctx, l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5; lg.gain.value = f * 0.006;
        l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.2);
        A.noiseBurst(t, 0.12, v * 0.15, out, 'bandpass', f * 2, 2, 0.03);
      },
      pad(fs, t, d, v, out) {
        const c = A.ctx, lp = c.createBiquadFilter(), g = c.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(g); g.connect(out);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.8); g.gain.setValueAtTime(v, t + d - 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.4);
        fs.forEach((f) => [-7, 7].forEach((dt) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + d + 0.5); }));
      },
      bass(f, t, d, v, out) { A.osc('triangle', f, t, d, v, out); },
      softbass(f, t, d, v, out) { A.osc('sine', f, t, d * 1.5, v * 0.8, out, 0.05); },
      shaker(t, v, out) { A.noiseBurst(t, 0.06, v, out, 'highpass', 6000); },
    },

    // ── 효과음 ──
    sfx(name, opt = {}) {
      if (!A.unlocked) return;
      const c = A.ctx, t = c.currentTime + 0.005, o = A.bus.sfx, r = Math.random();
      switch (name) {
        case 'step': {
          // 낮고 둔한 발소리: 고음을 걸러 내고 살짝 늦게 올라오게 · 왼발/오른발 음높이를 조금 다르게
          const surf = opt.surface || 'wood', v = (opt.run ? 0.09 : 0.065), lr = (A.stepLR = !A.stepLR) ? 1 : 0.9;
          if (surf === 'grass') A.noiseBurst(t, 0.1, v * 0.8, o, 'lowpass', (320 + r * 80) * lr, 0.7, 0.012);
          else if (surf === 'stone') { A.noiseBurst(t, 0.07, v * 0.8, o, 'lowpass', (650 + r * 150) * lr, 0.8, 0.008); A.osc('sine', (78 + r * 8) * lr, t, 0.08, v * 0.9, o, 0.01); }
          else { A.noiseBurst(t, 0.09, v * 0.75, o, 'lowpass', (420 + r * 90) * lr, 0.9, 0.01); A.osc('sine', (64 + r * 6) * lr, t, 0.11, v * 1.1, o, 0.012); }
          break;
        }
        case 'door': A.osc('sine', 70, t, 0.25, 0.3, o); A.noiseBurst(t, 0.15, 0.1, o, 'lowpass', 500); { const s = A.osc('sawtooth', 320, t + 0.05, 0.35, 0.025, o, 0.05); s.frequency.exponentialRampToValueAtTime(180, t + 0.4); } break;
        case 'click': { const s = A.osc('square', 1100, t, 0.04, 0.05, o); s.frequency.exponentialRampToValueAtTime(700, t + 0.04); } break;
        case 'switch': A.noiseBurst(t, 0.018, 0.22, o, 'highpass', 1800); A.osc('square', 320, t + 0.012, 0.03, 0.06, o); A.osc('sine', 150, t + 0.012, 0.05, 0.12, o); break;
        case 'cancel': { const s = A.osc('square', 600, t, 0.06, 0.04, o); s.frequency.exponentialRampToValueAtTime(380, t + 0.06); } break;
        case 'cook': A.noiseBurst(t, 0.9, 0.08, o, 'highpass', 3500, 0.7, 0.05); A.osc('sine', 160, t, 0.12, 0.08, o); break;
        case 'wash': A.noiseBurst(t, 0.7, 0.07, o, 'highpass', 2200, 0.7, 0.1); A.osc('sine', 900, t + 0.05, 0.05, 0.02, o); break;
        case 'chop': A.osc('sine', 190 + r * 30, t, 0.07, 0.35, o); A.noiseBurst(t, 0.03, 0.18, o, 'highpass', 2500); break;
        case 'oven': A.noiseBurst(t, 0.6, 0.12, o, 'lowpass', 600, 0.7, 0.15); A.osc('square', 900, t + 0.1, 0.03, 0.05, o); break;
        case 'done': A.inst.bell(NOTE(84), t, 0.6, 0.12, o); A.inst.bell(NOTE(91), t + 0.12, 0.8, 0.1, o); break;
        case 'order': A.inst.bell(NOTE(76), t, 0.4, 0.09, o); A.inst.bell(NOTE(83), t + 0.1, 0.5, 0.08, o); break;
        case 'pay': A.osc('square', 1567, t, 0.07, 0.06, o); A.osc('square', 2093, t + 0.07, 0.18, 0.06, o); break;
        case 'pickup': { const s = A.osc('triangle', 520, t, 0.1, 0.12, o); s.frequency.exponentialRampToValueAtTime(1050, t + 0.08); } break;
        case 'npc': for (let i = 0; i < 3; i++) A.osc('triangle', 260 + Math.random() * 120, t + i * 0.07, 0.06, 0.08, o); break;
        case 'type': A.osc('triangle', 380 + r * 60, t, 0.03, 0.04, o); break;
        case 'quest': [72, 76, 79, 84].forEach((n, i) => A.inst.bell(NOTE(n), t + i * 0.09, 0.5, 0.08, o)); break;
        case 'burn': A.osc('sawtooth', 110, t, 0.4, 0.07, o); break;
        case 'save': A.inst.bell(NOTE(79), t, 0.4, 0.05, o); break;
        case 'sleep': [67, 64, 60].forEach((n, i) => A.inst.bell(NOTE(n), t + i * 0.2, 0.8, 0.07, o)); break;
      }
    },

    // ── 환경음: 계속 흐르는 소리 층 + 가끔 섞이는 소리(빗방울·장작·귀뚜라미·식기) ──
    buildAmbience() {
      const c = A.ctx, layer = (filterType, freq, q, bus = A.bus.amb) => {
        const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        n.buffer = A.noise; n.loop = true; f.type = filterType; f.frequency.value = freq; f.Q.value = q || 0.7; g.gain.value = 0;
        n.connect(f); f.connect(g); g.connect(bus); n.start(0, Math.random() * 1.5);
        return { f, g };
      };
      A.layers = {
        rain: layer('lowpass', 3800, 0.7, A.bus.weather), wind: layer('bandpass', 450, 0.9), fire: layer('lowpass', 380),
        night: layer('bandpass', 280, 0.6), indoor: layer('lowpass', 180),
      };
      A.amb = { rain: 0, wind: 0, fire: 0, night: 0, indoor: 0, muffle: false };
    },
    // levels: {rain, wind, fire, night, indoor, muffle(실내에서 듣는 비)}
    setAmb(levels) {
      A.ambWant = levels;
      if (!A.unlocked) return;
      const t = A.ctx.currentTime;
      // 빗소리는 크게 낮춤: 실외 0.11, 실내는 벽 너머로(고음을 더 걸러 내고 절반 이하로)
      const vol = { rain: levels.muffle ? 0.045 : 0.11, wind: 0.22, fire: 0.18, night: 0.08, indoor: 0.12 };
      A.ambVol = vol;
      for (const k in A.layers) { A.amb[k] = levels[k] || 0; if (k !== 'rain') A.layers[k].g.gain.setTargetAtTime(A.amb[k] * vol[k], t, 0.8); }
      A.amb.muffle = !!levels.muffle; A.amb.busy = levels.busy || 0;
      A.layers.rain.f.frequency.setTargetAtTime(levels.muffle ? 420 : 3800, t, 0.5);
    },
    ambTick(now) {
      const a = A.amb, o = A.bus.amb, r = Math.random;
      if (A.layers) A.layers.wind.f.frequency.setTargetAtTime(380 + Math.sin(now * 0.23) * 160 + Math.sin(now * 0.07) * 90, now, 0.5);
      // 비: 일정한 소음 대신 세기가 천천히 오르내리고(가끔 빗줄기가 굵어짐) 빗방울 소리가 띄엄띄엄 섞인다
      if (A.layers && A.ambVol) {
        if (!A.gust || now > A.gust.end) A.gust = { end: now + 6 + r() * 10, amt: r() < 0.3 ? 0.35 + r() * 0.3 : 0 };
        const swell = 0.62 + Math.sin(now * 0.11) * 0.18 + Math.sin(now * 0.37 + 1.3) * 0.08 + A.gust.amt * Math.sin(Math.PI * Math.min(1, (A.gust.end - now) / 6));
        A.layers.rain.g.gain.setTargetAtTime(a.rain * A.ambVol.rain * Math.max(0.3, swell), now, 1.2);
      }
      if (a.rain > 0 && r() < a.rain * (a.muffle ? 0.06 : 0.2)) A.osc('sine', (a.muffle ? 900 : 1600) + r() * (a.muffle ? 600 : 2200), now + r() * 0.05, 0.025, 0.008 * a.rain * (a.muffle ? 0.4 : 1), A.bus.weather);
      if (a.rain > 0 && a.muffle && r() < a.rain * 0.012) A.noiseBurst(now, 0.05, 0.012 * a.rain, A.bus.weather, 'lowpass', 500);   // 창문에 듣는 굵은 빗방울
      if (a.fire > 0 && r() < a.fire * 0.25) A.noiseBurst(now + r() * 0.05, 0.02 + r() * 0.03, 0.06 * a.fire, o, 'highpass', 1500 + r() * 2500);
      if (a.night > 0 && r() < a.night * 0.04) for (let i = 0; i < 3; i++) A.osc('sine', 4300 + r() * 200, now + i * 0.06, 0.035, 0.012 * a.night, o);
      if (a.indoor > 0 && r() < 0.004 + a.busy * 0.02) A.inst.bell(1500 + r() * 900, now, 0.2, 0.015, o);
      if (a.indoor > 0 && r() < 0.0015) { const s = A.osc('sawtooth', 210, now, 0.4, 0.008, o, 0.1); s.frequency.exponentialRampToValueAtTime(150, now + 0.4); }
    },
  });

  BB.Bus.on('input', () => A.unlock());
  // 이 사이트에서 전에 소리를 허락했다면 브라우저가 입력 없이도 재생을 허용한다: 열자마자 한 번 시도
  window.addEventListener('load', () => A.unlock());
  BB.Bus.on('settings', () => A.apply());
  BB.Bus.on('sfx', (n) => A.sfx(n));
})();

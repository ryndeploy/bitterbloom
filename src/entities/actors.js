// 플레이어 · 경로 이동 NPC
(function () {
  const OPP = { left: 'right', right: 'left', up: 'down', down: 'up', upleft: 'right', upright: 'left' };   // upleft(W)↔right(S) · upright(D)↔left(A)
  const VIA = { left: 'down', right: 'down', up: 'left', down: 'right', upleft: 'up', upright: 'up' }; // 반대 방향 전환 시 거쳐 가는 방향
  const DIAG_FB = { upleft: 'left', upright: 'right' };
  // 두 키 방향을 이루는 한 키 방향들 (W+D=up: W↖·D↗, S+A=down: S↘·A↙, W+A=left: W↖·A↙, S+D=right: S↘·D↗)
  const PART = { up: ['upleft', 'upright'], down: ['right', 'left'], left: ['upleft', 'left'], right: ['right', 'upright'] };   // 대각선 애니가 없는 캐릭터(절차 생성 손님 등)는 앞 대각선으로

  // 걸음 주기(두 걸음)당 화면 이동 거리(px): 옆모습은 보폭이 크게 보이고, 앞/뒷모습은 화면상 이동이 짧다.
  // 실제 화면 속도 ÷ 주기 거리 = 초당 주기 → 6프레임 애니(기준 초당 1주기)의 timeScale
  const CYCLE_PX = { walk: { side: 84, vert: 44 }, run: { side: 120, vert: 64 }, carrywalk: { side: 80, vert: 42 } };   // 걷기 약 3.3걸음/초 · 달리기 약 4.2걸음/초

  // 화면 이동 방향 → 바라보는 방향: 바로 위·아래는 원래 뒷모습·앞모습 도트, 비스듬히 위쪽이면 뒤 대각선, 비스듬히 아래쪽이면 앞 대각선
  // (클릭 이동은 타일을 따라 걷기 때문에 뒤로 갈 때 화면상 항상 비스듬히 위쪽 → 뒤 대각선)
  // 위쪽 판단은 거리(px)가 아니라 기울기로: 칸에 거의 다 왔을 때 남은 거리가 작아도 방향이 바뀌지 않게
  BB.dirFromScreen = (dx, dy) => Math.abs(dx) > Math.abs(dy) * 1.2 ? (dy < -Math.abs(dx) * 0.01 ? (dx < 0 ? 'upleft' : 'upright') : dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

  // 의자에 걸터앉기 그림(CharFrame.sitFwd)은 의자 앞쪽(식탁 쪽)으로 옮겨 그린다: 무릎이 좌판 끝에서 꺾여 다리가 의자 아래로 내려온다
  const SIT_FWD = { left: [-6, 6], right: [6, 6], upleft: [-6, -3], upright: [6, -3] };
  const STOOL_FWD = { left: [-3, 3], right: [3, 3], upleft: [-3, 3], upright: [3, 3] };   // 바 의자(높고 둥근 방석): 방석 가운데에 내려앉는다

  class Actor {
    constructor(scene, key, u, v, dir = 'down') {
      this.scene = scene; this.key = key; this.u = u; this.v = v; this.dir = dir; this.lift = 0; this.depthBias = 0;
      this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.42);
      this.spr = scene.add.sprite(0, 0, key, BB.frameOf('idle', dir)).setOrigin(...(BB.CharFrame[key] ? [BB.CharFrame[key].ox, BB.CharFrame[key].oy] : [0.5, 46 / 48]));
      this.state = 'idle';
      this.sync();
    }
    play(name, timeScale = 1) {
      let k = `${this.key}_${name}_${this.dir}`;
      if (DIAG_FB[this.dir] && !this.scene.anims.exists(k)) k = `${this.key}_${name}_${name === 'sit' ? 'up' : DIAG_FB[this.dir]}`;   // 앉기는 뒷모습 (앞 의자 등받이가 앞모습을 가리지 않게)
      if (this.spr.anims.isPaused) this.spr.anims.resume();
      if (this.spr.anims.currentAnim?.key !== k) {
        // 이동 중 방향 전환: 같은 걷기 동작이면 발 위치(프레임 순서)를 이어서 재생해 발이 튀지 않게
        const cur = this.spr.anims.currentAnim, same = cur && cur.key.replace(/_[a-z]+$/, '') === `${this.key}_${name}` && /walk|run/.test(name);
        const idx = same && this.spr.anims.currentFrame ? this.spr.anims.currentFrame.index - 1 : 0;
        this.spr.play(k);
        if (same && idx) { const a = this.spr.anims.currentAnim; if (a && a.frames[idx]) this.spr.anims.setCurrentFrame(a.frames[idx]); }
      }
      this.spr.anims.timeScale = timeScale;
    }
    // 화면 기준으로 대상 쪽을 바라본다
    faceTo(u, v) {
      const dx = (u - this.u - (v - this.v)) * 32, dy = (u - this.u + (v - this.v)) * 16;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      this.dir = BB.dirFromScreen(dx, dy);
    }
    sync() {
      const p = BB.Iso.toScreen(this.u, this.v);
      const cf = BB.CharFrame[this.key], f = ((this.sitting || this.seat) && cf && cf.sitFwd && (this.lift > 10 ? STOOL_FWD : SIT_FWD)[this.dir]) || [0, 0];
      this.spr.setPosition(Math.round(p.x) + f[0], Math.round(p.y - this.lift) + f[1]);
      this.shadow.setPosition(Math.round(p.x), Math.round(p.y)).setVisible(this.lift < 3);
      const d = BB.Iso.depth(this.u, this.v) + this.depthBias;
      this.spr.setDepth(d); this.shadow.setDepth(d - 0.5);
    }
    screenPos() { const p = BB.Iso.toScreen(this.u, this.v); const cf = BB.CharFrame[this.key]; return { x: p.x, y: p.y - (cf && cf.head ? cf.head : 44) - this.lift }; }
    destroy() { this.spr.destroy(); this.shadow.destroy(); }
    // 이번 프레임에 실제로 움직인 칸 거리(du, dv) → 걷기 애니 재생 배율
    stepRate(anim, du, dv, dt) {
      if (!BB.CharFrame[this.key + '_walk6']) return Math.hypot(du, dv) / dt / 2.6;
      const px = Math.hypot((du - dv) * 32, (du + dv) * 16) / Math.max(dt, 1e-3);
      const c = CYCLE_PX[anim] || CYCLE_PX.walk, side = this.dir !== 'up' && this.dir !== 'down';
      return Math.max(0.6, Math.min(3.2, px / (side ? c.side : c.vert)));
    }
    moveAnim(anim, du, dv, dt) {
      this.settle = 0;
      const r = this.stepRate(anim, du, dv, dt);
      this.rate = this.rate ? this.rate + (r - this.rate) * Math.min(1, dt * 10) : r;   // 급격한 속도 변화는 부드럽게
      this.play(anim, this.rate);
    }
    // 정지: 보폭이 벌어진 프레임이면 두 발이 모인 프레임을 잠깐 거쳐 Idle 로
    stopAnim(name, dt) {
      const a = this.spr.anims, cur = a.currentAnim && a.currentAnim.key;
      if (cur && /_(walk|run|carrywalk)_/.test(cur) && BB.CharFrame[this.key + '_walk6'] && !this.settle) {
        // 두 발이 모인 프레임 = 주기의 1/4, 3/4 지점
        const i = a.currentFrame ? a.currentFrame.index - 1 : 0, n = a.currentAnim.frames.length, p1 = n === 6 ? 2 : n / 4, p2 = n === 6 ? 5 : (3 * n) / 4;   // 6프레임: 2·5번이 엇갈림
        if (i !== p1 && i !== p2) { this.settle = 0.11; a.pause(); a.setCurrentFrame(a.currentAnim.frames[i < n / 2 ? p1 : p2]); return; }
      }
      if (this.settle > 0) { this.settle -= dt; if (this.settle > 0) return; }
      this.settle = 0; this.rate = 0;
      this.play(name);
    }
  }
  BB.Actor = Actor;

  const WALK = 3.2, RUN = 5.6;   // 플레이어 이동 속도(칸/초)
  BB.Player = class extends Actor {
    constructor(scene, u, v, dir) { super(scene, 'player', u, v, dir); this.r = 0.24; this.locked = false; this.action = null; this.turnT = 0; this.wantDir = dir; this.seat = null; }
    // 작업 동작: anim 재생 후 dur 초 뒤 해제
    act(anim, dur, cb) { this.action = { anim, t: dur, cb }; this.play(anim); }
    sitOn(seat) { this.seat = seat; this.u = seat.x + 0.5; this.v = seat.y + 0.5; this.dir = seat.dir; this.lift = seat.lift || 0; this.depthBias = 0.6; }
    // 마우스 클릭 이동: 칸 경로를 따라 걷고 도착하면 cb
    setRoute(path, cb) { this.route = path.slice(); this.routeCb = cb; if (this.seat) this.standUp(); }
    standUp() { const ex = this.seat.exit; if (this.seat.rec && this.seat.rec.occupant === 'player') this.seat.rec.occupant = null; this.seat = null; this.lift = 0; this.depthBias = 0; if (ex) { this.u = ex.x + 0.5; this.v = ex.y + 0.5; } }
    footstep(dist, running) {
      this.stepAcc = (this.stepAcc || 0) + dist;
      if (this.stepAcc >= (running ? 1.05 : 0.9)) { this.stepAcc = 0; BB.Audio && BB.Audio.sfx('step', { surface: this.scene.surfaceAt(this.u, this.v), run: running }); }
    }
    update(dt) {
      const S = BB.State, I = BB.Input;
      if (this.action) {
        this.action.t -= dt; this.play(this.action.anim);
        if (this.action.t <= 0) { const cb = this.action.cb; this.action = null; cb && cb(); }
        this.sync(); return;
      }
      // 쿼터뷰 이동: 키 하나 = 타일 한 축(화면에서 비스듬히) — W ↖ 뒤 왼쪽 · D ↗ 뒤 오른쪽 · S ↘ 앞 오른쪽 · A ↙ 앞 왼쪽
      // 두 키를 같이 누르면 화면 바로 위(W+D, 뒷모습)·아래(S+A, 앞모습)·옆(W+A 왼쪽 · S+D 오른쪽)
      let tu = 0, tv = 0;
      if (!this.locked) {
        if (I.isDown('up')) tu -= 1;
        if (I.isDown('down')) tu += 1;
        if (I.isDown('left')) tv += 1;
        if (I.isDown('right')) tv -= 1;
      }
      if ((tu || tv) || this.locked) this.route = null;
      if (this.route && !this.locked) return this.followRoute(dt);
      const moving = !!(tu || tv);
      if (this.seat) {
        if (!moving) { this.play('sit'); this.sync(); return; }
        this.standUp();
      }
      const carry = S.carrying();
      if (!moving) { this.prevNk = 0; this.holdT = 0; this.stopAnim(carry ? 'carry' : 'idle', dt); this.sync(); return; }
      let want = BB.dirFromScreen((tu - tv) * 32, (tu + tv) * 16);
      // 두 키를 떼는 순간이 조금 어긋나 한 키만 잠깐 남아도 방향이 튀지 않게: 0.1초 동안은 두 키 방향 유지
      // 두 키 중 하나만 먼저 뗀 순간(눌린 키 2→1)에만 0.1초 동안 두 키 방향 유지
      const nk = (tu ? 1 : 0) + (tv ? 1 : 0);
      if (nk < (this.prevNk || 0) && PART[this.dir] && PART[this.dir].includes(want)) this.holdT = 0.1;
      this.prevNk = nk;
      if (this.holdT > 0) { this.holdT -= dt; if (PART[this.dir] && PART[this.dir].includes(want)) want = this.dir; else this.holdT = 0; }
      // 방향 전환: 정반대로 돌 때는 옆 방향을 잠깐 거쳐 자연스럽게 돈다
      if (want !== this.wantDir) { this.wantDir = want; if (OPP[this.dir] === want) { this.dir = VIA[want]; this.turnT = 0.07; } }
      if (this.turnT > 0) this.turnT -= dt; else this.dir = want;
      const tired = S.data.fatigue >= 75, running = I.isDown('run') && S.data.fatigue < 95 && !carry;
      const speed = (running ? RUN : WALK) * (tired ? 0.85 : 1);   // 칸/초
      if (running) S.addFatigue(dt * 0.25);
      const len = Math.hypot(tu, tv); tu /= len; tv /= len;
      const du = tu * speed * dt, dv = tv * speed * dt;
      const g = this.scene.grid;
      // 문 칸 쪽으로 걸어 들어가면 바로 나간다
      const fx = Math.floor(this.u + tu * 0.6), fy = Math.floor(this.v + tv * 0.6);
      if (this.scene.walkIntoDoor && this.scene.walkIntoDoor(fx, fy)) { this.play('walk'); this.sync(); return; }
      const mu = !g.collides(this.u + du, this.v, this.r), mv = !g.collides(this.u, this.v + dv, this.r);
      const u0 = this.u, v0 = this.v;
      if (mu) this.u += du;
      if (mv) this.v += dv;
      this.footstep(Math.hypot(mu ? du : 0, mv ? dv : 0), running);
      // 문·좁은 통로 보정: 한 축이 막혔을 때 칸 중앙으로 살짝 밀어 주면 지나갈 수 있으면 정렬한다
      const nudge = (axis, d) => {
        const other = axis === 'u' ? 'v' : 'u', c = Math.floor(this[other]) + 0.5, off = c - this[other];
        if (Math.abs(off) < 0.02 || Math.abs(off) > 0.45) return;
        const test = (o) => (axis === 'u' ? !g.collides(this.u + Math.sign(d) * 0.3, o, this.r) : !g.collides(o, this.v + Math.sign(d) * 0.3, this.r));
        if (test(c) && !(axis === 'u' ? g.collides(this.u, c, this.r) : g.collides(c, this.v, this.r))) this[other] += Math.sign(off) * Math.min(Math.abs(off), Math.abs(d) + 0.02);
      };
      if (!mu && Math.abs(du) > 0.001) nudge('u', du);
      if (!mv && Math.abs(dv) > 0.001) nudge('v', dv);
      // 애니메이션 속도를 실제 이동 속도에 맞춘다
      // 애니 재생 속도 = 실제로 움직인 화면 거리 기준 (벽에 막혀 못 움직이면 제자리 걸음 대신 멈춤)
      const mdu = this.u - u0, mdv = this.v - v0;
      if (Math.hypot(mdu, mdv) < speed * dt * 0.15) this.stopAnim(carry ? 'carry' : 'idle', dt);
      else this.moveAnim(carry ? 'carrywalk' : running ? 'run' : 'walk', mdu, mdv, dt);
      this.sync();
    }
    followRoute(dt) {
      const S = BB.State, carry = S.carrying(), g = this.scene.grid;
      const t = this.route[0], tu = t.x + 0.5, tv = t.y + 0.5, du = tu - this.u, dv = tv - this.v, dist = Math.hypot(du, dv);
      const speed = WALK * (S.data.fatigue >= 75 ? 0.85 : 1), mv = speed * dt;
      if (g.blocked(t.x, t.y)) { this.stopAnim(carry ? 'carry' : 'idle', dt); this.sync(); return; }   // 문이 열리기를 기다림
      if (dist > 0.01) this.faceTo(tu, tv);
      const u0 = this.u, v0 = this.v;
      if (dist <= mv) { this.u = tu; this.v = tv; this.route.shift(); }
      else { this.u += (du / dist) * mv; this.v += (dv / dist) * mv; }
      this.footstep(Math.min(dist, mv), false);
      if (!this.route.length) { const cb = this.routeCb; this.route = null; this.routeCb = null; this.stopAnim(carry ? 'carry' : 'idle', dt); this.sync(); cb && cb(); return; }
      // 칸 중심을 지나는 프레임은 이동 거리가 짧을 수 있어 목표 속도로 계산
      const md = Math.hypot(this.u - u0, this.v - v0) || mv;
      this.moveAnim(carry ? 'carrywalk' : 'walk', (this.u - u0) / md * mv, (this.v - v0) / md * mv, dt);
      this.sync();
    }
  };

  // 경로를 따라 걷는 NPC (손님 등)
  BB.Walker = class extends Actor {
    constructor(scene, key, u, v) { super(scene, key, u, v, 'down'); this.path = []; this.speed = 2.0; this.onArrive = null; this.carry = false; this.sitting = false; }
    walkTo(path, cb) { this.path = path ? path.slice() : []; this.onArrive = cb; if (!path) cb && cb(false); }
    step(dt) {
      if (!this.path.length) { if (this.sitting) this.play('sit'); else this.stopAnim(this.carry ? 'carry' : 'idle', dt); this.sync(); return; }
      const t = this.path[0], tu = t.x + 0.5, tv = t.y + 0.5;
      const du = tu - this.u, dv = tv - this.v, dist = Math.hypot(du, dv), mv = this.speed * dt;
      this.faceTo(tu, tv);
      if (dist <= mv) {
        this.u = tu; this.v = tv; this.path.shift();
        if (!this.path.length) { const cb = this.onArrive; this.onArrive = null; this.play(this.carry ? 'carry' : 'idle'); cb && cb(true); }
      } else { this.u += (du / dist) * mv; this.v += (dv / dist) * mv; this.moveAnim(this.carry ? 'carrywalk' : 'walk', (du / dist) * mv, (dv / dist) * mv, dt); }
      this.sync();
    }
  };
})();

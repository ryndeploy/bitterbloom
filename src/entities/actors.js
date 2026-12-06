// 플레이어 · 손님 액터
(function () {
  // 공통: 타일 좌표(u,v)를 가지는 스프라이트 + 그림자
  class Actor {
    constructor(scene, key, u, v, dir = 'down') {
      this.scene = scene; this.key = key; this.u = u; this.v = v; this.dir = dir; this.lift = 0;
      this.shadow = scene.add.image(0, 0, 'shadow').setAlpha(0.42);
      this.spr = scene.add.sprite(0, 0, key, BB.DIRS.indexOf(dir) * 4).setOrigin(0.5, 46 / 48);
      this.moving = false;
      this.sync();
    }
    face(dir) { this.dir = dir; }
    anim() {
      const name = this.key + (this.moving ? '_walk_' : '_idle_') + this.dir;
      if (this.spr.anims.currentAnim?.key !== name) this.spr.play(name);
    }
    sync() {
      const p = BB.Iso.toScreen(this.u, this.v);
      this.spr.setPosition(Math.round(p.x), Math.round(p.y - this.lift));
      this.shadow.setPosition(Math.round(p.x), Math.round(p.y));
      const d = BB.Iso.depth(this.u, this.v) + (this.depthBias || 0);
      this.spr.setDepth(d); this.shadow.setDepth(d - 0.5);
    }
    screenPos() { const p = BB.Iso.toScreen(this.u, this.v); return { x: p.x, y: p.y - 44 - this.lift }; }
    destroy() { this.spr.destroy(); this.shadow.destroy(); }
  }

  BB.Player = class extends Actor {
    constructor(scene, u, v, dir) { super(scene, 'player', u, v, dir); this.speed = 92; this.r = 0.24; this.locked = false; }
    update(dt, k) {
      let sx = 0, sy = 0;
      if (!this.locked) {
        if (k.W.isDown || k.UP.isDown) sy -= 1;
        if (k.S.isDown || k.DOWN.isDown) sy += 1;
        if (k.A.isDown || k.LEFT.isDown) sx -= 1;
        if (k.D.isDown || k.RIGHT.isDown) sx += 1;
      }
      this.moving = !!(sx || sy);
      if (this.moving) {
        this.dir = sx < 0 ? 'left' : sx > 0 ? 'right' : sy < 0 ? 'up' : 'down';
        if (sy && !sx) this.dir = sy < 0 ? 'up' : 'down';
        const len = Math.hypot(sx, sy);
        const { du, dv } = BB.Iso.screenToTileDelta((sx / len) * this.speed * dt, (sy / len) * this.speed * dt * 0.75);
        const g = this.scene.grid;
        if (!g.collides(this.u + du, this.v, this.r)) this.u += du;
        if (!g.collides(this.u, this.v + dv, this.r)) this.v += dv;
      }
      this.anim();
      this.sync();
    }
  };

  // 손님: 경로를 따라 이동하는 NPC
  BB.Walker = class extends Actor {
    constructor(scene, key, u, v) { super(scene, key, u, v, 'down'); this.path = []; this.speed = 2.1; this.onArrive = null; }
    walkTo(path, cb) { this.path = path ? path.slice() : []; this.onArrive = cb; if (!path) cb && cb(false); }
    step(dt) {
      if (!this.path.length) { this.moving = false; this.anim(); this.sync(); return; }
      const t = this.path[0], tu = t.x + 0.5, tv = t.y + 0.5;
      const du = tu - this.u, dv = tv - this.v, dist = Math.hypot(du, dv), mv = this.speed * dt;
      // 타일 축 방향 → 스프라이트 방향
      if (Math.abs(du) > Math.abs(dv)) this.dir = du > 0 ? 'right' : 'left'; else this.dir = dv > 0 ? 'down' : 'up';
      if (dist <= mv) {
        this.u = tu; this.v = tv; this.path.shift();
        if (!this.path.length) { this.moving = false; const cb = this.onArrive; this.onArrive = null; cb && cb(true); }
      } else { this.u += (du / dist) * mv; this.v += (dv / dist) * mv; this.moving = true; }
      this.anim(); this.sync();
    }
  };
})();

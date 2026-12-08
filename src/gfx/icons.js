// 아이템 아이콘 16×16 (게임 내 말풍선 + HTML UI 공용)
(function () {
  const P = BB.px, C = BB.C;
  const bowl = (g, food, garnish) => {
    P.ellipse(g, 8, 9, 6.5, 3, food);
    for (let i = 0; i < 4; i++) P.set(g, 4 + P.hash(i, 1, 9) * 8, 8 + P.hash(i, 2, 9) * 2, garnish);
    P.fill(g, (x, y) => y > 9 && ((x - 8) / 7) ** 2 + ((y - 9) / 5) ** 2 <= 1, (x) => (x < 6 ? C.w4 : x > 11 ? C.w1 : C.w3));
  };
  const plate = (g) => { P.ellipse(g, 8, 11, 7.5, 3.5, C.c0); P.ellipse(g, 8, 10.5, 6, 2.6, C.c1); };
  const D = {
    meat(g) { P.ellipse(g, 7, 9, 5.5, 4.5, (x, y) => (y < 7 ? C.r3 : C.r2)); P.ellipse(g, 7, 9, 2.5, 2, C.r1); P.rect(g, 11, 6, 4, 2, C.c1); P.set(g, 14, 5, C.c1); P.set(g, 14, 8, C.c1); },
    fish(g) { P.ellipse(g, 7, 8, 6, 3, (x, y) => (y > 8 ? C.t4 : C.t3)); P.poly(g, [[12, 8], [15, 5], [15, 11]], C.t2); P.set(g, 4, 7, C.o); P.rect(g, 5, 10, 4, 1, C.t2); },
    mushroom(g) { P.rect(g, 6, 8, 4, 6, (x) => (x > 8 ? C.c0 : C.c1)); P.ellipse(g, 8, 7, 6.5, 4, (x, y) => (y < 6 ? C.p2 : C.p1)); P.set(g, 5, 5, C.c1); P.set(g, 10, 4, C.c1); P.set(g, 11, 7, C.c1); },
    root(g) { P.poly(g, [[4, 6], [10, 5], [13, 14]], (x) => (x < 8 ? C.y1 : C.w4)); P.rect(g, 4, 2, 2, 4, C.m2); P.rect(g, 7, 1, 2, 4, C.m3); P.set(g, 8, 9, C.w2); },
    herb(g) { P.rect(g, 7, 9, 1, 6, C.m2); for (const [x, y] of [[8, 3], [4, 6], [12, 6], [6, 10], [10, 10]].slice(0, 5)) P.ellipse(g, x === 8 ? 8 : x, y === 3 ? 5 : y === 10 ? 8 : 6, 2.4, 2.2, C.r2); P.ellipse(g, 8, 6.5, 2, 2, C.r3); P.set(g, 8, 6, C.y2); },
    flour(g) { P.ellipse(g, 8, 10, 6, 5, (x) => (x > 10 ? C.c0 : C.c1)); P.rect(g, 6, 3, 4, 3, C.c0); P.rect(g, 5, 5, 6, 1, C.w2); P.set(g, 8, 10, C.w4); },
    meat_cut(g) { for (let i = 0; i < 3; i++) { P.ellipse(g, 6 + i * 2, 6 + i * 2.5, 4, 2.5, i === 2 ? C.r3 : C.r2); P.rect(g, 3 + i * 2, 6 + i * 2.5, 6, 1, C.c1); } },
    fish_cut(g) { P.poly(g, [[2, 9], [12, 5], [14, 8], [4, 12]], (x, y) => (y < 8 ? '#e8a090' : '#d98a7a')); for (let i = 0; i < 3; i++) P.line(g, 5 + i * 3, 10 - i, 6 + i * 3, 7 - i, C.c1); },
    mushroom_cut(g) { for (const [x, y] of [[4, 8], [8, 6], [11, 9], [6, 11], [10, 12]]) { P.rect(g, x, y, 3, 2, C.p1); P.set(g, x, y + 2, C.c1); P.set(g, x + 1, y + 2, C.c0); } },
    root_cut(g) { for (const [x, y] of [[3, 8], [7, 6], [10, 9], [6, 11], [11, 4]]) { P.rect(g, x, y, 3, 3, C.y1); P.rect(g, x, y, 3, 1, C.y2); } },
    stew_mush(g) { bowl(g, C.w4, C.p2); },
    soup_root(g) { bowl(g, C.y1, C.r3); },
    grill_meat(g) { plate(g); P.ellipse(g, 8, 9, 5, 2.6, C.w2); P.line(g, 5, 9, 9, 8, C.w0); P.line(g, 7, 10, 11, 9, C.w0); P.set(g, 6, 7, C.r3); P.set(g, 11, 8, C.m3); },
    grill_fish(g) { plate(g); P.ellipse(g, 7.5, 9, 5, 2, C.y0); P.poly(g, [[11, 9], [14, 7], [14, 11]], C.w2); P.line(g, 5, 9, 10, 9, C.w0); P.set(g, 4, 8, C.r3); },
    pie_fish(g) { plate(g); P.ellipse(g, 8, 9, 5.5, 3, (x, y) => (y < 9 ? C.y2 : C.y1)); P.line(g, 4, 8, 12, 9, C.y0); P.set(g, 8, 7, C.w3); },
    bread_meat(g) { P.ellipse(g, 8, 9, 6.5, 4.5, (x, y) => (y < 8 ? C.w5 : C.w3)); P.line(g, 4, 7, 7, 10, C.w2); P.line(g, 8, 6, 11, 9, C.w2); P.set(g, 10, 11, C.r2); },
    burnt(g) { P.ellipse(g, 8, 10, 5.5, 3.5, (x, y) => (P.hash(x, y, 2) > 0.7 ? C.s0 : C.o)); P.set(g, 6, 4, C.s2); P.set(g, 7, 2, C.s3); P.set(g, 10, 5, C.s2); P.set(g, 9, 3, C.s1); },
    dirty_plate(g) { plate(g); P.set(g, 6, 10, C.w2); P.set(g, 9, 11, C.w3); P.set(g, 10, 10, C.w2); P.rect(g, 7, 9, 2, 1, C.s2); },
    knife_basic(g) { P.poly(g, [[2, 12], [10, 4], [12, 6], [4, 13]], (x, y) => (x + y < 15 ? C.k2 : C.k1)); P.line(g, 3, 12, 10, 5, C.c0); P.rect(g, 11, 8, 2, 2, C.y0); P.poly(g, [[11, 9], [14, 12], [13, 13], [10, 10]], C.w2); P.set(g, 12, 11, C.w4); },
    knife_sharp(g) { P.poly(g, [[1, 13], [10, 3], [13, 5], [3, 14]], (x, y) => (x + y < 15 ? C.k1 : C.k0)); P.line(g, 2, 13, 11, 3, C.t4); P.rect(g, 11, 7, 3, 2, C.y2); P.poly(g, [[11, 9], [15, 13], [14, 14], [10, 10]], C.o); P.set(g, 13, 12, C.k2); },
    coin(g) { P.ellipse(g, 8, 8, 5.5, 5.5, (x, y) => (x + y < 14 ? C.y3 : C.y2)); P.rect(g, 7, 5, 2, 6, C.y0); },
    star(g) { P.poly(g, [[8, 1], [10, 6], [15, 6], [11, 9], [13, 15], [8, 11], [3, 15], [5, 9], [1, 6], [6, 6]], C.y2); },
    bubble(g) { P.rect(g, 1, 1, 20, 18, C.c1); P.rect(g, 1, 1, 20, 1, C.c2); P.poly(g, [[8, 19], [14, 19], [10, 24]], C.c1); },
  };
  BB.buildIcons = function (scene) {
    BB.IconURL = {};
    for (const k in D) {
      const g = P.make(k === 'bubble' ? 22 : 16, k === 'bubble' ? 26 : 16);
      D[k](g); P.outline(g, k === 'bubble' ? C.w1 : C.o);
      P.register(scene, 'icon_' + k, g, 'placeholder-icon');
      BB.IconURL[k] = g.c.toDataURL();
    }
  };
})();

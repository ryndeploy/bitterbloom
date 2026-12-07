// 새 식당 맵 미리보기 (?map=v2 일 때만). 새 게임 상태로 restaurant_v2 에서 시작하고 저장 슬롯은 건드리지 않는다.
(function () {
  if (!/[?&]map=v2\b/.test(location.search)) return;
  BB.NOSAVE = true;
  BB.Bus.on('booted', () => setTimeout(() => {
    BB.game.scene.stop('title'); BB.UI.hideTitle();
    const S = BB.State, M = BB.Maps;
    // 골목의 식당 문이 새 식당으로 이어지도록 (미리보기 세션에서만)
    for (const d of (M.alley && M.alley.doors) || []) if (d.to === 'restaurant') { d.to = 'restaurant_v2'; d.at = { x: 20, y: 1 }; }
    BB.newGame();
    S.data.decor.restaurant_v2 = [];
    S.data.player.map = 'restaurant_v2'; S.data.player.x = 3.5; S.data.player.y = 3.5;
    BB.startWorld();
    BB.UI.toast('새 식당 미리보기 · 저장되지 않습니다');
  }, 0));
})();

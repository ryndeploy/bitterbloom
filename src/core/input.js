// 입력 계층: 동작(action) ↔ 키(e.code) 연결. 키 변경 · 기본값 복원 · 누름 상태 · 동작 이벤트
// 게임 장면과 HTML UI 모두 여기서 키를 받는다 (Phaser 키보드는 쓰지 않음 → 일시정지 중에도 메뉴 키 동작)
(function () {
  const S = BB.State;
  const ACTIONS = [
    ['up', '위로 이동'], ['down', '아래로 이동'], ['left', '왼쪽 이동'], ['right', '오른쪽 이동'], ['run', '달리기'],
    ['interact', '상호작용 · 확인'], ['inventory', '가방'], ['quest', '퀘스트 일지'], ['map', '마을 지도'], ['menu', '메뉴 · 뒤로'],
  ];
  const DEFAULTS = {
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    run: ['ShiftLeft', 'ShiftRight'], interact: ['KeyE', 'Enter'], inventory: ['KeyI', 'Tab'], quest: ['KeyJ', null],
    map: ['KeyM', null], menu: ['Escape', null],
  };
  const NAMES = { Escape: 'Esc', ShiftLeft: '왼Shift', ShiftRight: '오른Shift', ControlLeft: '왼Ctrl', ControlRight: '오른Ctrl', AltLeft: '왼Alt', AltRight: '오른Alt',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', CapsLock: 'Caps' };
  const keyName = (c) => (!c ? '—' : NAMES[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num'));

  const down = new Set();
  const handlers = [];
  let capture = null;            // 키 변경 대기: (code) => void

  const I = (BB.Input = {
    ACTIONS, DEFAULTS,
    keys() { return Object.assign({}, DEFAULTS, S.settings.keys || {}); },
    codes(a) { return (I.keys()[a] || []).filter(Boolean); },
    is(a, code) { return I.codes(a).includes(code) || (a === 'menu' && code === 'Escape'); },   // Esc 는 항상 메뉴(잠김 방지)
    isDown(a) { return I.codes(a).some((c) => down.has(c)); },
    label(a) { return keyName(I.codes(a)[0]); },
    labels(a) { return I.codes(a).map(keyName).join(' / '); },
    keyName,
    // 키 변경: slot 0(주) 또는 1(보조). 같은 키를 쓰던 다른 동작에서는 그 키를 뺀다
    rebind(a, slot, code) {
      const k = I.keys(), out = {};
      for (const x in k) out[x] = k[x].slice();
      for (const x in out) out[x] = out[x].map((c) => (c === code ? null : c));
      out[a][slot] = code;
      if (!out.menu[0]) out.menu[0] = 'Escape';
      S.settings.keys = out; S.saveSettings();
    },
    reset() { S.settings.keys = null; S.saveSettings(); },
    capture(fn) { capture = fn; },
    capturing() { return !!capture; },
    // 동작 이벤트 등록: fn(action, event) 이 true 를 돌려주면 처리 끝
    on(fn) { handlers.push(fn); return () => handlers.splice(handlers.indexOf(fn), 1); },
    clear() { down.clear(); },
  });

  // 입력 필드(range 등)에서 방향키를 쓰는 동안에는 게임 입력을 막지 않도록 구분
  document.addEventListener('keydown', (e) => {
    BB.Bus.emit('input');                            // 첫 입력: 오디오 잠금 해제 등
    if (capture) {
      e.preventDefault(); e.stopPropagation();
      const fn = capture; capture = null;
      fn(e.code === 'Escape' && !e.shiftKey ? null : e.code);
      return;
    }
    down.add(e.code);
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
    if (e.repeat) return;
    const acts = ACTIONS.map((a) => a[0]).filter((a) => I.is(a, e.code));
    if (e.code === 'Space') acts.push('space');
    if (/^Digit[1-9]$/.test(e.code)) acts.push('digit' + e.code.slice(5));
    for (const a of acts) for (let i = handlers.length - 1; i >= 0; i--) if (handlers[i](a, e) === true) return;
  });
  document.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());
  document.addEventListener('pointerdown', () => BB.Bus.emit('input'));
})();

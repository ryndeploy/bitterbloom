// 퀘스트: 실제 게임 기록(통계·장부·NPC)으로 진행도를 계산한다. 진행 알림 · 완료 보상 · 완료 시 자동 저장
(function () {
  const S = BB.State;
  BB.QuestDefs = [
    { id: 'open', name: '다시 켜진 불', desc: '식당 문 앞 영업 표지판을 돌려 영업을 시작하세요.', need: 1, prog: (d) => d.stats.opened || 0, reward: { money: 20 } },
    { id: 'talk', name: '이웃에게 인사', desc: '쓴꽃 골목의 노점상 로웬과 이야기를 나누세요.', need: 1, prog: (d) => d.stats.talked || 0, reward: { wallet: 5 } },
    { id: 'market', name: '골목 장보기', desc: '노점에서 식재료를 사서 식당으로 배달시키세요.', need: 1, prog: (d) => d.stats.bought || 0, reward: { wallet: 10 } },
    { id: 'serve3', name: '첫 손님들', desc: '손님 3명에게 요리를 내고 계산을 받으세요.', need: 3, prog: (d) => d.stats.served, reward: { money: 30, rep: 3 } },
    { id: 'rest', name: '쉬는 것도 일', desc: '집 침대에서 휴식을 취하세요.', need: 1, prog: (d) => d.stats.slept || 0, reward: { wallet: 10 } },
    { id: 'decor', name: '나만의 가게', desc: '장식이나 가구를 하나 사서 배치하세요.', need: 1, prog: (d) => d.stats.placed || 0, reward: { money: 25 } },
    { id: 'serve15', name: '골목의 입소문', desc: '손님 15명에게 요리를 내세요.', need: 15, after: 'serve3', prog: (d) => d.stats.served, reward: { money: 80, rep: 5 } },
    { id: 'profit', name: '흑자 장부', desc: '하루 순이익 100냥 이상으로 하루를 마치세요. (06:00 정산)', need: 1, after: 'serve3', prog: (d) => (d.ledger.history.some((h) => h.net >= 100) ? 1 : 0), reward: { wallet: 40 } },
  ];
  const rewardText = (r) => [r.money && `가게 +${r.money}냥`, r.wallet && `지갑 +${r.wallet}냥`, r.rep && `평판 +${r.rep}`].filter(Boolean).join(' · ');

  const Q = (BB.Quests = {
    rewardText,
    state(id) { const q = S.data.quests; return q[id] || (q[id] = { p: null, done: false }); },
    visible(def) { return !def.after || Q.state(def.after).done; },
    list() { return BB.QuestDefs.filter(Q.visible).map((def) => ({ def, st: Q.state(def.id), p: Math.min(def.need, def.prog(S.data)) })); },
    // 진행도 확인. 처음 보는 퀘스트는 조용히 기록만 한다
    check(silent) {
      const d = S.data;
      for (const def of BB.QuestDefs) {
        if (!Q.visible(def)) continue;
        const st = Q.state(def.id); if (st.done) continue;
        const p = Math.min(def.need, def.prog(d)), first = st.p === null;
        if (p >= def.need) {
          st.p = p; st.done = true; st.doneDay = d.day;
          const r = def.reward;
          if (r.money) S.addMoney(r.money, `퀘스트 보상: ${def.name}`, '퀘스트 보상');
          if (r.wallet) S.addWallet(r.wallet, `퀘스트 보상: ${def.name}`);
          if (r.rep) S.addRep(r.rep);
          BB.Bus.emit('toast', `퀘스트 완료 — ${def.name} (${rewardText(r)})`);
          BB.Bus.emit('sfx', 'quest');
          S.autosave('퀘스트 완료');
          BB.Bus.emit('quest', def.id);
        } else if (!first && p > st.p && !silent) {
          st.p = p; BB.Bus.emit('toast', `퀘스트 진행 — ${def.name} ${p}/${def.need}`);
        } else st.p = p;
      }
    },
  });
  for (const ev of ['stats', 'money', 'newday', 'quest']) BB.Bus.on(ev, () => { if (BB.scene && BB.game.scene.isActive('world')) Q.check(); });
})();

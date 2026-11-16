// チャット欄・吹き出し・ヘッダー・スタート画面
(function () {
  const { CFG, gfx: G } = LBC;
  const $ = (id) => document.getElementById(id);
  const c = LBC.child;
  let bubbleTimer = 0;
  let avatarUrl = '';

  function makeAvatar() {
    const [cv, x] = G.canvas(20, 18);
    const spr = LBC.drawChildSprite({ view: 'front', body: 'stand', eyes: 'open', mouth: 'smile', arms: {} });
    x.drawImage(spr, 14, 14, 20, 18, 0, 0, 20, 18);
    return G.outline(cv).toDataURL();
  }

  const ui = (LBC.ui = {
    init() {
      avatarUrl = makeAvatar();
      $('chat-send').addEventListener('click', ui.send);
      $('chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) ui.send();
      });
    },
    send() {
      const input = $('chat-input');
      const text = input.value.trim();
      if (!text || !LBC.started || $('chat-send').disabled) return;
      input.value = '';
      ui.addChat('player', 'あなた', text);
      LBC.dialogue.chat(text);
    },
    // 入力はすべて textContent で入れる（HTMLとして解釈させない）
    addChat(type, name, text) {
      const log = $('chat-log');
      const row = document.createElement('div');
      row.className = 'chat-entry ' + type;
      const av = document.createElement('div');
      av.className = 'chat-avatar ' + type;
      if (type === 'child') {
        const img = document.createElement('img');
        img.src = avatarUrl; img.alt = '';
        av.appendChild(img);
      } else av.textContent = 'あ';
      const body = document.createElement('div');
      body.className = 'chat-body';
      const nm = document.createElement('div');
      nm.className = 'chat-name';
      nm.textContent = name + '　' + LBC.time.fmt();
      const tx = document.createElement('div');
      tx.className = 'chat-text';
      tx.textContent = text;
      body.append(nm, tx);
      row.append(av, body);
      log.appendChild(row);
      while (log.children.length > 120) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
      return { set(t) { tx.textContent = t; log.scrollTop = log.scrollHeight; } };
    },
    bubble(text) {
      const b = $('bubble');
      b.textContent = text;
      b.classList.add('show');
      bubbleTimer = CFG.BUBBLE_MS;
    },
    setBusy(on) { $('chat-send').disabled = on; },
    toast(msg) {
      const t = $('error-toast');
      t.textContent = msg;
      t.style.display = 'block';
      clearTimeout(ui._toast);
      ui._toast = setTimeout(() => { t.style.display = 'none'; }, 6000);
    },
    frame(realDt) {
      // 吹き出しを子供の頭の上に追従させる
      const b = $('bubble');
      if (bubbleTimer > 0) {
        bubbleTimer -= realDt;
        if (bubbleTimer <= 0) b.classList.remove('show');
        const S = CFG.SCALE;
        const asleep = LBC.world.asleep;
        const hx = (asleep ? LBC.POS.bed.x + 58 : c.x) * S;
        const hy = (asleep ? LBC.POS.bed.base - 44 : c.headTop() - 9) * S;
        const w = b.offsetWidth, h = b.offsetHeight;
        const left = Math.max(6, Math.min(CFG.W * S - w - 6, hx - w / 2));
        const top = Math.max(6, hy - h - 12);
        b.style.left = left + 'px';
        b.style.top = top + 'px';
        b.style.setProperty('--tail', Math.max(14, Math.min(w - 14, hx - left)) + 'px');
      }
      // ヘッダー
      const ph = LBC.time.phase();
      const icon = LBC.world.weather === 'rain' && ph !== 'night' ? '🌧️' : { morning: '🌅', day: '☀️', evening: '🌇', night: '🌙' }[ph];
      $('clock').textContent = icon + ' ' + LBC.time.fmt();
      $('activity').textContent = LBC.started ? c.emoji + ' ' + c.label : '';
      const m = LBC.mood;
      $('m-energy').style.width = m.energy + '%';
      $('m-tummy').style.width = m.tummy + '%';
      $('m-fun').style.width = m.fun + '%';
    },
  });
})();

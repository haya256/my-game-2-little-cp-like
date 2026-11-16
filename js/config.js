// 設定とデバッグ用URLパラメータ
(function () {
  const q = new URLSearchParams(location.search);
  const LBC = (window.LBC = {});

  LBC.CFG = {
    W: 256,            // 論理解像度（この低解像度バッファに全部描いて整数倍で表示する）
    H: 192,
    SCALE: 3,
    OLLAMA_URL: 'http://localhost:11434/api/chat',
    OLLAMA_MODEL: 'qwen3:8b',
    OLLAMA_THINK: false,   // 考え込みモードを切る（入れると1回の返事に10秒以上かかる）
    OLLAMA_TIMEOUT: 45000,
    MONOLOGUE_MIN: 120000, // 何も起きないときのつぶやき間隔（実時間ms）
    MONOLOGUE_MAX: 180000,
    EVENT_GAP: 50000,      // 出来事つぶやきの最短間隔（実時間ms）
    BUBBLE_MS: 8000,
    DEFAULT_NAME: 'ひなた',
    START_MIN: 6 * 60 + 40, // 開始時刻 06:40（1実秒 = 1ゲーム分）
  };

  // ?speed=60 / ?time=21:30 / ?act=blocks / ?nostart / ?bare
  const speed = parseFloat(q.get('speed'));
  LBC.debug = {
    speed: speed > 0 ? Math.min(speed, 600) : 1,
    time: q.get('time'),
    act: q.get('act'),
    nostart: q.has('nostart'),
    bare: q.has('bare'),   // チャット欄を隠して部屋だけ表示（確認用）
  };
  if (LBC.debug.time) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(LBC.debug.time);
    if (m) LBC.CFG.START_MIN = (parseInt(m[1], 10) % 24) * 60 + (parseInt(m[2], 10) % 60);
  }

  LBC.rand = (a, b) => a + Math.random() * (b - a);
  LBC.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  LBC.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
})();

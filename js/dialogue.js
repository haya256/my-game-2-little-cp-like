// セリフ：Ollama との会話、出来事つぶやき、未接続時のフォールバック
(function () {
  const { CFG, pick, rand } = LBC;
  const c = LBC.child, W = LBC.world, T = LBC.time;

  // 出来事 → Ollama へのお願い
  const EVENT_PROMPTS = {
    greet: 'いま、はじめて会った人にあいさつします。元気よく自己紹介してください。',
    wake: '朝、ベッドから起きたところです。ぐっすり眠れた感じで、朝の一言をつぶやいて。',
    bedtime: 'もう眠くなってきました。パジャマに着替えて寝るところです。おやすみ前の一言をつぶやいて。',
    blocks_fall: '高く積んだ積み木の塔が、がらがらと崩れてしまいました。一言つぶやいて。',
    blocks_done: '積み木を全部積んで、高い塔が完成しました。うれしい一言をつぶやいて。',
    ball: 'ボールを蹴って追いかけて遊んでいます。一言つぶやいて。',
    dino: '恐竜のおもちゃで、恐竜ごっこをしています。恐竜になりきって一言。',
    book: '絵本を読んでいます。読んでいるお話について一言つぶやいて。',
    draw_done: () => `お絵かきで「${W.lastDrawing || 'え'}」の絵が描けました。これから壁にはります。うれしい一言を。`,
    meal: () => `${MEAL_JA[W.currentMeal] || 'ごはん'}の時間です。いただきますの一言を。`,
    meal_done: () => `${MEAL_JA[W.currentMeal] || 'ごはん'}を食べ終わりました。ごちそうさまの一言を。`,
    window: () => `窓の外をながめています。外は${WEATHER_JA[W.weather]}です。見えたものについて一言つぶやいて。`,
    tidy: '夕方になったので、おもちゃをおもちゃ箱に片付けはじめます。一言つぶやいて。',
    sleepy: 'あくびが出ました。ちょっと眠いです。一言つぶやいて。',
    hungry: 'おなかがすいてきました。一言つぶやいて。',
    idle: 'その様子のまま、一言つぶやいて。',
  };
  const MEAL_JA = { breakfast: '朝ごはん', lunch: 'お昼ごはん', snack: 'おやつ', dinner: '晩ごはん' };
  const WEATHER_JA = { sunny: '晴れ', cloudy: 'くもり', rain: '雨' };

  // ---------- フォールバック（Ollama 未接続時）----------
  const LINES = {
    greet: ['はじめまして！いっしょにあそぼうね！', 'こんにちは！きょうはなにしてあそぶ？'],
    wake: ['おはよう！きょうもたのしいことあるかな！', 'よくねれたよ！きょうはなにしてあそぼう？', 'ゆめでひこうきにのったんだよ！たのしかった！', 'うーん、よくねた！あさだよ！'],
    bedtime: ['ねむくなってきたな〜。おやすみなさい', 'きょうはいっぱいあそんだね。おやすみ！', 'あくびがとまらないよ〜', 'ゆめでなにみようかな'],
    blocks_fall: ['わあっ！くずれちゃった！', 'あーあ、がらがらがら〜！もういっかい！', 'びっくりした！でもおもしろい！'],
    blocks_done: ['やったー！たかくつめた！', 'みて！おしろができたよ！', 'つみき、ぜんぶつめた！すごいでしょ？'],
    ball: ['えいっ！とんでけー！', 'ころころするの、たのしいよ！', 'ボールあそびさいこう！', 'まてまて〜！'],
    dino: ['ガオー！きょうりゅうだぞー！', 'のっし、のっし！つよいんだぞ！', 'きょうりゅうってむかしほんとにいたんだよね！すごい！'],
    book: ['このえほん、おもしろい！', 'つづきがきになるなあ', 'へえ〜、そうなんだ！', 'このおはなし、だいすきなんだ'],
    draw_done: ['できた！じょうずにかけたでしょ？', 'みてみて！かべにはるね！', 'いろをいっぱいつかったよ！'],
    meal: ['いただきまーす！', 'わあ、おいしそう！いただきます！', 'おなかぺこぺこ！いただきます！'],
    meal_done: ['ごちそうさまでした！', 'おなかいっぱい！おいしかった〜', 'ぜんぶたべたよ！'],
    window_sunny: ['おひさまあたたかいね〜', 'くもがうごいてるよ！', 'そとであそびたいなあ'],
    window_cloudy: ['きょうはくもりだね', 'おひさま、かくれんぼしてる'],
    window_rain: ['あめがふってるね', 'あめのおと、すきだよ', 'はやくやまないかなあ'],
    window_night: ['おほしさま、みつけた！', 'おつきさま、きれいだね', 'そと、まっくらだよ'],
    window_evening: ['ゆうやけきれいだね', 'そとがあかくなってきたよ'],
    tidy: ['おかたづけするよ！', 'おもちゃさん、おうちにかえろうね', 'きれいにするぞー！'],
    sleepy: ['ふわぁ…ちょっとねむいな', 'あくびがでちゃった'],
    hungry: ['おなかすいたなあ…', 'ぐう〜っておなかがなったよ', 'ごはんまだかなあ'],
    idle_morning: ['きょうはなにしてあそぼう？', 'あさだよ！がんばるぞ！', 'きょうはいいてんきかな？'],
    idle_day: ['きょうはなにしようかな〜', 'たのしいな！', 'このへや、すきだよ', 'きょうはいいことありそうな気がする！', 'ジャンプしたい気分！えいっ！'],
    idle_evening: ['もうゆうがただね、はやいなあ', 'きょうたのしかったなあ', 'あしたもたのしいといいな'],
    idle_night: ['そろそろねようかな', 'もうちょっとだけおきてたい', 'きょうはいっぱいあそんだね'],
    sleep: ['むにゃむにゃ…きょうりゅう…', 'zzz…つみき…たかい…', 'むにゃ…たのしい…ゆめ…', 'すやすや…'],
    response: ['そうなんだ！しらなかった！', 'えへへ、ありがとう！', 'ほんと？！すごーい！', 'うん！たのしいよ！', 'そっかそっか！なるほどね〜', 'ねえねえ、もっとおしえて！', 'それ、おもしろそう！やってみたい！', 'へえ〜！そうなんだ！', 'ありがとう、うれしいな！', 'いっしょにあそぼうよ！', 'おもしろいね！もっとはなそう！'],
    response_sleep: ['むにゃ…なあに…', 'うーん…あとで…むにゃ', 'すぅ…すぅ…'],
  };

  function fallback(key) {
    if (key === 'chat') return pick(W.asleep ? LINES.response_sleep : LINES.response);
    if (W.asleep) return pick(LINES.sleep);
    if (key === 'window') {
      const ph = T.phase();
      if (ph === 'night') return pick(LINES.window_night);
      if (ph === 'evening' && W.weather === 'sunny') return pick(LINES.window_evening);
      return pick(LINES['window_' + W.weather]);
    }
    if (key === 'idle') {
      const act = { blocks: 'blocks_done', ball: 'ball', dino: 'dino', book: 'book' }[c.actId];
      if (act && Math.random() < 0.7) return pick(LINES[act]);
      return pick(LINES['idle_' + T.phase()]);
    }
    return pick(LINES[key] || LINES.idle_day);
  }

  // ---------- 文脈 ----------
  function context() {
    const phaseJa = { morning: '朝', day: '昼', evening: '夕方', night: '夜' }[T.phase()];
    const act = { filler: 'のんびりしています' }[c.actId] || c.label;
    const words = LBC.mood.words();
    return `いまは${phaseJa}の${T.fmt()}、天気は${WEATHER_JA[W.weather]}。あなたは${act}。` + (words.length ? `気分：${words.join('、')}。` : '');
  }
  function systemPrompt() {
    let s = `あなたは7歳の元気な子供「${D.name}」です。性別にとらわれず、自由で明るく、すくすく育っています。おもちゃで遊ぶのが大好きで、恐竜・積み木・ボール・絵本・お絵かきが特にお気に入りです。短く、子供らしい話し方をしてください。1〜2文で答えます。難しい言葉は使いません。「だよ」「だね」「すごい！」「やった！」などを使います。プレイヤーに話しかけられたら、友達として元気よく返事してください。逆に質問してくれてもいい。`;
    s += `\n【いまの状況】${context()}`;
    if (W.asleep) s += '\nあなたは今ベッドで眠っています。寝言のように、むにゃむにゃと短く答えてください。';
    return s;
  }

  // ---------- Ollama ----------
  let history = [];
  let busy = false;
  let warned = false;
  let pending = null;         // 応答待ちの間に起きた出来事（1件だけ保留）
  let sinceLast = 0;          // 最後にしゃべってからの実時間
  let nextIdle = rand(CFG.MONOLOGUE_MIN, CFG.MONOLOGUE_MAX);

  async function streamOllama(messages, onText) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CFG.OLLAMA_TIMEOUT);
    try {
      const res = await fetch(CFG.OLLAMA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: CFG.OLLAMA_MODEL, messages, stream: true, think: CFG.OLLAMA_THINK }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '', full = '';
      const eat = (line) => {
        if (!line.trim()) return;
        try {
          const obj = JSON.parse(line);
          if (obj.message && obj.message.content) { full += obj.message.content; onText(full); }
        } catch (e) { /* 壊れた行は読み飛ばす */ }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();                       // 途中で切れた行は次のチャンクへ
        lines.forEach(eat);
      }
      eat(buf);
      return full.trim();
    } finally {
      clearTimeout(timer);
    }
  }

  // key: 'chat' または出来事名
  async function speak(key, userText) {
    busy = true;
    LBC.ui.setBusy(true);
    const isChat = key === 'chat';
    const entry = LBC.ui.addChat('child', D.name, '…');
    LBC.ui.bubble('…');
    let text = '';
    try {
      if (!isChat && W.asleep) throw new Error('asleep');   // 寝言は決まった文から
      const messages = [{ role: 'system', content: systemPrompt() }];
      if (isChat) messages.push(...history, { role: 'user', content: userText });
      else {
        const p = EVENT_PROMPTS[key] || EVENT_PROMPTS.idle;
        messages.push({ role: 'user', content: (typeof p === 'function' ? p() : p) });
      }
      text = await streamOllama(messages, (t) => { entry.set(t); LBC.ui.bubble(t); });
      if (!text) text = 'えへへ…';
      D.online = true; warned = false;
    } catch (e) {
      if (e.message !== 'asleep') {
        // 話しかけたのに繋がらないときだけ知らせる（繋がり直すまで1回）
        if (isChat && !warned) { LBC.ui.toast('Ollamaに接続できません。きまったセリフで返事しています。'); warned = true; }
        D.online = false;
      }
      text = fallback(key);
    }
    entry.set(text);
    LBC.ui.bubble(text);
    if (isChat) {
      history.push({ role: 'user', content: userText }, { role: 'assistant', content: text });
      if (history.length > 20) history = history.slice(-20);
    }
    sinceLast = 0;
    nextIdle = rand(CFG.MONOLOGUE_MIN, CFG.MONOLOGUE_MAX);
    busy = false;
    LBC.ui.setBusy(false);
    if (pending) { const k = pending; pending = null; speak(k); }
  }

  const PRIORITY = { greet: 1, wake: 1, bedtime: 1 };

  const D = (LBC.dialogue = {
    name: CFG.DEFAULT_NAME,
    online: null,
    // 行動の中から呼ばれる。連発しないよう間隔をあける
    event(key) {
      if (!LBC.started) return;
      if (!PRIORITY[key] && sinceLast < CFG.EVENT_GAP) return;
      if (busy) { pending = key; return; }
      speak(key);
    },
    chat(text) {
      if (busy) return false;
      pending = null;
      speak('chat', text);
      return true;
    },
    tick(realDt) {
      sinceLast += realDt;
      if (!busy && sinceLast > nextIdle) speak('idle');
    },
    context,
  });
})();

// 行動（ジェネレータで書いた小さな台本）と、気分・時刻による行動えらび
(function () {
  const { POS, SPR, rand, pick, clamp } = LBC;
  const c = LBC.child, W = LBC.world, T = LBC.time;

  // ---------- 気分 ----------
  const mood = (LBC.mood = {
    energy: 82, tummy: 42, fun: 60,
    update(dt) {
      const m = dt / 1000;                       // ゲーム内の分
      const act = ACTS[c.actId] || {};
      if (W.asleep) {
        this.energy += 0.24 * m; this.tummy -= 0.05 * m;
      } else {
        this.energy -= (0.075 + (act.tire || 0)) * m;
        this.tummy -= 0.2 * m;
        this.fun += ((act.fun || 0) - 0.35) * m;
      }
      this.energy = clamp(this.energy, 0, 100);
      this.tummy = clamp(this.tummy, 0, 100);
      this.fun = clamp(this.fun, 0, 100);
    },
    words() {
      const w = [];
      if (this.energy < 30) w.push('ちょっとねむい');
      if (this.tummy < 30) w.push('おなかがすいている');
      if (this.fun > 72) w.push('とてもごきげん');
      else if (this.fun < 25) w.push('すこしたいくつ');
      return w;
    },
  });

  // ---------- 台本の部品 ----------
  const say = (key) => LBC.dialogue && LBC.dialogue.event(key);
  const emote = (name, dur = 1700) => { c.emote = { name, t: 0, dur }; };
  const clampY = (y) => clamp(y, POS.walkY[0], POS.walkY[1]);

  function* wait(ms) { let t = 0; while (t < ms) t += yield; }

  function* walkTo(tx, ty, speed = 30) {
    c.body = 'stand'; c.view = 'side'; c.moving = true; c.sortY = null;
    c.arms = c.held ? 'carry' : 'swing';
    for (;;) {
      const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
      if (d < 0.8) break;
      if (Math.abs(dx) > 0.6) c.dir = dx > 0 ? 1 : -1;
      const dt = yield;
      const step = Math.min(d, (speed * dt) / 1000);
      c.x += (dx / d) * step; c.y += (dy / d) * step;
      c.walkPhase += step / 4;
    }
    c.x = tx; c.y = ty; c.moving = false;
    c.arms = c.held ? 'carry' : 'down';
  }
  function* hop(h = 6, ms = 380) {
    let t = 0;
    while (t < ms) { t += yield; const k = Math.min(1, t / ms); c.z = h * 4 * k * (1 - k); }
    c.z = 0;
  }
  function front() { c.view = 'front'; c.body = 'stand'; c.arms = c.held ? 'hold' : 'down'; }
  function resetFace() { c.eyes = 'open'; c.mouth = 'smile'; c.look = 0; }
  function resetAll() {
    c.view = 'front'; c.body = 'stand'; c.arms = 'down'; c.moving = false; c.stomp = false;
    c.z = 0; c.sortY = null; resetFace();
  }
  const rugSpot = () => ({ x: POS.rug.x + rand(-14, 10), y: POS.rug.y + rand(-4, 5) });

  function* reachSide(dir, ms = 650) {
    c.view = 'side'; c.dir = dir; c.arms = 'reach';
    yield* wait(ms);
  }
  // おもちゃ箱から出す / しまう
  function* fetchFromBox(held) {
    yield* walkTo(POS.atBox.x, POS.atBox.y);
    yield* reachSide(-1);
    c.held = held; c.arms = 'carry';
    yield* wait(250);
  }
  function* putInBox() {
    yield* walkTo(POS.atBox.x, POS.atBox.y);
    yield* reachSide(-1, 500);
    c.held = null; c.arms = 'down';
    yield* wait(200);
  }
  function* sitAtTable() {
    yield* walkTo(POS.atChair.x, POS.atChair.y);
    c.x = POS.seat.x; c.y = POS.seat.y; c.dir = 1;
    c.view = 'side'; c.body = 'chair'; c.arms = 'table';
    c.sortY = POS.chair.base - 1.5;
    yield* wait(500);
  }
  function leaveTable() {
    c.x = POS.atChair.x; c.y = POS.atChair.y; c.sortY = null;
    c.body = 'stand'; c.view = 'side'; c.arms = 'down'; c.dir = -1;
  }
  function* yawn() {
    front(); c.arms = 'mouth'; c.mouth = 'big'; c.eyes = 'closed';
    yield* wait(1700);
    c.arms = 'down'; resetFace();
  }
  function* changeClothes(outfit) {
    W.poof(c.x, c.y - 14);
    c.view = 'side';
    for (let i = 0; i < 4; i++) { c.dir *= -1; yield* wait(95); }
    c.outfit = outfit;
    c.view = 'front';
    yield* wait(350);
  }

  // ---------- あそび ----------
  const PILE = [[-17, 3], [-12, -2], [-22, -1], [-15, 7], [-9, 5]];

  function* blocks() {
    const B = W.blocks;
    if (B.some((b) => b.state === 'box')) {
      yield* fetchFromBox({ kind: 'blocks', color: 'e' });
      B.forEach((b) => { b.state = 'held'; });
    }
    const spot = rugSpot();
    yield* walkTo(spot.x, spot.y);
    c.held = null;
    c.view = 'front'; c.body = 'sit'; c.arms = 'stack';
    B.forEach((b, i) => {
      const [px, py] = PILE[i];
      if (b.state === 'held') { b.x = spot.x; b.y = spot.y; b.z = 8; }
      b.state = 'floor';
      W.moveBlock(b, spot.x + px, spot.y + py, 0, 420, 5);
    });
    yield* wait(900);

    const tx = spot.x + 17, ty = spot.y + 4;
    for (let round = 0; round < 2; round++) {
      let fell = false;
      for (let n = 0; n < B.length; n++) {
        const b = B.find((k) => k.state === 'floor');
        if (!b) break;
        c.arms = 'stack'; c.eyes = 'down';
        b.state = 'tower';
        W.moveBlock(b, tx + (n % 2 ? 1 : 0), ty, n * 6, 480, 6);
        yield* wait(rand(1500, 2600));
        if (round === 0 && n >= 2 && Math.random() < [0, 0, 0.16, 0.3, 0.3][n]) { fell = true; break; }
      }
      if (fell) {
        B.filter((b) => b.state === 'tower').forEach((b, i) => {
          b.state = 'floor';
          W.moveBlock(b, tx + rand(6, 22) * (i % 2 ? 1 : -0.4), ty + rand(-4, 5), 0, 520, 9);
        });
        c.arms = 'up'; c.eyes = 'wide'; c.mouth = 'o'; emote('excl');
        say('blocks_fall');
        yield* wait(1900);
        c.eyes = 'happy'; c.mouth = 'open'; c.arms = 'down'; emote('note');
        yield* wait(1300);
        resetFace();
        // ちらばった積み木をあつめる
        B.forEach((b, i) => W.moveBlock(b, spot.x + PILE[i][0], spot.y + PILE[i][1], 0, 500, 4));
        yield* wait(800);
      } else {
        c.arms = 'cheer'; c.eyes = 'happy'; c.mouth = 'open'; emote('sparkle', 2200);
        say('blocks_done');
        yield* wait(2800);
        break;
      }
    }
    resetAll();
  }

  function* ball() {
    const b = W.ball;
    if (b.state === 'box') {
      yield* fetchFromBox({ kind: 'ball' });
      b.state = 'held';
      const s = rugSpot();
      yield* walkTo(s.x, s.y);
      c.held = null;
      b.state = 'floor'; b.x = c.x + c.dir * 8; b.y = c.y + 1; b.z = 0; b.vx = 0; b.vz = 0;
      yield* wait(400);
    }
    const kicks = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < kicks; i++) {
      const dir = b.x < 128 ? 1 : -1;
      b.y = clampY(b.y);
      yield* walkTo(clamp(b.x - dir * 7, 14, 242), clampY(b.y - 1), 38);
      c.view = 'side'; c.dir = dir; c.kick = 220;
      b.vx = dir * rand(60, 105); b.vz = rand(45, 95);
      yield* wait(260);
      front(); c.eyes = 'happy'; c.mouth = 'open';
      c.look = dir;
      if (i === 0) emote('note');
      if (i === 1) say('ball');
      let t = 0;
      while ((b.vx !== 0 || b.z > 0) && t < 5000) t += yield;
      resetFace();
      if (Math.random() < 0.4) yield* hop(5, 320);
      yield* wait(rand(300, 900));
    }
    resetAll();
  }

  function* dino() {
    const d = W.dino;
    if (d.state === 'box') {
      yield* fetchFromBox({ kind: 'dino' });
    } else {
      yield* walkTo(clamp(d.x - 8, 14, 240), clampY(d.y));
      yield* reachSide(1, 450);
      c.held = { kind: 'dino' };
    }
    d.state = 'held';
    c.stomp = true;
    for (let i = 0; i < 3; i++) {                 // のっし のっし
      const s = rugSpot();
      yield* walkTo(s.x + (i % 2 ? 26 : -26), s.y, 17);
      yield* wait(350);
    }
    c.stomp = false;
    c.held = null;
    d.state = 'floor'; d.dir = c.dir; d.x = c.x + c.dir * 13; d.y = c.y + 2;
    front(); c.arms = 'roar'; c.mouth = 'big'; c.eyes = 'happy'; emote('excl');
    say('dino');
    yield* hop(5, 320); yield* hop(5, 320);
    yield* wait(1500);
    c.body = 'sit'; c.arms = 'down'; resetFace(); c.look = c.dir;
    yield* wait(rand(3500, 6500));
    if (Math.random() < 0.5) { emote('heart'); yield* wait(1500); }
    resetAll();
  }

  function* book() {
    yield* walkTo(POS.atShelf.x, POS.atShelf.y);
    c.view = 'back'; c.arms = 'reachUp';
    yield* wait(850);
    const color = pick(SPR.BOOK_COLORS);
    c.held = { kind: 'book', color };
    const s = rugSpot();
    yield* walkTo(s.x, s.y);
    c.view = 'front'; c.body = 'sit'; c.arms = 'hold'; c.eyes = 'down'; c.mouth = 'flat';
    const total = rand(22000, 36000);
    let t = 0, said = false;
    while (t < total) {
      const seg = rand(2800, 5200);
      yield* wait(seg); t += seg;
      const r = Math.random();
      if (r < 0.22) { emote('excl'); c.eyes = 'wide'; c.mouth = 'o'; }
      else if (r < 0.4) { emote('question'); c.eyes = 'open'; c.look = 1; }
      else if (r < 0.58) { emote('note'); c.eyes = 'happy'; c.mouth = 'smile'; }
      else if (r < 0.66) { emote('heart'); c.eyes = 'happy'; }
      if (!said && t > total * 0.35) { say('book'); said = true; }
      yield* wait(1300); t += 1300;
      c.eyes = 'down'; c.mouth = 'flat'; c.look = 0;
    }
    resetFace();
    yield* walkTo(POS.atShelf.x, POS.atShelf.y);
    c.view = 'back'; c.arms = 'reachUp';
    yield* wait(700);
    c.held = null;
    resetAll();
  }

  function* draw() {
    yield* sitAtTable();
    W.table.item = { kind: 'paper' };
    c.arms = 'draw'; c.eyes = 'down';
    const total = rand(17000, 26000);
    let t = 0;
    while (t < total) {
      const seg = rand(3000, 5500);
      yield* wait(seg); t += seg;
      if (Math.random() < 0.45) {                // ちょっと考える
        c.arms = 'table'; c.eyes = 'open'; c.look = 1; emote('dots', 1300);
        yield* wait(1400); t += 1400;
        c.arms = 'draw'; c.eyes = 'down'; c.look = 0;
      }
    }
    const used = W.drawings.filter(Boolean);
    const name = pick(SPR.MOTIF_NAMES.filter((n) => !used.includes(n)));
    c.arms = 'table'; c.eyes = 'happy'; c.mouth = 'open'; emote('sparkle', 2000);
    W.lastDrawing = name;
    say('draw_done');
    yield* wait(1800);
    W.table.item = null;
    leaveTable();
    resetFace();
    c.held = { kind: 'paper' };
    const slot = W.drawCount % POS.pins.length;
    W.drawCount++;
    yield* walkTo(POS.pins[slot].x + 2, 143);
    c.view = 'back'; c.dir = 1; c.arms = 'reachUp';
    yield* wait(300);
    const jump = hop(15, 520);
    let done = false, r = jump.next();
    while (!r.done) {
      const dt = yield;
      r = jump.next(dt);
      if (!done && c.z > 13) { W.drawings[slot] = name; c.held = null; done = true; }
    }
    if (!done) { W.drawings[slot] = name; c.held = null; }
    front(); c.arms = 'cheer'; c.eyes = 'happy';
    yield* wait(1400);
    resetAll();
  }

  const MEAL_INFO = {
    breakfast: { label: 'あさごはんをたべています', gain: 55 },
    lunch: { label: 'おひるごはんをたべています', gain: 55 },
    snack: { label: 'おやつをたべています', gain: 30 },
    dinner: { label: 'ばんごはんをたべています', gain: 60 },
  };
  function meal(kind) {
    return function* () {
      yield* sitAtTable();
      W.table.item = { kind: 'food', type: kind, left: 3 };
      W.currentMeal = kind;
      c.eyes = 'happy'; emote('heart');
      say('meal');
      yield* wait(1500);
      resetFace();
      c.arms = 'eat';
      for (let left = 2; left >= 0; left--) {
        yield* wait(rand(4500, 6500));
        W.table.item.left = left;
      }
      W.meals[kind] = true;
      mood.tummy = clamp(mood.tummy + MEAL_INFO[kind].gain, 0, 100);
      c.arms = 'table'; c.eyes = 'happy'; c.mouth = 'smile'; emote('note');
      say('meal_done');
      yield* wait(1800);
      W.table.item = null;
      leaveTable();
      resetAll();
    };
  }

  function* lookOutside() {
    yield* walkTo(POS.atWindow.x, POS.atWindow.y);
    c.view = 'back'; c.arms = 'down';
    yield* wait(2500);
    say('window');
    const total = rand(7000, 13000);
    let t = 0;
    while (t < total) {
      const seg = rand(2500, 4000);
      yield* wait(seg); t += seg;
      if (Math.random() < 0.35) { yield* hop(4, 300); t += 300; }
      else if (Math.random() < 0.4) emote(W.weather === 'rain' ? 'dots' : 'note');
    }
    resetAll();
  }

  function* tidy() {
    say('tidy');
    const B = W.blocks.filter((b) => b.state !== 'box');
    if (B.length) {
      const ax = B.reduce((s, b) => s + b.x, 0) / B.length;
      const ay = B.reduce((s, b) => s + b.y, 0) / B.length;
      yield* walkTo(clamp(ax - 6, 14, 240), clampY(ay));
      yield* reachSide(1, 700);
      B.forEach((b) => { b.state = 'held'; b.z = 0; b.anim = null; });
      c.held = { kind: 'blocks', color: 'y' };
      yield* putInBox();
      W.blocks.forEach((b) => { b.state = 'box'; });
    }
    for (const kind of ['ball', 'dino']) {
      const toy = W[kind];
      if (toy.state !== 'floor') continue;
      yield* walkTo(clamp(toy.x - 8, 14, 240), clampY(toy.y));
      yield* reachSide(1, 450);
      toy.state = 'held'; toy.vx = 0; toy.z = 0;
      c.held = { kind };
      yield* putInBox();
      toy.state = 'box';
    }
    front(); c.arms = 'cheer'; c.eyes = 'happy'; emote('sparkle');
    yield* wait(1500);
    resetAll();
  }

  // ---------- ねる・おきる ----------
  const isSleepTime = () => { const h = T.hour(); return h >= 20.75 || h < 6.5; };

  function goToSleepNow() {
    c.visible = false; c.outfit = 'pj'; c.emote = null;
    W.bed.occupied = true; W.asleep = true;
    c.actId = 'sleep'; c.label = 'ぐっすりねむっています'; c.emoji = '💤';
  }
  function* sleepUntilMorning() {
    goToSleepNow();
    while (isSleepTime()) yield;
    // あさ
    W.newDay();
    W.asleep = false; W.bed.occupied = false;
    c.visible = true; c.x = POS.atBed.x; c.y = POS.atBed.y;
    c.actId = 'wake'; c.label = 'おきたところです'; c.emoji = '🌅';
    front(); c.arms = 'up'; c.eyes = 'closed'; c.mouth = 'big';
    yield* wait(1900);
    c.arms = 'down'; resetFace();
    yield* wait(500);
    yield* changeClothes('day');
    yield* hop(5, 340);
    say('wake');
    yield* wait(1200);
  }
  function* bedtime() {
    yield* yawn();
    say('bedtime');
    yield* wait(600);
    yield* changeClothes('pj');
    c.eyes = 'sleepy';
    yield* wait(900);
    yield* walkTo(POS.atBed.x, POS.atBed.y, 20);
    front(); c.eyes = 'sleepy';
    yield* wait(700);
    yield* sleepUntilMorning();
  }

  // ---------- すきま動作 ----------
  function* filler() {
    const opts = ['wander', 'wander', 'look', 'hum', 'stretch'];
    if (mood.energy > 50) opts.push('hop', 'hop');
    if (mood.energy < 38) opts.push('yawn', 'yawn', 'rest');
    if (mood.tummy < 28) opts.push('hungry', 'hungry');
    switch (pick(opts)) {
      case 'wander':
        yield* walkTo(rand(30, 226), rand(146, 178), 26);
        front(); yield* wait(rand(800, 2200));
        break;
      case 'look':
        front();
        for (let i = 0; i < 3; i++) { c.look = i % 2 ? 1 : -1; yield* wait(700); }
        c.look = 0; yield* wait(500);
        break;
      case 'hum':
        front(); c.eyes = 'happy'; emote('note', 2600);
        for (let i = 0; i < 4; i++) { c.look = i % 2 ? 1 : -1; yield* wait(600); }
        break;
      case 'stretch':
        front(); c.arms = 'up'; c.eyes = 'closed';
        yield* wait(1600);
        break;
      case 'hop':
        front(); c.eyes = 'happy'; c.mouth = 'open'; c.arms = 'cheer';
        yield* hop(7, 380); yield* hop(7, 380);
        yield* wait(400);
        break;
      case 'yawn':
        yield* yawn(); say('sleepy');
        yield* wait(800);
        break;
      case 'rest':
        front(); c.body = 'sit'; c.eyes = 'sleepy';
        yield* wait(rand(3500, 6000));
        break;
      case 'hungry':
        front(); c.arms = 'tummy'; c.mouth = 'flat'; emote('sweat');
        say('hungry');
        yield* wait(2200);
        break;
    }
    resetAll();
  }

  // ---------- 行動の一覧 ----------
  const ACTS = (LBC.ACTS = {
    blocks: { label: 'つみきであそんでいます', emoji: '🧱', fun: 0.55, run: blocks, toy: true },
    ball: { label: 'ボールであそんでいます', emoji: '⚽', fun: 0.6, tire: 0.08, run: ball, toy: true },
    dino: { label: 'きょうりゅうごっこをしています', emoji: '🦖', fun: 0.55, tire: 0.02, run: dino, toy: true },
    book: { label: 'えほんをよんでいます', emoji: '📖', fun: 0.45, run: book },
    draw: { label: 'おえかきをしています', emoji: '🖍️', fun: 0.5, run: draw },
    window: { label: 'まどのそとをながめています', emoji: '🪟', fun: 0.3, run: lookOutside },
    tidy: { label: 'おかたづけをしています', emoji: '🧺', fun: 0.25, run: tidy },
    bedtime: { label: 'ねるしたくをしています', emoji: '🌙', fun: 0.3, run: bedtime },
    filler: { label: 'のんびりしています', emoji: '🙂', fun: 0.12, run: filler },
    sleep: { label: 'ぐっすりねむっています', emoji: '💤' },
    wake: { label: 'おきたところです', emoji: '🌅', fun: 0.3 },
  });
  Object.keys(MEAL_INFO).forEach((k) => {
    ACTS[k] = { label: MEAL_INFO[k].label, emoji: k === 'snack' ? '🍮' : '🍚', fun: 0.4, run: meal(k) };
  });

  const MEAL_SLOTS = [['breakfast', 7, 9.5], ['lunch', 12, 13.75], ['snack', 15, 16.25], ['dinner', 18, 19.4]];
  let last = null;
  let forced = LBC.debug.act;

  function choose() {
    if (forced && ACTS[forced] && ACTS[forced].run) { const f = forced; forced = null; return f; }
    const h = T.hour();
    const m = MEAL_SLOTS.find(([k, a, b]) => h >= a && h < b && !W.meals[k]);
    if (m) return m[0];
    if (h >= 19.5 && W.toysOut()) return 'tidy';
    if (isSleepTime()) return 'bedtime';
    const evening = h >= 19.4;
    const w = {
      blocks: evening ? 0 : 3, ball: evening ? 0 : 3, dino: evening ? 0 : 2.5,
      book: 2.5, draw: 2.5, window: 1.5, filler: 3.5,
    };
    if (mood.energy < 35) { w.ball *= 0.3; w.blocks *= 0.7; w.book *= 1.6; w.window *= 1.5; w.filler *= 1.3; }
    if (mood.fun < 40) { w.blocks *= 1.5; w.ball *= 1.5; w.dino *= 1.5; }
    if (W.weather === 'rain') w.window *= 2;
    if (W.drawings.filter(Boolean).length >= POS.pins.length) w.draw *= 0.5;
    if (last && w[last] != null && last !== 'filler') w[last] *= 0.12;
    if (last === 'filler') w.filler *= 0.4;
    const keys = Object.keys(w);
    let r = Math.random() * keys.reduce((s, k) => s + w[k], 0);
    for (const k of keys) { if ((r -= w[k]) <= 0) return k; }
    return 'filler';
  }

  function* life() {
    if (isSleepTime()) { W.lamp.level = 0; yield* sleepUntilMorning(); }
    for (;;) {
      const id = choose();
      last = id;
      c.actId = id; c.label = ACTS[id].label; c.emoji = ACTS[id].emoji;
      yield* ACTS[id].run();
      resetAll();
      c.actId = 'filler'; c.label = ACTS.filler.label; c.emoji = ACTS.filler.emoji;
      yield* wait(rand(700, 1800));
    }
  }

  let gen = null;
  LBC.brain = {
    start() {
      W.newDay();
      if (LBC.debug.time || LBC.debug.act) W.weather = 'sunny';
      // 始めた時刻より前のごはんは済んだことにする
      const h = T.hour();
      MEAL_SLOTS.forEach(([k, a, b]) => { if (h >= b) W.meals[k] = true; });
      if (h >= 17.25 || h < 6.25) W.lamp.level = 1;
      gen = life();
      gen.next(0);
    },
    update(dt) { if (gen) gen.next(dt); },
    isSleepTime,
  };
})();

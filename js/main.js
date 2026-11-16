// メインループとスタート画面
(function () {
  const { CFG, gfx: G } = LBC;
  const $ = (id) => document.getElementById(id);
  const canvas = $('gameCanvas');
  canvas.width = CFG.W; canvas.height = CFG.H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  LBC.started = false;
  let last = 0;

  function frame() {
    const ts = performance.now();
    const real = Math.min(100, last ? ts - last : 16);
    last = ts;
    if (LBC.started) {
      // ?speed= で早送りするときも、1ステップは 50ms 以下に刻む
      let sim = real * LBC.debug.speed;
      while (sim > 0) {
        const st = Math.min(50, sim);
        sim -= st;
        LBC.time.advance(st);
        LBC.world.update(st);
        LBC.child.update(st);
        LBC.brain.update(st);
        LBC.mood.update(st);
      }
      LBC.dialogue.tick(real);
    } else {
      LBC.child.update(real);
    }
    LBC.room.render(ctx);
    LBC.ui.frame(real);
    drawTitleChild();
    requestAnimationFrame(frame);
  }

  // スタート画面の立ち絵
  const tcv = $('title-child');
  const tctx = tcv.getContext('2d');
  function drawTitleChild() {
    if (LBC.started) return;
    const t = performance.now();
    tctx.clearRect(0, 0, tcv.width, tcv.height);
    const spr = LBC.drawChildSprite({
      view: 'front', body: 'stand', outfit: 'day',
      eyes: t % 3200 < 140 ? 'closed' : 'open', mouth: 'smile',
      bob: Math.floor(t / 800) % 2,
      arms: Math.floor(t / 2600) % 2 ? { l: [17, 35], r: [33, 23 - (Math.floor(t / 260) % 2) * 2] } : { l: [17, 35], r: [29, 35] },
    });
    G.drawOutlined(tctx, spr, -6, -12);
  }

  function start() {
    if (LBC.started) return;
    const val = $('name-input').value.trim();
    LBC.dialogue.name = val || CFG.DEFAULT_NAME;
    $('chat-title').textContent = LBC.dialogue.name + ' のおへや';
    $('start-screen').style.display = 'none';
    LBC.started = true;
    LBC.brain.start();
    if (!LBC.world.asleep) setTimeout(() => LBC.dialogue.event('greet'), 1200);
  }

  // 画面が小さいときは全体を縮める
  function fit() {
    const k = Math.min(1, (innerWidth - 16) / 1076, (innerHeight - 16) / 584);
    $('app').style.transform = k < 1 ? `scale(${k})` : '';
  }
  addEventListener('resize', fit);
  fit();

  if (LBC.debug.bare) document.body.classList.add('bare');
  LBC.ui.init();
  $('start-btn').addEventListener('click', start);
  $('name-input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) start(); });
  $('name-input').placeholder = CFG.DEFAULT_NAME;
  requestAnimationFrame(frame);
  if (LBC.debug.nostart) start();
})();

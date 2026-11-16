// 子供の状態・ポーズの計算・描画
(function () {
  const { gfx: G, SPR, POS } = LBC;

  const c = (LBC.child = {
    x: 150, y: 158, z: 0, dir: 1,
    view: 'front',     // front | side | back
    body: 'stand',     // stand | sit | chair
    arms: 'down',
    eyes: 'open', mouth: 'smile', look: 0,
    outfit: 'day',
    moving: false, walkPhase: 0, stomp: false, kick: 0,
    t: 0, blinkT: 2500, blink: 0,
    emote: null,       // {name, t, dur}
    held: null,        // {kind, color?}
    visible: true, sortY: null,
    actId: 'idle', label: 'のんびりしています', emoji: '🙂',
    pose: null,
  });

  c.update = function (dt) {
    c.t += dt;
    if (c.blink > 0) c.blink -= dt;
    else if ((c.blinkT -= dt) <= 0) { c.blink = 130; c.blinkT = 1800 + Math.random() * 3500; }
    if (c.kick > 0) c.kick -= dt;
    if (c.emote && (c.emote.t += dt) > c.emote.dur) c.emote = null;
  };

  // 腕の形 → 手の位置（48x48 の右向き座標）
  function armsFor(name, view, ty, t, f) {
    const wob = Math.floor(t / 260) % 2;
    if (view === 'side') {
      switch (name) {
        case 'swing': { const s = f === 0 ? -2 : f === 2 ? 2 : 0; return { near: [23 + s, ty + 7], far: [25 - s, ty + 7] }; }
        case 'carry': return { near: [29, ty + 5], far: [30, ty + 6] };
        case 'reach': return { near: [30, ty + 3 + wob], far: [30, ty + 5] };
        case 'draw': return { near: [30 + (Math.floor(t / 170) % 3) - 1, ty + 2], far: [29, ty + 3] };
        case 'eat': return Math.floor(t / 520) % 2 ? { near: [28, ty - 2], far: [29, ty + 3] } : { near: [31, ty + 2], far: [29, ty + 3] };
        case 'table': return { near: [30, ty + 2], far: [29, ty + 3] };
        default: return { near: [23, ty + 7], far: [25, ty + 7] };
      }
    }
    switch (name) {
      case 'up': return { l: [14, ty - 7], r: [32, ty - 7] };
      case 'cheer': return { l: [14, ty - 6 - wob], r: [32, ty - 7 + wob] };
      case 'hold': return { l: [20, ty + 7], r: [26, ty + 7], front: true };
      case 'stack': return wob ? { l: [16, ty + 7], r: [33, ty + 8] } : { l: [13, ty + 8], r: [30, ty + 4] };
      case 'mouth': return { l: [17, ty + 7], r: [26, ty - 2], front: true };
      case 'roar': return { l: [13, ty - 1 + wob], r: [33, ty - wob] };
      case 'tummy': return { l: [20, ty + 5], r: [26, ty + 5], front: true };
      case 'reachUp': return { l: [17, ty + 7], r: [31, ty - 8] };
      case 'wave': return { l: [17, ty + 7], r: [33, ty - 5 - wob * 2] };
      default: return { l: [17, ty + 7], r: [29, ty + 7] };
    }
  }

  function computePose() {
    const p = {
      view: c.view, body: c.body, outfit: c.outfit,
      eyes: c.eyes, mouth: c.mouth, look: c.look, bob: 0, legs: {},
    };
    if (c.eyes === 'open' && c.blink > 0) p.eyes = 'closed';
    let f = -1;
    if (c.moving) {
      f = Math.floor(c.walkPhase) % 4;
      const stride = c.stomp ? 2 : 3;
      if (f === 0) p.legs = { near: [stride, 0], far: [-stride, 0] };
      else if (f === 1) { p.legs = { near: [0, 0], far: [0, 1] }; p.bob = -1; }
      else if (f === 2) p.legs = { near: [-stride, 0], far: [stride, 0] };
      else { p.legs = { near: [0, 1], far: [0, 0] }; p.bob = -1; }
    } else if (c.body !== 'chair') {
      p.bob = Math.floor(c.t / 800) % 2;       // 呼吸
    }
    if (c.kick > 0) p.legs = { near: [4, 1], far: [-1, 0] };
    if (c.z > 1) p.legs = Object.assign(p.legs, { l: [0, 1], r: [0, 1] });
    if (c.arms === 'eat') p.mouth = Math.floor(c.t / 260) % 2 ? 'open' : 'flat';
    const ty = 28 + (c.body === 'sit' ? 6 : 0) + p.bob;
    p.arms = armsFor(c.arms, c.view, ty, c.t, f);
    p.ty = ty;
    return p;
  }
  c.computePose = computePose;

  // スプライト内の座標 → 画面座標
  const sceneX = (sxv) => Math.round(c.x) - 24 + (c.dir > 0 ? sxv : 47 - sxv);
  const sceneY = (syv) => Math.round(c.y - c.z) - 45 + syv;
  c.headTop = () => sceneY(16 + (c.body === 'sit' ? 6 : 0));

  function drawHeld(ctx, p) {
    const h = c.held;
    if (!h) return;
    let spr = null, flip = c.dir < 0;
    if (h.kind === 'book') spr = c.arms === 'hold' ? SPR.bookFront[h.color][Math.floor(c.t / 2800) % 9 === 0 ? 1 : 0] : SPR.bookClosed[h.color];
    else if (h.kind === 'ball') spr = SPR.ball[0];
    else if (h.kind === 'dino') spr = SPR.dino;
    else if (h.kind === 'blocks') spr = SPR.block[h.color || 'e'];
    else if (h.kind === 'paper') spr = SPR.paperHeld;
    if (!spr) return;
    const w = spr.width - 2, hh = spr.height - 2;
    if (c.view === 'side') {
      const hx = sceneX(p.arms.near[0] + 1), hy = sceneY(p.arms.near[1]);
      const bobble = h.kind === 'dino' && c.moving ? Math.floor(c.walkPhase) % 2 : 0;
      G.spr(ctx, spr, hx - Math.floor(w / 2) + c.dir * 2, hy - hh + 2 - bobble, flip);
      if (h.kind === 'blocks') G.spr(ctx, SPR.block.b, hx - 3 + c.dir * 2, hy - hh - 4, flip);
    } else {
      const cx = sceneX(24), hy = sceneY(p.arms.r[1]);
      const hop = h.kind === 'dino' ? Math.floor(c.t / 300) % 2 : 0;
      G.spr(ctx, spr, cx - Math.floor(w / 2), hy - hh + 3 - hop, flip);
    }
  }

  c.draw = function (ctx) {
    const p = (c.pose = computePose());
    const spr = LBC.drawChildSprite(p);
    // 足もとの影
    if (c.body !== 'chair') {
      const sw = c.body === 'sit' ? 12 : c.z > 2 ? 5 : 7;
      G.ellipse(ctx, c.x, c.y, sw, 1, 'rgba(70,40,25,0.22)');
    }
    const behind = c.view === 'back' && c.held;
    if (behind) drawHeld(ctx, p);
    G.drawOutlined(ctx, spr, Math.round(c.x) - 24, Math.round(c.y - c.z) - 45, c.dir < 0);
    if (!behind) drawHeld(ctx, p);
  };

  // 頭の上の感情アイコン（光の計算のあとに描く）
  c.drawEmote = function (ctx, now) {
    if (LBC.world.asleep && LBC.world.bed.occupied) {
      const bx = POS.bed.x + 60, by = POS.bed.base - 40;
      for (let i = 0; i < 3; i++) {
        const u = ((now / 2600) + i / 3) % 1;
        if (u > 0.9) continue;
        G.spr(ctx, i === 2 ? SPR.emote.zBig : SPR.emote.zSmall, bx + i * 4 + Math.sin(u * 6) * 2, by - u * 18);
      }
      return;
    }
    const e = c.emote;
    if (!e || !c.visible) return;
    const spr = SPR.emote[e.name];
    if (!spr) return;
    const u = e.t / e.dur;
    const rise = Math.min(1, e.t / 180) * 4 + (e.name === 'note' ? Math.sin(e.t / 160) * 1.5 : 0);
    if (u > 0.85 && Math.floor(e.t / 60) % 2) return;       // 消えぎわの点滅
    G.spr(ctx, spr, c.x - Math.floor(spr.width / 2) + 9 * (c.view === 'side' ? c.dir : 1), c.headTop() - 6 - rise);
  };
})();

// 時間・部屋の状態・背景と光の描画
(function () {
  const { CFG, gfx: G, SPR, mix, ramp, clamp } = LBC;
  const W = CFG.W, H = CFG.H;
  const FLOOR_Y = 128;

  // ---------- 配置 ----------
  const POS = (LBC.POS = {
    window: { x: 10, y: 18 },
    clock: { x: 88, y: 30 },
    lamp: { x: 141, y: 0 },
    frame: { x: 200, y: 58 },
    box: { x: 6, base: 139 },
    chair: { x: 66, base: 139 },
    table: { x: 78, base: 139 },
    shelf: { x: 122, base: 137 },
    bed: { x: 178, base: 141 },
    rug: { x: 124, y: 164 },
    pins: [{ x: 82, y: 92 }, { x: 95, y: 94 }, { x: 108, y: 91 }],
    // 子供が立つ場所
    atBox: { x: 46, y: 146 },
    atWindow: { x: 40, y: 143 },
    atChair: { x: 62, y: 145 },
    seat: { x: 74, y: 133 },
    atShelf: { x: 140, y: 143 },
    atBed: { x: 200, y: 145 },
    walkY: [143, 181],
  });

  // ---------- 時間（1実秒 = 1ゲーム分）----------
  const T = (LBC.time = {
    min: CFG.START_MIN,
    day: 1,
    advance(ms) {
      this.min += ms / 1000;
      if (this.min >= 1440) { this.min -= 1440; this.day++; }
    },
    hour() { return this.min / 60; },
    hm() { const m = Math.floor(this.min); return { h: Math.floor(m / 60) % 24, m: m % 60 }; },
    fmt() { const { h, m } = this.hm(); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); },
    phase() {
      const h = this.hour();
      if (h >= 5.5 && h < 10) return 'morning';
      if (h >= 10 && h < 16.5) return 'day';
      if (h >= 16.5 && h < 19) return 'evening';
      return 'night';
    },
  });

  // ---------- 部屋の状態 ----------
  const World = (LBC.world = {
    blocks: ['e', 'b', 'y', 'g', 'p'].map((c) => ({ c, x: 0, y: 0, z: 0, state: 'box', anim: null })),
    ball: { x: 172, y: 152, z: 0, vx: 0, vz: 0, spin: 0, state: 'floor' },
    dino: { x: 96, y: 174, dir: 1, state: 'floor' },
    table: { item: null },   // {kind:'paper'} | {kind:'food', type, left}
    drawings: [],            // かべの絵（モチーフ名）
    drawCount: 0,
    bed: { occupied: false },
    lamp: { level: 0 },
    asleep: false,
    fx: [],
    weather: 'sunny',
    meals: {},
    toysOut() {
      return this.ball.state === 'floor' || this.dino.state === 'floor' || this.blocks.some((b) => b.state !== 'box' && b.state !== 'held');
    },
    newDay() {
      this.meals = {};
      const r = Math.random();
      this.weather = r < 0.62 ? 'sunny' : r < 0.82 ? 'cloudy' : 'rain';
    },
    lampWanted() {
      const h = T.hour();
      const dark = h >= 17.25 || h < 6.25 || (this.weather === 'rain' && (h < 8 || h > 16));
      return dark && !this.asleep;
    },
    poof(x, y) { this.fx.push({ kind: 'poof', x, y, t: 0, dur: 420 }); },
    moveBlock(b, x, y, z, dur = 450, arc = 8) {
      b.anim = { x0: b.x, y0: b.y, z0: b.z, x1: x, y1: y, z1: z, t: 0, dur, arc };
    },
    update(dt) {
      const s = dt / 1000;
      // ランプ
      const want = this.lampWanted() ? 1 : 0;
      this.lamp.level = clamp(this.lamp.level + Math.sign(want - this.lamp.level) * s * 2.5, 0, 1);
      // ボール
      const b = this.ball;
      if (b.state === 'floor' && (b.vx || b.vz || b.z > 0)) {
        b.x += b.vx * s; b.z += b.vz * s; b.vz -= 300 * s;
        b.spin += Math.abs(b.vx) * s / 7;
        if (b.z <= 0) {
          b.z = 0;
          b.vz = -b.vz * 0.55;
          if (b.vz < 22) b.vz = 0;
          else b.vx *= 0.85;
        }
        if (b.z === 0 && b.vz === 0) { b.vx *= Math.max(0, 1 - 1.1 * s); if (Math.abs(b.vx) < 3) b.vx = 0; }
        if (b.x < 12) { b.x = 12; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > 244) { b.x = 244; b.vx = -Math.abs(b.vx) * 0.7; }
      }
      // 積み木の移動アニメ
      this.blocks.forEach((k) => {
        const a = k.anim;
        if (!a) return;
        a.t += dt;
        const u = Math.min(1, a.t / a.dur);
        k.x = a.x0 + (a.x1 - a.x0) * u;
        k.y = a.y0 + (a.y1 - a.y0) * u;
        k.z = a.z0 + (a.z1 - a.z0) * u + a.arc * 4 * u * (1 - u);
        if (u >= 1) k.anim = null;
      });
      this.fx = this.fx.filter((f) => (f.t += dt) < f.dur);
    },
  });

  // ---------- 背景（動かない部分は一度だけ描く）----------
  let bg = null;
  function buildBg() {
    const [c, x] = G.canvas(W, H);
    const R = (a, b, w, h, cc) => G.rect(x, a, b, w, h, cc);
    // かべ
    R(0, 0, W, FLOOR_Y, 'n');
    for (let gy = 12, row = 0; gy < 94; gy += 13, row++) {
      for (let gx = row % 2 ? 5 : 12; gx < W; gx += 14) {
        R(gx, gy, 1, 1, 'N'); R(gx - 1, gy + 1, 3, 1, 'N'); R(gx, gy + 2, 1, 1, 'N');
      }
    }
    R(0, 0, W, 4, 'N'); R(0, 4, W, 1, 'W');
    // 腰壁
    R(0, 100, W, 24, 'v');
    for (let gx = 9; gx < W; gx += 12) R(gx, 101, 1, 23, 'V');
    R(0, 98, W, 2, 'w'); R(0, 100, W, 1, 'V');
    // はば木
    R(0, 124, W, 4, 't'); R(0, 124, W, 1, 'n'); R(0, 127, W, 1, 'T');
    // ゆか
    R(0, FLOOR_Y, W, H - FLOOR_Y, 'm');
    const rowsY = [128, 137, 148, 161, 176, 192];
    for (let i = 0; i < rowsY.length - 1; i++) {
      const y0 = rowsY[i], y1 = rowsY[i + 1];
      R(0, y0, W, 1, 'M');
      const step = 44 + i * 6;
      for (let gx = (i * 23) % step; gx < W; gx += step) R(gx, y0, 1, y1 - y0, 'M');
      for (let gx = (i * 37) % 29; gx < W; gx += 29) R(gx + 6, y0 + 3 + (gx % 4), 5 + (gx % 5), 1, 'M');
    }
    R(0, FLOOR_Y, W, 2, 'rgba(70,40,20,0.25)');
    // ラグ
    G.spr(x, SPR.rug, POS.rug.x - 48, POS.rug.y - 14);
    return c;
  }

  function shadow(ctx, x, y, w) {
    G.rect(ctx, x, y - 1, w, 3, 'rgba(70,40,25,0.20)');
  }

  // ---------- 窓の外 ----------
  const SKY_TOP = [[0, '#0d1230'], [5, '#1a2050'], [6, '#6a6aa8'], [7.5, '#7ab8e8'], [12, '#5aa8e6'], [16.5, '#6aa8dc'], [18, '#c86a5a'], [19, '#4a3a70'], [20, '#141a40'], [24, '#0d1230']];
  const SKY_BOT = [[0, '#1d2450'], [5, '#3a3a6a'], [6, '#f0a070'], [7.5, '#cfe8f4'], [12, '#bfe2f6'], [16.5, '#e8dcc0'], [18, '#f6b060'], [19, '#b06070'], [20, '#2a2a5c'], [24, '#1d2450']];
  const NIGHT = [[0, 1], [5, 1], [6.5, 0], [17.5, 0], [19.5, 1], [24, 1]];
  const STARS = [[4, 5], [13, 3], [22, 9], [30, 4], [34, 14], [8, 16], [18, 20], [27, 24], [3, 28]];

  function drawSky(ctx, now) {
    const h = T.hour();
    const wx = POS.window.x, wy = POS.window.y;
    const X0 = wx + 12, Y0 = wy + 9, SW = 38, SH = 42;
    const night = ramp(NIGHT, h);
    const gloomy = World.weather !== 'sunny';
    ctx.save();
    ctx.beginPath();
    SPR.PANES.forEach(([a, b, w, hh]) => ctx.rect(wx + a, wy + b, w, hh));
    ctx.clip();
    // 空（帯でグラデーション）
    let top = ramp(SKY_TOP, h), bot = ramp(SKY_BOT, h);
    if (gloomy) {
      const grey = mix('#aab2bc', '#232838', night);
      top = mix(top, grey, 0.7); bot = mix(bot, grey, 0.55);
    }
    const bands = 7;
    for (let i = 0; i < bands; i++) G.rect(ctx, X0, Y0 + i * 6, SW, 6, mix(top, bot, i / (bands - 1)));
    if (!gloomy) {
      // 星
      if (night > 0.3) {
        STARS.forEach(([sx, sy], i) => {
          const tw = Math.sin(now / 600 + i * 2.1) > -0.4;
          if (tw) G.px(ctx, X0 + sx, Y0 + sy, i % 3 ? '#fff8d8' : '#cfe0ff');
        });
      }
      // 太陽
      if (h > 5.8 && h < 18.4) {
        const u = (h - 5.8) / 12.6;
        const sx = X0 + 3 + u * (SW - 6), sy = Y0 + 34 - Math.sin(u * Math.PI) * 30;
        G.disc(ctx, sx, sy, 5, 'rgba(255,240,170,0.35)');
        G.disc(ctx, sx, sy, 3, '#fff3b8');
      }
      // 月
      if (h > 18.8 || h < 5.4) {
        const u = ((h - 18.8 + 24) % 24) / 10.6;
        const mx = X0 + 4 + u * (SW - 8), my = Y0 + 30 - Math.sin(u * Math.PI) * 24;
        G.disc(ctx, mx, my, 4, '#fff6cc');
        G.disc(ctx, mx + 2, my - 1, 3, ramp(SKY_TOP, h));
      }
    }
    // 雲
    const cloudCol = mix(mix('#ffffff', '#ffc9a8', h > 16.5 && h < 19 ? 0.7 : 0), '#39406a', night * 0.85);
    ctx.globalAlpha = gloomy ? 0.95 : 0.9;
    const tint = (spr, cx, cy) => {
      const [tc, tx] = G.canvas(spr.width, spr.height);
      tx.drawImage(spr, 0, 0);
      tx.globalCompositeOperation = 'source-in';
      tx.fillStyle = gloomy ? mix(cloudCol, '#7d8590', 0.5) : cloudCol;
      tx.fillRect(0, 0, spr.width, spr.height);
      ctx.drawImage(tc, Math.round(cx), Math.round(cy));
    };
    const drift = now / 1400;
    tint(SPR.cloud, X0 - 12 + ((drift + 10) % (SW + 14)), Y0 + 7);
    tint(SPR.cloud2, X0 - 8 + ((drift * 0.6 + 30) % (SW + 10)), Y0 + 19);
    if (gloomy) {
      tint(SPR.cloud, X0 - 12 + ((drift * 0.8 + 32) % (SW + 14)), Y0 + 1);
      tint(SPR.cloud2, X0 - 8 + ((drift * 0.5 + 4) % (SW + 10)), Y0 + 12);
    }
    ctx.globalAlpha = 1;
    // 丘と木
    const far = mix('#9ad08a', '#1c2646', night * 0.9), near = mix('#6fb866', '#141c38', night * 0.9);
    G.ellipse(ctx, X0 + 28, Y0 + SH + 3, 20, 9, far);
    G.ellipse(ctx, X0 + 6, Y0 + SH + 4, 16, 8, near);
    G.rect(ctx, X0 + 30, Y0 + SH - 11, 1, 5, mix('#8f5e38', '#141c38', night * 0.9));
    G.disc(ctx, X0 + 30, Y0 + SH - 13, 3, near);
    // 雨
    if (World.weather === 'rain') {
      for (let i = 0; i < 16; i++) {
        const rx = (i * 7 + Math.floor(now / 90) * 1) % SW;
        const ry = (i * 13 + now / 9) % SH;
        G.rect(ctx, X0 + rx, Y0 + ry, 1, 3, 'rgba(225,238,255,0.75)');
      }
    }
    ctx.restore();
  }

  // ---------- 光 ----------
  const AMBIENT = [[0, '#5d66a4'], [5, '#5d66a4'], [6, '#e6b79a'], [7.5, '#fff1dd'], [10, '#ffffff'], [16, '#ffffff'], [17.5, '#ffdcae'], [18.5, '#e6a58a'], [19.5, '#8f83b4'], [20.5, '#5d66a4'], [24, '#5d66a4']];

  // 床に落ちる窓の光（平行四辺形を走査線で塗る）
  function lightPatch(ctx, color) {
    ctx.fillStyle = color;
    for (let y = 133; y <= 172; y++) {
      const k = (y - 133) / 39;
      if (Math.abs(y - 152) < 1) continue;                    // 窓の横桟のかげ
      const x0 = Math.round(26 + 30 * k), x1 = Math.round(60 + 36 * k);
      const mid = Math.round((x0 + x1) / 2);
      ctx.fillRect(x0, y, mid - x0 - 1, 1);
      ctx.fillRect(mid + 1, y, x1 - mid - 1, 1);
    }
  }

  function applyLight(ctx) {
    const h = T.hour();
    const lamp = World.lamp.level;
    let amb = ramp(AMBIENT, h);
    if (World.weather !== 'sunny') amb = mix(amb, '#b9bfcc', 0.35 * (1 - ramp(NIGHT, h)));
    const tint = mix(amb, '#ffe9c4', lamp * 0.78);
    ctx.globalCompositeOperation = 'multiply';
    G.rect(ctx, 0, 0, W, H, tint);
    ctx.globalCompositeOperation = 'screen';
    if (lamp > 0.02) {
      const lx = POS.lamp.x + 9, ly = 24;
      const a = (0.075 * lamp).toFixed(3);
      [78, 56, 34].forEach((r) => G.disc(ctx, lx, ly, r, `rgba(255,214,140,${a})`));
      G.ellipse(ctx, lx - 6, 166, 66, 16, `rgba(255,214,140,${(0.06 * lamp).toFixed(3)})`);
    }
    const night = ramp(NIGHT, h);
    if (World.weather === 'sunny') {
      const day = clamp(1 - night, 0, 1) * (h > 6.3 && h < 18 ? 1 : 0);
      if (day > 0.05) lightPatch(ctx, `rgba(255,244,200,${(0.17 * day).toFixed(3)})`);
      if (night > 0.6 && lamp < 0.5) lightPatch(ctx, `rgba(150,175,255,${(0.2 * (1 - lamp * 2)).toFixed(3)})`);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (lamp > 0.5) G.spr(ctx, SPR.lampOn, POS.lamp.x, POS.lamp.y);
  }

  // ---------- 描画 ----------
  function drawClock(ctx) {
    const { x, y } = POS.clock;
    G.spr(ctx, SPR.clock, x, y);
    const cx = x + 8, cy = y + 8, t = T.min;
    const ha = ((t / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
    const ma = (t % 60) / 60 * Math.PI * 2 - Math.PI / 2;
    G.line(ctx, cx, cy, cx + Math.cos(ma) * 5, cy + Math.sin(ma) * 5, 'A');
    G.line(ctx, cx, cy, cx + Math.cos(ha) * 3, cy + Math.sin(ha) * 3, 'k');
    G.px(ctx, cx, cy, 'e');
  }

  function drawBed(ctx, now) {
    const { x, base } = POS.bed;
    const y = base - 36;
    shadow(ctx, x + 1, base, 72);
    G.spr(ctx, SPR.bed, x, y);
    if (World.bed.occupied) {
      const breathe = Math.floor(now / 1400) % 2;
      if (!drawBed.head) drawBed.head = G.outline(LBC.drawSleepHead());
      G.spr(ctx, drawBed.head, x + 50, y + 2 + breathe);
      G.spr(ctx, SPR.blankets[breathe], x + 5, y + 12);
    }
  }

  function drawToys(list) {
    const w = World;
    w.blocks.forEach((b) => {
      if (b.state === 'box' || b.state === 'held') return;
      list.push({ y: b.y + 0.2, draw: (ctx) => {
        if (b.z < 1) G.rect(ctx, b.x - 3, b.y, 7, 1, 'rgba(70,40,25,0.22)');
        G.spr(ctx, SPR.block[b.c], b.x - 3, b.y - 6 - b.z);
      } });
    });
    if (w.ball.state === 'floor') {
      const b = w.ball;
      list.push({ y: b.y, draw: (ctx) => {
        G.rect(ctx, b.x - 3, b.y - 1, 7, 2, 'rgba(70,40,25,0.22)');
        G.spr(ctx, SPR.ball[Math.floor(b.spin) % 2], b.x - 4, b.y - 9 - b.z);
      } });
    }
    if (w.dino.state === 'floor') {
      const d = w.dino;
      list.push({ y: d.y, draw: (ctx) => {
        G.rect(ctx, d.x - 5, d.y - 1, 11, 2, 'rgba(70,40,25,0.22)');
        G.spr(ctx, SPR.dino, d.x - 7, d.y - 11, d.dir < 0);
      } });
    }
  }

  function drawFx(ctx) {
    World.fx.forEach((f) => {
      const u = f.t / f.dur;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        const r = 4 + u * 11;
        G.disc(ctx, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.8, u < 0.6 ? 2 : 1, '#fffdf2');
      }
    });
  }

  LBC.room = {
    render(ctx) {
      const now = performance.now();
      if (!bg) bg = buildBg();
      ctx.drawImage(bg, 0, 0);

      // かべのもの
      G.spr(ctx, SPR.window, POS.window.x, POS.window.y);
      drawClock(ctx);
      G.spr(ctx, SPR.frame, POS.frame.x, POS.frame.y);
      G.spr(ctx, SPR.lampOff, POS.lamp.x, POS.lamp.y);
      World.drawings.forEach((name, i) => {
        if (name && POS.pins[i]) G.spr(ctx, SPR.drawing[name], POS.pins[i].x, POS.pins[i].y);
      });

      // 奥から手前へ並べて描く
      const list = [];
      const child = LBC.child;
      list.push({ y: POS.box.base, draw: (c) => {
        shadow(c, POS.box.x + 1, POS.box.base, 28);
        const full = World.ball.state === 'box' || World.dino.state === 'box' || World.blocks.some((b) => b.state === 'box');
        G.spr(c, full ? SPR.boxFull : SPR.boxEmpty, POS.box.x, POS.box.base - 22);
      } });
      list.push({ y: POS.chair.base - 1, draw: (c) => {
        shadow(c, POS.chair.x, POS.chair.base, 12);
        G.spr(c, SPR.chair, POS.chair.x, POS.chair.base - 24);
      } });
      list.push({ y: POS.table.base, draw: (c) => {
        shadow(c, POS.table.x + 1, POS.table.base, 32);
        const ty = POS.table.base - 20;
        G.spr(c, SPR.table, POS.table.x, ty);
        const it = World.table.item;
        if (it && it.kind === 'food') G.spr(c, SPR.food[it.type][it.left], POS.table.x + 9, ty - 6);
        if (it && it.kind === 'paper') G.spr(c, SPR.paper, POS.table.x + 6, ty - 3);
      } });
      list.push({ y: POS.shelf.base, draw: (c) => {
        shadow(c, POS.shelf.x + 1, POS.shelf.base, 34);
        G.spr(c, SPR.shelf, POS.shelf.x, POS.shelf.base - 68);
        G.spr(c, SPR.plant, POS.shelf.x + 20, POS.shelf.base - 68 - 13);
      } });
      list.push({ y: POS.bed.base, draw: (c) => drawBed(c, now) });
      drawToys(list);
      if (child && child.visible) list.push({ y: child.sortY != null ? child.sortY : child.y, draw: (c) => child.draw(c) });
      list.sort((a, b) => a.y - b.y).forEach((d) => d.draw(ctx));

      drawFx(ctx);
      applyLight(ctx);
      drawSky(ctx, now);
      if (child) child.drawEmote(ctx, now);
    },
  };
})();

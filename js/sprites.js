// 描画ヘルパーと、子供のドット絵（パーツ組み立て式）
(function () {
  const { col } = LBC;
  const G = (LBC.gfx = {});

  G.canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return [c, x];
  };
  G.rect = (ctx, x, y, w, h, c) => {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col(c);
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  G.px = (ctx, x, y, c) => G.rect(ctx, x, y, 1, 1, c);
  G.line = (ctx, x0, y0, x1, y1, c, th = 1) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    ctx.fillStyle = col(c);
    for (;;) {
      ctx.fillRect(x0, y0, th, th);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };
  G.ellipse = (ctx, cx, cy, rx, ry, c) => {
    ctx.fillStyle = col(c);
    cx = Math.round(cx); cy = Math.round(cy);
    for (let dy = -ry; dy <= ry; dy++) {
      const k = 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5));
      if (k <= 0) continue;
      const dx = Math.floor((rx + 0.5) * Math.sqrt(k));
      ctx.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  };
  G.disc = (ctx, cx, cy, r, c) => G.ellipse(ctx, cx, cy, r, r, c);

  // 文字列行 → スプライト
  G.rows = (rows) => {
    const w = rows[0].length;
    const [c, x] = G.canvas(w, rows.length);
    rows.forEach((row, y) => {
      if (row.length !== w) console.warn('sprite row width mismatch', y, row);
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '.') G.px(x, i, y, row[i]);
      }
    });
    return c;
  };

  function silhouette(src, color, into) {
    const [c, x] = into || G.canvas(src.width, src.height);
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col(color);
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    return c;
  }
  // 1px の輪郭をつけた新しいスプライト（上下左右に1pxずつ大きくなる。o = 原点のずれ）
  G.outline = (src, color = 'k') => {
    const sil = silhouette(src, color);
    const [c, x] = G.canvas(src.width + 2, src.height + 2);
    x.drawImage(sil, 0, 1); x.drawImage(sil, 2, 1);
    x.drawImage(sil, 1, 0); x.drawImage(sil, 1, 2);
    x.drawImage(src, 1, 1);
    c.o = 1;
    return c;
  };
  // 毎フレーム内容が変わるスプライト用：その場で輪郭をつけて描く
  const scratch = new Map();
  G.drawOutlined = (ctx, src, x, y, flip = false, color = 'k') => {
    const key = src.width + 'x' + src.height;
    if (!scratch.has(key)) scratch.set(key, G.canvas(src.width, src.height));
    const sil = silhouette(src, color, scratch.get(key));
    ctx.save();
    if (flip) { ctx.translate(Math.round(x) + src.width, Math.round(y)); ctx.scale(-1, 1); }
    else ctx.translate(Math.round(x), Math.round(y));
    ctx.drawImage(sil, -1, 0); ctx.drawImage(sil, 1, 0);
    ctx.drawImage(sil, 0, -1); ctx.drawImage(sil, 0, 1);
    ctx.drawImage(src, 0, 0);
    ctx.restore();
  };
  // スプライトを描く（輪郭つきスプライトの原点ずれを吸収）
  G.spr = (ctx, s, x, y, flip = false) => {
    const o = s.o || 0;
    x = Math.round(x) - o; y = Math.round(y) - o;
    if (!flip) { ctx.drawImage(s, x, y); return; }
    ctx.save();
    ctx.translate(x + s.width, y);
    ctx.scale(-1, 1);
    ctx.drawImage(s, 0, 0);
    ctx.restore();
  };

  // =====================
  // 子供
  // =====================
  // 頭 16x14（輪郭は自動でつくので描かない）。右向きが基準。
  const HEAD = {
    front: G.rows([
      '....hhhhhhhh....',
      '..hhhhhhhhhhhh..',
      '.hhhhiiihhhhhhh.',
      '.hhhiihhhhhhhhh.',
      'hhhhhhhhhhhhhhhH',
      'hhhhshhhhhhshhhH',
      'hhhsssshhsssshHH',
      'hhssssssssssssHH',
      'hhssssssssssssHH',
      'hHssssssssssssHH',
      '.HssssssssssssH.',
      '.SssssssssssssS.',
      '..SssssssssssS..',
      '....SSssssSS....',
    ]),
    side: G.rows([
      '....hhhhhhhh....',
      '..hhhhhhhhhhhh..',
      '.hhhhiiihhhhhhh.',
      '.hhhiihhhhhhhhh.',
      'hhhhhhhhhhhhhhhh',
      'Hhhhhhhshhhhhhsh',
      'Hhhhhhssshhssssh',
      'HHhhhsssssssssss',
      'HHhhhsssssssssss',
      'HHhhhsssssssssss',
      '.HHhhssssssssss.',
      '.HHhSssssssssss.',
      '..HHSSssssssss..',
      '....SSSsssss....',
    ]),
    back: G.rows([
      '....hhhhhhhh....',
      '..hhhhhhhhhhhh..',
      '.hhhhiiihhhhhhh.',
      '.hhhiihhhhhhhhh.',
      'hhhhhhhhhhhhhhhH',
      'hhhhhhhhhhhhhhhH',
      'hhhhhhhhhhhhhhHH',
      'hhhhhhhhhhhhhhHH',
      'hhhhhhhhhhhhhHHH',
      'hHhhhhhhhhhhhHHH',
      '.HHhhhhhhhhhHHH.',
      '.SHHHHHHHHHHHHS.',
      '..SssssssssssS..',
      '....SSssssSS....',
    ]),
  };

  const OUTFIT = {
    day: { shirt: 'o', shirtS: 'O', pants: 'b', pantsS: 'B', shoe: 'e', shoeS: 'E', long: false, stripe: 'w' },
    pj:  { shirt: 'l', shirtS: 'L', pants: 'L', pantsS: 'b', shoe: 'w', shoeS: 'W', long: true, dots: 'w' },
  };

  const [sc, sx] = G.canvas(48, 48);
  const R = (x, y, w, h, c) => G.rect(sx, x, y, w, h, c);

  function eye(x, y, kind) {
    switch (kind) {
      case 'closed': R(x, y + 2, 2, 1, 'k'); break;
      case 'happy': R(x, y + 1, 2, 1, 'k'); R(x - 1, y + 2, 1, 1, 'k'); R(x + 2, y + 2, 1, 1, 'k'); break;
      case 'sleepy': R(x, y + 1, 2, 2, 'k'); R(x - 1, y, 4, 1, 'S'); break;
      case 'wide': R(x, y, 2, 3, 'k'); R(x, y, 1, 1, 'w'); R(x, y - 2, 2, 1, 'H'); break;
      case 'down': R(x, y + 1, 2, 2, 'k'); break;
      default: R(x, y, 2, 3, 'k'); R(x, y, 1, 1, 'w');
    }
  }
  function mouth(x, y, kind) {
    switch (kind) {
      case 'open': R(x, y - 1, 2, 2, 'E'); break;
      case 'big': R(x - 1, y - 1, 4, 3, 'E'); R(x, y + 1, 2, 1, 'c'); break;
      case 'o': R(x, y - 1, 2, 2, 'E'); break;
      case 'flat': R(x, y, 2, 1, 'S'); break;
      case 'none': break;
      case 'line': R(x, y, 2, 1, 'E'); break;
      default: R(x, y, 2, 1, 'E'); R(x - 1, y - 1, 1, 1, 'E'); R(x + 2, y - 1, 1, 1, 'E');
    }
  }

  function arm(x0, y0, hand, of, far) {
    if (!hand) return;
    const [hx, hy] = hand;
    const sleeve = far ? of.shirtS : of.shirt;
    const skin = far ? 'S' : 's';
    if (of.long) G.line(sx, x0, y0, hx, hy, sleeve, 2);
    else {
      G.line(sx, x0, y0, hx, hy, skin, 2);
      G.line(sx, x0, y0, x0 + (hx - x0) * 0.4, y0 + (hy - y0) * 0.4, sleeve, 2);
    }
    R(hx, hy, 2, 2, skin);
  }
  // 脚：3px の短い脚 + 靴。[dx, lift]
  function leg(hipX, pose, of, far, toe) {
    const [dx, lift] = pose || [0, 0];
    const rows = Math.max(1, 3 - lift);
    for (let i = 0; i < rows; i++) R(hipX + Math.round((dx * i) / 2), 40 + i, 3, 1, far ? 'S' : 's');
    R(hipX + dx + (toe < 0 ? -1 : 0), 40 + rows, 4, 2, far ? of.shoeS : of.shoe);
  }

  // pose: { view, body, bob, legs, arms, eyes, mouth, look, outfit }
  // 48x48 に右向きで描く。足もとは y=45、中心は x=24。
  LBC.drawChildSprite = function (p) {
    sx.clearRect(0, 0, 48, 48);
    const of = OUTFIT[p.outfit] || OUTFIT.day;
    const sit = p.body === 'sit', chair = p.body === 'chair';
    const base = (sit ? 6 : 0) + (p.bob || 0);
    const ty = 28 + base, hy = 16 + base;
    const tb = sit ? 43 : 37;
    const A = p.arms || {};
    const L = p.legs || {};

    if (p.view === 'side') {
      arm(25, ty + 2, A.far, of, true);
      if (chair) {
        R(20, 37, 10, 3, of.pants); R(20, 39, 10, 1, of.pantsS);
        R(27, 40, 3, 3, 's'); R(27, 43, 5, 2, of.shoe);
      } else {
        leg(22, L.far, of, true, 1);
        leg(24, L.near, of, false, 1);
        R(20, 37, 8, 3, of.pants); R(20, 37, 2, 3, of.pantsS);
      }
      R(20, ty, 8, 37 - ty, of.shirt); R(20, ty, 2, 37 - ty, of.shirtS);
      if (of.stripe) R(20, ty + 5, 8, 1, of.stripe);
      if (of.dots) { R(23, ty + 4, 1, 1, of.dots); R(26, ty + 6, 1, 1, of.dots); }
      sx.drawImage(HEAD.side, 17, hy);
      const lk = p.look || 0;
      eye(25 + lk, hy + 7, p.eyes); eye(30 + lk, hy + 7, p.eyes);
      R(23, hy + 10, 2, 1, 'r');
      mouth(27, hy + 11, p.mouth === 'smile' || !p.mouth ? 'line' : p.mouth);
      arm(23, ty + 2, A.near, of, false);
    } else {
      const back = p.view === 'back';
      const arms = () => { arm(17, ty + 2, A.l, of, false); arm(29, ty + 2, A.r, of, false); };
      if (!A.front) arms();
      if (sit) {
        R(13, 42, 7, 3, 's'); R(28, 42, 7, 3, 's');
        R(11, 41, 3, 4, of.shoe); R(34, 41, 3, 4, of.shoe);
      } else {
        leg(19, L.l, of, false, -1);
        leg(26, L.r, of, false, 1);
        R(19, 37, 10, 3, of.pants); R(27, 37, 2, 3, of.pantsS);
      }
      R(19, ty, 10, tb - ty, of.shirt); R(27, ty, 2, tb - ty, of.shirtS);
      if (sit) { R(19, 43, 10, 2, of.pants); R(27, 43, 2, 2, of.pantsS); }
      if (of.stripe) R(19, ty + 5, 10, 1, of.stripe);
      if (of.dots) { R(21, ty + 4, 1, 1, of.dots); R(25, ty + 6, 1, 1, of.dots); R(22, ty + 8, 1, 1, of.dots); }
      sx.drawImage(back ? HEAD.back : HEAD.front, 16, hy);
      if (!back) {
        const lk = p.look || 0;
        eye(20 + lk, hy + 7, p.eyes); eye(26 + lk, hy + 7, p.eyes);
        R(18, hy + 10, 2, 1, 'r'); R(28, hy + 10, 2, 1, 'r');
        mouth(23, hy + 11, p.mouth);
      }
      if (A.front) arms();
    }
    return sc;
  };

  // 眠っているときの顔だけ（ベッド用）
  LBC.drawSleepHead = function (mouthKind) {
    const [c, x] = G.canvas(16, 14);
    x.drawImage(HEAD.front, 0, 0);
    const r = (a, b, w, h, cc) => G.rect(x, a, b, w, h, cc);
    r(4, 9, 2, 1, 'k'); r(10, 9, 2, 1, 'k');
    r(2, 10, 2, 1, 'r'); r(12, 10, 2, 1, 'r');
    if (mouthKind === 'open') r(7, 11, 2, 1, 'E');
    return c;
  };
  LBC.HEAD = HEAD;
})();

// 家具・おもちゃ・小物・感情アイコンのドット絵（起動時に一度だけ焼く）
(function () {
  const { gfx: G } = LBC;
  const S = (LBC.SPR = {});

  // w×h に fn で描いて輪郭をつける
  function make(w, h, fn, outline = 'k') {
    const [c, x] = G.canvas(w, h);
    const R = (a, b, ww, hh, cc) => G.rect(x, a, b, ww, hh, cc);
    fn(R, x);
    return outline ? G.outline(c, outline) : c;
  }
  // 決定的な乱数（毎回同じ本棚になるように）
  function rng(seed) {
    let s = seed;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  // ---------- ベッド（横から。右が頭）74x36 ----------
  S.bed = make(74, 36, (R) => {
    R(0, 12, 5, 22, 'T'); R(0, 12, 5, 2, 't'); R(1, 14, 1, 18, 't');      // 足側の板
    R(68, 0, 6, 34, 'T'); R(68, 0, 6, 2, 't'); R(69, 2, 1, 30, 't');      // 頭側の板
    R(5, 24, 63, 5, 'T'); R(5, 24, 63, 1, 't'); R(5, 28, 63, 1, 'd');     // 横板
    R(0, 34, 4, 2, 'd'); R(70, 34, 4, 2, 'd');                           // 脚
    R(5, 17, 63, 7, 'w'); R(5, 22, 63, 2, 'W');                          // マットレス
    R(52, 12, 15, 6, 'w'); R(52, 17, 15, 1, 'W'); R(53, 11, 13, 1, 'w');  // まくら
    R(5, 15, 45, 13, 'l'); R(5, 15, 45, 1, 'w'); R(5, 27, 45, 1, 'L');    // ふとん
    R(46, 15, 4, 13, 'w'); R(46, 27, 4, 1, 'W');                         // 折り返し
    for (let i = 0; i < 6; i++) {                                        // 水玉
      R(9 + i * 7, 18 + (i % 2) * 5, 2, 2, 'w');
    }
  });
  // ねているときに頭の上からかぶせる、ふくらんだ ふとん
  S.blanket = (lift) => make(50, 16, (R) => {
    R(0, 3, 49, 13, 'l'); R(0, 15, 49, 1, 'L');
    R(8, 2 - lift, 38, 2 + lift, 'l'); R(12, 1 - lift, 30, 1, 'l');
    R(45, 3, 4, 13, 'w'); R(45, 15, 4, 1, 'W');
    for (let i = 0; i < 6; i++) R(4 + i * 7, 6 + (i % 2) * 5, 2, 2, 'w');
  });
  S.blankets = [S.blanket(0), S.blanket(1)];

  // ---------- つくえ 34x20 / いす 12x24 ----------
  S.table = make(34, 20, (R) => {
    R(0, 0, 34, 3, 't'); R(0, 0, 34, 1, 'n'); R(0, 2, 34, 1, 'T');
    R(2, 3, 30, 2, 'T');
    R(2, 5, 3, 15, 'T'); R(29, 5, 3, 15, 'T');
    R(2, 5, 1, 15, 't'); R(29, 5, 1, 15, 't');
  });
  S.chair = make(12, 24, (R) => {
    R(0, 0, 2, 24, 'T'); R(0, 0, 2, 2, 't');
    R(0, 3, 3, 2, 't'); R(0, 7, 3, 2, 't');
    R(0, 13, 12, 2, 't'); R(0, 14, 12, 1, 'T');
    R(10, 15, 2, 9, 'T');
  });

  // ---------- 本棚 36x68 ----------
  S.shelf = make(36, 68, (R, x) => {
    R(0, 0, 36, 68, 'T'); R(2, 2, 32, 64, 'd');
    R(0, 0, 36, 2, 't'); R(0, 0, 1, 68, 't');
    const r = rng(7);
    const cols = ['e', 'b', 'y', 'g', 'p', 'c', 'o', 'l'];
    const dark = { e: 'E', b: 'B', y: 'Y', g: 'G', p: 'P', c: 'C', o: 'O', l: 'L' };
    for (let s = 0; s < 3; s++) {
      const floor = 18 + s * 16;        // この段の棚板の y
      R(2, floor, 32, 2, 't'); R(2, floor + 1, 32, 1, 'T');
      let bx = 3;
      while (bx < 30) {
        const w = 2 + Math.floor(r() * 3), h = 9 + Math.floor(r() * 5);
        const c = cols[Math.floor(r() * cols.length)];
        if (r() < 0.12) { bx += 3; continue; }   // すきま
        R(bx, floor - h, w, h, c);
        R(bx + w - 1, floor - h, 1, h, dark[c]);
        if (w > 2) R(bx, floor - h + 2, w - 1, 1, 'w');
        bx += w + (r() < 0.2 ? 1 : 0);
      }
    }
    // いちばん下：くまのぬいぐるみと、ねかせた本
    G.disc(x, 10, 57, 3, 't'); R(7, 53, 2, 2, 't'); R(12, 53, 2, 2, 't');
    R(7, 60, 7, 6, 't'); R(9, 61, 3, 4, 'n');
    R(9, 56, 1, 1, 'k'); R(11, 56, 1, 1, 'k'); R(10, 58, 1, 1, 'd');
    R(18, 62, 14, 4, 'b'); R(18, 62, 14, 1, 'l'); R(20, 58, 12, 4, 'e'); R(20, 58, 12, 1, 'c');
    R(19, 55, 11, 3, 'y'); R(19, 55, 11, 1, 'w');
  });
  S.plant = make(12, 13, (R, x) => {
    G.disc(x, 3, 4, 3, 'g'); G.disc(x, 8, 3, 3, 'g'); G.disc(x, 6, 6, 3, 'G');
    R(2, 3, 1, 1, 'v'); R(7, 2, 1, 1, 'v');
    R(2, 8, 8, 5, 'O'); R(1, 8, 10, 2, 'o'); R(3, 10, 1, 3, 'o');
  });

  // ---------- おもちゃ箱 30x22 ----------
  const STAR = ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'];
  function box(full) {
    return make(30, 22, (R, x) => {
      R(1, 0, 28, 7, 'O'); R(1, 0, 28, 1, 'y'); R(2, 2, 26, 4, 'd');   // あいたフタの内側
      if (full) {                                                       // 中身がのぞく
        R(5, 3, 5, 4, 'b'); R(5, 3, 5, 1, 'l');
        G.disc(x, 16, 5, 3, 'y'); R(15, 3, 3, 5, 'e');
        R(21, 4, 4, 3, 'g'); R(24, 2, 2, 3, 'g');
      }
      R(0, 7, 30, 15, 'o'); R(0, 7, 30, 2, 'O'); R(0, 20, 30, 2, 'O');
      R(0, 7, 2, 15, 'O'); R(28, 7, 2, 15, 'O'); R(1, 9, 28, 1, 'y');
      x.drawImage(G.rows(STAR), 12, 12);
    });
  }
  S.boxEmpty = box(false);
  S.boxFull = box(true);

  // ---------- 窓（わく + カーテン。ガラス部分は透明）64x60 ----------
  // ガラス4枚の位置（スプライト内）
  S.PANES = [[12, 9, 18, 20], [32, 9, 18, 20], [12, 31, 18, 20], [32, 31, 18, 20]];
  S.window = make(64, 60, (R, x) => {
    R(9, 6, 44, 48, 't'); R(9, 6, 44, 1, 'n'); R(9, 6, 1, 48, 'n');
    R(11, 8, 40, 44, 'T');
    R(30, 9, 2, 42, 't'); R(12, 29, 38, 2, 't');
    S.PANES.forEach(([a, b, w, h]) => x.clearRect(a, b, w, h));
    R(7, 54, 48, 3, 't'); R(7, 54, 48, 1, 'n'); R(7, 56, 48, 1, 'T');   // 窓台
    // カーテン（まんなかで束ねる）
    for (let side = 0; side < 2; side++) {
      for (let y = 3; y < 52; y++) {
        const k = y < 34 ? (34 - y) / 31 : (y - 34) / 18;
        const w = Math.round(5 + (y < 34 ? 6 * k : 4 * k));
        const x0 = side === 0 ? 0 : 64 - w;
        R(x0, y, w, 1, 'c');
        for (let f = 2; f < w; f += 3) R(side === 0 ? x0 + f : x0 + w - 1 - f, y, 1, 1, 'C');
      }
      R(side === 0 ? 0 : 58, 33, 6, 3, 'y'); R(side === 0 ? 0 : 58, 35, 6, 1, 'Y');
    }
    R(0, 0, 64, 2, 'd'); R(0, 0, 64, 1, 'T'); R(0, 2, 12, 2, 'C'); R(52, 2, 12, 2, 'C');
  });

  // ---------- 時計・ランプ・額・ラグ ----------
  S.clock = make(17, 17, (R, x) => {
    G.disc(x, 8, 8, 8, 'e'); G.disc(x, 8, 8, 6, 'w');
    R(8, 3, 1, 1, 'T'); R(8, 13, 1, 1, 'T'); R(3, 8, 1, 1, 'T'); R(13, 8, 1, 1, 'T');
  });
  function lamp(on) {
    return make(18, 24, (R) => {
      R(8, 0, 2, 15, 'd');
      [6, 8, 10, 12, 14, 16, 18].forEach((w, i) => R(9 - w / 2, 15 + i, w, 1, on ? 'y' : 'W'));
      R(0, 21, 18, 1, on ? 'w' : 'N');
      R(4, 16, 2, 4, on ? 'w' : 'n');
      R(7, 22, 4, 2, on ? 'w' : 'a');
    });
  }
  S.lampOn = lamp(true);
  S.lampOff = lamp(false);
  S.frame = make(24, 18, (R, x) => {
    R(0, 0, 24, 18, 't'); R(0, 0, 24, 1, 'n'); R(2, 2, 20, 14, 'l');
    G.disc(x, 17, 6, 2, 'y');
    G.ellipse(x, 7, 16, 8, 6, 'g'); G.ellipse(x, 18, 17, 7, 5, 'G');
    R(0, 16, 24, 2, 't'); R(0, 0, 2, 18, 't'); R(22, 0, 2, 18, 't');
    R(4, 5, 4, 1, 'w'); R(5, 4, 3, 1, 'w');
  });
  S.rug = make(96, 28, (R, x) => {
    G.ellipse(x, 48, 14, 47, 13, 'C');
    G.ellipse(x, 48, 14, 44, 11, 'c');
    G.ellipse(x, 48, 14, 37, 8, 'w');
    G.ellipse(x, 48, 14, 35, 7, 'c');
    for (let i = 0; i < 9; i++) R(16 + i * 8, 12 + (i % 2) * 4, 2, 1, 'w');
  }, null);

  // ---------- おもちゃ ----------
  const PAIR = { e: 'E', b: 'B', y: 'Y', g: 'G', p: 'P' };
  S.block = {};
  Object.keys(PAIR).forEach((c) => {
    S.block[c] = make(6, 6, (R) => {
      R(0, 0, 6, 6, c); R(0, 5, 6, 1, PAIR[c]); R(5, 0, 1, 6, PAIR[c]);
      R(1, 1, 2, 1, 'w');
    });
  });
  S.ball = [0, 1].map((f) => make(9, 9, (R, x) => {
    G.disc(x, 4, 4, 4, 'y');
    x.globalCompositeOperation = 'source-atop';
    if (f === 0) R(3, 0, 3, 9, 'e'); else R(0, 3, 9, 3, 'e');
    R(0, 7, 9, 2, 'rgba(120,70,20,0.35)');
    R(2, 2, 2, 1, 'w');
    x.globalCompositeOperation = 'source-over';
  }));
  S.dino = G.outline(G.rows([
    '.........ggg..',
    '........ggggg.',
    '........gwkgg.',
    '...G.G..ggggg.',
    '..GgGgG.gggg..',
    '.ggggggggggg..',
    'gggggggggggy..',
    'g.ggggggyyy...',
    '...gggggyy....',
    '...gg..gg.....',
    '...gg..gg.....',
  ]));
  S.BOOK_COLORS = ['e', 'b', 'g', 'p', 'y'];
  S.bookClosed = {}; S.bookFront = {};
  S.BOOK_COLORS.forEach((c) => {
    const dk = PAIR[c];
    S.bookClosed[c] = make(7, 8, (R) => { R(0, 0, 7, 8, c); R(0, 0, 1, 8, dk); R(6, 1, 1, 6, 'w'); R(2, 2, 3, 1, 'w'); });
    // 読んでいるとき（こちらから見えるのは表紙）。2コマ目はページをめくる途中
    S.bookFront[c] = [0, 1].map((f) => make(14, 9, (R) => {
      R(0, 0, 14, 9, c); R(6, 0, 2, 9, dk); R(0, 8, 14, 1, dk);
      R(2, 2, 3, 3, 'y'); R(9, 3, 3, 1, 'w'); R(9, 5, 2, 1, 'w');
      if (f) { R(8, -0, 5, 1, 'w'); R(9, 0, 3, 2, 'w'); }
    }));
  });

  // ---------- つくえの上のもの ----------
  // ごはん：種類 × のこり(3..0)
  const FOODS = {
    breakfast: (R, n) => { if (n > 0) { R(2, 1, 4 + n, 3, 'y'); R(2, 1, 4 + n, 1, 'Y'); } if (n > 1) { R(8, 2, 3, 2, 'w'); R(9, 2, 1, 1, 'y'); } },
    lunch: (R, n) => { if (n > 0) { R(2, 4 - n, 3 + n * 2, n, 'y'); R(4, 4 - n, 2, 1, 'e'); } },
    snack: (R, n) => { if (n > 0) { R(4, 4 - n, 5, n, 'y'); R(4, 4 - n, 5, 1, 'd'); } },
    dinner: (R, n) => { if (n > 0) { R(2, 2, 2 + n, 2, 'd'); } if (n > 1) { R(7, 1, 3, 3, 'w'); } if (n > 2) R(10, 2, 2, 2, 'g'); },
  };
  S.food = {};
  Object.keys(FOODS).forEach((k) => {
    S.food[k] = [0, 1, 2, 3].map((n) => make(18, 6, (R) => {
      FOODS[k](R, n);
      R(1, 4, 12, 1, 'w'); R(2, 5, 10, 1, 'W');          // おさら
      R(14, 1, 4, 5, 'l'); R(14, 1, 4, 1, 'w'); R(17, 2, 1, 4, 'L'); // コップ
    }));
  });
  S.paper = make(13, 3, (R) => {
    R(0, 1, 10, 2, 'w'); R(2, 1, 2, 1, 'e'); R(5, 1, 3, 1, 'b');
    R(11, 0, 2, 3, 'g');   // クレヨン
  });

  // ---------- かべにはる絵 10x10 ----------
  const MOTIFS = {
    おひさま: ['.y.y.y..', '..yyy...', 'yyyyyyy.', '..yyy...', '.y.y.y..', '........', 'gggggggg'],
    おはな: ['..e.e...', '.eeyee..', '..e.e...', '...g....', '..gg.g..', '...gg...', '...g....'],
    おうち: ['...e....', '..eee...', '.eeeee..', '.bbbbb..', '.bkbbb..', '.bkbbb..', 'gggggggg'],
    ハート: ['.ee.ee..', 'eeeeeee.', 'eeeeeee.', '.eeeee..', '..eee...', '...e....', '........'],
    きょうりゅう: ['....ggg.', '....gkg.', 'g..gggg.', 'gggggg..', '.ggggg..', '.g..g...', '.g..g...'],
    おほしさま: ['...y....', '...y....', 'yyyyyyy.', '.yyyyy..', '..yyy...', '.yy.yy..', '.y...y..'],
    にじ: ['..eeee..', '.eyyyye.', 'eybbbbye', 'eyb..bye', 'eyb..bye', '........', '........'],
  };
  S.MOTIF_NAMES = Object.keys(MOTIFS);
  S.drawing = {};
  S.MOTIF_NAMES.forEach((name) => {
    S.drawing[name] = make(10, 10, (R, x) => {
      R(0, 0, 10, 10, 'w');
      x.drawImage(G.rows(MOTIFS[name]), 1, 2);
      R(4, 0, 2, 1, 'e');
    });
  });
  S.paperHeld = make(8, 7, (R) => { R(0, 0, 8, 7, 'w'); R(2, 2, 2, 2, 'e'); R(4, 3, 2, 2, 'b'); });

  // ---------- 感情アイコン（白フチ）----------
  const EMO = {
    note: ['...BB..', '...BBB.', '...B.B.', '...B...', '.BBB...', 'BBBB...', '.BB....'],
    excl: ['ee', 'ee', 'ee', 'ee', '..', 'ee'],
    question: ['.bbb.', 'b...b', '....b', '..bb.', '..b..', '.....', '..b..'],
    heart: ['.ee.ee.', 'eceeeee', 'eeeeeee', '.eeeee.', '..eee..', '...e...'],
    sparkle: ['...y...', '...y...', '..yyy..', 'yyywyyy', '..yyy..', '...y...', '...y...'],
    sweat: ['.l.', '.l.', 'lll', 'lwl', '.l.'],
    dots: ['kk.kk.kk', 'kk.kk.kk'],
    zBig: ['BBBBB', '...B.', '..B..', '.B...', 'BBBBB'],
    zSmall: ['BBB', '.B.', 'BBB'],
  };
  S.emote = {};
  Object.keys(EMO).forEach((k) => { S.emote[k] = G.outline(G.rows(EMO[k]), 'w'); });

  // ---------- 窓の外 ----------
  S.cloud = G.rows(['...www......', '..wwwwww....', '.wwwwwwwww..', 'wwwwwwwwwwww']);
  S.cloud2 = G.rows(['..ww....', '.wwwww..', 'wwwwwwww']);
})();

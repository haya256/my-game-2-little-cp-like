// 固定パレット。スプライトの文字列1文字 = 1色。
(function () {
  const PAL = (LBC.PAL = {
    k: '#3d2b2b', // 輪郭（黒ではなく焦げ茶）
    w: '#fff8ea', W: '#e9dcc4', // 白・生成り
    s: '#f6cfa8', S: '#e2a67e', // 肌
    r: '#ee9a8a',               // ほっぺ
    h: '#6b4630', H: '#4c3024', i: '#8f6242', // 髪
    o: '#ea8a4e', O: '#c7652f', // オレンジ
    b: '#5b8fd6', B: '#3f6cb0', // 青
    l: '#a9cdea', L: '#7fb0d8', // 水色
    g: '#74bb68', G: '#478a4c', // 緑
    y: '#f4cb52', Y: '#d59c2c', // 黄
    p: '#b381cb', P: '#8456a0', // 紫
    e: '#dc5a52', E: '#a83a3c', // 赤
    c: '#f6bcc4', C: '#e091a2', // ピンク
    t: '#bd8752', T: '#93613a', d: '#6b4226', // 木
    n: '#f6e7c8', N: '#ead4a8', // 壁
    v: '#cfe0b8', V: '#a9c492', // 腰壁（若草色）
    m: '#cfa76e', M: '#b0854f', // 床
    a: '#a3a8ae', A: '#6c7078', // 灰
  });

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  LBC.mix = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  // stops: [[hour, value...], ...] を時刻で線形補間。色は mix で。
  LBC.ramp = (stops, h, idx = 1) => {
    let i = 0;
    while (i < stops.length - 2 && stops[i + 1][0] <= h) i++;
    const a = stops[i], b = stops[i + 1];
    const t = LBC.clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
    return typeof a[idx] === 'number' ? a[idx] + (b[idx] - a[idx]) * t : LBC.mix(a[idx], b[idx], t);
  };
  LBC.col = (c) => PAL[c] || c;
})();

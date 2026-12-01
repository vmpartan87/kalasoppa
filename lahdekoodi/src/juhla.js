/* ===== Juhla: animoidut loppukohtaukset (kyläjuhla ja lohitrofee) =====
   Käyttö: const j = Juhla.play('feast' | 'trophy', canvas, { audio: AudioContext, dest: AudioNode, weight: 16.2 }); j.stop();
   Piirto on omaa canvas-koodia; kalat tulevat pelin Art.fishSprite-funktiosta. */
const Juhla = (() => {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t,
    ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  let g, W, H, u;
  const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const lg = (x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const rg = (x, y, r, stops) => { const q = g.createRadialGradient(x, y, 0, x, y, Math.max(1, r)); stops.forEach(s => q.addColorStop(s[0], s[1])); return q; };
  const glow = (x, y, r, rgb, a) => { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(x, y, r, [[0, `rgba(${rgb},${a})`], [1, `rgba(${rgb},0)`]]); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  const FONT = '"Barlow Semi Condensed", system-ui, sans-serif', DISPLAY = '"Bowlby One", "Barlow Semi Condensed", sans-serif';
  const kg = w => w.toLocaleString('fi-FI', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' kg';
  const spr = {}; const fish = (key, x, y, len, rot, flip) => { const s = spr[key] || (spr[key] = Art.fishSprite(key, 520)); g.save(); g.translate(x, y); g.scale(flip || 1, 1); g.rotate(rot || 0); g.drawImage(s, -len / 2, -len * .31, len, len * .62); g.restore(); };
  const bubble = (x, y, txt, a, size) => { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a, 0, 1); g.font = `700 ${(size || 15) * u}px ${FONT}`; const tw = g.measureText(txt).width, bw = tw + 18 * u, bh = (size || 15) * u + 13 * u; x = clamp(x, bw / 2 + 4, W - bw / 2 - 4);
    g.fillStyle = '#fff8e6'; g.strokeStyle = '#2a343c'; g.lineWidth = 1.6 * u; rr(x - bw / 2, y - bh, bw, bh, 9 * u); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 6 * u, y - 1); g.lineTo(x - 1 * u, y + 9 * u); g.lineTo(x + 6 * u, y - 1); g.fill(); g.stroke(); g.fillStyle = '#fff8e6'; g.fillRect(x - 6.5 * u, y - 3 * u, 13 * u, 3.4 * u);
    g.fillStyle = '#1b2a33'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y - bh / 2 + 1); g.restore(); };

  /* ---- Tavarat, joita hahmot pitävät kädessä ---- */
  const mug = (tilt, froth) => (x, y, k) => { g.save(); g.translate(x, y); g.rotate(tilt || 0); g.fillStyle = '#c98a2e'; g.strokeStyle = '#5a3a14'; g.lineWidth = 1.3 * k; rr(-5 * k, -13 * k, 10 * k, 13 * k, 2 * k); g.fill(); g.stroke(); g.strokeStyle = '#5a3a14'; g.lineWidth = 2 * k; g.beginPath(); g.arc(6 * k, -6.5 * k, 3.6 * k, -1.2, 1.2); g.stroke();
    if (froth !== false) { g.fillStyle = '#fff8e6'; g.beginPath(); g.ellipse(0, -13 * k, 5.6 * k, 2.6 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(-2.5 * k, -14.5 * k, 2.2 * k, 0, TAU); g.arc(2 * k, -15 * k, 2.4 * k, 0, TAU); g.fill(); } g.restore(); };
  const spoon = (x, y, k) => { g.strokeStyle = '#d9dee2'; g.lineWidth = 1.8 * k; g.beginPath(); g.moveTo(x, y + 4 * k); g.lineTo(x - 1 * k, y - 7 * k); g.stroke(); g.fillStyle = '#eef2f4'; g.beginPath(); g.ellipse(x - 1.2 * k, y - 9 * k, 2.6 * k, 3.4 * k, 0, 0, TAU); g.fill(); };
  const ladle = (x, y, k) => { g.strokeStyle = '#5a3a14'; g.lineWidth = 2.6 * k; g.beginPath(); g.moveTo(x, y - 6 * k); g.lineTo(x - 3 * k, y + 30 * k); g.stroke(); };

  /* ---- Hahmo edestä: jalkaterät pisteessä (x, y), mittakaava s ---- */
  function person(x, y, s, P) {
    const k = s * u, bob = (P.bob || 0) * k, turn = P.turn == null ? 1 : P.turn, hip = (P.sit ? -19 : -30) * k, T = 28 * k;
    g.save(); g.translate(x, y - bob); g.scale((P.flip ? -1 : 1) * (Math.abs(turn) < .12 ? .12 * Math.sign(turn || 1) : turn), 1); g.lineCap = 'round'; g.lineJoin = 'round';
    if (P.sit !== 'table') { const st = P.stride || 0, lf = P.lift || 0; g.strokeStyle = P.pants || '#2f3c46'; g.lineWidth = 7.4 * k;
      [[-4.5, -5 + st * 9, Math.max(0, lf)], [4.5, 5 - st * 9, Math.max(0, -lf)]].forEach(([hx, fx, up]) => { const fy = -up * 9 * k; g.strokeStyle = P.pants || '#2f3c46'; g.beginPath(); g.moveTo(hx * k, hip); g.quadraticCurveTo((hx + fx) / 2 * k + (P.sit ? Math.sign(hx) * 5 * k : 0), (hip + fy) / 2, fx * k, fy); g.stroke();
        g.fillStyle = P.shoe || '#1b1208'; g.beginPath(); g.ellipse(fx * k + Math.sign(hx) * 1.5 * k, fy, 5.6 * k, 3 * k, 0, 0, TAU); g.fill(); }); }
    g.translate(0, hip); g.rotate(P.lean || 0);
    const sleeve = P.sleeve || P.shirt;
    const arm = (side, a, f, hold) => { const sx = side * 9.5 * k, sy = -T + 4 * k, ex = sx + Math.sin(a) * 13 * k * side, ey = sy + Math.cos(a) * 13 * k, hx = ex + Math.sin(a + f) * 12 * k * side, hy = ey + Math.cos(a + f) * 12 * k;
      g.strokeStyle = sleeve; g.lineWidth = 6.2 * k; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke(); g.fillStyle = P.skin; g.beginPath(); g.arc(hx, hy, 3.7 * k, 0, TAU); g.fill(); if (hold) hold(hx, hy, k); };
    arm(-1, P.armL == null ? .22 : P.armL, P.foreL || 0, P.holdL);
    if (P.skirt) { const sw = (P.swing || 0) * 7 * k; g.fillStyle = P.skirt; g.beginPath(); g.moveTo(-9.5 * k, -9 * k); g.lineTo(9.5 * k, -9 * k); g.quadraticCurveTo(17 * k + sw, 6 * k, 16 * k + sw, 18 * k); g.quadraticCurveTo(sw, 22 * k, -16 * k + sw, 18 * k); g.quadraticCurveTo(-17 * k + sw, 6 * k, -9.5 * k, -9 * k); g.fill();
      if (P.hem) { g.strokeStyle = P.hem; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(-15 * k + sw, 15.5 * k); g.quadraticCurveTo(sw, 19.5 * k, 15 * k + sw, 15.5 * k); g.stroke(); } }
    g.fillStyle = P.shirt; rr(-10.5 * k, -T, 21 * k, T + 2 * k, 7 * k); g.fill();
    if (P.apron) { g.fillStyle = P.apron; rr(-7.5 * k, -T + 9 * k, 15 * k, T - 4 * k, 3 * k); g.fill(); }
    if (P.braces) { g.strokeStyle = P.braces; g.lineWidth = 2.2 * k; g.beginPath(); g.moveTo(-5.5 * k, -T + 2 * k); g.lineTo(-5.5 * k, 0); g.moveTo(5.5 * k, -T + 2 * k); g.lineTo(5.5 * k, 0); g.stroke(); }
    // pää
    g.save(); g.translate(0, -T - 11.5 * k); g.rotate(P.tilt || 0); const hr = 10.5 * k;
    if (P.hair === 'long') { g.fillStyle = P.hairC; g.beginPath(); g.ellipse(0, 2 * k, hr * 1.12, hr * 1.35, 0, 0, TAU); g.fill(); }
    g.fillStyle = P.skin; g.beginPath(); g.arc(0, 0, hr, 0, TAU); g.fill();
    if (P.hair && P.hair !== 'bald') { g.fillStyle = P.hairC; g.beginPath(); g.arc(0, -1.5 * k, hr * 1.03, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(0, -hr * .55, -hr * 1.02, -2 * k); g.fill(); if (P.hair === 'bun') { g.beginPath(); g.arc(0, -hr * 1.15, hr * .42, 0, TAU); g.fill(); } }
    if (P.blush) { g.fillStyle = `rgba(232,90,70,${P.blush})`; g.beginPath(); g.arc(-6 * k, 3 * k, 3 * k, 0, TAU); g.arc(6 * k, 3 * k, 3 * k, 0, TAU); g.fill(); }
    g.strokeStyle = '#1b1208'; g.fillStyle = '#1b1208'; g.lineWidth = 1.5 * k; const F = P.face || 'smile';
    if (F === 'happy' || F === 'sing') { g.beginPath(); g.arc(-3.8 * k, -1 * k, 2 * k, Math.PI, TAU); g.stroke(); g.beginPath(); g.arc(3.8 * k, -1 * k, 2 * k, Math.PI, TAU); g.stroke(); }
    else if (F === 'tipsy') { g.beginPath(); g.moveTo(-5.8 * k, -1.6 * k); g.lineTo(-1.8 * k, -.4 * k); g.moveTo(5.8 * k, -1.6 * k); g.lineTo(1.8 * k, -.4 * k); g.stroke(); g.beginPath(); g.arc(-3.8 * k, .4 * k, 1.1 * k, 0, TAU); g.arc(3.8 * k, .4 * k, 1.1 * k, 0, TAU); g.fill(); }
    else { g.beginPath(); g.arc(-3.8 * k, -1.2 * k, 1.35 * k, 0, TAU); g.arc(3.8 * k, -1.2 * k, 1.35 * k, 0, TAU); g.fill(); }
    if (F === 'sing' || F === 'eat') { g.fillStyle = '#5a1a14'; g.beginPath(); g.ellipse(0, 4.6 * k, (F === 'eat' ? 2 : 2.8) * k, (F === 'eat' ? 2.2 : 3.2) * k, 0, 0, TAU); g.fill(); }
    else if (F === 'tipsy') { g.beginPath(); g.moveTo(-3.6 * k, 5 * k); g.quadraticCurveTo(-1.6 * k, 3.4 * k, 0, 5 * k); g.quadraticCurveTo(1.8 * k, 6.6 * k, 3.6 * k, 4.6 * k); g.stroke(); }
    else if (F === 'happy') { g.fillStyle = '#5a1a14'; g.beginPath(); g.arc(0, 3.4 * k, 3.8 * k, 0, Math.PI); g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(0, 2.6 * k, 3.6 * k, .2 * Math.PI, .8 * Math.PI); g.stroke(); }
    if (P.nose) { g.fillStyle = P.nose; g.beginPath(); g.arc(0, 1.4 * k, 2.1 * k, 0, TAU); g.fill(); }
    if (P.beard) { g.fillStyle = P.beard; g.beginPath(); g.moveTo(-hr * .95, 1 * k); g.quadraticCurveTo(-hr * .9, hr * 1.5, 0, hr * 1.6); g.quadraticCurveTo(hr * .9, hr * 1.5, hr * .95, 1 * k); g.quadraticCurveTo(hr * .5, 5 * k, 3.4 * k, 4.2 * k); g.quadraticCurveTo(0, 2.6 * k, -3.4 * k, 4.2 * k); g.quadraticCurveTo(-hr * .5, 5 * k, -hr * .95, 1 * k); g.fill();
      g.fillStyle = '#5a1a14'; g.beginPath(); g.ellipse(0, 6.2 * k, 2.6 * k, F === 'happy' ? 2 * k : 1.1 * k, 0, 0, TAU); g.fill(); }
    if (P.stache) { g.fillStyle = P.stache; g.beginPath(); g.ellipse(-2.8 * k, 3.4 * k, 3.4 * k, 1.5 * k, -.25, 0, TAU); g.ellipse(2.8 * k, 3.4 * k, 3.4 * k, 1.5 * k, .25, 0, TAU); g.fill(); }
    const hat = P.hat;
    if (hat === 'lippis') { g.fillStyle = P.hatC; g.beginPath(); g.arc(0, -3 * k, hr * 1.04, Math.PI, TAU); g.fill(); rr(-hr * 1.04, -4.2 * k, hr * 2.6, 3 * k, 1.5 * k); g.fill(); }
    else if (hat === 'lakki') { g.fillStyle = P.hatC; g.beginPath(); g.ellipse(0, -hr * .78, hr * 1.2, hr * .46, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(hr * .5, -hr * .5, hr * .8, hr * .2, .1, 0, TAU); g.fill(); }
    else if (hat === 'hattu') { g.fillStyle = P.hatC; g.beginPath(); g.ellipse(0, -hr * .62, hr * 1.5, hr * .24, 0, 0, TAU); g.fill(); rr(-hr * .78, -hr * 1.55, hr * 1.56, hr * .98, 3 * k); g.fill(); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-hr * .78, -hr * .86, hr * 1.56, 2.4 * k); }
    else if (hat === 'huivi') { g.fillStyle = P.hatC; g.beginPath(); g.arc(0, -1 * k, hr * 1.1, Math.PI * .98, Math.PI * 2.02); g.quadraticCurveTo(hr * .6, -hr * .25, 0, -hr * .32); g.quadraticCurveTo(-hr * .6, -hr * .25, -hr * 1.1, -1 * k); g.fill(); g.beginPath(); g.moveTo(-hr * 1.06, -1 * k); g.lineTo(-hr * .86, hr * .95); g.lineTo(-hr * .5, hr * .2); g.fill(); g.beginPath(); g.moveTo(hr * 1.06, -1 * k); g.lineTo(hr * .86, hr * .95); g.lineTo(hr * .5, hr * .2); g.fill(); }
    else if (hat === 'kokki') { g.fillStyle = '#fbfbf6'; rr(-hr * .8, -hr * 1.5, hr * 1.6, hr * .8, 2 * k); g.fill(); g.beginPath(); g.arc(-hr * .5, -hr * 1.6, hr * .5, 0, TAU); g.arc(hr * .5, -hr * 1.6, hr * .5, 0, TAU); g.arc(0, -hr * 1.85, hr * .55, 0, TAU); g.fill(); }
    g.restore();
    arm(1, P.armR == null ? .22 : P.armR, P.foreR || 0, P.holdR);
    g.restore();
  }

  /* ================= Kyläjuhla ================= */
  const PAL = { skin: ['#f2c9a0', '#e8b890', '#f6d3b0', '#dda67a'] };
  function feastBack(c) { // paikallaan pysyvä tausta piirretään kerran
    const og = g; g = c.getContext('2d'); const R = seeded(77), hz = H * .335, gy = H * .40;
    g.fillStyle = lg(0, 0, 0, hz, [[0, '#131d3a'], [.45, '#3a3562'], [.8, '#b0607a'], [1, '#f2a65a']]); g.fillRect(0, 0, W, hz + 2);
    for (let i = 0; i < 46; i++) { const x = R() * W, y = R() * hz * .62, r = (.5 + R() * 1.1) * u; g.fillStyle = `rgba(255,250,230,${.35 + R() * .6})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(W * .84, H * .075, 13 * u, 0, TAU); g.fill(); g.fillStyle = 'rgba(19,29,58,.92)'; g.beginPath(); g.arc(W * .84 - 6 * u, H * .075 - 3 * u, 12 * u, 0, TAU); g.fill();
    g.fillStyle = lg(0, hz, 0, gy, [[0, '#e69a5c'], [.35, '#8f5a78'], [1, '#27305a']]); g.fillRect(0, hz, W, gy - hz + 2); // järvi peilaa taivaan
    g.strokeStyle = 'rgba(255,230,190,.35)'; g.lineWidth = 1.1 * u; for (let i = 0; i < 26; i++) { const x = R() * W, y = hz + 3 * u + R() * (gy - hz - 5 * u), l = (8 + R() * 22) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); }
    g.fillStyle = '#121c2c'; g.beginPath(); g.moveTo(0, hz + 2); for (let x = 0; x <= W; x += 7 * u) { const hh = (9 + R() * 15) * u * (.6 + .5 * Math.sin(x / W * 5 + 1)); g.lineTo(x, hz - hh * .2); g.lineTo(x + 3.5 * u, hz - hh); } g.lineTo(W, hz + 2); g.fill(); // vastarannan kuusikko
    g.fillStyle = lg(0, gy, 0, H, [[0, '#33492c'], [.12, '#4a4a30'], [.5, '#5a4a34'], [1, '#2a2218']]); g.fillRect(0, gy, W, H - gy); // tori: nurmea ja tallattua hiekkaa
    for (let i = 0; i < 240; i++) { const y = gy + R() * (H - gy), x = R() * W; g.fillStyle = `rgba(${R() < .5 ? '255,236,200' : '20,14,8'},${.03 + R() * .05})`; g.fillRect(x, y, (2 + R() * 5) * u, 1.2 * u); }
    const house = (x, w, flipDoor) => { const hh = w * .62, y = gy + 4 * u; g.fillStyle = '#7a1f18'; g.fillRect(x - w / 2, y - hh, w, hh); g.fillStyle = '#2a2a30'; g.beginPath(); g.moveTo(x - w * .58, y - hh); g.lineTo(x, y - hh - w * .34); g.lineTo(x + w * .58, y - hh); g.fill();
      g.fillStyle = '#f4ead2'; g.fillRect(x - w / 2, y - hh, w, 2.2 * u); g.fillRect(x - w / 2, y - hh, 2.2 * u, hh); g.fillRect(x + w / 2 - 2.2 * u, y - hh, 2.2 * u, hh);
      [-.24, .24].forEach(o => { const wx = x + w * o - w * .09, wy = y - hh * .72; g.fillStyle = '#f4ead2'; g.fillRect(wx - 1.6 * u, wy - 1.6 * u, w * .18 + 3.2 * u, w * .2 + 3.2 * u); g.fillStyle = '#ffd76a'; g.fillRect(wx, wy, w * .18, w * .2); g.fillStyle = '#f4ead2'; g.fillRect(wx + w * .09 - .7 * u, wy, 1.4 * u, w * .2); });
      g.fillStyle = '#3a2412'; g.fillRect(x - w * .07 + (flipDoor ? 0 : 0), y - hh * .5, w * .14, hh * .5); g.fillStyle = '#5a5a60'; g.fillRect(x + w * .22, y - hh - w * .3, w * .1, w * .2); };
    house(W * .13, 86 * u); house(W * .9, 70 * u, true);
    g = og; }
  const DANCERS = [
    { skin: '#f2c9a0', shirt: '#f4ead2', skirt: '#c23a2a', hem: '#f2c14e', hair: 'bun', hairC: '#6a3a1a', shoe: '#3a1a12' }, { skin: '#e8b890', shirt: '#2a5a8a', pants: '#2a2a30', hair: 'short', hairC: '#3a2412', braces: '#c23a2a', hat: 'lakki', hatC: '#4a4a52' },
    { skin: '#f6d3b0', shirt: '#f2c14e', skirt: '#1f6a7a', hem: '#fff4dc', hair: 'long', hairC: '#e2c070', shoe: '#2a1a12' }, { skin: '#dda67a', shirt: '#7a8a3a', pants: '#3a2a1a', hair: 'short', hairC: '#8a8a8a', stache: '#8a8a8a' }];
  const SITTERS = [
    { skin: '#f2c9a0', shirt: '#8a3a5a', hat: 'huivi', hatC: '#f4ead2', hair: 'bald', s: 1 }, { skin: '#e8b890', shirt: '#3a6a4a', hair: 'short', hairC: '#3a2412', hat: 'lippis', hatC: '#c23a2a', s: 1.02 },
    { skin: '#f6d3b0', shirt: '#f2a020', hair: 'long', hairC: '#b8562a', s: .78 }, { skin: '#dda67a', shirt: '#4a5a8a', hair: 'short', hairC: '#d9d0bf', stache: '#d9d0bf', braces: '#2a2a30', s: 1.04 }];
  function feast(t, beat, O) {
    const hz = H * .335, gy = H * .40, bp = beat * Math.PI, hop = Math.abs(Math.sin(bp)), fl = .82 + .1 * Math.sin(t * 11) + .08 * Math.sin(t * 23.7);
    g.drawImage(O.back, 0, 0, W, H);
    // ilotulitus ja sen heijastus
    for (let i = 0; i < 3; i++) { const per = 5.2, tt = t - 1.5 - i * 1.9, n = Math.floor(tt / per), age = tt - n * per; if (tt < 0 || age > 2.2) continue; const R = seeded(1000 + n * 7 + i * 131), cx = W * (.14 + R() * .72), cy = hz * (.2 + R() * .42), col = ['255,214,106', '255,120,110', '140,220,255', '190,255,170', '255,170,240'][Math.floor(R() * 5)], a = 1 - age / 2.2, rad = (70 + R() * 40) * u * (1 - Math.exp(-age * 2.6));
      if (age < .12) { O.fx && O.fx.boom(i); } glow(cx, cy, rad * 1.3, col, .22 * a);
      for (let j = 0; j < 26; j++) { const an = j / 26 * TAU + R() * .2, rr2 = rad * (.75 + R() * .3), x = cx + Math.cos(an) * rr2, y = cy + Math.sin(an) * rr2 + age * age * 14 * u; g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, (1.4 + R()) * u * (.5 + a * .6), 0, TAU); g.fill(); }
      g.fillStyle = `rgba(${col},${.1 * a})`; g.fillRect(0, hz, W, gy - hz); }
    // viiri salossa
    g.strokeStyle = '#e8e2d2'; g.lineWidth = 2.2 * u; g.beginPath(); g.moveTo(W * .745, gy + 2 * u); g.lineTo(W * .745, H * .2); g.stroke(); g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(W * .745, H * .204); for (let i = 0; i <= 10; i++) g.lineTo(W * .745 + i * 4.4 * u, H * .204 + i * 1.5 * u + Math.sin(t * 3 + i * .7) * 2 * u * (i / 10)); for (let i = 10; i >= 0; i--) g.lineTo(W * .745 + i * 4.4 * u, H * .204 + 9 * u - i * .3 * u + Math.sin(t * 3 + i * .7) * 2 * u * (i / 10)); g.fill();
    g.strokeStyle = '#1f4a9a'; g.lineWidth = 2.6 * u; g.beginPath(); for (let i = 0; i <= 10; i++) { const x = W * .745 + i * 4.4 * u, y = H * .204 + 4.5 * u + i * .6 * u + Math.sin(t * 3 + i * .7) * 2 * u * (i / 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    // kalateline ja Järven vanhin
    const rx0 = W * .34, rx1 = W * .66, ry = H * .315, sway = Math.sin(t * 1.3) * .035; g.strokeStyle = '#e8e2d2'; g.lineWidth = 5 * u; g.lineCap = 'round'; [rx0, rx1].forEach(x => { g.beginPath(); g.moveTo(x, gy + 26 * u); g.lineTo(x, ry - 6 * u); g.stroke(); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.4 * u; for (let i = 0; i < 5; i++) { const y = ry + (10 + i * 16) * u; g.beginPath(); g.moveTo(x - 2.4 * u, y); g.lineTo(x + 1.6 * u, y + 1.4 * u); g.stroke(); } g.strokeStyle = '#e8e2d2'; g.lineWidth = 5 * u; });
    g.strokeStyle = '#8a5a30'; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(rx0 - 12 * u, ry); g.lineTo(rx1 + 12 * u, ry); g.stroke();
    g.save(); g.translate(W * .5, ry); g.rotate(sway); g.strokeStyle = '#d9c9a0'; g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(-W * .1, 0); g.lineTo(-W * .1, 22 * u); g.moveTo(W * .09, 0); g.lineTo(W * .09, 20 * u); g.stroke(); fish('vanhin', 0, 31 * u, W * .345, 0, 1);
    g.fillStyle = '#6a421f'; rr(-52 * u, 52 * u, 104 * u, 24 * u, 4 * u); g.fill(); g.strokeStyle = '#3a2412'; g.lineWidth = 1.4 * u; g.stroke(); g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${9.5 * u}px ${FONT}`; g.fillText('JÄRVEN VANHIN', 0, 60 * u); g.font = `700 ${10.5 * u}px ${FONT}`; g.fillText(kg(O.weight), 0, 70.5 * u); g.restore();
    // lyhtynauhat
    [[.19, .036, 0], [.228, .03, 1.7]].forEach(([y0, sag, ph], row) => { const pts = []; for (let i = 0; i <= 24; i++) { const f = i / 24, x = W * (-.03 + 1.06 * f), y = H * (y0 + sag * 4 * f * (1 - f)) + Math.sin(t * 1.4 + ph + f * 5) * 1.6 * u; pts.push([x, y]); }
      g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.2 * u; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
      for (let i = 1; i < 24; i += 2) { const p = pts[i], on = .65 + .35 * Math.sin(beat * Math.PI + i + row), col = ['255,120,90', '255,214,106', '130,220,170', '130,190,255', '255,160,220'][(i >> 1) % 5]; glow(p[0], p[1] + 6 * u, 22 * u, col, .32 * on); g.fillStyle = `rgb(${col})`; g.beginPath(); g.ellipse(p[0], p[1] + 6 * u, 3.6 * u, 4.8 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#2a2a2a'; g.fillRect(p[0] - 1.6 * u, p[1], 3.2 * u, 2.6 * u); } });
    // viirinauha: KYLÄJUHLA
    { const txt = 'KYLÄJUHLA', n = txt.length; for (let i = 0; i < n; i++) { const f = (i + .5) / n, x = W * (.1 + .8 * f), y = H * (.1 + .05 * 4 * f * (1 - f)) + Math.sin(t * 1.6 + i * .8) * 1.5 * u, w2 = 15.5 * u; g.fillStyle = ['#c23a2a', '#f2c14e', '#1f6a7a', '#f4ead2'][i % 4]; g.beginPath(); g.moveTo(x - w2, y); g.lineTo(x + w2, y); g.lineTo(x, y + 34 * u); g.fill(); g.fillStyle = i % 4 === 1 || i % 4 === 3 ? '#1b2a33' : '#fff8e6'; g.font = `${15 * u}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt[i], x, y + 11.5 * u); }
      g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.2 * u; g.beginPath(); for (let i = 0; i <= 20; i++) { const f = i / 20, x = W * (.04 + .92 * f), y = H * (.1 + .05 * 4 * clamp((f * .92 + .04 - .1) / .8, 0, 1) * (1 - clamp((f * .92 + .04 - .1) / .8, 0, 1))); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    // valokeilat maassa
    glow(W * .2, H * .6, 150 * u, '255,150,60', .34 * fl); glow(W * .8, H * .58, 140 * u, '255,214,150', .2); glow(W * .5, H * .7, 220 * u, '255,220,160', .2); glow(W * .32, H * .9, 200 * u, '255,210,150', .14);
    // kissa katselee kalaa
    { const cx = W * .58, cy = gy + 30 * u, k = u; g.fillStyle = '#1c1c22'; g.beginPath(); g.ellipse(cx, cy - 8 * k, 8 * k, 10 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(cx - 1 * k, cy - 21 * k, 6 * k, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 6 * k, cy - 24 * k); g.lineTo(cx - 5 * k, cy - 31 * k); g.lineTo(cx - 1 * k, cy - 26 * k); g.moveTo(cx + 4 * k, cy - 24 * k); g.lineTo(cx + 3.6 * k, cy - 31 * k); g.lineTo(cx, cy - 26 * k); g.fill();
      g.strokeStyle = '#1c1c22'; g.lineWidth = 3 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + 6 * k, cy - 2 * k); g.quadraticCurveTo(cx + 18 * k, cy - 2 * k, cx + 16 * k + Math.sin(t * 2.6) * 4 * k, cy - 14 * k); g.stroke(); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(cx - 3.4 * k, cy - 22 * k, 1.1 * k, 0, TAU); g.arc(cx + .8 * k, cy - 22 * k, 1.1 * k, 0, TAU); g.fill(); }
    const L = []; // piirtolista syvyysjärjestykseen
    // pappa esittelee kalaa
    L.push([gy + 44 * u, () => person(W * .24, gy + 44 * u, 1.3, { skin: '#f2c9a0', shirt: '#5a6f4a', pants: '#3a2a1a', hair: 'bald', beard: '#f4f4f0', hat: 'lakki', hatC: '#5a4a3a', face: 'happy', braces: '#7a1f18', armR: 2.5 + Math.sin(t * 2.2) * .12, foreR: -.5, armL: .3, bob: hop * 1.5, lean: Math.sin(t * 1.1) * .03 })]);
    // soppapata, nuotio ja kokki
    const px = W * .2, py = H * .6;
    L.push([py - 4 * u, () => { g.strokeStyle = '#2a2a2a'; g.lineWidth = 3 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 40 * u, py + 6 * u); g.lineTo(px, py - 86 * u); g.lineTo(px + 40 * u, py + 6 * u); g.moveTo(px, py - 86 * u); g.lineTo(px, py - 46 * u); g.stroke();
      g.fillStyle = '#4a2a14'; rr(px - 28 * u, py - 2 * u, 56 * u, 7 * u, 3 * u); g.fill(); g.save(); g.translate(px + 4 * u, py + 1 * u); g.rotate(.5); rr(-26 * u, -3 * u, 52 * u, 7 * u, 3 * u); g.fill(); g.restore();
      for (let i = 0; i < 5; i++) { const fx = px + (i - 2) * 9 * u, fh = (22 + 10 * Math.sin(t * 9 + i * 2.1) + 6 * Math.sin(t * 17 + i)) * u; g.fillStyle = i % 2 ? '#ff9a2a' : '#ffd34a'; g.beginPath(); g.moveTo(fx - 7 * u, py); g.quadraticCurveTo(fx - 6 * u, py - fh * .5, fx + Math.sin(t * 7 + i) * 3 * u, py - fh); g.quadraticCurveTo(fx + 6 * u, py - fh * .5, fx + 7 * u, py); g.fill(); }
      g.fillStyle = '#1c1c1c'; g.beginPath(); g.ellipse(px, py - 30 * u, 32 * u, 22 * u, 0, 0, Math.PI); g.fill(); g.fillRect(px - 32 * u, py - 40 * u, 64 * u, 11 * u); g.fillStyle = '#e8842a'; g.beginPath(); g.ellipse(px, py - 40 * u, 32 * u, 8 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#f6b45a'; g.beginPath(); g.ellipse(px - 6 * u, py - 41 * u, 18 * u, 4 * u, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff4dc'; [[-12, -41], [9, -39], [-2, -43], [16, -42]].forEach((p, i) => { g.beginPath(); g.ellipse(px + p[0] * u + Math.sin(t * 2 + i) * 2 * u, py + p[1] * u, 3.4 * u, 1.8 * u, i, 0, TAU); g.fill(); }); g.strokeStyle = '#1c1c1c'; g.lineWidth = 3.4 * u; g.beginPath(); g.ellipse(px, py - 40 * u, 32 * u, 8 * u, 0, 0, TAU); g.stroke();
      for (let i = 0; i < 6; i++) { const a = ((t * .45 + i / 6) % 1), sx = px + Math.sin(a * 5 + i * 2) * 12 * u + (i - 3) * 5 * u, sy = py - 46 * u - a * 70 * u; g.fillStyle = `rgba(255,255,255,${.2 * (1 - a)})`; g.beginPath(); g.arc(sx, sy, (6 + a * 12) * u, 0, TAU); g.fill(); } }]);
    L.push([py - 10 * u, () => person(px + 56 * u, py - 6 * u, 1.32, { skin: '#e8b890', shirt: '#f4f4f0', pants: '#3a3a44', apron: '#c23a2a', hat: 'kokki', hair: 'bald', stache: '#3a2412', face: 'happy', armL: 1.05 + Math.sin(t * 3.2) * .2, foreL: -.2 + Math.cos(t * 3.2) * .3, holdL: ladle, armR: .3, bob: hop * 1 })]);
    // lava ja haitaristi
    const sx = W * .8, sy = H * .575, open = .5 + .5 * Math.sin(bp * .5);
    L.push([sy, () => { g.fillStyle = '#6a4a2a'; rr(sx - 62 * u, sy - 4 * u, 124 * u, 14 * u, 2 * u); g.fill(); g.fillStyle = '#4a321a'; g.fillRect(sx - 62 * u, sy + 4 * u, 124 * u, 6 * u); const ak = 1.38, stT = sy - 2 * u - 19 * ak * u - 2 * u; g.fillStyle = '#3a2412'; rr(sx - 16 * u, stT, 32 * u, 7 * u, 2 * u); g.fill(); g.fillRect(sx - 13 * u, stT + 6 * u, 3.4 * u, sy - stT - 8 * u); g.fillRect(sx + 9.6 * u, stT + 6 * u, 3.4 * u, sy - stT - 8 * u);
      person(sx, sy - 2 * u, ak, { sit: 'stool', skin: '#f2c9a0', shirt: '#f4ead2', pants: '#2a2a30', braces: '#1b2a33', hair: 'short', hairC: '#b8562a', stache: '#b8562a', hat: 'hattu', hatC: '#2a3a2a', face: 'sing', armL: .5 + open * .5, foreL: -1.9, armR: .5 + open * .5, foreR: -1.9, lift: Math.sin(bp) > .3 ? 1 : 0, tilt: Math.sin(bp * .5) * .12, lean: Math.sin(bp * .5) * .05 });
      const k = ak * u, w = (9 + open * 13) * k, ay = sy - 2 * u - 31 * k; g.save(); g.translate(sx, ay); g.rotate(Math.sin(bp * .5) * .06); // haitari
      g.fillStyle = '#e8e2d2'; g.beginPath(); for (let i = 0; i <= 8; i++) { const x = -w + i * (2 * w / 8); g.lineTo(x, i % 2 ? -11 * k : -13.5 * k); } for (let i = 8; i >= 0; i--) { const x = -w + i * (2 * w / 8); g.lineTo(x, i % 2 ? 11 * k : 13.5 * k); } g.fill();
      g.strokeStyle = '#7a1f18'; g.lineWidth = 1.2 * k; for (let i = 0; i <= 8; i++) { const x = -w + i * (2 * w / 8); g.beginPath(); g.moveTo(x, i % 2 ? -11 * k : -13.5 * k); g.lineTo(x, i % 2 ? 11 * k : 13.5 * k); g.stroke(); }
      g.fillStyle = '#b3201a'; rr(-w - 10 * k, -15 * k, 10 * k, 30 * k, 2.5 * k); g.fill(); rr(w, -15 * k, 10 * k, 30 * k, 2.5 * k); g.fill(); g.fillStyle = '#fbfbf6'; for (let i = 0; i < 7; i++) g.fillRect(w + 1.5 * k, -12.5 * k + i * 3.7 * k, 5 * k, 2.6 * k); g.fillStyle = '#1c1c1c'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-w - 5 * k + (i % 2 ? 1.6 : -1.6) * k, -10 * k + i * 4 * k, 1.1 * k, 0, TAU); g.fill(); } g.restore();
      for (let i = 0; i < 4; i++) { const a = ((t * .5 + i / 4) % 1), nx = sx + 26 * u + Math.sin(a * 6 + i * 2) * 10 * u + a * 14 * u, ny = sy - 104 * u - a * 76 * u, k2 = u * (1 + a * .4); g.fillStyle = g.strokeStyle = `rgba(255,244,220,${.9 * (1 - a)})`; g.lineWidth = 1.6 * k2; g.beginPath(); g.ellipse(nx, ny, 3.6 * k2, 2.7 * k2, -.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(nx + 3.2 * k2, ny); g.lineTo(nx + 3.2 * k2, ny - 12 * k2); g.lineTo(nx + 8 * k2, ny - 9.5 * k2); g.stroke(); } }]);
    // tanssiparit kiertävät kehää
    for (let c = 0; c < 2; c++) { const ph = t * .55 + c * Math.PI, cx = W * .5 + Math.cos(ph) * W * .17, cy = H * .7 + Math.sin(ph) * H * .03, front = Math.sin(ph), k = 1.46 + front * .07, sway = Math.sin(bp * .5 + c) * .1, twirl = ((beat + c * 4) % 16) > 13.4 ? Math.cos(seg((beat + c * 4) % 16, 13.4, 15.9) * TAU) : 1;
      [0, 1].forEach(m => { const D = DANCERS[c * 2 + m], side = m ? 1 : -1, tw = seg((beat + c * 4) % 16, 13.4, 15.9);
        L.push([cy + m * .01, () => person(cx + side * 13.5 * u * k, cy, k, Object.assign({}, D, { face: 'happy', bob: hop * 3.4, lean: sway, swing: Math.sin(bp * .5 + c) * 1.2 + (twirl < 1 ? 1.5 * Math.sin(tw * TAU) : 0), stride: Math.sin(bp) * .5 * side, lift: Math.sin(bp + m * Math.PI), flip: m === 0, turn: m === 0 ? twirl : 1,
          armL: 1.95 + Math.sin(bp * .5) * .1, foreL: -.55, armR: .5 + Math.sin(bp) * .4 * side, foreR: -.4 }))]); }); }
    // tynnyri ja hiprakkainen juhlija
    const bx = W * .925, by = H * .8; L.push([by, () => { g.fillStyle = lg(bx - 20 * u, 0, bx + 20 * u, 0, [[0, '#5a3a1a'], [.5, '#9a6a34'], [1, '#4a2e14']]); g.beginPath(); g.moveTo(bx - 17 * u, by); g.quadraticCurveTo(bx - 24 * u, by - 25 * u, bx - 17 * u, by - 50 * u); g.lineTo(bx + 17 * u, by - 50 * u); g.quadraticCurveTo(bx + 24 * u, by - 25 * u, bx + 17 * u, by); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2.6 * u; [-12, -38].forEach(o => { g.beginPath(); g.moveTo(bx - 20.5 * u, by + o * u); g.lineTo(bx + 20.5 * u, by + o * u); g.stroke(); }); g.fillStyle = '#7a4a22'; g.beginPath(); g.ellipse(bx, by - 50 * u, 17 * u, 5 * u, 0, 0, TAU); g.fill(); mug(0)(bx - 2 * u, by - 50 * u, u * 1.1); }]);
    { const hikT = (t + 1.2) % 3.6, hik = hikT < .28 ? Math.sin(hikT / .28 * Math.PI) : 0, big = Math.sin(t * .42), wob = Math.sin(t * 1.7) * .16 + Math.sin(t * .9 + 1) * .1 + (big > .93 ? (big - .93) * 5 : 0), tx = W * .76 + Math.sin(t * .6) * 16 * u + Math.sin(t * 1.3) * 5 * u, ty = H * .885;
      if (hikT < .05 && O.fx) O.fx.hik();
      L.push([ty, () => { person(tx, ty, 1.5, { skin: '#f2b89a', shirt: '#6a7a8a', pants: '#3a2a1a', hair: 'short', hairC: '#5a3a1a', hat: 'lippis', hatC: '#2a5a8a', face: 'tipsy', nose: '#e2452f', blush: .6, tilt: wob * .9 + .18, lean: wob, bob: hik * 5, stride: Math.sin(t * 1.3) * .8, lift: Math.sin(t * 2.6) * .5, armR: 1.3 + Math.sin(t * 1.7) * .5, foreR: -.9, holdR: mug(wob * 2 + .5), armL: -.2 + Math.sin(t * 1.7 + 1) * .5, foreL: .3, braces: '#c23a2a' });
        const dr = (t * 1.3) % 1; g.fillStyle = `rgba(255,214,106,${1 - dr})`; g.beginPath(); g.arc(tx + 40 * u + wob * 40 * u, ty - 78 * u + dr * dr * 60 * u, 2 * u, 0, TAU); g.fill();
        bubble(tx - 4 * u + wob * 50 * u, ty - 152 * u - hik * 6 * u, 'hik!', hikT < .9 ? 1 - seg(hikT, .55, .9) : 0, 14); }]); }
    // pöytäseurue: lusikoidaan soppaa ja kilistetään
    const ty0 = H * .925, kip = (beat % 16) > 13 && (beat % 16) < 15.6, kipA = kip ? ease(seg(beat % 16, 13, 13.5)) * (1 - ease(seg(beat % 16, 15.1, 15.6))) : 0;
    SITTERS.forEach((S0, i) => { const x = W * (.1 + i * .152), eat = (beat * .5 + i * .37) % 1, up = ease(seg(eat, 0, .25)) * (1 - ease(seg(eat, .42, .62))), k = S0.s;
      L.push([ty0 - 1, () => person(x, ty0 - 23 * u + 26.6 * u * k, k * 1.4, Object.assign({}, S0, { sit: 'table', face: kipA > .5 ? 'happy' : up > .8 ? 'eat' : 'smile', bob: hop * .8, tilt: Math.sin(t * 1.2 + i) * .06,
        armL: kipA > 0 ? lerp(.3, 2.7, kipA) : .3 + up * 1.1, foreL: kipA > 0 ? lerp(0, -.25, kipA) : -up * 2.2, holdL: kipA > .05 ? mug(Math.sin(t * 9 + i) * .08 * kipA) : (up > .05 ? spoon : null), armR: .35, foreR: -.4 }))]); });
    L.sort((a, b) => a[0] - b[0]); L.forEach(e => e[1]());
    // pitkä pöytä kulhoineen
    { const x0 = W * .02, x1 = W * .64, y = ty0 - 30 * u; g.fillStyle = '#4a2e14'; g.fillRect(x0 + 16 * u, y + 8 * u, 7 * u, H - y); g.fillRect(x1 - 24 * u, y + 8 * u, 7 * u, H - y); g.fillStyle = lg(0, y, 0, y + 13 * u, [[0, '#b98950'], [1, '#7a5228']]); rr(x0, y, x1 - x0, 13 * u, 3 * u); g.fill(); g.fillStyle = '#f4ead2'; g.beginPath(); g.moveTo(x0 + 6 * u, y); g.lineTo(x1 - 6 * u, y); g.lineTo(x1 - 12 * u, y + 5 * u); g.lineTo(x0 + 12 * u, y + 5 * u); g.fill(); g.fillStyle = 'rgba(194,58,42,.5)'; for (let i = 0; i < 16; i++) g.fillRect(x0 + (14 + i * 15) * u, y + .5 * u, 7 * u, 4 * u);
      SITTERS.forEach((S0, i) => { const x = W * (.1 + i * .152); g.fillStyle = '#fbfbf6'; g.beginPath(); g.ellipse(x + 2 * u, y - 1 * u, 12 * u, 4.6 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#e8842a'; g.beginPath(); g.ellipse(x + 2 * u, y - 2 * u, 9 * u, 3 * u, 0, 0, TAU); g.fill(); if (kipA < .05) mug(0)(x + 24 * u, y + 1 * u, u * .95); const a = ((t * .6 + i * .3) % 1); g.fillStyle = `rgba(255,255,255,${.22 * (1 - a)})`; g.beginPath(); g.arc(x + 2 * u + Math.sin(a * 6 + i) * 3 * u, y - 6 * u - a * 22 * u, (3 + a * 5) * u, 0, TAU); g.fill(); });
      g.fillStyle = '#8a5a30'; g.beginPath(); g.ellipse(x1 - 30 * u, y - 2 * u, 15 * u, 5 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#c98a4a'; [[-8, -6], [0, -8], [7, -5]].forEach(p => { g.beginPath(); g.ellipse(x1 - 30 * u + p[0] * u, y + p[1] * u, 7 * u, 4.4 * u, -.2, 0, TAU); g.fill(); });
      bubble(W * .33, ty0 - 168 * u, 'Kippis!', kipA, 17); }
    // konfetit ja reunojen tummennus
    { const R = seeded(5); for (let i = 0; i < 34; i++) { const x0 = R() * W, sp = .05 + R() * .07, ph = R(), yy = ((t * sp + ph) % 1) * H * 1.05 - 10 * u, x = x0 + Math.sin(t * (1 + R()) + i) * 14 * u; g.save(); g.translate(x, yy); g.rotate(t * (1 + R() * 2) + i); g.fillStyle = ['#f2c14e', '#c23a2a', '#1f9aaa', '#f4ead2', '#8fd07a'][i % 5]; g.globalAlpha = .85; g.fillRect(-2.6 * u, -1.4 * u, 5.2 * u, 2.8 * u * Math.cos(t * 3 + i)); g.restore(); } }
    g.fillStyle = rg(W / 2, H * .55, H * .75, [[.55, 'rgba(0,0,0,0)'], [1, 'rgba(6,8,20,.6)']]); g.fillRect(0, 0, W, H);
  }

  /* ================= Lohitrofee takan päälle ================= */
  function trophyBack(c) { const og = g; g = c.getContext('2d'); const R = seeded(31), fy = H * .80;
    for (let y = 0, i = 0; y < fy; y += 38 * u, i++) { g.fillStyle = lg(0, y, 0, y + 38 * u, [[0, '#7a4f28'], [.2, '#93602f'], [.75, '#7a4a22'], [1, '#3a2210']]); g.fillRect(0, y, W, 38 * u); g.strokeStyle = 'rgba(40,22,8,.28)'; g.lineWidth = 1 * u; for (let j = 0; j < 5; j++) { const yy = y + (6 + R() * 26) * u, x = R() * W; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (30 + R() * 90) * u, yy + (R() - .5) * 3 * u); g.stroke(); } if (R() < .5) { g.fillStyle = 'rgba(40,22,8,.35)'; g.beginPath(); g.ellipse(R() * W, y + 19 * u, 5 * u, 3 * u, 0, 0, TAU); g.fill(); } }
    g.fillStyle = lg(0, fy, 0, H, [[0, '#6a4424'], [1, '#3a2412']]); g.fillRect(0, fy, W, H - fy); g.strokeStyle = 'rgba(20,10,4,.45)'; g.lineWidth = 1.4 * u; for (let i = 0; i < 7; i++) { const y = fy + (H - fy) * Math.pow(i / 7, 1.4); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // ikkuna: kuutamo järvellä
    { const x = W * .715, y = H * .135, w = W * .235, h = H * .17; g.fillStyle = lg(0, y, 0, y + h, [[0, '#101a3a'], [.62, '#2a3a6a'], [.63, '#16223f'], [1, '#0d1830']]); g.fillRect(x, y, w, h); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(x + w * .7, y + h * .24, 9 * u, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,244,208,.5)'; for (let i = 0; i < 5; i++) g.fillRect(x + w * .7 - (8 - i) * u, y + h * (.68 + i * .06), (16 - i * 2) * u, 1.4 * u);
      g.fillStyle = '#0a1220'; g.beginPath(); g.moveTo(x, y + h * .64); for (let i = 0; i <= 12; i++) { g.lineTo(x + w * i / 12, y + h * .64 - (i % 2 ? 9 : 3) * u * (.6 + R() * .6)); } g.lineTo(x + w, y + h * .64); g.fill();
      g.strokeStyle = '#efe6d2'; g.lineWidth = 6 * u; g.strokeRect(x, y, w, h); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * .5); g.lineTo(x + w, y + h * .5); g.stroke(); g.fillStyle = '#efe6d2'; g.fillRect(x - 6 * u, y + h + 2 * u, w + 12 * u, 5 * u);
      [0, 1].forEach(s => { g.fillStyle = '#b3201a'; g.beginPath(); const cx = s ? x + w + 3 * u : x - 3 * u, d = s ? -1 : 1; g.moveTo(cx, y - 5 * u); g.lineTo(cx + d * w * .3, y - 5 * u); g.quadraticCurveTo(cx + d * w * .12, y + h * .5, cx + d * w * .05, y + h); g.lineTo(cx, y + h); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) g.fillRect(cx + d * 2 * u - (s ? 5 * u : 0), y + i * h / 6, 5 * u, h / 12); }); }
    // takka: muurattu ja valkoiseksi rapattu
    const x0 = W * .09, x1 = W * .67, my = H * .5; g.fillStyle = lg(x0, 0, x1, 0, [[0, '#cfc5b2'], [.5, '#e9e1d0'], [1, '#bdb29c']]); g.fillRect(x0 + 16 * u, 0, x1 - x0 - 32 * u, my); g.fillRect(x0, my, x1 - x0, fy - my);
    g.strokeStyle = 'rgba(120,105,80,.25)'; g.lineWidth = 1 * u; for (let i = 0; i < 26; i++) { const x = x0 + R() * (x1 - x0), y = R() * fy; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (10 + R() * 30) * u, y + (R() - .5) * 4 * u); g.stroke(); }
    for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < 9; c2++) { const bw = (x1 - x0) / 8, bx = x0 + c2 * bw - (r % 2 ? bw / 2 : 0), by = my + 14 * u + r * (fy - my - 14 * u) / 6; if (bx + bw < x0 + 2 || bx > x1 - 2) continue; g.fillStyle = ['#b9ad98', '#a89c88', '#c4b9a4', '#9c917e'][Math.floor(R() * 4)]; const xx = Math.max(x0, bx + 1.5 * u), ww = Math.min(x1, bx + bw - 1.5 * u) - xx; rr(xx, by + 1.5 * u, ww, (fy - my - 14 * u) / 6 - 3 * u, 3 * u); g.fill(); }
    const ax = W * .38, aw = W * .17, at = H * .615; g.fillStyle = '#120c08'; g.beginPath(); g.moveTo(ax - aw, fy); g.lineTo(ax - aw, at + 26 * u); g.quadraticCurveTo(ax - aw, at, ax, at - 6 * u); g.quadraticCurveTo(ax + aw, at, ax + aw, at + 26 * u); g.lineTo(ax + aw, fy); g.fill();
    g.fillStyle = '#8a8274'; g.fillRect(x0 - 10 * u, fy - 3 * u, x1 - x0 + 20 * u, 12 * u); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 - 10 * u, fy + 6 * u, x1 - x0 + 20 * u, 3 * u);
    g.fillStyle = lg(0, my - 8 * u, 0, my + 8 * u, [[0, '#8a5a30'], [1, '#4a2e14']]); rr(x0 - 14 * u, my - 8 * u, x1 - x0 + 28 * u, 16 * u, 3 * u); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x0, my + 8 * u, x1 - x0, 5 * u);
    // takanreunuksen tavarat: kello ja valokuva
    { const cx = W * .16, cy = my - 8 * u; g.fillStyle = '#5a3a1a'; rr(cx - 13 * u, cy - 32 * u, 26 * u, 32 * u, 5 * u); g.fill(); g.fillStyle = '#fbf6e6'; g.beginPath(); g.arc(cx, cy - 18 * u, 9.5 * u, 0, TAU); g.fill(); g.strokeStyle = '#c9a23a'; g.lineWidth = 1.6 * u; g.stroke(); }
    { const cx = W * .635, cy = my - 8 * u; g.fillStyle = '#c9a23a'; rr(cx - 12 * u, cy - 30 * u, 24 * u, 30 * u, 2 * u); g.fill(); g.fillStyle = '#9ac0d0'; g.fillRect(cx - 9 * u, cy - 27 * u, 18 * u, 24 * u); g.fillStyle = '#3f6f2a'; g.fillRect(cx - 9 * u, cy - 11 * u, 18 * u, 8 * u); g.fillStyle = '#5a3a1a'; g.fillRect(cx - 5 * u, cy - 13 * u, 10 * u, 3 * u); g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(cx - 2 * u, cy - 17 * u, 2.4 * u, 0, TAU); g.arc(cx + 3 * u, cy - 15 * u, 1.8 * u, 0, TAU); g.fill(); }
    // vavat nurkassa ja räsymatto
    g.lineCap = 'round'; [[.955, .0, '#c9a23a'], [.985, .03, '#8a5a30']].forEach(([fx, o, col]) => { g.strokeStyle = col; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(W * fx, fy + 6 * u); g.lineTo(W * (fx - .05 - o), H * .40); g.stroke(); g.fillStyle = '#56646f'; g.beginPath(); g.arc(W * (fx - .012), fy - 40 * u, 5 * u, 0, TAU); g.fill(); });
    { const x = W * .1, w = W * .82, y = H * .875, h = H * .085; g.save(); rr(x, y, w, h, 10 * u); g.clip(); for (let i = 0; i < 16; i++) { g.fillStyle = ['#b3201a', '#f4ead2', '#1f6a7a', '#f2c14e', '#3a4a6a', '#f4ead2'][i % 6]; g.fillRect(x, y + i * h / 16, w, h / 16 + 1); } g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 40; i++) g.fillRect(x + R() * w, y, 1 * u, h); g.restore(); }
    g = og; }
  function mount(x, y, rot, len, O, plateA, glint) { // lohi kilvessä
    g.save(); g.translate(x, y); g.rotate(rot); const w = len * .62, h = len * .23;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(4 * u, 8 * u, w, h, 0, 0, TAU); g.fill();
    g.fillStyle = lg(0, -h, 0, h, [[0, '#7a4a22'], [.5, '#5a3414'], [1, '#3a2008']]); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill(); g.strokeStyle = '#c59a62'; g.lineWidth = 2.2 * u; g.beginPath(); g.ellipse(0, 0, w - 5 * u, h - 5 * u, 0, 0, TAU); g.stroke();
    fish('lohi', 0, -3 * u, len, -.05, 1);
    if (glint > 0 && glint < 1) { g.save(); g.beginPath(); g.ellipse(0, -3 * u, len * .46, len * .11, -.05, 0, TAU); g.clip(); g.globalCompositeOperation = 'lighter'; const gx = lerp(-len * .6, len * .6, glint); g.fillStyle = lg(gx - 26 * u, 0, gx + 26 * u, 0, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); g.save(); g.transform(1, 0, -.5, 1, 0, 0); g.fillRect(gx - 26 * u, -len * .3, 52 * u, len * .6); g.restore(); g.restore(); }
    if (plateA > 0) { g.globalAlpha = plateA; g.fillStyle = lg(0, h - 4 * u, 0, h + 16 * u, [[0, '#f2d98a'], [1, '#b58a2a']]); rr(-56 * u, h - 5 * u, 112 * u, 21 * u, 3 * u); g.fill(); g.strokeStyle = '#6a4a12'; g.lineWidth = 1 * u; g.stroke(); g.fillStyle = '#3a2408'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${10.5 * u}px ${FONT}`; g.fillText('JOEN KUNINGAS · ' + kg(O.weight), 0, h + 6 * u); g.globalAlpha = 1; }
    g.restore(); }
  function pappa(x, y, s, rock, t, mood) { // keinutuoli ja pappa sivusta, kasvot vasemmalle
    const k = s * u; g.save(); g.translate(x, y); g.rotate(rock); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#5a3414'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(-40 * k, -3 * k); g.quadraticCurveTo(0, 9 * k, 46 * k, -9 * k); g.stroke(); // jalakset
    g.lineWidth = 4 * k; g.beginPath(); g.moveTo(-26 * k, 0); g.lineTo(-22 * k, -30 * k); g.moveTo(24 * k, -2 * k); g.lineTo(20 * k, -30 * k); g.moveTo(22 * k, -30 * k); g.lineTo(36 * k, -92 * k); g.stroke();
    g.strokeStyle = '#7a4a22'; g.lineWidth = 3 * k; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo((20 + i * 1.5) * k - i * 2 * k, (-34 - i * 0) * k); g.lineTo((30 - i * 3.4) * k + 4 * k, -88 * k); g.stroke(); }
    g.strokeStyle = '#5a3414'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(24 * k, -92 * k); g.lineTo(40 * k, -93 * k); g.stroke(); g.fillStyle = '#6a421f'; rr(-26 * k, -34 * k, 50 * k, 7 * k, 3 * k); g.fill();
    // jalat, villasukat ja viltti
    g.strokeStyle = '#3a4a5a'; g.lineWidth = 12 * k; g.beginPath(); g.moveTo(12 * k, -40 * k); g.lineTo(-22 * k, -40 * k); g.lineTo(-27 * k, -12 * k); g.stroke();
    g.strokeStyle = '#d9d9d2'; g.lineWidth = 10 * k; g.beginPath(); g.moveTo(-26.5 * k, -16 * k); g.lineTo(-28 * k, -4 * k); g.lineTo(-39 * k, -3 * k); g.stroke(); g.strokeStyle = '#b3201a'; g.lineWidth = 2.2 * k; g.beginPath(); g.moveTo(-31.6 * k, -15 * k); g.lineTo(-21.6 * k, -14 * k); g.moveTo(-31.8 * k, -11 * k); g.lineTo(-22 * k, -10 * k); g.stroke();
    g.fillStyle = '#7a2a22'; g.beginPath(); g.moveTo(16 * k, -48 * k); g.lineTo(-27 * k, -48 * k); g.quadraticCurveTo(-36 * k, -30 * k, -33 * k, -16 * k); g.lineTo(-20 * k, -18 * k); g.lineTo(-14 * k, -31 * k); g.lineTo(18 * k, -31 * k); g.fill(); g.strokeStyle = 'rgba(255,236,200,.35)'; g.lineWidth = 1.4 * k; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo((10 - i * 9) * k, -47 * k); g.lineTo((12 - i * 9) * k, -32 * k); g.stroke(); } g.beginPath(); g.moveTo(-28 * k, -40 * k); g.lineTo(15 * k, -40 * k); g.stroke();
    // vartalo ja villapaita
    g.fillStyle = '#5a6f4a'; g.beginPath(); g.moveTo(18 * k, -34 * k); g.quadraticCurveTo(27 * k, -60 * k, 21 * k, -82 * k); g.quadraticCurveTo(10 * k, -90 * k, 0, -82 * k); g.quadraticCurveTo(-9 * k, -60 * k, -6 * k, -42 * k); g.lineTo(-4 * k, -34 * k); g.fill();
    g.strokeStyle = 'rgba(255,244,220,.5)'; g.lineWidth = 1.6 * k; g.beginPath(); for (let i = 0; i < 6; i++) { const xx = (-5 + i * 4.6) * k; g.moveTo(xx, -70 * k); g.lineTo(xx + 2.3 * k, -73 * k); g.lineTo(xx + 4.6 * k, -70 * k); } g.stroke();
    // pää: katse ylös trofeeseen
    const nod = mood.nod || 0; g.save(); g.translate(9 * k, -86 * k); g.rotate(.26 - nod * .22); const hr = 12.5 * k;
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(0, -hr, hr, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-hr * 1.02, -hr * .9, 3.4 * k, 2.6 * k, 0, 0, TAU); g.fill(); // nenä
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(-hr * .98, -hr * .62); g.quadraticCurveTo(-hr * 1.3, hr * .5, -hr * .2, hr * .52); g.quadraticCurveTo(hr * .7, hr * .3, hr * .86, -hr * .7); g.quadraticCurveTo(hr * .1, -hr * .2, -hr * .5, -hr * .55); g.fill(); // parta
    g.beginPath(); g.ellipse(-hr * .72, -hr * .56, 5.6 * k, 2.4 * k, -.2, 0, TAU); g.fill(); g.beginPath(); g.arc(hr * .5, -hr * 1.05, hr * .62, -.4, 2.4); g.fill(); // viikset ja ohimohiukset
    g.fillStyle = '#e9a98a'; g.beginPath(); g.arc(-hr * .42, -hr * .74, 3.2 * k, 0, TAU); g.fill();
    g.strokeStyle = '#3a2412'; g.lineWidth = 1.7 * k; g.beginPath(); if (mood.eyes > .5) g.arc(-hr * .5, -hr * 1.1, 2.6 * k, Math.PI * 1.1, Math.PI * 1.95); else { g.moveTo(-hr * .62, -hr * 1.16); g.lineTo(-hr * .34, -hr * 1.12); } g.stroke();
    g.strokeStyle = '#8a2a1a'; g.lineWidth = 1.6 * k; g.beginPath(); g.arc(-hr * .66, -hr * .5, 4.2 * k * (.8 + mood.smile * .4), .25, 1.75); g.stroke(); // myhäily
    g.strokeStyle = '#c9a23a'; g.lineWidth = 1.3 * k; g.beginPath(); g.arc(-hr * .5, -hr * 1.08, 4.2 * k, 0, TAU); g.moveTo(-hr * .14, -hr * 1.1); g.lineTo(hr * .7, -hr * 1.18); g.stroke(); // silmälasit
    g.fillStyle = '#5a4a3a'; g.beginPath(); g.ellipse(hr * .08, -hr * 1.86, hr * 1.12, hr * .4, -.08, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-hr * .86, -hr * 1.66, hr * .56, hr * .16, .1, 0, TAU); g.fill(); g.restore();
    // käsi ja kahvikuppi
    g.strokeStyle = '#5a6f4a'; g.lineWidth = 9 * k; g.beginPath(); g.moveTo(10 * k, -76 * k); g.lineTo(6 * k, -56 * k); g.lineTo(-13 * k, -56 * k - mood.sip * 18 * k); g.stroke(); g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(-15 * k, -56 * k - mood.sip * 18 * k, 4.6 * k, 0, TAU); g.fill();
    { const cx = -21 * k, cy = -58 * k - mood.sip * 18 * k; g.fillStyle = '#fbfbf6'; rr(cx - 6 * k, cy - 7 * k, 12 * k, 12 * k, 2.5 * k); g.fill(); g.strokeStyle = '#1f6a7a'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(cx - 6 * k, cy - 2 * k); g.lineTo(cx + 6 * k, cy - 2 * k); g.stroke(); for (let i = 0; i < 3; i++) { const a = ((t * .5 + i / 3) % 1); g.fillStyle = `rgba(255,255,255,${.3 * (1 - a)})`; g.beginPath(); g.arc(cx + Math.sin(a * 6 + i) * 3 * k, cy - 10 * k - a * 20 * k, (2 + a * 4) * k, 0, TAU); g.fill(); } }
    g.strokeStyle = '#5a3414'; g.lineWidth = 4.4 * k; g.beginPath(); g.moveTo(-22 * k, -34 * k); g.lineTo(-23 * k, -52 * k); g.lineTo(24 * k, -53 * k); g.stroke(); // käsinoja
    g.restore(); }
  function hanger(x, y, s, up, P) { // kalastaja selin: ripustaa trofeen
    const k = s * u; g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#3a3a2a'; g.lineWidth = 8.4 * k; [[-5, -6 + (P.st || 0) * 8], [5, 6 - (P.st || 0) * 8]].forEach(([hx, fx]) => { g.strokeStyle = '#3a3a2a'; g.beginPath(); g.moveTo(hx * k, -31 * k); g.lineTo(fx * k, 0); g.stroke(); g.fillStyle = '#2a4a2a'; g.beginPath(); g.ellipse(fx * k, -1 * k, 6 * k, 3.4 * k, 0, 0, TAU); g.fill(); });
    const a = lerp(.35, 2.85, up), armF = side => { const sx = side * 10 * k, sy = -56 * k, ex = sx + Math.sin(a) * 13 * k * side * .5, ey = sy + Math.cos(a) * 13 * k, hx = ex + Math.sin(a) * 12 * k * side * .2, hy = ey + Math.cos(a) * 13 * k; g.strokeStyle = '#6a7a4a'; g.lineWidth = 7 * k; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke(); g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(hx, hy, 4 * k, 0, TAU); g.fill(); return [hx, hy]; };
    g.fillStyle = '#6a7a4a'; rr(-11.5 * k, -61 * k, 23 * k, 33 * k, 7 * k); g.fill(); g.fillStyle = '#4f5f3a'; rr(-9 * k, -50 * k, 8 * k, 9 * k, 2 * k); g.fill(); rr(1.5 * k, -50 * k, 8 * k, 9 * k, 2 * k); g.fill();
    const hL = armF(-1), hR = armF(1);
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(0, -73 * k, 10.5 * k, 0, TAU); g.fill(); g.fillStyle = '#6a3a1a'; g.beginPath(); g.arc(0, -73 * k, 10.6 * k, -.2, Math.PI + .2); g.fill(); g.fillStyle = '#c23a2a'; g.beginPath(); g.arc(0, -75.5 * k, 10.9 * k, Math.PI * .98, TAU * 1.01); g.fill(); g.fillRect(-10.9 * k, -76.5 * k, 21.8 * k, 3.4 * k);
    if (P.hammer != null) { g.save(); g.translate(hR[0], hR[1]); g.rotate(-1.1 + P.hammer * 1.2); g.strokeStyle = '#8a5a30'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(0, 2 * k); g.lineTo(0, -20 * k); g.stroke(); g.fillStyle = '#56646f'; rr(-8 * k, -26 * k, 16 * k, 7 * k, 1.5 * k); g.fill(); g.restore(); }
    g.restore(); return { hL: [x + hL[0], y + hL[1]], hR: [x + hR[0], y + hR[1]] }; }
  function trophy(t, beat, O) {
    const fy = H * .80, my = H * .5, fl = .8 + .12 * Math.sin(t * 9.3) + .08 * Math.sin(t * 21.1) + .05 * Math.sin(t * 33);
    g.drawImage(O.back, 0, 0, W, H);
    // tuli
    const ax = W * .38; { g.fillStyle = '#4a2a14'; g.save(); g.translate(ax, fy - 9 * u); g.rotate(.08); rr(-44 * u, -6 * u, 88 * u, 12 * u, 6 * u); g.fill(); g.rotate(-.3); g.fillStyle = '#5a3414'; rr(-40 * u, -13 * u, 80 * u, 11 * u, 5 * u); g.fill(); g.restore();
      [['#ff7a1a', 1, 0], ['#ffb02a', .78, 1.3], ['#ffe26a', .52, 2.1], ['#fff7d6', .26, 3.4]].forEach(([col, sc, ph]) => { g.fillStyle = col; for (let i = 0; i < 5; i++) { const fx = ax + (i - 2) * 15 * u * sc, hh = (62 + 20 * Math.sin(t * 8 + i * 1.9 + ph) + 10 * Math.sin(t * 15 + i * 3 + ph)) * u * sc * (1 - Math.abs(i - 2) * .16), w2 = 13 * u * sc; g.beginPath(); g.moveTo(fx - w2, fy - 12 * u); g.quadraticCurveTo(fx - w2 * 1.1, fy - 12 * u - hh * .5, fx + Math.sin(t * 6 + i + ph) * 6 * u, fy - 12 * u - hh); g.quadraticCurveTo(fx + w2 * 1.1, fy - 12 * u - hh * .5, fx + w2, fy - 12 * u); g.fill(); } });
      for (let i = 0; i < 9; i++) { const a = ((t * (.35 + i * .04) + i / 9) % 1); g.fillStyle = `rgba(255,${180 + i * 6},90,${1 - a})`; g.beginPath(); g.arc(ax + Math.sin(a * 9 + i * 2.3) * 22 * u, fy - 30 * u - a * 110 * u, 1.5 * u, 0, TAU); g.fill(); } }
    glow(ax, fy - 30 * u, 330 * u, '255,150,60', .3 * fl); glow(ax, fy - 20 * u, 150 * u, '255,200,110', .3 * fl);
    // reunuksen kynttilä ja kellon viisarit
    { const cx = W * .565, cy = my - 8 * u; g.fillStyle = '#fbf6e6'; g.fillRect(cx - 3.4 * u, cy - 22 * u, 6.8 * u, 22 * u); g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(cx + Math.sin(t * 7) * .8 * u, cy - 29 * u, 3 * u, (6 + Math.sin(t * 13) * 1) * u, 0, 0, TAU); g.fill(); glow(cx, cy - 28 * u, 26 * u, '255,220,140', .4);
      const kx = W * .16, ky = my - 26 * u; g.strokeStyle = '#1b1208'; g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + Math.sin(t * TAU / 60) * 7 * u, ky - Math.cos(t * TAU / 60) * 7 * u); g.moveTo(kx, ky); g.lineTo(kx + 3.6 * u, ky - 3 * u); g.stroke(); }
    // trofee ja ripustaja: nosto, kolme naulaniskua, oikaisu, poistuminen
    const px = W * .38, len = W * .5, ph = len * .23, sc = 2.15, stTop = H * .645, KN = [3.7, 4.15, 4.6], lift = ease(seg(t, 1.1, 3.2)), kop = KN.map(k0 => t - k0), shake = Math.max(0, ...kop.map(a => a > 0 && a < .22 ? 1 - a / .22 : 0)), settle = ease(seg(t, 5.0, 5.5));
    const gone = ease(seg(t, 6.0, 7.8)), down = ease(seg(t, 5.55, 6.0)), feetY = lerp(stTop, fy + 22 * u, down), fx = lerp(px, -W * .3, gone), up = t < 5.2 ? lerp(.42, 1, lift) : 1 - ease(seg(t, 5.2, 5.6)) * .8;
    const handY = v => stTop + (-56 + 26 * Math.cos(lerp(.35, 2.85, v))) * sc * u, pyEnd = handY(1) - ph - 2 * u, py = t < 5.2 ? handY(lerp(.42, 1, lift)) - ph - 2 * u + shake * 2.5 * u : pyEnd, rot = (1 - settle) * .075 + Math.sin(t * 40) * .012 * shake;
    const hamm = t > 3.4 && t < 4.9 ? Math.max(0, ...kop.map(a => a > -.18 && a <= 0 ? 1 + a / .18 : a > 0 && a < .12 ? 1 - a / .12 : 0)) : null;
    mount(px, py, rot, len, O, ease(seg(t, 6.6, 7.6)), ((t - 7.4) % 6) / 1.1);
    if (gone < 1) { // tikkaat ja kalastaja
      const lx = lerp(px, -W * .3, gone) + (gone > 0 ? 34 * u : 0), lb = fy + 18 * u; g.lineCap = 'round'; g.strokeStyle = '#8a5a30'; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(lx - 20 * u, stTop + 4 * u); g.lineTo(lx - 34 * u, lb); g.moveTo(lx + 20 * u, stTop + 4 * u); g.lineTo(lx + 34 * u, lb); g.stroke();
      g.strokeStyle = '#a8743a'; g.lineWidth = 5.5 * u; for (let i = 0; i < 4; i++) { const f = i / 3.6, yy = lerp(stTop + 4 * u, lb, f), hw = lerp(22, 34, f) * u; g.beginPath(); g.moveTo(lx - hw, yy); g.lineTo(lx + hw, yy); g.stroke(); }
      hanger(fx, feetY, sc, up, { st: gone > 0 ? Math.sin(t * 9) : 0, hammer: hamm });
      kop.forEach((a, i) => { if (a > 0 && a < .3) { const q = a / .3, sxp = px + 46 * u + (i - 1) * 16 * u, syp = py - ph - 14 * u; g.strokeStyle = `rgba(255,244,200,${1 - q})`; g.lineWidth = 2.4 * u; for (let j2 = 0; j2 < 7; j2++) { const an = j2 / 7 * TAU; g.beginPath(); g.moveTo(sxp + Math.cos(an) * (6 + q * 10) * u, syp + Math.sin(an) * (6 + q * 10) * u); g.lineTo(sxp + Math.cos(an) * (12 + q * 18) * u, syp + Math.sin(an) * (12 + q * 18) * u); g.stroke(); }
        g.fillStyle = `rgba(255,244,200,${1 - q})`; g.font = `${15 * u}px ${DISPLAY}`; g.textAlign = 'center'; g.fillText('KOP', sxp + 30 * u, syp - 16 * u - q * 10 * u); if (a < .05 && O.fx) O.fx.knock(i); } }); }
    // kissa matolla tulen ääressä
    { const cx = W * .30, cy = H * .905, br = 1 + Math.sin(t * 1.5) * .03, k = 1.5 * u; g.fillStyle = '#e0892e'; g.beginPath(); g.ellipse(cx, cy - 9 * k * br, 22 * k, 11 * k * br, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(cx - 17 * k, cy - 8 * k, 8.4 * k, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 24 * k, cy - 12 * k); g.lineTo(cx - 23 * k, cy - 20 * k + Math.sin(t * .7) * 1 * k); g.lineTo(cx - 18 * k, cy - 15 * k); g.moveTo(cx - 15 * k, cy - 16 * k); g.lineTo(cx - 12 * k, cy - 21 * k); g.lineTo(cx - 10 * k, cy - 14 * k); g.fill();
      g.strokeStyle = '#e0892e'; g.lineWidth = 5 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + 19 * k, cy - 5 * k); g.quadraticCurveTo(cx + 6 * k, cy + 4 * k, cx - 12 * k, cy + 1 * k); g.stroke(); g.strokeStyle = '#a85a14'; g.lineWidth = 1.6 * k; [-4, 4, 12].forEach(o => { g.beginPath(); g.moveTo(cx + o * k, cy - 19 * k * br); g.lineTo(cx + (o + 2) * k, cy - 12 * k); g.stroke(); }); g.strokeStyle = '#3a2412'; g.lineWidth = 1.2 * k; g.beginPath(); g.arc(cx - 20 * k, cy - 8 * k, 1.8 * k, .1, Math.PI - .1); g.stroke(); g.beginPath(); g.arc(cx - 14.5 * k, cy - 8 * k, 1.8 * k, .1, Math.PI - .1); g.stroke();
      const z = ((t * .35) % 1); g.fillStyle = `rgba(255,244,220,${.8 * (1 - z)})`; g.font = `700 ${(10 + z * 6) * u}px ${FONT}`; g.fillText('z', cx - 30 * k - z * 8 * k, cy - 26 * k - z * 22 * k); }
    // pappa keinutuolissa
    { const rock = Math.sin(t * 1.55) * .085, look = ease(seg(t, 6.2, 7.2)), nodT = (t - 7.4) % 9, nod = t > 7.4 && nodT < 1.2 ? Math.sin(nodT / 1.2 * Math.PI * 2) * .5 + .5 : 0, sipT = (t - 12) % 14, sip = t > 12 && sipT < 2.4 ? ease(seg(sipT, 0, .7)) * (1 - ease(seg(sipT, 1.5, 2.4))) : 0;
      if (O.fx && Math.sin(t * 1.55) > .985 && !O.creaked) { O.creaked = true; O.fx.creak(); } else if (Math.sin(t * 1.55) < .9) O.creaked = false;
      pappa(W * .755, H * .925, 2.05, rock, t, { nod: nod * look, smile: look, eyes: (t > 9 && ((t - 9) % 7) < 2.6) ? 1 : 0, sip });
      const b1 = t - 8, b2 = (t - 17) % 13; bubble(W * .76, H * .615, 'Jopas on vonkale.', b1 > 0 && b1 < 4 ? Math.min(1, b1 * 3) * (1 - seg(b1, 3.4, 4)) : 0, 15); if (t > 17) bubble(W * .78, H * .615, 'Hmh-hmh…', b2 < 2.6 ? Math.min(1, b2 * 3) * (1 - seg(b2, 2.1, 2.6)) : 0, 15); }
    g.fillStyle = rg(ax, fy - 60 * u, H * .9, [[.35, 'rgba(0,0,0,0)'], [1, 'rgba(8,4,2,.62)']]); g.fillRect(0, 0, W, H);
  }

  /* ================= Äänet: haitarihumppa ja tuvan äänet ================= */
  const NOTE = n => { const m = /^([A-G])(#?)(\d)$/.exec(n), i = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0); return 440 * Math.pow(2, (i - 9) / 12 + (+m[3] - 4)); };
  const CH = { Am: { b: ['A2', 'E3'], c: ['A3', 'C4', 'E4'] }, E7: { b: ['E2', 'B2'], c: ['G#3', 'B3', 'D4'] }, Dm: { b: ['D3', 'A2'], c: ['A3', 'D4', 'F4'] } };
  const SONG = [ // oma humppa a-mollissa: [sointu, melodia kahdeksasosina]
    ['Am', 'E5:2 C5:1 E5:1 A5:2 E5:2'], ['Am', 'C5:2 A4:1 C5:1 E5:4'], ['E7', 'D5:2 B4:1 D5:1 G#5:2 D5:2'], ['E7', 'B4:2 G#4:1 B4:1 E5:4'],
    ['E7', 'E5:1 F5:1 E5:1 D5:1 B4:2 D5:2'], ['E7', 'G#5:2 F5:1 D5:1 B4:4'], ['Am', 'A4:1 C5:1 E5:1 A5:1 C6:2 A5:2'], ['Am', 'E5:2 C5:2 A4:4'],
    ['Dm', 'F5:2 D5:1 F5:1 A5:2 F5:2'], ['Dm', 'D5:1 E5:1 F5:1 G5:1 A5:4'], ['Am', 'E5:2 C5:1 E5:1 A5:2 E5:2'], ['Am', 'C5:1 D5:1 E5:1 C5:1 A4:4'],
    ['E7', 'B4:1 D5:1 G#5:1 B5:1 G#5:2 E5:2'], ['E7', 'D5:2 B4:2 G#4:2 B4:2'], ['Am', 'A4:1 C5:1 E5:1 A5:1 E5:1 C5:1 A4:1 E4:1'], ['Am', 'A4:5 -:1 A5:2']];
  function audio(ctx, dest) {
    const master = ctx.createGain(); master.gain.value = .9; master.connect(dest || ctx.destination); let timer = null, t0 = 0, bd = .5, alive = true, nextBar = 0, mode = '';
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const env = (gn, t, dur, vol, at, rel) => { gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + (at || .015)); gn.gain.setValueAtTime(vol, t + Math.max(at || .015, dur - (rel || .05))); gn.gain.linearRampToValueAtTime(0, t + dur + .02); };
    const reed = (t, f, dur, vol, cut) => { const gn = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut || 2600; env(gn, t, dur, vol, .02, .06); lp.connect(gn); gn.connect(master);
      [['sawtooth', 1, -7, 1], ['sawtooth', 1, 7, 1], ['square', 2, 0, .22]].forEach(([type, mul, det, a]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = f * mul; o.detune.value = det; og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .06); }); };
    const noise = (t, dur, vol, type, freq, q) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gn = ctx.createGain(); s.buffer = nb; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q || 1; gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(gn); gn.connect(master); s.start(t, Math.random() * .8); s.stop(t + dur + .02); };
    const sine = (t, f0, f1, dur, vol, type) => { const o = ctx.createOscillator(), gn = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + .02); };
    const bar = (i, t, soft) => { const [ch, mel] = SONG[i % SONG.length], C = CH[ch], q = bd; // tahti = 4 iskua: basso 1 ja 3, sointu 2 ja 4
      if (!soft) { [0, 2].forEach((b, j) => reed(t + b * q, NOTE(C.b[j]), q * .8, .2, 520)); [1, 3].forEach(b => { C.c.forEach(n => reed(t + b * q, NOTE(n), q * .42, .05, 2000)); noise(t + b * q, .05, .05, 'bandpass', 1800, 1.4); }); }
      let e = 0; mel.split(' ').forEach(tok => { const [n, d] = tok.split(':'), dur = +d * q / 2; if (n !== '-') { if (soft) { sine(t + e, NOTE(n) / 2, NOTE(n) / 2, dur * 1.5, .05, 'triangle'); sine(t + e, NOTE(n), NOTE(n), dur * 1.2, .016); } else reed(t + e, NOTE(n), dur * .9, .085); } e += dur; }); };
    const tick = () => { if (!alive) return; const now = ctx.currentTime; while (t0 + nextBar * 4 * bd < now + .4) { const tb = t0 + nextBar * 4 * bd;
        if (mode === 'feast') bar(nextBar, tb); else if (mode === 'trophy') { if (nextBar % 24 < 8) bar(nextBar % 24, tb, true); for (let b = 0; b < 4; b++) sine(tb + b * bd, b % 2 ? 1900 : 2300, 900, .03, .012, 'square'); } nextBar++; }
      if (mode === 'trophy') { if (Math.random() < .5) noise(now + Math.random() * .1, .02 + Math.random() * .04, .03 + Math.random() * .06, 'highpass', 1800 + Math.random() * 2500, .7); } };
    let rumble = null;
    return {
      start(m) { mode = m; bd = m === 'feast' ? 60 / 126 : 60 / 76; t0 = ctx.currentTime + .12; nextBar = 0; if (m === 'trophy') { t0 = ctx.currentTime + 7.2; rumble = ctx.createBufferSource(); const f = ctx.createBiquadFilter(), gn = ctx.createGain(); rumble.buffer = nb; rumble.loop = true; f.type = 'lowpass'; f.frequency.value = 260; gn.gain.value = .05; rumble.connect(f); f.connect(gn); gn.connect(master); rumble.start(); } timer = setInterval(tick, 110); tick(); },
      beat() { return Math.max(0, (ctx.currentTime - t0) / bd); },
      boom() { const t = ctx.currentTime; noise(t, .5, .09, 'lowpass', 900, .6); sine(t, 120, 50, .3, .12); noise(t + .08, .9, .03, 'highpass', 3000, .5); },
      hik() { const t = ctx.currentTime; sine(t, 420, 980, .07, .09, 'triangle'); },
      knock() { const t = ctx.currentTime; sine(t, 190, 80, .09, .3); noise(t, .03, .16, 'highpass', 2000, .8); },
      creak() { const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), gn = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(96, t); o.frequency.linearRampToValueAtTime(74, t + .32); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.035, t + .06); gn.gain.linearRampToValueAtTime(0, t + .34); o.connect(f); f.connect(gn); gn.connect(master); o.start(t); o.stop(t + .36); },
      stop() { alive = false; clearInterval(timer); try { if (rumble) rumble.stop(); } catch (e) {} const t = ctx.currentTime; master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + .25); setTimeout(() => { try { master.disconnect(); } catch (e) {} }, 400); }
    };
  }

  /* ================= Toisto ================= */
  function play(kind, canvas, opts) {
    opts = opts || {}; const ctx2 = canvas.getContext('2d'); let raf = 0, alive = true, start = 0, back = null, bw = 0, bh = 0;
    const O = { weight: opts.weight || (kind === 'feast' ? 16.2 : 11.4), back: null, fx: null }, snd = opts.audio ? audio(opts.audio, opts.dest) : null, lastFx = {};
    if (snd) { O.fx = { boom: i => { const n = performance.now(); if (n - (lastFx['b' + i] || 0) > 900) { lastFx['b' + i] = n; snd.boom(); } }, hik: () => { const n = performance.now(); if (n - (lastFx.h || 0) > 900) { lastFx.h = n; snd.hik(); } }, knock: i => { if (!lastFx['k' + i]) { lastFx['k' + i] = 1; snd.knock(); } }, creak: () => snd.creak() }; snd.start(kind); }
    const frame = now => { if (!alive) return; if (!start) start = now; const t = (now - start) / 1000 + (opts.at || 0), dpr = Math.min(2.5, window.devicePixelRatio || 1), cw = canvas.clientWidth || 390, ch = canvas.clientHeight || 844;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
      g = ctx2; W = cw; H = ch; u = Math.min(W / 390, H / 760); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!back || bw !== cw || bh !== ch) { back = document.createElement('canvas'); back.width = Math.round(cw * dpr); back.height = Math.round(ch * dpr); const bg = back.getContext('2d'); bg.setTransform(dpr, 0, 0, dpr, 0, 0); (kind === 'feast' ? feastBack : trophyBack)(back); bw = cw; bh = ch; O.back = back; g = ctx2; }
      const beat = snd && kind === 'feast' ? snd.beat() : t * 126 / 60;
      (kind === 'feast' ? feast : trophy)(t, beat, O);
      const fade = 1 - seg(t - (opts.at || 0), 0, .9); if (fade > 0) { g.fillStyle = `rgba(6,8,16,${fade})`; g.fillRect(0, 0, W, H); }
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    return { stop() { alive = false; cancelAnimationFrame(raf); if (snd) snd.stop(); } };
  }
  return { play };
})();

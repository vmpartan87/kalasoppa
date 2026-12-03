/* ===== Kalasoppa, vaihe 2: kauppa, rannat, tilaukset ja vuorokaudenaika ===== */
const $ = id => document.getElementById(id);
const TEST = /*__TEST__*/false; // testiversiossa on valikossa testityökalut
const fmt = x => (Math.round(x * 100) / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const fmtG = kg => kg < 1 ? Math.round(kg * 1000) + ' g' : kg.toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' kg';
const fmtM = m => m.toLocaleString('fi-FI', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m';
const n1 = x => x.toLocaleString('fi-FI', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const r2 = x => Math.round(x * 100) / 100, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* Kolikot ruudun päällä */
const Fx = (() => {
  const c = $('fx'), g = c.getContext('2d'); let P = [], run = false, last = 0, w = 0, h = 0, d = 1;
  function size() { const r = $('app').getBoundingClientRect(); d = Math.min(window.devicePixelRatio || 1, 2); w = r.width; h = r.height; c.width = w * d; c.height = h * d; }
  function coins(n) { for (let i = 0; i < n; i++) P.push({ x: Math.random() * w, y: -20 - Math.random() * 80, vx: (Math.random() - .5) * 120, vy: 180 + Math.random() * 320, r: 7 + Math.random() * 6, rot: Math.random() * 6, vr: 5 + Math.random() * 9, life: 4 });
    if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    P = P.filter(p => { p.life -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0 && p.y < h + 30; });
    for (const p of P) { p.rot += p.vr * dt; const sx = Math.abs(Math.cos(p.rot)) * .9 + .1; g.fillStyle = '#8a5608'; g.beginPath(); g.ellipse(p.x, p.y + 1.5, p.r * sx, p.r, 0, 0, 7); g.fill(); g.fillStyle = sx > .5 ? '#ffd95a' : '#f2b02e'; g.beginPath(); g.ellipse(p.x, p.y, p.r * sx, p.r, 0, 0, 7); g.fill(); }
    if (P.length) requestAnimationFrame(loop); else { run = false; g.clearRect(0, 0, w, h); } }
  return { size, coins };
})();

// iPhonen kotinäytöltä avattuna iOS sumentaa kellon alla olevan kaistan ja jättää sivun liian lyhyeksi: siirretään napit kaistan alle ja venytetään peli koko ruudulle
const IOSAPP = window.navigator.standalone === true;
const FULLH = () => { try { return localStorage.getItem('kalasoppa.koko') === '1'; } catch (e) { return false; } };
if (IOSAPP) document.documentElement.classList.add('iosapp');
const Soppa = (() => {
  const lineName = i => LINES[i].name || `Siima ${LINES[i].mm} mm`;
  const QUIZ_FEE = 100, NET_FEE = 5, DIG_N = 5, DIRECT = .3, PULL = .45, REEL = 1.0, LURE_REACH = 16; // DIRECT: tätä kevyempi nousee suoraan; PULL: kohon veto m/s
  const KEY = TEST ? 'kalasoppa.testi.v1' : 'kalasoppa.v1';
  const S = { money: 10, inv: { dug: 10, moto: 0, toukka: 0, taikina: 0, lippa: 0, lusikka: 0, jigi: 0, vaappu1: 0, vaappu: 0, vaappu5: 0, pintaperho: 0, nymfi: 0, streamer: 0, lohiperho: 0 }, bait: 'dug', bucket: [], own: {}, spot: 'laituri', depth: 1.0, J: {}, rod: 0, line: 0, tasks: {}, once: {}, guide: {}, clock: 0, trap: null, net: null, done2: false, hc: {}, quiz: { won: false, best: 0, plays: 0 }, intro: false, seen2: false, seen3: false, seen4: false, done: false, bottomSeen: {}, tips: {}, log: [], muted: false,
    stats: { casts: 0, fish: 0, lost: 0, earned: 0, secs: 0, tasks: 0 } };
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(TEST ? 'kalasoppa.v1' : 'kalasoppa.testi.v1')); if (s && typeof s.money === 'number') {
      if (s.inv) { Object.assign(S, s, { inv: Object.assign(S.inv, s.inv), stats: Object.assign(S.stats, s.stats || {}), own: s.own || {}, J: s.J || {}, tips: s.tips || {}, tasks: s.tasks || {}, once: s.once || {}, guide: s.guide || {}, bottomSeen: (s.bottomSeen && typeof s.bottomSeen === 'object') ? s.bottomSeen : {} });
        if (s.rod == null) { S.rod = S.own.tele ? 2 : 0; S.line = S.own.l35 ? 5 : S.own.l25 ? 3 : 0; S.stats.tasks = S.stats.orders || 0; } } // vanhat välineet uusiksi tasoiksi
      else { // vaiheen 1 tallennus: siirretään raha, madot, saalis ja ennätykset
        S.money = s.money; S.inv.dug = s.dug || 0; S.inv.moto = s.moto || 0; S.bucket = s.bucket || []; S.depth = s.depth || 1; S.intro = !!s.intro; S.own.lupa = !!s.lupa; Object.assign(S.stats, s.stats || {});
        for (const k in (s.records || {})) S.J[k] = { n: 1, w: s.records[k], spot: 'laituri', bait: 'dug', depth: 1 }; } } } catch (e) {}
    delete S.orders; delete S.stats.orders; delete S.own.tele; delete S.own.l25; delete S.own.l35; S.rod = clamp(S.rod | 0, 0, RODS.length - 1); S.line = clamp(S.line | 0, 0, LINES.length - 1);
    if (S.done) giveFlyKit(); if (S.net && S.net.hauling) S.net = null; if (S.trap && !SPOTS[S.trap.spot]) S.trap = null; if (S.net && !SPOTS[S.net.spot]) S.net = null;
    if (S.muted) Sfx.setMuted(true); if (!SPOTS[S.spot] || !open(S.spot)) S.spot = 'laituri'; S.depth = clamp(S.depth, .3, maxD()); fillTasks(S.spot);
  }
  function save() { S.muted = Sfx.muted; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---- johdetut arvot ---- */
  const rod = () => RODS[S.rod], line = () => SPOTS[S.spot].fly ? Math.min(SPOTS[S.spot].tippet || 3, LINES[S.line].kg) : LINES[S.line].kg, cap = () => S.own.vene ? 30 : S.own.sumppu ? 15 : 5, spot = () => SPOTS[S.spot], maxD = () => S.own.liuku ? 8 : rod().maxDepth;
  const isFly = () => !!spot().fly, giveFlyKit = () => { if (!S.own.perho) { S.own.perho = true; S.inv.pintaperho += 5; S.inv.nymfi += 3; } };
  const isLure = () => !!BAITS[S.bait].lure, holdName = () => S.own.vene ? 'Vene' : S.own.sumppu ? 'Sumppu' : 'Ämpäri';
  const open = id => !SPOTS[id].need || !!S.own[SPOTS[id].need], tod = () => Math.floor(S.clock / TOD_SECS) % 4;
  const takyList = () => S.bucket.filter(f => f.t), sellable = () => S.bucket.filter(f => !f.k && !f.t), sellVal = () => r2(sellable().reduce((a, f) => a + f.v, 0));
  const count = b => b === 'taky' ? takyList().length : (S.inv[b] || 0), baits = () => BAIT_ORDER.filter(b => count(b) > 0 && (!BAITS[b].lure || S.own.virveli) && !!BAITS[b].fly === !!spot().fly), anyBait = () => baits().length > 0;
  const bucketKg = () => S.bucket.reduce((a, f) => a + f.w, 0), bucketVal = () => r2(S.bucket.reduce((a, f) => a + f.v, 0)), full = () => bucketKg() >= cap() - 1e-9;
  const mins = () => Math.max(1, Math.round(S.stats.secs / 60));

  /* ---- näkymän mitat ---- */
  const cv = $('scene'), g = cv.getContext('2d'), TAU = Math.PI * 2;
  let W = 0, H = 0, d = 1, SC = null, scTod = -1, hz = 0, yNear = 0, yFar = 0, OX = 0, OY = 0, bucketSpr = null, last = 0; const spr = {};
  const pToY = p => yNear - (yNear - yFar) * Math.pow(clamp(p, 0, 1.1), .85);
  const mY = m => pToY(m / RANGE), mX = (a, m) => OX + (OY - mY(m)) * a * (W * .44) / (OY - yFar), scl = m => 1 - .5 * clamp(m / RANGE, 0, 1);

  /* ---- tila ---- */
  let ph = 'prep', t = 0, aimT = 0, dir = 0, pw = .5, F = null, fish = null, fs = null, holding = false, rings = [], parts = [], msgT = null, pause = null, modalOpen = false, digT = 0, gaugeDirty = true, forceBig = false;
  let shadows = [];

  /* ---- maiseman rakentaminen paikan ja vuorokaudenajan mukaan ---- */
  function lily(sg, a, m, rnd) { const x = mX(a, m), y = mY(m), s = scl(m), rx = 22 * s, an = rnd() * TAU, { lg } = Art;
    sg.fillStyle = 'rgba(6,40,50,.25)'; sg.beginPath(); sg.ellipse(x + 2, y + 3, rx, rx * .36, 0, 0, TAU); sg.fill();
    sg.fillStyle = lg(sg, x - rx, y, x + rx, y, [[0, '#2f8f4a'], [1, '#1c6a3a']]); sg.beginPath(); sg.ellipse(x, y, rx, rx * .36, 0, an + .35, an + TAU - .05); sg.lineTo(x, y); sg.fill();
    const u = rnd(); if (u < .3) { sg.fillStyle = '#ffd93a'; sg.beginPath(); sg.arc(x + rx * .2, y - 3 * s, 4.4 * s, 0, TAU); sg.fill(); }
    else if (u < .5) { sg.fillStyle = '#fffaf0'; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; sg.beginPath(); sg.ellipse(x - rx * .1 + Math.cos(q) * 4.4 * s, y - 3.4 * s + Math.sin(q) * 2 * s, 3.6 * s, 1.8 * s, q, 0, TAU); sg.fill(); } sg.fillStyle = '#ffd93a'; sg.beginPath(); sg.arc(x - rx * .1, y - 3.6 * s, 2.2 * s, 0, TAU); sg.fill(); } }
  function rock(sg, a, m, k, foam) { const x = mX(a, m), y = mY(m), s = scl(m) * k * clamp(W / 390, .9, 1.4), { lg } = Art;
    sg.fillStyle = 'rgba(40,60,70,.3)'; sg.beginPath(); sg.ellipse(x, y + 5 * s, 34 * s, 9 * s, 0, 0, TAU); sg.fill();
    sg.fillStyle = lg(sg, x - 30 * s, y - 30 * s, x + 24 * s, y, [[0, '#c9cdd0'], [.5, '#8e979c'], [1, '#56616a']]); sg.beginPath(); sg.moveTo(x - 30 * s, y); sg.bezierCurveTo(x - 34 * s, y - 20 * s, x - 14 * s, y - 34 * s, x + 4 * s, y - 28 * s); sg.bezierCurveTo(x + 22 * s, y - 24 * s, x + 32 * s, y - 10 * s, x + 28 * s, y); sg.closePath(); sg.fill();
    sg.strokeStyle = 'rgba(30,40,46,.6)'; sg.lineWidth = 1.2; sg.stroke(); sg.fillStyle = 'rgba(255,255,255,.3)'; sg.beginPath(); sg.ellipse(x - 8 * s, y - 20 * s, 10 * s, 4 * s, -.4, 0, TAU); sg.fill();
    sg.strokeStyle = `rgba(255,255,255,${foam ? .9 : .5})`; sg.lineWidth = foam ? 2 : 1; sg.beginPath(); sg.ellipse(x + (foam ? 8 * s : 0), y + 1, (foam ? 40 : 34) * s, 5 * s, 0, 0, TAU); sg.stroke(); }
  function buildScene() {
    scTod = tod(); Sfx.setScene((spot().lappi ? 'l_' : spot().boat ? 'v_' : '') + TOD[scTod].id); SC = Art.buildScene(W, H, hz, d, spot().lappi && TOD[scTod].id === 'yo' ? 'ilta' : TOD[scTod].id, spot().scene); const sg = SC.canvas.getContext('2d'); sg.setTransform(d, 0, 0, d, 0, 0); const rnd = mulberry32(41), { lg } = Art, id = S.spot, dy = H * .875, tid = spot().lappi && TOD[scTod].id === 'yo' ? 'ilta' : TOD[scTod].id, night = tid === 'yo'; // Lapissa on yötön yö
    // kaukomaiseman yksityiskohdat: värit tummuvat illan ja yön mukaan
    const dk = { aamu: .14, paiva: 0, ilta: .45, yo: .8 }[tid], lit = tid === 'ilta' || night, C = hex => { const n = parseInt(hex.slice(1), 16), mx = (v, t) => Math.round(v + (t - v) * dk); return `rgb(${mx(n >> 16, 12)},${mx(n >> 8 & 255, 20)},${mx(n & 255, 36)})`; }, ks = clamp(W / 390, .9, 1.5);
    const pine = (x, y, hh) => { sg.fillStyle = C('#4a3220'); sg.fillRect(x - hh * .035, y - hh * .5, hh * .07, hh * .5); sg.fillStyle = C('#1f4a2c'); for (let i = 0; i < 3; i++) { const yy = y - hh * (.28 + i * .22), ww = hh * (.3 - i * .07); sg.beginPath(); sg.moveTo(x - ww, yy); sg.lineTo(x, yy - hh * .38); sg.lineTo(x + ww, yy); sg.fill(); } };
    const islet = (x, wd, hh, trees, col) => { sg.fillStyle = 'rgba(10,30,40,.25)'; sg.beginPath(); sg.ellipse(x, hz + 3, wd * .52, 3.5, 0, 0, TAU); sg.fill(); sg.fillStyle = lg(sg, 0, hz - hh, 0, hz, [[0, C(col || '#8a949a')], [1, C('#4a545a')]]); sg.beginPath(); sg.moveTo(x - wd / 2, hz + 1); sg.quadraticCurveTo(x - wd * .22, hz - hh * 1.35, x + wd * .08, hz - hh); sg.quadraticCurveTo(x + wd * .38, hz - hh * .85, x + wd / 2, hz + 1); sg.fill(); for (let i = 0; i < trees; i++) pine(x - wd * .22 + (trees > 1 ? i * wd * .42 / (trees - 1) : wd * .2), hz - hh * .8, hh * (1.5 + (i % 2) * .6)); };
    const glow = (x, y, r) => { if (!lit) return; sg.fillStyle = Art.rg(sg, x, y, 0, x, y, r, [[0, 'rgba(255,214,110,.75)'], [1, 'rgba(255,214,110,0)']]); sg.beginPath(); sg.arc(x, y, r, 0, TAU); sg.fill(); };
    if (id === 'laituri') { const x = W * .13, y = hz + 1, w2 = 30 * ks, h2 = 15 * ks; // rantasauna, savu ja valo ikkunassa
      sg.fillStyle = 'rgba(160,40,30,.22)'; sg.fillRect(x - w2 / 2, y + 1, w2, h2 * .9); sg.fillStyle = C('#a8322a'); sg.fillRect(x - w2 / 2, y - h2, w2, h2); sg.fillStyle = C('#2a2420'); sg.beginPath(); sg.moveTo(x - w2 * .62, y - h2); sg.lineTo(x, y - h2 * 1.75); sg.lineTo(x + w2 * .62, y - h2); sg.fill();
      sg.fillStyle = C('#f4efe2'); sg.fillRect(x - w2 / 2, y - h2, 2, h2); sg.fillRect(x + w2 / 2 - 2, y - h2, 2, h2); sg.fillStyle = lit ? '#ffd76a' : C('#2a3a44'); sg.fillRect(x - w2 * .18, y - h2 * .72, w2 * .26, h2 * .42); glow(x - w2 * .05, y - h2 * .5, 16 * ks);
      sg.fillStyle = C('#3a3430'); sg.fillRect(x + w2 * .2, y - h2 * 2, 3 * ks, h2 * .5); for (let i = 0; i < 5; i++) { sg.fillStyle = `rgba(255,255,255,${.16 - i * .025})`; sg.beginPath(); sg.ellipse(x + w2 * .26 + i * 5 * ks, y - h2 * 2.1 - i * 6 * ks, (4 + i * 2.4) * ks, (3 + i * 1.4) * ks, 0, 0, TAU); sg.fill(); }
      sg.strokeStyle = C('#6a4a2a'); sg.lineWidth = 2; sg.beginPath(); sg.moveTo(x + w2 * .5, y + 1); sg.lineTo(x + w2 * 1.2, y + 2); sg.stroke(); }
    else if (id === 'kivikko') { islet(W * .84, W * .38, 24 * ks, 3, '#9aa2a6'); islet(W * .58, W * .12, 7 * ks, 0); }
    else if (id === 'kaisla') { [-1, 1].forEach(sd => { const ex = sd < 0 ? -4 : W + 4; sg.fillStyle = lg(sg, 0, hz, 0, yNear, [[0, 'rgba(70,104,60,.05)'], [.25, 'rgba(62,98,54,.38)'], [1, 'rgba(40,84,44,.6)']]); sg.beginPath(); sg.moveTo(ex, hz + 2); sg.lineTo(mX(sd * .5, 16) , hz + 2); // kaislikon vihreä hehku reunoilla, haipuu kaukana
        for (let m = 15.5; m >= 2.4; m -= .8) sg.lineTo(mX(sd * (.55 + Math.sin(m * 2.3) * .035), m), mY(m)); sg.lineTo(ex, mY(.2)); sg.fill();
        sg.strokeStyle = C('#2a5a2c'); sg.lineWidth = 1; for (let k2 = 0; k2 < 60; k2++) { const x = sd < 0 ? rnd() * mX(-.5, 16) : mX(.5, 16) + rnd() * (W - mX(.5, 16)), y = hz + 3 + rnd() * (yFar - hz); sg.beginPath(); sg.moveTo(x, y); sg.lineTo(x + (rnd() - .5) * 2, y - 5 - rnd() * 7); sg.stroke(); } }); }
    else if (id === 'joki') { // vastaranta lähellä, punainen mylly ja koski
      sg.fillStyle = C('#4f7f3a'); sg.beginPath(); sg.moveTo(0, hz + 2); for (let x = 0; x <= W; x += 14) sg.lineTo(x, hz - 4 - Math.sin(x * .05) * 2.5); sg.lineTo(W, hz + 2); sg.fill();
      const x = W * .76, y = hz - 2, w2 = 34 * ks, h2 = 24 * ks; sg.fillStyle = 'rgba(160,50,30,.2)'; sg.fillRect(x - w2 / 2, y + 3, w2, h2 * .8); sg.fillStyle = C('#b8452e'); sg.fillRect(x - w2 / 2, y - h2, w2, h2); sg.fillStyle = C('#2a2420'); sg.beginPath(); sg.moveTo(x - w2 * .6, y - h2); sg.lineTo(x, y - h2 * 1.55); sg.lineTo(x + w2 * .6, y - h2); sg.fill();
      sg.fillStyle = C('#f4efe2'); sg.fillRect(x - w2 / 2, y - h2, 2, h2); sg.fillRect(x + w2 / 2 - 2, y - h2, 2, h2); sg.fillStyle = lit ? '#ffd76a' : C('#2a3a44'); sg.fillRect(x - w2 * .28, y - h2 * .7, w2 * .2, h2 * .3); sg.fillRect(x + w2 * .08, y - h2 * .7, w2 * .2, h2 * .3); glow(x, y - h2 * .55, 20 * ks);
      const wx = x - w2 * .62, wy = y - h2 * .3, wr = h2 * .46; sg.strokeStyle = C('#5a3a22'); sg.lineWidth = 2.4; sg.beginPath(); sg.arc(wx, wy, wr, 0, TAU); sg.stroke(); sg.lineWidth = 1.4; for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI; sg.beginPath(); sg.moveTo(wx - Math.cos(q) * wr, wy - Math.sin(q) * wr); sg.lineTo(wx + Math.cos(q) * wr, wy + Math.sin(q) * wr); sg.stroke(); }
      sg.strokeStyle = 'rgba(255,255,255,.55)'; sg.lineWidth = 1.6; sg.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = -1 + rnd() * .75, m = 11.5 + rnd() * 4, xx = mX(a, m), yy = mY(m), l = (6 + rnd() * 12) * scl(m); sg.beginPath(); sg.moveTo(xx, yy); sg.quadraticCurveTo(xx + l * .5, yy - 2, xx + l, yy); sg.stroke(); } }
    else if (id === 'selka') { islet(W * .2, W * .24, 9 * ks, 4, '#6a7a70'); islet(W * .74, W * .15, 7 * ks, 2, '#6a7a70'); // saaret ja reimari penkan reunalla
      const x = mX(-.16, 9.5), y = mY(9.5), k = scl(9.5) * ks; sg.strokeStyle = 'rgba(200,50,40,.3)'; sg.lineWidth = 3 * k; sg.beginPath(); sg.moveTo(x, y); sg.lineTo(x + 2, y + 22 * k); sg.stroke(); sg.fillStyle = C('#d8362a'); sg.fillRect(x - 2.2 * k, y - 30 * k, 4.4 * k, 30 * k); sg.beginPath(); sg.moveTo(x - 5 * k, y - 30 * k); sg.lineTo(x, y - 40 * k); sg.lineTo(x + 5 * k, y - 30 * k); sg.fill(); sg.fillStyle = C('#f4efe2'); sg.fillRect(x - 2.2 * k, y - 16 * k, 4.4 * k, 5 * k); sg.strokeStyle = 'rgba(255,255,255,.6)'; sg.lineWidth = 1; sg.beginPath(); sg.ellipse(x, y, 8 * k, 2 * k, 0, 0, TAU); sg.stroke(); }
    else if (id === 'syvanne') { const cw = W * .34, ch = 30 * ks; sg.fillStyle = lg(sg, 0, hz - ch, 0, hz + 2, [[0, C('#a3a8a8')], [.6, C('#6f7678')], [1, C('#454c50')]]); sg.beginPath(); sg.moveTo(0, hz + 2); sg.lineTo(0, hz - ch); sg.lineTo(cw * .5, hz - ch * 1.05); sg.lineTo(cw * .8, hz - ch * .8); sg.lineTo(cw, hz - ch * .2); sg.lineTo(cw * 1.06, hz + 2); sg.fill(); // kalliojyrkänne
      sg.strokeStyle = C('#3a4044'); sg.lineWidth = 1; for (let i = 0; i < 9; i++) { const xx = cw * (.06 + i * .1), y0 = hz - ch * (.95 - (i > 6 ? (i - 6) * .25 : 0)); sg.beginPath(); sg.moveTo(xx, y0 + 3); sg.lineTo(xx + (rnd() - .5) * 6, hz); sg.stroke(); }
      sg.fillStyle = 'rgba(60,66,70,.3)'; sg.fillRect(0, hz + 2, cw * 1.04, ch * .9); }
    else if (id === 'luodot') { islet(W * .2, W * .36, 8 * ks, 0, '#9a9590'); islet(W * .52, W * .1, 4 * ks, 0, '#9a9590'); islet(W * .83, W * .24, 6 * ks, 1, '#9a9590'); // karut luodot ja loisto
      const x = W * .16, y = hz - 7 * ks, k = ks; sg.fillStyle = 'rgba(255,255,255,.2)'; sg.fillRect(x - 2.5 * k, hz + 3, 5 * k, 20 * k); sg.fillStyle = C('#f4efe2'); sg.beginPath(); sg.moveTo(x - 4 * k, y); sg.lineTo(x - 2.6 * k, y - 22 * k); sg.lineTo(x + 2.6 * k, y - 22 * k); sg.lineTo(x + 4 * k, y); sg.fill(); sg.fillStyle = C('#d8362a'); sg.fillRect(x - 3.4 * k, y - 13 * k, 6.8 * k, 4 * k); sg.fillRect(x - 3.2 * k, y - 27 * k, 6.4 * k, 5 * k); sg.fillStyle = lit ? '#ffe9a0' : C('#cfe6f0'); sg.fillRect(x - 2 * k, y - 26 * k, 4 * k, 3 * k); glow(x, y - 24.5 * k, 26 * k);
      sg.strokeStyle = 'rgba(255,255,255,.35)'; sg.lineWidth = 1.2; for (let i = 0; i < 18; i++) { const xx = rnd() * W, yy = hz + 6 + rnd() * rnd() * (yNear - hz) * .5, l = 10 + rnd() * 26; sg.beginPath(); sg.moveTo(xx, yy); sg.quadraticCurveTo(xx + l * .5, yy - 2.5, xx + l, yy); sg.stroke(); } }
    else if (spot().lappi) { // Lappi: tunturit lumilaikkuineen, tunturikoivikko ja paikan omat kivet ja kuohut
      const fells = L => L.forEach((f, i) => { const cx = W * f[0], wd = W * f[1], hh = f[2] * ks; sg.fillStyle = lg(sg, 0, hz - hh, 0, hz, [[0, C(i % 2 ? '#7887a2' : '#8c9cb2')], [.7, C('#6f8a7a')], [1, C('#587a5a')]]); sg.beginPath(); sg.moveTo(cx - wd, hz + 2); sg.bezierCurveTo(cx - wd * .45, hz - hh * 1.2, cx + wd * .3, hz - hh * 1.25, cx + wd, hz + 2); sg.fill();
        sg.fillStyle = C('#f4f8fb'); [[-.2, .74, .15], [.04, .84, .2], [.24, .64, .12], [-.02, .62, .08]].forEach(q => { sg.beginPath(); sg.ellipse(cx + wd * q[0], hz - hh * q[1], wd * q[2], hh * .06, -.18, 0, TAU); sg.fill(); }); });
      const birches = hgt => { sg.fillStyle = C('#4a7a3e'); sg.beginPath(); sg.moveTo(0, hz + 2); for (let x = 0; x <= W; x += 8) sg.lineTo(x, hz - hgt * .5 - rnd() * hgt); sg.lineTo(W, hz + 2); sg.fill(); sg.fillStyle = C('#f2efe6'); for (let x = 6; x < W; x += 15 + rnd() * 14) sg.fillRect(x, hz - hgt * .7, 1.6, hgt * .8); };
      const riffles = (n, a0, a1, m0, m1, al) => { sg.strokeStyle = `rgba(255,255,255,${al})`; sg.lineWidth = 1.5; sg.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = a0 + rnd() * (a1 - a0), m = m0 + rnd() * (m1 - m0), xx = mX(a, m), yy = mY(m), l = (6 + rnd() * 14) * scl(m); sg.beginPath(); sg.moveTo(xx, yy); sg.quadraticCurveTo(xx + l * .5, yy - 2, xx + l, yy); sg.stroke(); } };
      const pool = (a0, a1, m0, m1, al) => { const x0 = mX(a0, (m0 + m1) / 2), x1 = mX(a1, (m0 + m1) / 2), y0 = mY(m1), y1 = mY(m0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) * .6; sg.save(); sg.translate(cx, cy); sg.scale(1, (y1 - y0) * .6 / rx); sg.fillStyle = Art.rg(sg, 0, 0, 0, 0, 0, rx, [[0, `rgba(4,20,44,${al})`], [.6, `rgba(4,20,44,${al * .5})`], [1, 'rgba(4,20,44,0)']]); sg.beginPath(); sg.arc(0, 0, rx, 0, TAU); sg.fill(); sg.restore(); };
      const kota = (fx, k) => { const x = W * fx, y = hz + 1, w2 = 13 * ks * k, h2 = 20 * ks * k; sg.fillStyle = C('#8a6a4a'); sg.beginPath(); sg.moveTo(x - w2, y); sg.lineTo(x, y - h2); sg.lineTo(x + w2, y); sg.fill(); sg.strokeStyle = C('#3a2a1a'); sg.lineWidth = 1.4; sg.beginPath(); sg.moveTo(x - 3 * k, y - h2 - 5 * k); sg.lineTo(x + 2 * k, y - h2 + 4 * k); sg.moveTo(x + 3 * k, y - h2 - 5 * k); sg.lineTo(x - 2 * k, y - h2 + 4 * k); sg.stroke(); sg.fillStyle = lit ? '#ffd76a' : C('#2a2018'); sg.beginPath(); sg.moveTo(x - w2 * .25, y); sg.lineTo(x, y - h2 * .45); sg.lineTo(x + w2 * .25, y); sg.fill(); glow(x, y - h2 * .2, 14 * ks * k);
        for (let i = 0; i < 4; i++) { sg.fillStyle = `rgba(255,255,255,${.15 - i * .03})`; sg.beginPath(); sg.ellipse(x + i * 4 * ks, y - h2 - 8 * ks - i * 6 * ks, (3 + i * 2.2) * ks, (2.4 + i * 1.3) * ks, 0, 0, TAU); sg.fill(); } };
      if (id === 'puro') { fells([[.18, .5, 50], [.62, .58, 72], [1, .42, 44]]); birches(10);
        [[-.5, 4, .8], [.3, 4.8, 1], [-.15, 6.2, .9], [.42, 7.6, 1.5], [-.62, 8.2, 1], [.72, 9, 1], [-.05, 9.1, 1.1], [.1, 12.5, 1.2], [-.7, 13, 1]].forEach(r => rock(sg, r[0], r[1], r[2], true)); riffles(40, -1, 1, 2, 15, .5); }
      else if (id === 'suvanto') { fells([[.3, .7, 62], [.88, .5, 42]]); birches(12); kota(.8, 1); pool(-.5, .5, 7.5, 12, .34); riffles(26, -1, -.3, 3.5, 9, .5); riffles(10, -1, 1, 11, 15, .3);
        [[-.62, 4.6, .9], [-.42, 6.6, 1.1], [-.78, 7.8, .8], [-.5, 8.6, .7]].forEach(r => rock(sg, r[0], r[1], r[2], true));
        const R = []; for (let i = 0; i < 90; i++) R.push([.47 + rnd() * .5, 3 + rnd() * 5, rnd(), rnd()]); R.sort((p2, q2) => q2[1] - p2[1]); R.forEach(r => { const x = mX(r[0], r[1]), y = mY(r[1]), k = scl(r[1]), hh = (16 + r[2] * 22) * k, lean = (r[3] - .5) * 10 * k; sg.strokeStyle = r[2] < .5 ? '#3f7a3a' : '#5f9a4a'; sg.lineWidth = 1.8 * k; sg.lineCap = 'round'; sg.beginPath(); sg.moveTo(x, y); sg.quadraticCurveTo(x + lean * .3, y - hh * .6, x + lean, y - hh); sg.stroke(); }); }
      else if (id === 'koski') { fells([[.1, .5, 46], [.6, .6, 68], [1.02, .4, 40]]); birches(9); riffles(110, -1, 1, 1.5, 15.5, .6);
        [[-.55, 3.6, .9], [.1, 4.4, 1], [.4, 6.2, 1.8], [-.3, 6.8, 1.1], [.72, 7.8, 1.3], [-.65, 8.4, 1.2], [-.25, 9.2, 1.2], [.3, 9.1, 1], [.05, 12.4, 1.4], [-.8, 12.8, 1.2], [.7, 13.2, 1.1], [.9, 3, .8], [-.9, 2.4, .7]].forEach(r => rock(sg, r[0], r[1], r[2], true)); pool(.5, .95, 7.6, 9.6, .3);
        for (let i = 0; i < 16; i++) { const a = -1 + rnd() * 2, m = 2 + rnd() * 12, x = mX(a, m), y = mY(m), k = scl(m); sg.fillStyle = 'rgba(255,255,255,.2)'; sg.beginPath(); sg.ellipse(x, y, (16 + rnd() * 22) * k, (3 + rnd() * 3) * k, 0, 0, TAU); sg.fill(); } }
      else if (id === 'tunturi') { fells([[.5, .95, 118], [.02, .42, 56], [1, .4, 62]]); sg.fillStyle = C('#587a5a'); sg.fillRect(0, hz - 3, W, 5); kota(.14, .8);
        sg.strokeStyle = 'rgba(255,255,255,.25)'; sg.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const xx = rnd() * W, yy = hz + 6 + rnd() * rnd() * (yNear - hz) * .5, l = 10 + rnd() * 26; sg.beginPath(); sg.moveTo(xx, yy); sg.quadraticCurveTo(xx + l * .5, yy - 2.5, xx + l, yy); sg.stroke(); } }
      else { fells([[.25, .62, 54], [.82, .6, 74]]); birches(14); pool(-.7, .5, 6, 11, .32); riffles(60, -1, 1, 2, 15.5, .5);
        [[.1, 6.1, 2], [-.38, 7.2, 1.4], [-.72, 8.4, 1.2], [.38, 8.6, 1.5], [-.2, 9.2, 1.8], [-.62, 4.5, 1], [.8, 12.6, 1.4], [-.9, 13, 1.2]].forEach(r => rock(sg, r[0], r[1], r[2], true)); } }
    else if (id === 'karikot') { islet(W * .13, W * .22, 11 * ks, 3, '#7f8a84'); islet(W * .7, W * .2, 9 * ks, 3, '#7f8a84'); islet(W * .44, W * .07, 4 * ks, 0, '#8a9490'); const x = mX(.55, 6.2), y = mY(6.2) - 30 * scl(6.2) * 1.3, k = scl(6.2) * ks; sg.fillStyle = '#f6f6f2'; sg.beginPath(); sg.ellipse(x, y, 7 * k, 3.6 * k, -.2, 0, TAU); sg.fill(); sg.beginPath(); sg.arc(x + 6 * k, y - 3 * k, 2.6 * k, 0, TAU); sg.fill(); sg.fillStyle = '#8a97a2'; sg.beginPath(); sg.ellipse(x - 2 * k, y + .5 * k, 5.5 * k, 2 * k, -.2, 0, TAU); sg.fill(); sg.fillStyle = '#f2a020'; sg.fillRect(x + 8 * k, y - 3.2 * k, 3 * k, 1.2 * k); } // lokki kivellä
    if (id === 'laituri') { for (let i = 0; i < 12; i++) lily(sg, -.98 + rnd() * .78, 2.2 + rnd() * 4.6, rnd); rock(sg, .66, 6.9, 1); }
    else if (id === 'kivikko') { [[.12, 7, .8], [.5, 7.5, 1.1], [.3, 8.6, .9], [.64, 9.6, 1.2], [.38, 10.5, 1], [-.5, 1.4, .7], [.75, 2, .6]].forEach(r => rock(sg, r[0], r[1], r[2])); }
    else if (id === 'kaisla') {
      { const x0 = mX(-.38, 8), x1 = mX(.38, 8), y0 = mY(13), y1 = mY(8); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) * .6; sg.save(); sg.translate(cx, cy); sg.scale(1, (y1 - y0) * .55 / rx); sg.fillStyle = Art.rg(sg, 0, 0, 0, 0, 0, rx, [[0, 'rgba(4,24,44,.3)'], [.6, 'rgba(4,24,44,.16)'], [1, 'rgba(4,24,44,0)']]); sg.beginPath(); sg.arc(0, 0, rx, 0, TAU); sg.fill(); sg.restore(); } // monttu
      const R = []; for (let i = 0; i < 230; i++) { const side = i % 2 ? 1 : -1; R.push([side * (.55 + rnd() * .5), 3 + rnd() * 12, rnd(), rnd()]); } R.sort((p, q) => q[1] - p[1]);
      R.forEach(r => { const x = mX(r[0], r[1]), y = mY(r[1]), s = scl(r[1]), hh = (34 + r[2] * 40) * s, lean = (r[3] - .5) * 14 * s; sg.strokeStyle = r[2] < .5 ? '#1d4a26' : '#2a5f2c'; sg.lineWidth = 2.2 * s; sg.lineCap = 'round'; sg.beginPath(); sg.moveTo(x, y); sg.quadraticCurveTo(x + lean * .3, y - hh * .6, x + lean, y - hh); sg.stroke();
        if (r[3] < .3) { sg.strokeStyle = '#3a2412'; sg.lineWidth = 4.4 * s; sg.beginPath(); sg.moveTo(x + lean * .92, y - hh * .9); sg.lineTo(x + lean * .8, y - hh * .68); sg.stroke(); } });
      for (let i = 0; i < 9; i++) lily(sg, -.5 + rnd() * .42, 3 + rnd() * 5, rnd);
    } else if (id === 'joki') { [[.2, 3.2, .8], [.42, 4.3, 1], [.6, 3.4, .7], [-.6, 12.5, .8]].forEach(r => rock(sg, r[0], r[1], r[2], true)); }
    else if (spot().boat) { // järvi: matalikot vaaleina, syvät tummina, luodot kivinä
      const patch = (a0, a1, m0, m1, col) => { const x0 = mX(a0, (m0 + m1) / 2), x1 = mX(a1, (m0 + m1) / 2), y0 = mY(m1), y1 = mY(m0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.abs(x1 - x0) * .6; sg.save(); sg.translate(cx, cy); sg.scale(1, (y1 - y0) * .6 / rx); sg.fillStyle = Art.rg(sg, 0, 0, 0, 0, 0, rx, [[0, col], [.6, col.replace(/[\d.]+\)$/, m => (parseFloat(m) * .5) + ')')], [1, col.replace(/[\d.]+\)$/, '0)')]]); sg.beginPath(); sg.arc(0, 0, rx, 0, TAU); sg.fill(); sg.restore(); };
      if (id === 'selka') { patch(-.95, -.15, 5, 10, 'rgba(226,214,160,.3)'); patch(-.8, .8, 10.5, 15.5, 'rgba(4,20,44,.3)'); }
      else if (id === 'karikot') { patch(.2, .95, 4, 9, 'rgba(226,214,160,.28)'); patch(-.95, -.2, 6, 12, 'rgba(4,20,44,.34)'); [[.3, 5, 1], [.55, 6.2, 1.3], [.42, 7.6, .9], [.8, 5.4, .8], [.7, 8.4, 1.1], [-.7, 2.2, .6]].forEach(r => rock(sg, r[0], r[1], r[2])); }
      else if (id === 'syvanne') { sg.fillStyle = 'rgba(4,14,40,.22)'; sg.fillRect(0, hz, W, H - hz); patch(-.42, .42, 6.5, 12, 'rgba(2,8,30,.5)'); }
      else if (id === 'tunturi') { patch(-.98, -.15, 6, 12.5, 'rgba(2,8,30,.5)'); patch(.25, .98, 3.5, 8.5, 'rgba(226,214,160,.28)'); [[.35, 4.4, 1], [.6, 5.6, 1.3], [.45, 7, .9], [.82, 6.4, 1.1], [.7, 8, .8]].forEach(r => rock(sg, r[0], r[1], r[2])); }
      else if (id === 'luodot') { patch(-.95, -.3, 3, 8, 'rgba(226,214,160,.26)'); patch(-.9, .9, 10.5, 15.5, 'rgba(4,20,44,.36)'); [[-.4, 3.6, 1.2], [-.62, 4.8, 1.6], [-.45, 6.2, 1.1], [-.8, 6.8, 1.4], [-.55, 7.6, .9], [.85, 12.5, 1.3], [.7, 13.4, .9]].forEach(r => rock(sg, r[0], r[1], r[2], true)); }
    }
    // etuala: laituri, kivikko, kahluuvesi tai joen penkka
    sg.fillStyle = lg(sg, 0, dy - 22, 0, dy, [[0, 'rgba(6,40,50,0)'], [1, 'rgba(6,40,50,.45)']]); sg.fillRect(0, dy - 22, W, 22);
    if (spot().boat) { // veneen keula
      sg.fillStyle = lg(sg, 0, dy - 30, 0, H, [[0, '#a8743c'], [.5, '#7a4e24'], [1, '#4a2c10']]); sg.beginPath(); sg.moveTo(-10, H); sg.lineTo(-10, dy + 34); sg.quadraticCurveTo(W * .5, dy - 62, W + 10, dy + 34); sg.lineTo(W + 10, H); sg.fill();
      sg.strokeStyle = '#e2bd84'; sg.lineWidth = 5; sg.beginPath(); sg.moveTo(-10, dy + 34); sg.quadraticCurveTo(W * .5, dy - 62, W + 10, dy + 34); sg.stroke(); sg.strokeStyle = 'rgba(30,14,2,.6)'; sg.lineWidth = 1.5; sg.beginPath(); sg.moveTo(-10, dy + 40); sg.quadraticCurveTo(W * .5, dy - 54, W + 10, dy + 40); sg.stroke();
      sg.fillStyle = lg(sg, 0, dy + 36, 0, H, [[0, '#3a2412'], [1, '#22140a']]); sg.beginPath(); sg.moveTo(W * .1, H); sg.quadraticCurveTo(W * .5, dy - 14, W * .9, H); sg.fill();
      sg.strokeStyle = 'rgba(226,189,132,.35)'; sg.lineWidth = 2; for (let i = 1; i <= 3; i++) { sg.beginPath(); sg.moveTo(W * (.5 - .12 * i), H); sg.quadraticCurveTo(W * .5, dy + 20 + i * 4, W * (.5 + .12 * i), H); sg.stroke(); } }
    else if (id === 'laituri') { [.24, .76].forEach(fx => { const x = W * fx; Art.wood(sg, x - 7, H * .79, 14, dy - H * .79 + 4, 7 + fx * 10, true); sg.fillStyle = 'rgba(255,236,200,.4)'; sg.fillRect(x - 7, H * .79, 14, 2); });
      Art.wood(sg, 0, dy, W, H - dy, 17, false); sg.fillStyle = 'rgba(255,236,200,.5)'; sg.fillRect(0, dy, W, 1.5); sg.fillStyle = 'rgba(30,14,2,.55)'; for (let x = W * .5 % 58; x < W; x += 58) sg.fillRect(x, dy, 2, H - dy); sg.fillRect(0, dy + 9, W, 1.5); }
    else if (id === 'kivikko') { sg.fillStyle = lg(sg, 0, dy, 0, H, [[0, '#7d8388'], [1, '#474d52']]); sg.fillRect(0, dy, W, H - dy);
      for (let i = 0; i < 16; i++) { const x = rnd() * W, y = dy + rnd() * (H - dy) * .8, rx = 22 + rnd() * 34, ry = rx * (.45 + rnd() * .2); sg.fillStyle = lg(sg, x, y - ry, x, y + ry, [[0, ['#c3c8cb', '#a9b0b4', '#b9b3a8'][i % 3]], [1, '#5a6268']]); sg.beginPath(); sg.ellipse(x, y, rx, ry, 0, 0, TAU); sg.fill(); sg.strokeStyle = 'rgba(30,36,40,.5)'; sg.lineWidth = 1.2; sg.stroke(); } }
    else if (id === 'kaisla') { sg.fillStyle = lg(sg, 0, dy - 10, 0, H, [[0, 'rgba(20,60,50,0)'], [.3, 'rgba(24,62,44,.75)'], [1, '#14331f']]); sg.fillRect(0, dy - 10, W, H - dy + 10);
      for (let i = 0; i < 70; i++) { const x = rnd() * W, hh = 20 + rnd() * 46; sg.strokeStyle = i % 2 ? '#1d4a26' : '#2f6a30'; sg.lineWidth = 2 + rnd() * 2; sg.lineCap = 'round'; sg.beginPath(); sg.moveTo(x, H); sg.quadraticCurveTo(x + (rnd() - .5) * 10, H - hh * .6, x + (rnd() - .5) * 22, H - hh - (H - dy) * .5); sg.stroke(); } }
    else if (id === 'koski') { for (let i = 0; i < 9; i++) { const x = rnd() * W, y = dy + 8 + rnd() * (H - dy) * .8, rx = 26 + rnd() * 40, ry = rx * (.4 + rnd() * .2); sg.fillStyle = 'rgba(255,255,255,.22)'; sg.beginPath(); sg.ellipse(x, y + ry * .5, rx * 1.3, ry * .7, 0, 0, TAU); sg.fill(); sg.fillStyle = lg(sg, x, y - ry, x, y + ry, [[0, ['#b3b8bb', '#99a0a4', '#a9a398'][i % 3]], [1, '#4a5258']]); sg.beginPath(); sg.ellipse(x, y, rx, ry, 0, 0, TAU); sg.fill(); sg.strokeStyle = 'rgba(30,36,40,.5)'; sg.lineWidth = 1.2; sg.stroke(); } }
    else { sg.fillStyle = lg(sg, 0, dy, 0, H, [[0, '#5f8f3a'], [.4, '#3f6f2a'], [1, '#274a1c']]); sg.beginPath(); sg.moveTo(0, dy + 6); for (let x = 0; x <= W; x += 20) sg.lineTo(x, dy + Math.sin(x * .05) * 4); sg.lineTo(W, H); sg.lineTo(0, H); sg.fill();
      for (let i = 0; i < 60; i++) { const x = rnd() * W, y = dy + 4 + rnd() * (H - dy); sg.strokeStyle = i % 2 ? '#7fb04a' : '#2f5f22'; sg.lineWidth = 1.6; sg.beginPath(); sg.moveTo(x, y); sg.lineTo(x + (rnd() - .5) * 8, y - 8 - rnd() * 10); sg.stroke(); } }
    if (night) { sg.fillStyle = 'rgba(4,10,24,.42)'; sg.fillRect(0, hz, W, H - hz); }
    gaugeDirty = true;
  }
  function resize() {
    if (IOSAPP) { // kokeilu: venytetään sivu koko näytön korkuiseksi (oletuksena pois, koska leikkasi alareunan)
      const full = FULLH() && window.innerWidth < window.innerHeight && screen.height - window.innerHeight > 20, v = full ? screen.height + 'px' : '';
      document.documentElement.style.height = v; document.body.style.height = v; $('app').style.height = v; }
    const r = $('app').getBoundingClientRect(); W = r.width; H = r.height; d = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); hz = H * .24; yNear = H * .8; yFar = H * .355; OX = W * .5; OY = H * .87;
    bucketSpr = Art.symbolSprite(6, Math.round(110 * d), 1); buildScene(); Fx.size();
  }
  const SHADOWS = { laituri: [[-.6, 4.4, .3, 1.6, 11, 3], [.62, 6.6, .14, .9, 17, 2], [0, .9, .5, .4, 9, 2], [.1, 5, .5, 2, 7, 3], [0, 12, .6, 1.4, 16, 2]],
    kivikko: [[.4, 8.6, .3, 1.6, 15, 4], [-.3, 5, .5, 2, 9, 3], [.2, 12.4, .6, 1, 18, 2]], kaisla: [[-.74, 8, .1, 3, 22, 2], [.74, 8, .1, 3, 22, 2], [0, 10.5, .28, 1.6, 19, 3], [-.3, 5.5, .2, 1.6, 10, 3]], joki: [[.1, 8, .7, 1.6, 15, 4], [.4, 4, .18, .8, 11, 3]],
    selka: [[-.55, 7.5, .3, 2, 13, 4], [0, 12.5, .6, 1.6, 20, 3], [.4, 6, .4, 2, 10, 2]], karikot: [[.55, 6.5, .25, 2, 14, 4], [-.55, 9, .25, 2.5, 22, 3]], syvanne: [[0, 9, .35, 2.2, 22, 4], [.6, 5, .3, 2, 14, 2]], luodot: [[-.6, 5.5, .25, 2, 16, 4], [0, 12.5, .7, 1.6, 30, 2], [.3, 7, .4, 2, 12, 2]], puro: [], koski: [], lohijoki: [], suvanto: [[-.6, 6, .2, 1.5, 12, 3], [.05, 9.5, .3, 1.5, 18, 3], [.7, 5.5, .15, 1.5, 20, 2]], tunturi: [[-.5, 9, .25, 2, 18, 4], [.55, 6, .25, 1.5, 12, 3], [0, 4, .5, 1.5, 14, 2]] };
  function initShadows() { shadows = []; (SHADOWS[S.spot] || []).forEach(c => { for (let i = 0; i < c[5]; i++) shadows.push({ a0: c[0], m0: c[1], ra: c[2], rm: c[3], size: c[4], ph: Math.random() * 9, sp: .25 + Math.random() * .25 }); }); }

  /* ---- kuvakkeet ---- */
  function icon(q, kind, s) { // piirtää kuvakkeen s × s -ruutuun
    const u = s / 100; q.save(); q.clearRect(0, 0, s, s);
    if (kind === 'dug') q.drawImage(Art.symbolSprite(0, s, 2), 0, 0); else if (kind === 'moto') q.drawImage(Art.symbolSprite(0, s, 1), 0, 0);
    else if (kind === 'pintaperho' || kind === 'nymfi') { q.scale(u, u); q.lineCap = 'round'; const dry = kind === 'pintaperho'; q.strokeStyle = '#dfe9f0'; q.lineWidth = 5; q.beginPath(); q.moveTo(22, 42); q.lineTo(64, 56); q.arc(60, 70, 14, -1.3, 2.4); q.stroke();
      q.strokeStyle = dry ? '#c9742a' : '#6a7a3a'; q.lineWidth = 9; q.beginPath(); q.moveTo(26, 43); q.lineTo(58, 54); q.stroke(); q.strokeStyle = dry ? '#fff4dc' : '#3a2a1a'; q.lineWidth = 2.5; for (let i = 0; i < (dry ? 11 : 5); i++) { const an = -2.6 + i * (dry ? .2 : .3); q.beginPath(); q.moveTo(30, 44); q.lineTo(30 + Math.cos(an) * (dry ? 30 : 16), 44 + Math.sin(an) * (dry ? 30 : 16)); q.stroke(); } if (!dry) { q.fillStyle = '#f2c14e'; q.beginPath(); q.arc(24, 42, 7, 0, TAU); q.fill(); } }
    else if (kind === 'streamer' || kind === 'lohiperho') { q.scale(u, u); q.lineCap = 'round'; const sal = kind === 'lohiperho'; q.strokeStyle = '#dfe9f0'; q.lineWidth = 5; q.beginPath(); q.moveTo(16, 46); q.lineTo(68, 54); q.arc(64, 68, 14, -1.3, 2.4); q.stroke();
      q.strokeStyle = sal ? '#e2452f' : '#c9d6de'; q.lineWidth = 10; q.beginPath(); q.moveTo(22, 47); q.lineTo(60, 53); q.stroke();
      q.fillStyle = sal ? '#f2c14e' : '#6a8a3a'; q.beginPath(); q.moveTo(18, 42); q.quadraticCurveTo(56, 16, 94, 40); q.quadraticCurveTo(58, 46, 22, 48); q.fill();
      q.fillStyle = sal ? '#2a6ad0' : '#2a343c'; q.beginPath(); q.moveTo(20, 44); q.quadraticCurveTo(50, 30, 84, 39); q.quadraticCurveTo(52, 43, 22, 48); q.fill();
      q.fillStyle = '#1a0f06'; q.beginPath(); q.arc(20, 46, 7, 0, TAU); q.fill(); q.fillStyle = '#ffe14a'; q.beginPath(); q.arc(19, 45, 3, 0, TAU); q.fill(); }
    else if (kind === 'lusikka') { q.scale(u, u); q.lineCap = 'round'; q.strokeStyle = '#dfe9f0'; q.lineWidth = 3; q.beginPath(); q.moveTo(12, 30); q.lineTo(24, 38); q.stroke(); q.fillStyle = Art.lg(q, 20, 30, 80, 70, [[0, '#fff2b0'], [.5, '#f2c14e'], [1, '#a8741a']]); q.beginPath(); q.moveTo(22, 36); q.bezierCurveTo(40, 22, 78, 40, 76, 60); q.bezierCurveTo(74, 76, 44, 66, 22, 36); q.fill(); q.strokeStyle = '#6a4a0a'; q.lineWidth = 1.5; q.stroke(); q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = 3; q.beginPath(); q.moveTo(38, 38); q.quadraticCurveTo(56, 42, 66, 56); q.stroke(); q.strokeStyle = '#dfe9f0'; q.lineWidth = 3; q.beginPath(); q.arc(80, 72, 8, -1.6, 2.2); q.stroke(); }
    else if (kind === 'lippa' || kind === 'jigi' || /^vaappu/.test(kind)) { q.scale(u, u); q.lineCap = 'round'; q.strokeStyle = '#dfe9f0'; q.lineWidth = 3;
      if (kind === 'lippa') { q.beginPath(); q.moveTo(20, 50); q.lineTo(80, 50); q.stroke(); q.fillStyle = Art.lg(q, 30, 30, 60, 70, [[0, '#ffffff'], [.5, '#c9d6de'], [1, '#7d8f9c']]); q.beginPath(); q.ellipse(46, 42, 20, 11, -.5, 0, TAU); q.fill(); q.strokeStyle = '#3a4852'; q.lineWidth = 1.5; q.stroke(); q.fillStyle = '#e2452f'; q.beginPath(); q.ellipse(68, 50, 7, 5, 0, 0, TAU); q.fill(); q.strokeStyle = '#dfe9f0'; q.lineWidth = 3; q.beginPath(); q.arc(82, 58, 8, -1.4, 2.4); q.stroke(); }
      else if (kind === 'jigi') { q.fillStyle = '#8a97a2'; q.beginPath(); q.arc(30, 46, 12, 0, TAU); q.fill(); q.fillStyle = '#111'; q.beginPath(); q.arc(27, 43, 3, 0, TAU); q.fill(); q.fillStyle = Art.lg(q, 36, 0, 90, 0, [[0, '#d7f25a'], [1, '#5fae2a']]); q.beginPath(); q.moveTo(38, 38); q.quadraticCurveTo(66, 34, 78, 46); q.quadraticCurveTo(92, 40, 88, 62); q.quadraticCurveTo(66, 58, 38, 56); q.fill(); q.beginPath(); q.arc(34, 66, 9, -.2, 2.6); q.stroke(); }
      else { q.fillStyle = Art.lg(q, 0, 34, 0, 66, [[0, ({ vaappu1: '#e8842a', vaappu5: '#2a6a3e' })[kind] || '#2f6a8a'], [.5, '#dfe9ee'], [1, '#ffffff']]); q.beginPath(); q.moveTo(16, 50); q.quadraticCurveTo(40, 28, 72, 44); q.lineTo(88, 36); q.lineTo(84, 50); q.lineTo(88, 64); q.lineTo(72, 56); q.quadraticCurveTo(40, 70, 16, 50); q.fill(); q.strokeStyle = '#1a2a34'; q.lineWidth = 1.5; q.stroke(); q.fillStyle = '#e2452f'; q.beginPath(); q.ellipse(40, 56, 10, 3, 0, 0, TAU); q.fill(); q.fillStyle = '#111'; q.beginPath(); q.arc(26, 47, 3, 0, TAU); q.fill(); q.strokeStyle = '#dfe9f0'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(20, 54); q.lineTo(10, 66); q.stroke(); q.beginPath(); q.arc(52, 70, 6, -.4, 2.6); q.stroke(); } }
    else if (SP[kind] || kind === 'taky') { const sp = Art.fishSprite(kind === 'taky' ? 'salakka' : kind, s); q.drawImage(sp, 0, (s - sp.height) / 2); }
    else { q.scale(u, u); q.lineCap = 'round'; q.lineJoin = 'round';
      if (kind === 'toukka') { q.fillStyle = '#7d8b94'; Art.rr(q, 22, 44, 56, 40, 8); q.fill(); q.fillStyle = '#3a2a1a'; q.beginPath(); q.ellipse(50, 46, 28, 9, 0, 0, TAU); q.fill(); [[38, 40, .4], [54, 34, -.5], [64, 44, .9]].forEach(w => { q.save(); q.translate(w[0], w[1]); q.rotate(w[2]); q.fillStyle = '#fff4d0'; q.strokeStyle = '#8a7a4a'; q.lineWidth = 2; q.beginPath(); q.ellipse(0, 0, 12, 5.5, 0, 0, TAU); q.fill(); q.stroke(); q.restore(); }); }
      else if (kind === 'taikina') { q.fillStyle = '#c9952e'; Art.rr(q, 20, 50, 60, 34, 8); q.fill(); q.strokeStyle = '#5a3a0a'; q.lineWidth = 3; q.stroke(); q.fillStyle = '#f0dca8'; q.strokeStyle = '#a8894a'; q.beginPath(); q.arc(50, 44, 22, Math.PI, 0); q.quadraticCurveTo(74, 56, 50, 56); q.quadraticCurveTo(26, 56, 28, 44); q.fill(); q.stroke(); }
      else if (kind === 'rod') { q.strokeStyle = '#1b1208'; q.lineWidth = 9; q.beginPath(); q.moveTo(14, 86); q.lineTo(86, 14); q.stroke(); q.strokeStyle = '#3d4852'; q.lineWidth = 5; q.stroke(); q.strokeStyle = '#c59a62'; q.lineWidth = 9; q.beginPath(); q.moveTo(14, 86); q.lineTo(30, 70); q.stroke(); q.strokeStyle = '#f2c14e'; q.lineWidth = 3; [[40, 60], [58, 42], [74, 26]].forEach(p => { q.beginPath(); q.moveTo(p[0] - 4, p[1] - 4); q.lineTo(p[0] + 4, p[1] + 4); q.stroke(); }); }
      else if (kind === 'line') { q.fillStyle = '#2a343c'; q.beginPath(); q.arc(50, 50, 34, 0, TAU); q.fill(); q.strokeStyle = '#d7f25a'; q.lineWidth = 3; for (let r = 14; r <= 28; r += 4.6) { q.beginPath(); q.arc(50, 50, r, 0, TAU); q.stroke(); } q.fillStyle = '#f2c14e'; q.beginPath(); q.arc(50, 50, 9, 0, TAU); q.fill(); }
      else if (kind === 'net') { q.strokeStyle = '#5a3820'; q.lineWidth = 8; q.beginPath(); q.moveTo(14, 88); q.lineTo(46, 56); q.stroke(); q.strokeStyle = '#8fa0aa'; q.lineWidth = 5; q.beginPath(); q.ellipse(62, 40, 26, 20, -.7, 0, TAU); q.stroke(); q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { q.beginPath(); q.moveTo(62 + i * 7 - 14, 40 - 16 + Math.abs(i) * 2); q.lineTo(62 + i * 7 + 8, 40 + 20 - Math.abs(i) * 3); q.stroke(); q.beginPath(); q.moveTo(40, 40 + i * 6); q.lineTo(86, 34 + i * 6); q.stroke(); } }
      else if (kind === 'keepnet') { const bag = () => { q.beginPath(); q.moveTo(24, 22); q.lineTo(76, 22); q.quadraticCurveTo(86, 58, 66, 91); q.lineTo(34, 91); q.quadraticCurveTo(14, 58, 24, 22); }; // sumppu: verkkopussi vanteineen
        q.strokeStyle = '#c59a62'; q.lineWidth = 4; q.beginPath(); q.moveTo(50, 5); q.lineTo(30, 22); q.moveTo(50, 5); q.lineTo(70, 22); q.stroke();
        q.fillStyle = 'rgba(120,180,160,.25)'; bag(); q.fill(); q.save(); bag(); q.clip(); q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = 1.4; for (let i = -9; i <= 11; i++) { q.beginPath(); q.moveTo(i * 9, 18); q.lineTo(i * 9 + 42, 96); q.stroke(); q.beginPath(); q.moveTo(i * 9 + 42, 18); q.lineTo(i * 9, 96); q.stroke(); }
        q.fillStyle = '#f2c14e'; q.beginPath(); q.ellipse(48, 68, 15, 6.5, -.45, 0, TAU); q.fill(); q.beginPath(); q.moveTo(36, 74); q.lineTo(26, 74); q.lineTo(31, 84); q.fill(); q.fillStyle = '#c9d6de'; q.beginPath(); q.ellipse(58, 46, 11, 4.6, .5, 0, TAU); q.fill(); q.restore();
        q.strokeStyle = '#dfe9f0'; q.lineWidth = 4.5; q.beginPath(); q.ellipse(50, 22, 26, 6, 0, 0, TAU); q.stroke(); q.lineWidth = 3.5; q.beginPath(); q.ellipse(50, 50, 30, 5.5, 0, 0, Math.PI); q.stroke(); q.beginPath(); q.ellipse(50, 74, 24.5, 5, 0, 0, Math.PI); q.stroke(); }
      else if (kind === 'katiska') { const cage = () => Art.rr(q, 10, 42, 78, 46, 11); q.strokeStyle = '#dfe9f0'; q.lineWidth = 2; q.beginPath(); q.moveTo(72, 26); q.lineTo(58, 42); q.stroke(); // katiska ja mehukattipullo
        q.save(); q.translate(78, 18); q.rotate(.5); q.fillStyle = '#fbfbf6'; q.strokeStyle = '#56646f'; q.lineWidth = 2; Art.rr(q, -8, -10, 16, 24, 4.5); q.fill(); q.stroke(); q.fillStyle = '#f2a020'; q.fillRect(-8, -2, 16, 7); q.fillStyle = '#e2452f'; q.fillRect(-4.5, -16, 9, 7); q.restore();
        q.fillStyle = 'rgba(120,180,160,.22)'; cage(); q.fill(); q.save(); cage(); q.clip(); q.strokeStyle = 'rgba(223,233,240,.7)'; q.lineWidth = 1.5; for (let i = -6; i <= 12; i++) { q.beginPath(); q.moveTo(i * 10, 40); q.lineTo(i * 10 + 30, 90); q.stroke(); q.beginPath(); q.moveTo(i * 10 + 30, 40); q.lineTo(i * 10, 90); q.stroke(); } q.restore();
        q.strokeStyle = '#8fa0aa'; q.lineWidth = 4; cage(); q.stroke(); q.strokeStyle = '#f2c14e'; q.lineWidth = 3.5; q.beginPath(); q.moveTo(11, 49); q.lineTo(36, 65); q.lineTo(11, 81); q.stroke(); q.fillStyle = '#f2c14e'; q.beginPath(); q.ellipse(60, 66, 13, 5.5, 0, 0, TAU); q.fill(); q.beginPath(); q.moveTo(72, 66); q.lineTo(81, 59); q.lineTo(81, 73); q.fill(); }
      else if (kind === 'verkot') { q.fillStyle = 'rgba(120,180,160,.2)'; q.fillRect(8, 30, 84, 50); q.save(); q.beginPath(); q.rect(8, 30, 84, 50); q.clip(); q.strokeStyle = 'rgba(223,233,240,.7)'; q.lineWidth = 1.4; for (let i = -6; i <= 12; i++) { q.beginPath(); q.moveTo(i * 10, 28); q.lineTo(i * 10 + 32, 82); q.stroke(); q.beginPath(); q.moveTo(i * 10 + 32, 28); q.lineTo(i * 10, 82); q.stroke(); }
        q.fillStyle = '#f2c14e'; q.beginPath(); q.ellipse(50, 56, 15, 6.5, -.15, 0, TAU); q.fill(); q.beginPath(); q.moveTo(63, 54); q.lineTo(73, 47); q.lineTo(72, 62); q.fill(); q.restore();
        q.strokeStyle = '#c59a62'; q.lineWidth = 3; q.beginPath(); q.moveTo(4, 30); q.lineTo(96, 30); q.stroke(); q.strokeStyle = '#56646f'; q.beginPath(); q.moveTo(4, 80); q.lineTo(96, 80); q.stroke();
        [16, 38, 62, 84].forEach(x => { q.fillStyle = '#e8842a'; q.strokeStyle = '#6a3206'; q.lineWidth = 1.5; q.beginPath(); q.ellipse(x, 28, 8.5, 5.5, 0, 0, TAU); q.fill(); q.stroke(); }); q.fillStyle = '#56646f'; [27, 50, 73].forEach(x => { q.beginPath(); q.arc(x, 83, 4.5, 0, TAU); q.fill(); }); }
      else if (kind === 'bird') { q.fillStyle = '#7a5a34'; q.fillRect(8, 74, 84, 5); q.strokeStyle = '#3a2a1a'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(44, 70); q.lineTo(42, 78); q.moveTo(52, 70); q.lineTo(53, 78); q.stroke(); // laulava pikkulintu oksalla
        q.fillStyle = '#5a6f7a'; q.beginPath(); q.moveTo(20, 62); q.lineTo(4, 74); q.lineTo(26, 68); q.fill(); q.fillStyle = '#f2c14e'; q.beginPath(); q.ellipse(46, 54, 25, 17, -.25, 0, TAU); q.fill(); q.fillStyle = '#6f8792'; q.beginPath(); q.ellipse(40, 50, 18, 9, -.4, 0, TAU); q.fill();
        q.fillStyle = '#2f3c46'; q.beginPath(); q.arc(68, 38, 12.5, 0, TAU); q.fill(); q.fillStyle = '#fbfbf6'; q.beginPath(); q.ellipse(68, 42, 7, 5, 0, 0, TAU); q.fill(); q.fillStyle = '#111'; q.beginPath(); q.arc(71, 35, 2.2, 0, TAU); q.fill(); q.fillStyle = '#e8842a'; q.beginPath(); q.moveTo(79, 34); q.lineTo(92, 30); q.lineTo(80, 40); q.fill(); q.beginPath(); q.moveTo(80, 40); q.lineTo(90, 43); q.lineTo(79, 43); q.fill();
        q.fillStyle = '#fff4dc'; q.strokeStyle = '#fff4dc'; q.lineWidth = 2.2; [[24, 22, 1], [40, 12, .85]].forEach(n => { q.beginPath(); q.ellipse(n[0], n[1], 4.6 * n[2], 3.4 * n[2], -.4, 0, TAU); q.fill(); q.beginPath(); q.moveTo(n[0] + 4 * n[2], n[1]); q.lineTo(n[0] + 4 * n[2], n[1] - 14 * n[2]); q.lineTo(n[0] + 10 * n[2], n[1] - 11 * n[2]); q.stroke(); }); }
      else if (kind === 'lupa') { q.translate(50, 50); q.rotate(-.1); q.fillStyle = '#fff8e6'; q.fillRect(-28, -36, 56, 72); q.strokeStyle = '#8a6a3a'; q.lineWidth = 2; q.strokeRect(-28, -36, 56, 72); q.fillStyle = '#5a4a30'; q.fillRect(-20, -27, 28, 5); q.fillStyle = '#b9a988'; [-15, -7, 1, 9].forEach(y => q.fillRect(-20, y, 40, 3)); q.strokeStyle = '#c8321c'; q.lineWidth = 3.5; q.beginPath(); q.arc(11, 21, 10, 0, TAU); q.stroke(); }
      else if (kind === 'boots') { q.fillStyle = '#2f7a3a'; q.strokeStyle = '#143a1a'; q.lineWidth = 3; [[28, 0], [56, 6]].forEach(o => { q.beginPath(); q.moveTo(o[0], 16 + o[1]); q.lineTo(o[0] + 16, 16 + o[1]); q.lineTo(o[0] + 17, 62 + o[1]); q.quadraticCurveTo(o[0] + 34, 64 + o[1], o[0] + 34, 78 + o[1]); q.lineTo(o[0] - 1, 78 + o[1]); q.closePath(); q.fill(); q.stroke(); }); }
      else if (kind === 'bike') { q.strokeStyle = '#1b1208'; q.lineWidth = 5; [[26, 64], [74, 64]].forEach(c => { q.beginPath(); q.arc(c[0], c[1], 18, 0, TAU); q.stroke(); }); q.strokeStyle = '#e2452f'; q.lineWidth = 5; q.beginPath(); q.moveTo(26, 64); q.lineTo(44, 36); q.lineTo(66, 36); q.lineTo(74, 64); q.moveTo(44, 36); q.lineTo(52, 64); q.lineTo(26, 64); q.moveTo(66, 36); q.lineTo(62, 24); q.lineTo(72, 22); q.moveTo(38, 30); q.lineTo(50, 30); q.stroke(); }
      else if (kind === 'target') { [[36, '#e2452f'], [27, '#fff4dc'], [18, '#e2452f'], [9, '#fff4dc']].forEach(r => { q.fillStyle = r[1]; q.beginPath(); q.arc(50, 52, r[0], 0, TAU); q.fill(); }); q.strokeStyle = '#1a0f06'; q.lineWidth = 2.5; q.beginPath(); q.arc(50, 52, 36, 0, TAU); q.stroke(); q.fillStyle = '#1b1208'; q.beginPath(); q.ellipse(50, 44, 6, 12, 0, 0, TAU); q.fill(); q.fillStyle = '#e8301c'; q.beginPath(); q.ellipse(50, 40, 4.4, 7, 0, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.ellipse(50, 50, 4.4, 5, 0, 0, TAU); q.fill(); }
      else if (kind === 'coin') { q.fillStyle = '#8a5608'; q.beginPath(); q.arc(50, 54, 32, 0, TAU); q.fill(); q.fillStyle = Art.lg(q, 0, 18, 0, 82, [[0, '#ffe98a'], [1, '#e8a520']]); q.beginPath(); q.arc(50, 50, 32, 0, TAU); q.fill(); q.strokeStyle = '#b87a10'; q.lineWidth = 3; q.beginPath(); q.arc(50, 50, 24, 0, TAU); q.stroke(); q.fillStyle = '#8a5608'; q.font = '700 34px Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('€', 50, 52); }
      else if (kind === 'book') { q.fillStyle = '#5a1a12'; Art.rr(q, 18, 16, 64, 72, 6); q.fill(); q.fillStyle = '#fff4dc'; q.fillRect(26, 20, 54, 64); q.fillStyle = Art.lg(q, 18, 0, 78, 0, [[0, '#8a2a1a'], [.5, '#c8402a'], [1, '#a03020']]); Art.rr(q, 18, 14, 58, 70, 6); q.fill(); q.strokeStyle = '#f2c14e'; q.lineWidth = 2.5; q.strokeRect(25, 21, 44, 56); q.fillStyle = '#f2c14e'; q.beginPath(); q.ellipse(46, 46, 13, 6, 0, 0, TAU); q.fill(); q.beginPath(); q.moveTo(57, 46); q.lineTo(66, 39); q.lineTo(66, 53); q.fill(); q.fillRect(32, 62, 30, 3); q.fillRect(36, 68, 22, 3); }
      else if (kind === 'float') { q.strokeStyle = '#dfe9f0'; q.lineWidth = 2; q.beginPath(); q.moveTo(50, 8); q.lineTo(50, 92); q.stroke(); q.fillStyle = '#1b1208'; q.beginPath(); q.ellipse(50, 46, 15, 28, 0, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.ellipse(50, 46, 12.5, 25.5, 0, 0, TAU); q.fill(); q.save(); q.beginPath(); q.rect(30, 18, 40, 26); q.clip(); q.fillStyle = '#e8301c'; q.beginPath(); q.ellipse(50, 46, 12.5, 25.5, 0, 0, TAU); q.fill(); q.restore(); q.fillStyle = '#ffe14a'; q.fillRect(38, 42, 24, 5); q.fillStyle = '#8a97a2'; [80, 86].forEach(y => { q.beginPath(); q.arc(50, y, 3.4, 0, TAU); q.fill(); }); }
      else if (kind === 'reel') { q.strokeStyle = '#1b1208'; q.lineWidth = 8; q.beginPath(); q.moveTo(8, 34); q.lineTo(92, 26); q.stroke(); q.strokeStyle = '#3d4852'; q.lineWidth = 4.5; q.stroke(); q.strokeStyle = '#3d4852'; q.lineWidth = 5; q.beginPath(); q.moveTo(40, 32); q.lineTo(42, 48); q.stroke(); q.fillStyle = '#2a343c'; q.beginPath(); q.arc(44, 62, 19, 0, TAU); q.fill(); q.fillStyle = '#d7f25a'; q.beginPath(); q.arc(44, 62, 12, 0, TAU); q.fill(); q.fillStyle = '#f2c14e'; q.beginPath(); q.arc(44, 62, 5, 0, TAU); q.fill(); q.strokeStyle = '#8a97a2'; q.lineWidth = 4; q.beginPath(); q.moveTo(44, 62); q.lineTo(66, 76); q.stroke(); q.fillStyle = '#e2452f'; q.beginPath(); q.arc(68, 78, 5, 0, TAU); q.fill(); }
      else if (kind === 'sonar') { q.fillStyle = '#1b262e'; Art.rr(q, 14, 16, 72, 62, 9); q.fill(); q.strokeStyle = '#8a97a2'; q.lineWidth = 3; q.stroke(); q.fillStyle = '#0c3a4a'; Art.rr(q, 21, 23, 58, 42, 4); q.fill(); q.strokeStyle = '#8a6a3a'; q.lineWidth = 3; q.beginPath(); q.moveTo(21, 58); q.quadraticCurveTo(40, 50, 54, 58); q.quadraticCurveTo(68, 64, 79, 56); q.stroke(); q.strokeStyle = '#ffe14a'; q.lineWidth = 3; [[36, 38, 7], [58, 44, 9], [66, 32, 5]].forEach(a => { q.beginPath(); q.arc(a[0], a[1] + a[2], a[2], Math.PI * 1.15, Math.PI * 1.85); q.stroke(); }); q.fillStyle = '#3d4852'; q.fillRect(44, 78, 12, 10); }
      else if (kind === 'motor') { q.fillStyle = '#2a343c'; Art.rr(q, 30, 12, 44, 34, 9); q.fill(); q.fillStyle = '#e2452f'; q.fillRect(30, 30, 44, 6); q.fillStyle = '#56646f'; q.fillRect(46, 46, 12, 34); q.strokeStyle = '#1b1208'; q.lineWidth = 5; q.beginPath(); q.moveTo(30, 24); q.lineTo(8, 20); q.stroke(); q.fillStyle = '#c9d6de'; q.beginPath(); q.ellipse(40, 84, 14, 5, -.5, 0, TAU); q.fill(); q.beginPath(); q.ellipse(64, 84, 14, 5, .5, 0, TAU); q.fill(); q.fillStyle = '#2a343c'; q.beginPath(); q.arc(52, 84, 5, 0, TAU); q.fill(); }
      else if (kind === 'boat') { q.fillStyle = '#8a5a30'; q.strokeStyle = '#2a1608'; q.lineWidth = 3; q.beginPath(); q.moveTo(8, 46); q.quadraticCurveTo(50, 58, 92, 44); q.quadraticCurveTo(84, 74, 50, 74); q.quadraticCurveTo(18, 74, 8, 46); q.fill(); q.stroke(); q.strokeStyle = '#d9b27a'; q.lineWidth = 4; q.beginPath(); q.moveTo(30, 54); q.lineTo(70, 54); q.stroke(); q.strokeStyle = '#5a3820'; q.lineWidth = 4; q.beginPath(); q.moveTo(56, 52); q.lineTo(84, 24); q.stroke(); }
    }
    q.restore();
  }
  const ic = kind => `<canvas data-i="${kind}" width="108" height="108"></canvas>`;
  function paintIcons() { $('modalBody').querySelectorAll('canvas[data-i]').forEach(c => icon(c.getContext('2d'), c.dataset.i, 108)); }

  /* ---- viestit ja mittarit ---- */
  function msg(html, cls, keep, ms) { const m = $('msg'); m.innerHTML = `<span class="box">${html}</span>`; m.className = ''; void m.offsetWidth; m.className = cls || 'pop'; clearTimeout(msgT); if (!keep) msgT = setTimeout(() => { m.innerHTML = ''; }, ms || 2400); }
  let hintK = '', birdT = 0, birdS = '';
  const hint = (s, max) => { // max: opastava teksti näytetään vain näin monella kerralla, sen jälkeen pelaaja osaa jo
    if (s && max) { const k = s.slice(0, 48); S.hc = S.hc || {}; if (k !== hintK) { hintK = k; S.hc[k] = (S.hc[k] || 0) + 1; } if (S.hc[k] > max) s = ''; } else hintK = '';
    $('hint').textContent = s; };
  let toastT = null; function toast(s, ms) { const el = $('toast'); el.textContent = s; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms || 2400); }
  function hud() {
    $('money').textContent = fmt(S.money);
    if (!baits().includes(S.bait) && anyBait()) S.bait = baits()[0];
    const b = BAITS[S.bait], n = count(S.bait); $('baitName').textContent = b.name; $('baitN').textContent = n + ' kpl';
    if (hud.bait !== S.bait) { hud.bait = S.bait; icon($('baitIcon').getContext('2d'), S.bait, 60); }
    $('bucketL').textContent = holdName(); $('bucket').textContent = `${bucketKg().toLocaleString('fi-FI', { maximumFractionDigits: 1 })}/${cap()} kg`;
    $('shopBtn').classList.toggle('alert', full()); const rdy = readyCount(); $('taskBtn').classList.toggle('alert', rdy > 0); $('taskN').textContent = rdy ? '✓ ' + rdy : (S.tasks[S.spot] || []).length;
    $('digBtn').hidden = !(ph === 'prep' && !anyBait() && !modalOpen && !isFly() && !trapAim && !netAim);
    $('trapBtn').hidden = !(S.own.katiska || S.own.verkot); $('trapBtn').classList.toggle('alert', !!(S.net && S.net.spot === S.spot && S.clock - S.net.t0 >= NET_SOAK && ph !== 'haul'));
    if (isFly()) $('depthVal').textContent = BAITS[S.bait].name || ''; else if (!isLure()) $('depthVal').textContent = fmtM(S.depth); $('depthLbl').textContent = isFly() ? 'Perho' : isLure() ? 'Uistimen syvyys' : 'Koukun syvyys'; $('depth').classList.toggle('locked', !(ph === 'prep' || ph === 'aim2') || isLure() || isFly());
    $('spotLbl').textContent = `${spot().name} · ${TOD[scTod < 0 ? tod() : scTod].name}`;
    gaugeDirty = true;
  }
  function prepHint() {
    if (trapAim) return hint('Katiska: napauta suunta'); if (netAim) return hint('Verkot: napauta suunta');
    if (!anyBait()) return hint(isFly() ? 'Perhot loppuivat. Osta lisää kaupasta.' : 'Syötit loppuivat');
    if (full()) return hint(holdName() + ' on täynnä. Myy saalis kaupassa.');
    hint(isFly() ? 'Perho: napauta suunta kohti rengasta' : isLure() ? 'Uistin: napauta suunta' : S.stats.fish < 4 ? 'Säädä syvyys, sitten napauta: suunta' : 'Napauta: suunta', 2);
  }
  function toPrep() {
    ph = 'prep'; t = 0; F = null; fish = null; fs = null; holding = false; $('fight').hidden = true; $('tension').classList.remove('danger');
    if (tod() !== scTod) { buildScene(); toast((spot().lappi ? ['Aamu valkenee tunturissa.', 'Päivä on kirkkaimmillaan.', 'Ilta-aurinko kultaa tunturit.', 'Yötön yö: aurinko ei laske.'] : ['Aamu valkenee.', 'Päivä on kirkkaimmillaan.', 'Ilta laskeutuu järvelle.', 'Yö tulee. Kiiski ja lahna liikkuvat.'])[tod()], 2600); }
    hud(); prepHint(); save();
  }
  function later(text, snd, wait) { ph = 'pause'; t = 0; pause = wait || 1.3; holding = false; $('fight').hidden = true; $('tension').classList.remove('danger'); hint(''); if (text) msg(text, 'alert'); if (snd) snd(); hud(); }
  function useBait() { if (S.bait === 'taky') { const l = takyList().sort((a, b) => a.w - b.w); if (l[0]) S.bucket.splice(S.bucket.indexOf(l[0]), 1); } else if (!isLure() && !BAITS[S.bait].fly && S.inv[S.bait] > 0) S.inv[S.bait]--; }
  const grudge = () => { if (S.trap && !SPOTS[S.trap.spot].lappi) S.trap.broken = true; }; // karannut Järven vanhin kostaa: järvessä oleva katiska on seuraavalla kokemisella rikki
  function loseLure() { if ((isLure() || BAITS[S.bait].fly) && S.inv[S.bait] > 0) S.inv[S.bait]--; }
  function tip(id, text) { if (S.tips[id]) return; S.tips[id] = 1; toast(text, 3600); }

  /* ---- syvyysmittari ---- */
  const GZ = { top: 22 };
  function drawGauge(now) {
    if (isFly()) return flyGauge(now);
    const c = $('gauge'), q = c.getContext('2d'), w = 168, h = 248, { lg } = Art, lureG = isLure(), wet = F && (ph === 'float' || ph === 'fight'), range = lureG ? Math.max(3, Math.ceil((wet ? spot().bottom(F.a, F.m) : (S.bottomSeen[S.spot] || 2)) + .6)) : maxD() + 1, pxm = (h - GZ.top - 30) / range, yOf = m => GZ.top + m * pxm; GZ.pxm = pxm;
    q.clearRect(0, 0, w, h); q.save(); Art.rr(q, 0, 0, w, h, 14); q.clip();
    q.fillStyle = lg(q, 0, 0, 0, GZ.top, [[0, '#8cc4e8'], [1, '#d9ecf2']]); q.fillRect(0, 0, w, GZ.top);
    q.fillStyle = lg(q, 0, GZ.top, 0, h, [[0, '#7fbccb'], [.4, '#2f8298'], [1, '#0f4a5a']]); q.fillRect(0, GZ.top, w, h - GZ.top);
    const inWater = F && (ph === 'float' || ph === 'fight'), D = inWater ? spot().bottom(F.a, F.m) : null, lying = !lureG && D != null && S.depth >= D - .05, seen = S.bottomSeen[S.spot];
    if (D != null) { const y = Math.min(h - 30, yOf(D)); q.fillStyle = lg(q, 0, y, 0, h, [[0, '#8a6a3a'], [1, '#4a3418']]); q.beginPath(); q.moveTo(0, y + 4); q.quadraticCurveTo(w * .3, y - 5, w * .55, y + 2); q.quadraticCurveTo(w * .8, y + 7, w, y - 2); q.lineTo(w, h); q.lineTo(0, h); q.fill(); }
    else if (seen && seen < range) { const y = yOf(seen); q.setLineDash([6, 6]); q.strokeStyle = 'rgba(255,244,220,.5)'; q.lineWidth = 2; q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); q.setLineDash([]); }
    q.font = '600 19px "Barlow Semi Condensed", Arial, sans-serif'; q.textBaseline = 'middle';
    for (let m = .5; m < range; m += .5) { const y = yOf(m), whole = !(m % 1); if ((range > 4 && !whole) || (range > 6 && m % 2)) continue; q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = whole ? 2.5 : 1.5; q.beginPath(); q.moveTo(w - (whole ? 20 : 12), y); q.lineTo(w, y); q.stroke(); if (whole) { q.fillStyle = 'rgba(255,255,255,.8)'; q.textAlign = 'right'; q.fillText(m + ' m', w - 24, y); } }
    if (S.own.kaiku && D != null && ph === 'float') { const sn = sonar(), hh = lureG ? (F.ld || .1) : Math.min(S.depth, D), mxa = Math.max(.0001, ...sn.list.map(o => o.act)); q.lineCap = 'round'; // kaikuluotain: kalat kaarina omilla syvyyksillään, vihreä = koukku kohdalla
      sn.list.forEach((o, i) => { const on = hh >= o.lo - .08 && hh <= o.hi + .08, r = clamp(5 + Math.sqrt(o.size) * 7, 6, 20), fx = 100 + (i % 3) * 21, fy = yOf((o.lo + o.hi) / 2) + Math.sin(now / 700 + i) * 2; q.globalAlpha = clamp(.3 + .7 * o.act / mxa, .3, 1); q.strokeStyle = on ? '#7dff8a' : '#ffe14a'; q.lineWidth = (on ? 3.4 : 2) + r * .14; q.beginPath(); q.arc(fx, fy + r, r, Math.PI * 1.15, Math.PI * 1.85); q.stroke(); });
      q.globalAlpha = 1; q.fillStyle = 'rgba(4,18,24,.55)'; q.fillRect(w - 62, 0, 62, GZ.top); q.fillStyle = '#ffe14a'; q.font = '700 14px "Barlow Semi Condensed", Arial, sans-serif'; q.textAlign = 'center'; q.fillText('KAIKU', w - 31, GZ.top / 2 + 1); q.font = '600 19px "Barlow Semi Condensed", Arial, sans-serif'; }
    q.textAlign = 'left'; if (D != null) { q.fillStyle = 'rgba(4,18,24,.6)'; q.fillRect(0, h - 28, w, 28); q.fillStyle = '#fff4dc'; q.fillText('pohja ' + fmtM(D), 8, h - 13); }
    else if (seen) { q.fillStyle = 'rgba(4,18,24,.5)'; q.fillRect(0, h - 28, w, 28); q.fillStyle = 'rgba(255,244,220,.85)'; q.fillText('viimeksi ' + fmtM(seen), 8, h - 13); }
    const x = 62, dive = F && F.bite && F.bite.stage === 'dive', hookM = lureG ? (wet && F.ld != null ? F.ld : .15) : lying ? D : S.depth, hy = Math.min(h - 44, yOf(hookM) - (lying ? 4 : 0)), ky = GZ.top + (dive ? 16 : 0);
    q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(x, ky); if (lying) q.quadraticCurveTo(x - 22, (ky + hy) / 2, x + 6, hy); else q.lineTo(x, hy); q.stroke();
    if (lureG) { const tx = wet ? fmtM(F.ld || .1) : (BAITS[S.bait].dive ? 'ui ' + fmtM(BAITS[S.bait].dive) : 'uppoava'); if ($('depthVal').textContent !== tx) $('depthVal').textContent = tx; }
    if (!lureG) { q.save(); q.translate(x, ky); q.rotate(lying && !dive ? 1.25 : 0); q.fillStyle = '#1b1208'; Art.rr(q, -7, -25, 14, 34, 7); q.fill(); q.fillStyle = '#fff'; Art.rr(q, -5, -9, 10, 16, 5); q.fill(); q.fillStyle = '#e8301c'; Art.rr(q, -5, -23, 10, 16, 5); q.fill(); q.fillStyle = '#ffe14a'; q.fillRect(-5, -10, 10, 4); q.restore(); }
    const hx = lying ? x + 6 : x; q.strokeStyle = '#dfe9f0'; q.lineWidth = 2.6; q.lineCap = 'round'; q.beginPath(); q.moveTo(hx, hy); q.lineTo(hx, hy + 8); q.arc(hx - 5, hy + 8, 5, 0, Math.PI); q.stroke();
    const bc = ({ moto: '#ff4a6a', dug: '#e88a9a', toukka: '#fff4d0', taikina: '#f0dca8', taky: '#dfe9ee', lippa: '#ffffff', lusikka: '#ffd76a', jigi: '#d7f25a', vaappu1: '#ffab5a', vaappu: '#8fd0f0', vaappu5: '#6fd08a' })[S.bait];
    if (lureG) { q.fillStyle = bc; q.strokeStyle = '#12222c'; q.lineWidth = 2; q.beginPath(); q.ellipse(hx - 6, hy + 4, 15, 6, -.15, 0, TAU); q.fill(); q.stroke(); q.fillStyle = '#12222c'; q.beginPath(); q.arc(hx - 15, hy + 3, 2, 0, TAU); q.fill(); }
    else { q.strokeStyle = bc; q.lineWidth = 5; q.beginPath(); q.moveTo(hx - 10, hy + 6); q.bezierCurveTo(hx - 16, hy + 16, hx - 2, hy + 14, hx - 9, hy + 23); q.stroke(); }
    if (F && F.bite) { const b = F.bite, near = b.stage === 'dive' ? 0 : Math.max(0, 1 - b.t / b.dur) * 46 + Math.sin(now / 90) * 3, fx = hx + 20 + near, fy = hy + 12, L = clamp(26 + b.w * 40, 26, 84);
      q.fillStyle = 'rgba(6,30,40,.8)'; q.beginPath(); q.ellipse(fx + L / 2, fy, L / 2, L * .2, 0, 0, TAU); q.fill(); q.beginPath(); q.moveTo(fx + L - 2, fy); q.lineTo(fx + L + L * .28, fy - L * .2); q.lineTo(fx + L + L * .28, fy + L * .2); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(fx + L * .16, fy - L * .04, 2.4, 0, TAU); q.fill(); }
    q.restore(); gaugeDirty = false;
  }
  function sonar() { // mitä kohon alla ui juuri nyt: lajin syvyysalue, määrä (act) ja arvo (val)
    const sp = spot(), z = sp.zone(F.a, F.m), D = sp.bottom(F.a, F.m), out = [];
    for (const k in sp.fish) { const f = SP[k], zt = sp.fish[k], zm = zt[z] != null ? zt[z] : (zt._ || 0); if (!zm || k === 'vanhin' || (f.minD && D < f.minD) || (!f.bottom && f.band[0] >= D)) continue;
      const lo = f.bottom ? Math.max(.1, D - f.bottom) : Math.min(f.band[1], D - .1), hi = f.bottom ? D : Math.max(lo, Math.min(f.band[2], D)), act = f.base * zm * (TOD[scTod].m[k] != null ? TOD[scTod].m[k] : 1), size = wcap(k, z);
      out.push({ k, lo, hi, act, size, val: act * f.price * (f.min + size) / 2 }); }
    return { D, list: out };
  }
  function sonarHint() { const sn = sonar(), lu = isLure(), h = lu ? (F.ld || .1) : Math.min(S.depth, sn.D); if (!sn.list.length) return 'Kaiku: tässä kohdassa ei ole kaloja';
    const b = sn.list.slice().sort((x, y) => y.val - x.val)[0], inR = o => h >= o.lo - .08 && h <= o.hi + .08, rng = SP[b.k].bottom ? `pohjassa (${fmtM(sn.D)})` : b.hi - b.lo < .3 ? 'noin ' + fmtM((b.lo + b.hi) / 2) : n1(b.lo) + '–' + fmtM(b.hi);
    if (lu) return `Kaiku: arvokkaimmat kalat ${rng}. Uita uistin sille korkeudelle.`;
    if (inR(b)) return `Kaiku: koukku on arvokkaimpien kalojen korkeudella.`;
    return sn.list.some(inR) ? `Kaiku: koukun korkeudella on kalaa, mutta arvokkaimmat ovat ${rng}.` : `Kaiku: koukun korkeudella ei ole kalaa. Parhaat ${rng}: ${h < b.lo ? 'laske' : 'nosta'} koukkua.`; }
  function setDepth(m) { if (!(ph === 'prep' || ph === 'aim2') || isLure() || isFly()) return; const v = clamp(Math.round(m * 10) / 10, .3, maxD()); if (v !== S.depth) { S.depth = v; Sfx.init(); Sfx.tick(Math.min(1, (v - .3) / 3.7)); hud(); } }

  /* ---- syönti ---- */
  const tri = (x, a0, a1, b1, b0) => x <= a0 || x >= b0 ? 0 : x < a1 ? (x - a0) / (a1 - a0) : x <= b1 ? 1 : (b0 - x) / (b0 - b1);
  function rates() { // tärppien tiheys sekunnissa lajeittain: syvyys, rakenne, syötti, liike ja vuorokaudenaika ratkaisevat
    const sp = spot(), a = F.a, m = F.m, D = sp.bottom(a, m), hd = isLure() ? (F.ld || .1) : S.depth, onB = hd >= D - .06, h = Math.min(hd, D), gap = Math.max(0, D - h), z = sp.zone(a, m), bm = BM[S.bait], tm = TOD[scTod].m, k = BAITS[S.bait].k, lure = isLure(), out = {};
    for (const key in sp.fish) { const f = SP[key], zt = sp.fish[key], zm = zt[z] != null ? zt[z] : (zt._ || 0); if (!zm) continue;
      let fit = f.bottom ? (gap <= .05 ? 1 : gap < f.bottom ? 1 - (gap - .05) / (f.bottom - .05) : 0) : tri(h, f.band[0], f.band[1], f.band[2], f.band[3]) * (onB ? .5 : 1);
      if (f.nearBottom && !onB && gap < .6) fit *= 1.3; if (f.minD && D < f.minD) fit = 0;
      if (S.bait === 'taky' && key === 'ahven' && wcap(key, z) <= .3) fit = 0;
      if (key === 'vanhin' && !(S.tasks.luodot || []).some(x => x.id === 'u1' && x.p < 1)) continue;
      const mv = lure ? 2.2 * F.moving : f.chase ? 1 + f.chase * F.moving : 1 - (f.shy || 0) * F.moving, r = f.base * fit * zm * (bm[key] != null ? bm[key] : lure ? 0 : 1) * (tm[key] != null ? tm[key] : 1) * mv * k;
      if (r > 0) out[key] = r; }
    return out;
  }
  const wcap = (key, z) => { const c = spot().cap[key]; return Math.min(SP[key].max, c ? (c[z] != null ? c[z] : (c._ || SP[key].max)) : SP[key].max); };
  function startBite() {
    if (forceBig) { forceBig = false; const keys = Object.keys(spot().fish), key = keys[keys.length - 1], f = SP[key]; F.bite = { key, w: Math.round((f.min + (wcap(key, spot().zone(F.a, F.m)) - f.min) * .6) * 1000) / 1000, stage: 'nibble', t: 0, dur: 1, next: .15, win: 1.6, mv: F.moving > .4 }; if (F.bite.w < .35) { F.bite.key = 'ahven'; F.bite.w = .7; } if (isLure()) lureHit(); return; }
    const r = rates(); let sum = 0; for (const k in r) sum += r[k]; if (!sum || Math.random() >= sum * F.dt) return;
    let u = Math.random() * sum, key = Object.keys(r)[0]; for (const k in r) { if (u < r[k]) { key = k; break; } u -= r[k]; }
    const sp = SP[key], z = spot().zone(F.a, F.m), w = rollWeight(key, z);
    F.bite = { key, w, stage: 'nibble', t: 0, dur: key === 'salakka' ? .3 + Math.random() * .8 : .6 + Math.random() * 1.7, next: .15, win: sp.win + (S.bait === 'moto' ? .15 : 0) + (w > .3 ? .15 : 0), mv: F.moving > .4 };
    if (isLure()) lureHit();
  }
  function rollWeight(key, z) { // kalan paino: paikan katto ja jakauma, joita syötti ja uistimen koko muuttavat
    const sp = SP[key], sk = (spot().skew[key] && spot().skew[key][z]) || 0, lo = (S.bait === 'taky' && key === 'ahven') ? .3 : sp.min, bs = (BAITSIZE[S.bait] || {})[key] || {};
    const cap = Math.max(lo, Math.min(wcap(key, z) * (bs.f || 1), bs.max || 99)), ex = Math.max(.6, sp.skew + sk - (S.bait === 'moto' ? .25 : 0) + (bs.sk || 0));
    return Math.round((lo + (cap - lo) * Math.pow(Math.random(), ex)) * 1000) / 1000; }
  /* ---- Perhokalastus (Lappi): kalat näkyvät renkaina, perho heitetään ilmaheitoilla ja lasketaan virtaan kalan yläpuolelle ---- */
  let RZ = [], pressT = 0, pressV = 0; const FLY_REACH = 10;
  function newFish(z) { const ff = spot().ff || ['harjus', 'taimen'], key = Math.random() < z.t ? ff[1] : ff[0], f = SP[key], cap = Math.min(f.max, wcap(key, 'x') * z.k); z.key = key; z.w = Math.round((f.min + (Math.max(f.min, cap) - f.min) * Math.pow(Math.random(), Math.max(.8, f.skew - (z.k > 1 ? .9 : 0)))) * 1000) / 1000; z.rise = 1 + Math.random() * 4; z.down = 0; z.gone = 0; }
  function initRises() { RZ = spot().fly ? spot().lies.map(l => ({ a: l[0], m: l[1], k: l[2], t: l[3] })) : []; RZ.forEach(newFish); }
  function risesUpdate(dt) { const hatch = FLYTOD[TOD[scTod < 0 ? 0 : scTod].id].rise; RZ.forEach(z => { if (z.gone > 0) { z.gone -= dt; if (z.gone <= 0) newFish(z); return; } if (z.down > 0) { z.down -= dt; return; }
    z.rise -= dt * hatch; if (z.rise <= 0) { z.rise = 2.5 + Math.random() * 5; const s = scl(z.m); ring(mX(z.a, z.m), mY(z.m), (15 + Math.min(z.w, 3) * 12) * s, .95); } }); }
  const flyNear = (z, k) => Math.hypot(mX(F.a, F.m) - mX(z.a, z.m), (mY(F.m) - mY(z.m)) * 2.2) < (30 * scl(z.m) + 8) * k;
  const flyMark = () => { const q = (F.cyc * 1.25) % 2; return q < 1 ? q : 2 - q; }; // rytmimittarin merkki 0..1, vihreä alue lopussa
  function flyDown() {
    if (ph === 'prep') { if (!anyBait()) return toast('Perhot loppuivat. Osta lisää kyläkaupasta.'), true; if (full()) return toast('Saalis ei mahdu enää mukaan. Myy se kaupassa.'), true; if (t < .2) return true;
      ph = 'fcast'; t = 0; F = { a: dir, m: 3, len: 3, moving: 0, bite: null, dip: 0, dt: 0, ld: .1, cyc: 0 }; pressT = 0; S.stats.casts++; Sfx.cast(); hint('Napauta vihreällä: siima pitenee · Pidä pohjassa: laske perho', 3); hud();
      tip('fly', 'Perhoheitto: napauta, kun merkki on vihreällä, niin siima pitenee. Kun perho on renkaan vasemmalla puolella, pidä sormi pohjassa ja laske se veteen.'); return true; }
    if (ph === 'fcast') { pressT = .001; pressV = flyMark(); return true; }
    if (ph === 'fdrift') { if (F.take) { const z = F.take.z; if (S.bait === 'pintaperho' && F.take.t < .22) { z.down = 12; F.take = null; S.stats.lost++; taskEvent('lose'); msg('Liian aikaisin!<small>anna kalan kääntyä perhon kanssa ennen vastaiskua</small>', 'alert'); Sfx.lose(); return true; }
        F.bite = { key: z.key, w: z.w, mv: false }; z.gone = 20 + Math.random() * 20; F.take = null; strike(); return true; }
      if (F.mends < 2) { F.mends++; F.drag = Math.max(F.drag, 0) + 3; msg('Siiman korjaus'); Sfx.click(); } return true; }
    return false;
  }
  function flyUp() { if (ph === 'fcast' && pressT > 0 && pressT < .3) { // lyhyt napautus = ilmaheitto: oikea rytmi pidentää siimaa, väärä sotkee
      if (pressV >= .76) { F.len = Math.min(FLY_REACH, F.len + (pressV >= .9 ? 2.6 : 2)); Sfx.cast(); buzz(10); if (F.len >= FLY_REACH) msg('Koko siima ulkona'); } else { F.len = Math.max(2.5, F.len - 1.5); msg('Rytmi katkesi', 'alert'); Sfx.lose(); buzz(30); } F.m = F.len; }
    pressT = 0; }
  function flyLand() { ph = 'fdrift'; t = 0; F.m = F.len; F.drag = 5; F.mends = 0; F.take = null; pressT = 0; const s = scl(F.m); ring(mX(F.a, F.m), mY(F.m), 12 * s, .5); Sfx.plop();
    let spooked = false; RZ.forEach(z => { if (z.gone <= 0 && z.down <= 0 && flyNear(z, .62)) { z.down = 14; spooked = true; } }); if (spooked) { msg('Kala säikähti<small>laske perho kalan vasemmalle puolelle, älä päälle</small>'); taskEvent('lose'); }
    hint('Perho ui virran mukana. Napauta, kun kala ottaa.', 3); hud(); }
  function flyUpdate(dt) {
    if (ph === 'fcast') { F.cyc += dt; if (pressT > 0) { pressT += dt; if (pressT >= .3) flyLand(); } return; }
    F.a += spot().cur(F.m) * dt; F.drag -= dt; const dry = S.bait === 'pintaperho';
    if (F.take) { F.take.t += dt; if (F.take.t > (dry ? 1.1 : .85)) { F.take.z.down = 8; F.take = null; S.stats.lost++; taskEvent('lose'); msg('Kala sylkäisi perhon', 'alert'); Sfx.lose(); } return; }
    if (mX(F.a, F.m) > W + 20) return toPrep(); if (F.drag < -1.6) { msg('Perho laahaa<small>uusi heitto</small>'); return toPrep(); }
    if (F.drag > 0) for (const z of RZ) { if (z.gone > 0 || z.down > 0 || !flyNear(z, 1)) continue; const fm = (FM[S.bait] || {})[z.key], p = 1.6 * (fm != null ? fm : .5) * (FLYTOD[TOD[scTod].id][S.bait] || 1) * (SP[z.key].take || 1);
      if (Math.random() < p * dt) { F.take = { z, t: 0 }; const x = mX(F.a, F.m), y = mY(F.m), s = scl(F.m); ring(x, y, 34 * s, .7); spray(x, y, 8, 110 * s); Sfx.bite(); buzz([50, 30, 50]); hint(dry ? 'Kala otti: odota hetki ja napauta!' : 'Kala otti: napauta heti!', 4); break; } }
    else hint('Perho laahaa: napauta korjataksesi siimaa', 3);
  }
  function flyDraw(tt) { const { lg } = Art;
    RZ.forEach(z => { if (z.gone > 0) return; const x = mX(z.a, z.m), y = mY(z.m), k = scl(z.m) * (.8 + Math.min(z.w, 4.5) * .5); g.fillStyle = `rgba(8,40,52,${z.down > 0 ? .1 : .26})`; g.beginPath(); g.ellipse(x, y, 13 * k, 3.2 * k, 0, 0, TAU); g.fill(); });
    if (ph === 'fcast') { const v = flyMark(), fx = mX(F.a, F.len), fy = mY(F.len), s = scl(F.len), bx = W * .9, by = H * .14, e = v * v * (3 - 2 * v), x = bx + (fx - bx) * e, y = by + (fy - 34 * s - by) * e; // siima heilahtaa taakse ja eteen
      g.fillStyle = 'rgba(4,30,40,.3)'; g.beginPath(); g.ellipse(fx, fy, 9 * s, 2.8 * s, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,225,74,.9)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(fx, fy, 15 * s, 4.6 * s, 0, 0, TAU); g.stroke();
      g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill();
      const bw = Math.min(230, W - 150), bx2 = 122 + (W - 134 - bw) / 2, by2 = H * .845; g.fillStyle = 'rgba(8,36,46,.85)'; Art.rr(g, bx2 - 8, by2 - 24, bw + 16, 44, 12); g.fill(); g.strokeStyle = 'rgba(242,193,78,.8)'; g.lineWidth = 1.5; g.stroke();
      g.font = '700 10px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,244,220,.8)'; g.fillText(`ILMAHEITTO · SIIMAA ${n1(F.len)} M`, bx2, by2 - 14);
      g.fillStyle = '#2a4a56'; Art.rr(g, bx2, by2 - 5, bw, 16, 8); g.fill(); g.fillStyle = lg(g, bx2 + bw * .76, 0, bx2 + bw, 0, [[0, '#4cc35c'], [.6, '#7dff8a'], [1, '#ffe14a']]); Art.rr(g, bx2 + bw * .76, by2 - 5, bw * .24, 16, 8); g.fill(); g.strokeStyle = '#1a0f06'; g.lineWidth = 1.5; Art.rr(g, bx2, by2 - 5, bw, 16, 8); g.stroke();
      const mx = bx2 + bw * v; g.fillStyle = '#fff'; g.strokeStyle = '#1a0f06'; g.lineWidth = 2; Art.rr(g, mx - 4, by2 - 10, 8, 26, 4); g.fill(); g.stroke();
      return { target: [x, y], sag: -H * .06 * Math.sin(v * Math.PI), bend: .5 * Math.abs(Math.cos(v * Math.PI)) }; }
    const x = mX(F.a, F.m), y = mY(F.m), s = scl(F.m); g.fillStyle = S.bait === 'pintaperho' ? '#fff4dc' : 'rgba(255,244,220,.55)'; g.beginPath(); g.arc(x, y - 1, 2.4 * s + 1.2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, y, 6 * s, 1.9 * s, 0, 0, TAU); g.stroke();
    if (F.drag < 0) { g.beginPath(); g.moveTo(x - 14 * s, y - 5 * s); g.lineTo(x, y); g.lineTo(x - 14 * s, y + 5 * s); g.stroke(); }
    return { target: [x, y], sag: H * .015, bend: F.take ? .5 : 0 }; }
  function flyGauge(now) { const c = $('gauge'), q = c.getContext('2d'), w = 168, h = 248, { lg } = Art, td = FLYTOD[TOD[scTod < 0 ? 0 : scTod].id], best = (spot().flies || ['pintaperho', 'nymfi']).slice().sort((a, b) => td[b] - td[a])[0], dry = S.bait === 'pintaperho';
    q.clearRect(0, 0, w, h); q.save(); Art.rr(q, 0, 0, w, h, 14); q.clip(); q.fillStyle = lg(q, 0, 0, 0, 64, [[0, '#8cc4e8'], [1, '#d9ecf2']]); q.fillRect(0, 0, w, 64); q.fillStyle = lg(q, 0, 64, 0, h, [[0, '#7fbccb'], [.5, '#2f8298'], [1, '#0f4a5a']]); q.fillRect(0, 64, w, h - 64);
    q.fillStyle = 'rgba(40,30,10,.75)'; for (let i = 0; i < Math.round(td.rise * 7); i++) { q.beginPath(); q.arc((i * 41 + 13) % w, 12 + (i * 17 % 40), 2.4, 0, TAU); q.fill(); } // hyönteisiä ilmassa: mitä enemmän, sitä vilkkaammin kalat nousevat
    const fy = dry ? 62 : 112; q.strokeStyle = 'rgba(255,255,255,.9)'; q.lineWidth = 1.8; q.beginPath(); q.moveTo(14, 26); q.quadraticCurveTo(60, 52, 84, fy); q.stroke(); q.fillStyle = dry ? '#fff4dc' : '#8a6a3a'; q.beginPath(); q.ellipse(88, fy, 13, 6, 0, 0, TAU); q.fill(); q.strokeStyle = '#1a0f06'; q.lineWidth = 2; q.stroke();
    q.fillStyle = 'rgba(4,18,24,.62)'; q.fillRect(0, h - 58, w, 58); q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillStyle = '#fff4dc'; q.font = '600 17px "Barlow Semi Condensed", Arial, sans-serif'; q.fillText('Nyt paras perho', 8, h - 41); q.fillStyle = '#ffe14a'; q.font = '700 22px "Barlow Semi Condensed", Arial, sans-serif'; q.fillText(BAITS[best].long.toLowerCase(), 8, h - 17); q.restore(); gaugeDirty = false; }
  function lureHit() { Sfx.bite(); buzz([50, 30, 50]); strike(); } // uistimeen kala tarttuu itse, kun uistin liikkuu
  /* ---- väsytys: lajikohtainen tilakone ---- */
  function fightInit(key, w) { const st = STYLE[key] || STYLE.sarki, k = clamp(.35 + .9 * w / line(), .35, 2.4); return { key, k, w, st, d: 3 + F.m, d0: 3 + F.m, T: .35, s: 1, run: false, timer: st.calm[0], runAge: 0, over: 0, slack: 0, tear: 0, dir: 1, done: null, lineOut: false, air: 0, ev: null, ax: 0, g: (!spot().fly && LINES[S.line].grace) || .85 }; } // g: kauanko siima kestää ylikiristystä
  function fightTick(f, pull, dt) {
    const R = Math.random; f.timer -= dt; f.lineOut = false; f.ev = null;
    if (f.timer <= 0) { f.run = !f.run; f.dir = R() < .5 ? -1 : 1; const r = f.run ? f.st.run : f.st.calm; f.timer = (r[0] + R() * (r[1] - r[0])) * (f.run ? (.45 + .55 * f.s) : (1.3 - .3 * f.s)); f.runAge = 0; if (f.run) f.ev = 'run'; }
    f.runAge = f.run ? f.runAge + dt : 0;
    const p = f.air > 0 ? 0 : f.run ? (.5 + .5 * f.k) * f.st.rp * (.35 + .65 * f.s) * Math.min(1, .25 + f.runAge / .4) : f.st.cp * f.k;
    const ceil = .92 + Math.max(0, p - 1.5) * .22 + (f.run && f.air <= 0 ? Math.max(0, f.k - 1.2) * .2 * (.35 + .65 * f.s) : 0); // siimalle liian vahva kala kiristää yli rajan, vaikka päästäisit
    if (f.st.spike && !f.run && R() < f.st.spike * dt * (.4 + .6 * f.s)) { f.T += .22 + .08 * f.k; f.run = true; f.timer = .55; f.runAge = .25; f.dir = -f.dir; f.ev = 'spike'; } // hauen päänpudistus: nykäys ja äkkisyöksy
    if (f.st.jump && f.run && f.air <= 0 && f.s > .2 && R() < f.st.jump * dt) { f.T = Math.max(0, f.T - .5); f.air = .7; f.ev = 'jump'; } // taimenen hyppy: siima löystyy
    if (f.air > 0) { f.air = Math.max(0, f.air - dt); if (f.air === 0 && f.T < .22) { f.ev = 'shake'; if (R() < .3) f.done = 'shook'; } }                 // löysällä siimalla alas tullut kala ravistaa koukkua
    if (f.st.down) f.ax += (f.run && f.air <= 0 ? f.st.down * (.4 + .6 * f.s) : pull ? -f.st.down * .9 : 0) * dt; // lohi: syöksy vie alavirtaan, veto tauolla tuo takaisin
    if (pull) { f.T += (.48 + p * .85) * dt; f.d -= (2.6 / (.7 + .5 * f.k)) * (f.run ? .25 : 1) * (f.T > 1 ? .4 : 1) * dt; }
    else { const dT = p * .9 - .8; if (dT > 0 && f.T + dT * dt >= ceil) { f.T = f.T > ceil ? Math.max(ceil, f.T - 1.3 * dt) : ceil; f.d += p * 1.1 * dt; f.lineOut = true; } else { f.T += dT * dt; if (f.run) { f.d += p * .6 * dt; f.lineOut = true; } } }
    f.T = clamp(f.T, 0, 1.2); f.d = Math.min(f.d, f.d0 + 6);
    f.s = Math.max(0, f.s - dt * (.05 + .22 * f.T) / (.6 + .6 * f.k) / (.42 + 1.15 * Math.min(f.w, 6)) * (f.st.drain || 1)); // iso kala jaksaa pitkään
    if (f.T >= 1) f.over += dt; else f.over = Math.max(0, f.over - dt * .6);
    if (f.T < .06 && f.s > .15) f.slack += dt; else f.slack = Math.max(0, f.slack - dt);
    const landS = S.own.haavi ? .6 : .4;
    if (f.st.soft) { if (f.T > .85) f.tear += dt; else f.tear = Math.max(0, f.tear - dt * .6); if (f.tear > .9) f.done = 'tore'; } // pehmeä suu: liika kiristys repii koukun
    if (f.done) return; if (f.over > f.g) f.done = 'snap'; else if (f.slack > 2.4) f.done = 'off'; else if (f.d <= 3) { if (f.s <= landS) f.done = 'landed'; else f.d = 3.5; }
  }
  function strike() {
    const b = F.bite, sp = SP[b.key]; F.baitUsed = S.bait; { const hd = isLure() ? (F.ld || .1) : S.depth; F.hit = { zone: spot().zone(F.a, F.m), moving: !!b.mv, onBottom: hd >= spot().bottom(F.a, F.m) - .06, m: F.m, depth: Math.min(hd, spot().bottom(F.a, F.m)) }; } useBait(); Sfx.strike(); buzz(40);
    fish = { key: b.key, name: sp.name, w: b.w, v: Math.max(.05, r2(b.w * sp.price)) }; F.bite = null; spray(mX(F.a, F.m), mY(F.m), 14, 180 * scl(F.m));
    if (fish.w < DIRECT) { ph = 'lift'; t = 0; F.from = [mX(F.a, F.m), mY(F.m)]; hint(''); hud(); return; }
    fs = fightInit(fish.key, fish.w); ph = 'fight'; t = 0; holding = true; F.snd = 0; $('fight').hidden = false; fs.seen = false; $('tFish').textContent = fs.k > 1.5 ? 'painaa hurjasti!' : fs.k > 1 ? 'painava kala' : 'kala koukussa'; msg('Kiinni on!'); hint('Paina: vedä · Päästä: löysää', 2); hud();
  }
  function caught() {
    const was = readyIds(); S.bucket.push({ key: fish.key, w: fish.w, v: fish.v }); S.stats.fish++; const j = S.J[fish.key] || (S.J[fish.key] = { n: 0, w: 0 }), rec = fish.w > j.w, first = j.n === 0; j.n++;
    if (rec) Object.assign(j, { w: fish.w, spot: S.spot, bait: F.baitUsed || S.bait, depth: F.hit && F.hit.depth != null ? Math.round(F.hit.depth * 10) / 10 : S.depth });
    msg(`${fish.name} ${fmtG(fish.w)}<small>arvo ${fmt(fish.v)}${first ? ' · uusi laji päiväkirjaan' : rec ? ' · uusi ennätys' : ''}</small>`, fish.v >= 5 ? 'alert' : 'pop', false, 4200); // saaliin tiedot ehtii lukea rauhassa Sfx.land(fish.v >= 5); if (fish.v >= 5) { Fx.coins(Math.min(40, 10 + Math.round(fish.v / 2))); buzz([40, 50, 80]); }
    ph = 'pause'; t = 0; pause = 1.15; hint('');
    const h = F.hit || {}; taskEvent('catch', { key: fish.key, w: fish.w, lure: !!(BAITS[F.baitUsed] && BAITS[F.baitUsed].lure), bait: F.baitUsed, depth: h.depth != null ? h.depth : S.depth, moving: h.moving, onBottom: h.onBottom, zone: h.zone, m: h.m, tod: TOD[scTod].id, fight: F.ft || 0, rec, first }, readyIds().filter(id => !was.includes(id)).map(id => 'Tehtävä valmis: ' + tdef(id).t));
    hud(); save();
  }
  /* ---- Pyydykset: katiska ja verkot ---- */
  let trapAim = false, netAim = false, haul = null, haulFx = [], netReady = false, lift = null; const trapSel = { bait: 'dug', n: 5, taky: 0 }, HR = TOD_SECS / 6; // tunti peliaikaa sekunteina
  const hrTxt = sec => { const h = Math.floor(Math.max(0, sec) / HR); return h < 1 ? 'alle tunnin' : h < 24 ? h + ' h' : `${Math.floor(h / 24)} vrk ${h % 24} h`; };
  const poisson = m => { const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
  const capAt = (sp, key, z) => { const c = sp.cap[key], f = SP[key]; return Math.min(f.max, c ? (c[z] != null ? c[z] : (c._ || f.max)) : f.max); };
  function pickKey(wts) { let sum = 0; for (const k in wts) sum += wts[k]; if (sum <= 0) return null; let u = Math.random() * sum; for (const k in wts) { if (u < wts[k]) return k; u -= wts[k]; } return Object.keys(wts)[0]; }
  function trapRoll() { // katiskan saalis lasketaan tunti kerrallaan: syötit tuovat ensin pikkukalaa, ja pikkukalat ja täkyt houkuttelevat ajan kanssa petoja
    const T = S.trap, sp = SPOTS[T.spot], z = sp.zone(T.a, T.m), D = sp.bottom(T.a, T.m), el = Math.min(1920, Math.max(0, S.clock - T.t0)), late = Math.min(1, el / 960), out = [];
    const wt = tab => { const w = {}; for (const k in sp.fish) { const f = SP[k], zt = sp.fish[k], zm = zt[z] != null ? zt[z] : (zt._ || 0); if (zm && tab[k] && !(f.minD && D < f.minD)) w[k] = zm * Math.sqrt(f.base || .01) * tab[k]; } return w; };
    const wB = wt(T.bait === 'taikina' ? TRAP.taikina : TRAP.worm), wE = wt(TRAP.tyhja), wP = wt(TRAP.taky);
    const add = (k, big) => { const f = SP[k], cap = Math.max(f.min, Math.min(capAt(sp, k, z), big ? (k === 'hauki' ? 5 : 3) : 1.5)), lo = big ? Math.min(cap, Math.max(f.min, Math.min(.3, cap * .6))) : f.min, ex = big ? 1.6 : Math.max(.9, f.skew - late * .8); // pitkä aika vedessä tuo vähän isompaa kalaa
      const c = { key: k, w: Math.round((lo + (cap - lo) * Math.pow(Math.random(), ex)) * 1000) / 1000 }; if (big) c.big = 1; out.push(c); return c; };
    let bait = T.n, small = T.taky * 1.5, pred = 0;
    for (let sec = HR; sec <= el + 1e-6 && out.length < 12; sec += HR) { // tunti kerrallaan
      const k1 = pickKey(bait > 0 ? wB : wE); if (k1 && Math.random() < (bait > 0 ? .34 * (T.bait === 'moto' ? 1.25 : 1) : .055)) { const c = add(k1); if (bait > 0) bait--; if (c.w <= .2) small++; } // jokainen syötti houkuttelee suunnilleen yhden kalan
      if (pred < 3 && small > 0 && Math.random() < .035 * Math.min(small, 5)) { const k2 = pickKey(wP); if (k2) { add(k2, true); pred++; } } } // pikkukalat ja täkyt houkuttelevat petoja
    if (el >= 240 && T.n > 0 && Math.random() < .14 + .1 * late) { const k3 = pickKey(wB); if (k3) { const m = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < m && out.length < 14; i++) add(k3); out.school = k3; } } // joskus kokonainen parvi ui sisään
    return out; }
  function keepFish(list, how) { let kg = 0, v = 0; list.forEach(c => { const f = SP[c.key], val = Math.max(.05, r2(c.w * f.price)); S.bucket.push({ key: c.key, w: c.w, v: val }); kg += c.w; v += val; S.stats.fish++; const j = S.J[c.key] || (S.J[c.key] = { n: 0, w: 0 }); j.n++; if (c.w > j.w) Object.assign(j, { w: c.w, spot: S.spot, bait: how, depth: 0 }); });
    return { n: list.length, kg: r2(kg), v: r2(v), kinds: new Set(list.map(c => c.key)).size }; }
  const fishRows = list => `<div class="flist">${list.map(c => `<div class="frow"><span>${SP[c.key].name}</span><span>${fmtG(c.w)}</span><span>${fmt(Math.max(.05, r2(c.w * SP[c.key].price)))}</span><i></i><i></i></div>`).join('')}</div>`;
  function trapPanel() {
    if (!(ph === 'prep' || ph === 'aim2')) return toast('Pyydyksiä voi käsitellä heittojen välissä.'); Sfx.init(); Sfx.click(); ph = 'prep';
    const T = S.trap, N = S.net, here = x => x && x.spot === S.spot, owned = ['dug', 'moto', 'toukka', 'taikina'].filter(b => S.inv[b] > 0), nt = takyList().length;
    if (!owned.includes(trapSel.bait)) trapSel.bait = owned[0] || 'dug'; trapSel.n = clamp(trapSel.n, 0, Math.min(10, S.inv[trapSel.bait] || 0)); trapSel.taky = clamp(trapSel.taky, 0, Math.min(3, nt));
    const step = (id, v, lbl) => `<div class="step"><button data-st="${id}:-1" aria-label="Vähemmän">−</button><b>${v}</b><button data-st="${id}:1" aria-label="Enemmän">+</button><span>${lbl}</span></div>`;
    let h = '<h2>Pyydykset</h2>';
    if (S.own.katiska) { h += `<h3>Katiska</h3>`;
      if (!T) h += spot().fly ? '<p class="note">Virta on täällä liian kova katiskalle.</p>' : `<p>Katiska heitetään veteen enintään ${TRAP_REACH} metrin päähän, jotta sen saa vielä nostettua. Syötit tuovat ensin pikkukalaa, suunnilleen yhden kalan syöttiä kohti. Pikkukalat ja täkykalat houkuttelevat ajan kanssa petoja, joten pitkä aika vedessä voi tuoda ison saaliin.</p>
        ${owned.length ? `<div class="tabs small wrap">${owned.map(b => `<button data-tb="${b}" class="${b === trapSel.bait ? 'on' : ''}">${BAITS[b].name} (${S.inv[b]})</button>`).join('')}</div>${step('n', trapSel.n, 'syöttiä kuppiin')}` : '<p class="note">Sinulla ei ole syöttejä kuppiin. Tyhjäänkin katiskaan ui joskus kala.</p>'}
        ${nt ? step('taky', trapSel.taky, `täkykalaa sisään (sinulla ${nt})`) : `<p class="note">Täkykaloja ei ole. Alle ${fmtG(TAKY_MAX)} painavan kalan voi merkitä täkyksi saalislistasta.</p>`}
        <button class="btn" id="trapSet">Heitä katiska veteen</button>`;
      else if (here(T)) h += `<p>Katiska on ollut vedessä ${hrTxt(S.clock - T.t0)}. ${T.n ? `Kuppiin laitettiin ${T.n} syöttiä (${BAITS[T.bait].name.toLowerCase()})` : 'Kuppi jäi tyhjäksi'}${T.taky ? ` ja sisään ${T.taky} täkykalaa` : ''}.</p><button class="btn" id="trapLift">Koe katiska</button>`;
      else h += `<p>Katiska on paikassa <b>${SPOTS[T.spot].name}</b>, vedessä ${hrTxt(S.clock - T.t0)}. Käy kokemassa se siellä.</p>`; }
    if (S.own.verkot) { h += '<h3>Kalaverkot</h3>';
      if (!N) h += spot().boat ? `<p>Verkot lasketaan veneestä valitsemaasi suuntaan. Ne voi kokea aikaisintaan puolen vuorokauden kuluttua, eli kun vuorokaudenaika on vaihtunut kahdesti (noin 8 minuuttia kalastusta). Pidempi aika tuo vähän enemmän kalaa.</p><button class="btn" id="netSet">Laske verkot · lupamaksu ${fmt(NET_FEE)}</button>` : '<p class="note">Verkot lasketaan veneestä. Souda ensin järvelle.</p>';
      else if (here(N)) { const el = S.clock - N.t0, left = NET_SOAK - el; h += left > 0 ? `<p>Verkot ovat olleet vedessä ${hrTxt(el)}. Ne voi kokea aikaisintaan ${Math.ceil(left / HR)} tunnin kuluttua (noin ${Math.max(1, Math.ceil(left / 60))} min kalastusta).</p><button class="btn" disabled>Verkot pyytävät vielä</button>` : `<p>Verkot ovat olleet vedessä ${hrTxt(el)}. Nyt ne voi kokea: verkko nousee veneeseen, kun pidät sormea ruudulla.</p><button class="btn" id="netLift">Koe verkot</button>`; }
      else h += `<p>Verkot ovat paikassa <b>${SPOTS[N.spot].name}</b>, vedessä ${hrTxt(S.clock - N.t0)}. Käy kokemassa ne siellä.</p>`; }
    panel(h + '<p class="note">Aika kuluu vain kalastaessa, ei kaupassa tai valikoissa. Pyydyksen saalis menee saaliisiisi ja päiväkirjaan.</p><button class="btn ghost" id="close">Takaisin kalaan</button>');
    const q = sel => $('modalBody').querySelectorAll(sel);
    q('[data-tb]').forEach(b => b.onclick = () => { trapSel.bait = b.dataset.tb; trapSel.n = 5; trapPanel(); });
    q('[data-st]').forEach(b => b.onclick = () => { const [id, dv] = b.dataset.st.split(':'); trapSel[id] += +dv; trapPanel(); });
    if ($('trapSet')) $('trapSet').onclick = () => { Sfx.click(); closePanel(); trapAim = true; ph = 'prep'; t = 0; hud(); prepHint(); };
    if ($('trapLift')) $('trapLift').onclick = () => { const T = S.trap, got = T.broken ? [] : trapRoll(), from = [mX(T.a, T.m), mY(T.m)]; S.trap = null; if (T.broken) delete S.own.katiska; const r = keepFish(got, 'katiska'); Sfx.click(); closePanel(); // saalis on jo tallessa: nosto vain näyttää sen
      lift = { got, r, from, broken: !!T.broken, m: T.m, t: 0, t1: .7 + .2 * T.m, t2: 2.1, up: false, snd: 0, show: got.slice().sort((a, b) => b.w - a.w) }; ph = 'tlift'; t = 0; holding = false; F = null; hint('Katiska nousee…'); hud(); save(); };
    if ($('netSet')) $('netSet').onclick = () => { if (S.money < NET_FEE - 1e-9) return toast(`Lupamaksu on ${fmt(NET_FEE)}. Raha ei riitä.`); Sfx.click(); closePanel(); netAim = true; ph = 'prep'; t = 0; hud(); prepHint(); };
    if ($('netLift')) $('netLift').onclick = () => { Sfx.click(); closePanel(); startHaul(); };
  }
  function trapResult() { const { got, r } = lift, pr = got.filter(c => c.big).length, sc = got.school, broken = lift.broken; lift = null; ph = 'prep'; t = 0;
    if (broken) { Sfx.lose(); hud(); save(); panel(`<h2>Järven vanhin rikkoi katiskasi</h2><div class="giftbox">${ic('vanhin')}</div><p>Katiska on revitty muusiksi ja kalat ovat poissa. Kehikko on väännetty kasaan, ja verkossa on reikä, josta mahtuisi saapas läpi.</p><p>Koukusta karannut Järven vanhin kävi kostamassa. Se taitaa muistaa sinut.</p><p class="note">Uuden katiskan saa kyläkaupasta.</p><button class="btn" id="toShop">Kyläkauppaan</button><button class="btn ghost" id="close">Takaisin kalaan</button>`); $('toShop').onclick = () => shop(); return; }
    Sfx.land(r.v >= 5); if (r.v >= 5) Fx.coins(Math.min(40, 8 + Math.round(r.v)));
    panel(`<h2>Katiska koettu</h2>${got.length ? `${fishRows(got.slice().sort((a, b) => b.w - a.w))}<p style="text-align:center">${r.n} ${r.n === 1 ? 'kala' : 'kalaa'}, ${fmtG(r.kg)}, arvo ${fmt(r.v)}.</p>${sc ? `<p class="note" style="text-align:center">Kokonainen parvi ui sisään: ${SP[sc].part}.</p>` : ''}${pr ? `<p class="note" style="text-align:center">Pikkukalat houkuttelivat katiskaan ${pr === 1 ? 'pedon' : 'petoja'}.</p>` : ''}` : '<p style="text-align:center">Katiska oli tyhjä. Syötit kupissa, täkykalat ja pidempi aika vedessä auttavat. Kokeile myös toista kohtaa.</p>'}${full() ? `<p class="note">${holdName()} on täynnä. Myy saalis kaupassa.</p>` : ''}<button class="btn" id="again">Heitä katiska uudelleen</button><button class="btn ghost" id="close">Takaisin kalaan</button>`);
    $('again').onclick = () => trapPanel(); taskEvent('trap', r); save(); }
  function liftUpdate(dt) { const L = lift; L.t += dt; L.snd -= dt; const x0 = W * .58, y0 = mY(1.1);
    if (L.t < L.t1) { if (L.snd <= 0) { L.snd = .16; Sfx.ratchet(); } } // vedetään narusta lähemmäs
    else if (L.t < L.t1 + L.t2) { if (!L.splash) { L.splash = 1; Sfx.splash(true); ring(x0, y0, 80, 1); spray(x0, y0, 22, 260); buzz(30); } if (L.snd <= 0) { L.snd = .11; spray(x0 + (Math.random() - .5) * Math.min(W * .5, 210), y0 - 4, 2, 60); } } // vesi valuu katiskasta
    else if (!L.up) { L.up = true; const n = L.got.length; if (L.broken) { msg('Katiska on rikki!<small>napauta</small>', 'alert', true); hint('Napauta: jatka'); Sfx.snap(); buzz([60, 40, 120]); } else msg(n ? `${n} ${n === 1 ? 'kala' : 'kalaa'}!<small>napauta nähdäksesi saaliin</small>` : 'Tyhjä katiska', n ? 'alert' : 'pop', true); hint('Napauta: jatka'); if (n) { Sfx.land(false); buzz([30, 40, 30]); } else Sfx.lose(); }
    else if (L.t > L.t1 + L.t2 + 6) { $('msg').innerHTML = ''; trapResult(); } }
  function drawLift(tt) { const L = lift, x0 = W * .58, y0 = mY(1.1), cw = Math.min(W * .56, 236), chh = cw * .64, ks = clamp(W / 390, .9, 1.4);
    if (L.t < L.t1) { const q = L.t / L.t1, e = q * q * (3 - 2 * q), x = L.from[0] + (x0 - L.from[0]) * e, y = L.from[1] + (y0 - L.from[1]) * e, k = (scl(L.m) + (1 - scl(L.m)) * e) * 1.9 * ks; // pullo liukuu rantaan, vana perässä
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 20 * k, y - 8 * k); g.lineTo(x, y); g.lineTo(x + 20 * k, y - 8 * k); g.stroke(); g.beginPath(); g.ellipse(x, y + 1, 11 * k, 3 * k, 0, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(W * .9, H * 1.02); g.stroke();
      g.save(); g.translate(x, y); g.rotate(.9); g.fillStyle = '#fbfbf6'; g.strokeStyle = '#3d4852'; g.lineWidth = 1.2; Art.rr(g, -6 * k, -18 * k, 12 * k, 21 * k, 3.5 * k); g.fill(); g.stroke(); g.fillStyle = '#f2a020'; g.fillRect(-6 * k, -11 * k, 12 * k, 5.5 * k); g.fillStyle = '#e2452f'; g.fillRect(-3.4 * k, -22.5 * k, 6.8 * k, 5 * k); g.restore(); return; }
    const q = Math.min(1, (L.t - L.t1) / L.t2), e = 1 - Math.pow(1 - q, 2.2), top = y0 + 8 - e * (chh + 18) + (q >= 1 ? Math.sin(tt * 2.4) * 2 : 0), lx = x0 - cw / 2, n = L.show.length;
    const PB = L.broken && [[0, .14], [.3, 0], [.6, .12], [1, -.06], [.93, .5], [1.03, .98], [.6, .86], [.33, 1.06], [.02, .9], [.09, .5]].map(p => [lx + p[0] * cw, top + p[1] * chh]), // rikottu katiska: kehikko vääntynyt ja verkossa ammottaa reikä
      HB = L.broken && Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, r = chh * (.17 + .2 * Math.abs(Math.sin(i * 1.9 + .7))); return [lx + cw * .56 + Math.cos(a) * r * 1.3, top + chh * .5 + Math.sin(a) * r]; }),
      pth = P => { P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    const body = () => { if (PB) { g.beginPath(); pth(PB); } else Art.rr(g, lx, top, cw, chh, chh * .22); }, mesh = al => { g.save(); body(); if (HB) pth(HB); g.clip('evenodd'); g.strokeStyle = `rgba(223,233,240,${al})`; g.lineWidth = 1.3; for (let i = -8; i <= 16; i++) { g.beginPath(); g.moveTo(lx + i * 20, top - 4); g.lineTo(lx + i * 20 + chh * .62, top + chh + 4); g.stroke(); g.beginPath(); g.moveTo(lx + i * 20 + chh * .62, top - 4); g.lineTo(lx + i * 20, top + chh + 4); g.stroke(); } g.restore(); };
    g.save(); g.beginPath(); g.rect(0, y0, W, H - y0); g.clip(); g.globalAlpha = .28; g.fillStyle = 'rgba(8,36,46,.8)'; body(); g.fill(); mesh(.5); g.restore(); // veden alla oleva osa häämöttää
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x0, y0 + 1, cw * .6 + Math.sin(tt * 5) * 4, 7, 0, 0, TAU); g.stroke();
    g.save(); g.beginPath(); g.rect(0, 0, W, y0 + 1); g.clip(); // veden päällä: naru, kehikko, kalat ja verkko
    const hx = x0 + cw * .1, hy = top - 44; g.strokeStyle = '#d9c9a0'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx + cw * .2, top + 2); g.lineTo(hx, hy); g.lineTo(lx + cw * .8, top + 2); g.moveTo(hx, hy); g.lineTo(W * .96, hy - H * .16); g.stroke();
    g.fillStyle = 'rgba(10,44,54,.55)'; body(); if (HB) pth(HB); g.fill('evenodd');
    const cols = n > 8 ? 4 : n > 3 ? 3 : Math.max(1, n), rows = Math.max(1, Math.ceil(n / cols));
    g.save(); body(); g.clip(); L.show.forEach((c, i) => { const col = i % cols, row = Math.floor(i / cols), fx = lx + cw * (.16 + .68 * (cols === 1 ? .5 : col / (cols - 1))) + ((row % 2) ? cw * .05 : -cw * .03), fy = top + chh * (rows === 1 ? .52 : .26 + .5 * row / (rows - 1)), len = clamp(34 + Math.sqrt(c.w * 1000) * 3.3, 34, cw * .8);
      fishAt(fx, fy + Math.sin(tt * 5 + i * 1.7) * 2.5, c.key, len, Math.sin(tt * 7 + i * 2.1) * (q >= 1 ? .16 : .3), 1, i % 2 ? -1 : 1); }); g.restore();
    mesh(.5); g.strokeStyle = '#8fa0aa'; g.lineWidth = 4; body(); g.stroke(); g.strokeStyle = '#f2c14e'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(lx + 2, top + chh * .16); g.lineTo(lx + cw * .2, top + chh * .5); g.lineTo(lx + 2, top + chh * .84); g.stroke();
    if (HB) { const cx = lx + cw * .56, cy = top + chh * .5; g.strokeStyle = '#dfe9f0'; g.lineWidth = 1.8; g.beginPath(); pth(HB); g.stroke(); g.lineWidth = 1.3; HB.forEach((p, i) => { if (i % 2) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (cx - p[0]) * .5 + Math.sin(tt * 3 + i) * 1.5, p[1] + (cy - p[1]) * .5 + 6); g.stroke(); } }); }
    g.restore(); }
  function aimPlace() { // katiskan heitto (suunta ja voima) ja verkkojen lasku (suunta)
    if (netAim) { if (ph !== 'prep' || t < .2) return; if (S.money < NET_FEE - 1e-9) { netAim = false; prepHint(); return toast('Lupamaksuun ei riitä raha.'); }
      S.money = r2(S.money - NET_FEE); S.net = { spot: S.spot, a: clamp(dir, -.85, .85), t0: S.clock }; netAim = false; S.log.push([mins(), 'Verkkolupa']); Sfx.splash(true); for (let m = 3; m <= 13; m += 2.5) ring(mX(S.net.a, m), mY(m), 30 * scl(m), .9);
      msg(`Verkot laskettu<small>lupamaksu ${fmt(NET_FEE)} · koe aikaisintaan puolen vuorokauden kuluttua</small>`); ph = 'pause'; t = 0; pause = 1.5; hint(''); hud(); save(); return; }
    if (ph === 'prep') { if (t < .2) return; ph = 'aim2'; t = 0; aimT = 0; Sfx.click(); hint(`Napauta: heiton voima (enintään ${TRAP_REACH} m)`); return; }
    if (ph === 'aim2') { if (t < .15) return; const m = clamp((.15 + .85 * pw) * TRAP_REACH, 1, TRAP_REACH), n = Math.min(trapSel.n, S.inv[trapSel.bait] || 0), tk = takyList().sort((a, b) => a.w - b.w).slice(0, trapSel.taky);
      if (n > 0) S.inv[trapSel.bait] -= n; tk.forEach(f => S.bucket.splice(S.bucket.indexOf(f), 1));
      S.trap = { spot: S.spot, a: dir, m, t0: S.clock, bait: trapSel.bait, n, taky: tk.length }; trapAim = false; const x = mX(dir, m), y = mY(m), k = scl(m); Sfx.splash(true); ring(x, y, 46 * k, .9); spray(x, y, 16, 200 * k);
      msg('Katiska on vedessä<small>koe se myöhemmin Pyydykset-napista</small>'); ph = 'pause'; t = 0; pause = 1.5; hint(''); hud(); save(); }
  }
  function startHaul() { // verkkojen saalis arvotaan nostettaessa: suunta ratkaisee, minkä rakenteiden yli verkko kulkee
    const N = S.net, sp = spot(), el = S.clock - N.t0, n = clamp(poisson(Math.min(6.5, 4.2 * Math.pow(Math.min(el, 1440) / NET_SOAK, .6))), 2, 8), list = []; // vähintään pari kalaa: lupamaksu ja odotus eivät mene hukkaan
    for (let i = 0; i < n; i++) { const pos = .06 + Math.random() * .9, m = 3 + 10 * pos, z = sp.zone(N.a, m), D = sp.bottom(N.a, m), wts = {};
      for (const k in sp.fish) { const f = SP[k], zt = sp.fish[k], zm = zt[z] != null ? zt[z] : (zt._ || 0); if (zm && NET[k] && !(f.minD && D < f.minD)) wts[k] = zm * Math.sqrt(f.base || .01) * NET[k]; }
      const k = pickKey(wts); if (!k) continue; const f = SP[k], cap = Math.max(f.min, Math.min(capAt(sp, k, z), 3.5)), lo = Math.min(cap, Math.max(f.min, Math.min(.25, cap * .5))); list.push({ key: k, w: Math.round((lo + (cap - lo) * Math.pow(Math.random(), 1.8)) * 1000) / 1000, pos }); }
    list.sort((a, b) => a.pos - b.pos); N.hauling = true; haul = { p: 0, list, i: 0, sum: { n: 0, kg: 0, v: 0, kinds: 0 }, got: [], snd: 0 }; haulFx = []; trapAim = netAim = false; ph = 'haul'; t = 0; holding = false; F = null; hint('Pidä sormea ruudulla: verkko nousee veneeseen'); hud(); save(); }
  function haulUpdate(dt) { const h = haul; if (holding) { h.p = Math.min(1, h.p + dt / 13); h.snd -= dt; if (h.snd <= 0) { h.snd = .2; Sfx.ratchet(); } }
    while (h.i < h.list.length && h.p >= h.list[h.i].pos) { const c = h.list[h.i++], r = keepFish([c], 'verkot'), x = mX(S.net.a, 2.6), y = mY(2.6); h.sum.n++; h.sum.kg = r2(h.sum.kg + r.kg); h.sum.v = r2(h.sum.v + r.v); h.got.push(c); haulFx.push({ key: c.key, w: c.w, t: 0, from: [x, y] }); spray(x, y, 14, 200); Sfx.land(false); buzz(30); msg(`${SP[c.key].name} ${fmtG(c.w)}`); hud(); }
    haulFx = haulFx.filter(f => (f.t += dt) < .75);
    if (h.p >= 1 && !haulFx.length) { const sm = h.sum; sm.kinds = new Set(h.got.map(c => c.key)).size; S.net = null; haul = null; ph = 'prep'; t = 0; holding = false; Sfx.land(sm.v >= 20); if (sm.v >= 20) Fx.coins(Math.min(40, 10 + Math.round(sm.v / 4)));
      panel(`<h2>Verkot koettu</h2>${h.got.length ? `${fishRows(h.got)}<p style="text-align:center">${sm.n} ${sm.n === 1 ? 'kala' : 'kalaa'}, ${fmtG(sm.kg)}, arvo ${fmt(sm.v)}.</p>` : '<p style="text-align:center">Verkot olivat tyhjät. Kokeile toista suuntaa tai pidempää aikaa.</p>'}${full() ? `<p class="note">${holdName()} on täynnä. Myy saalis kaupassa.</p>` : ''}<button class="btn" id="again">Laske verkot uudelleen · ${fmt(NET_FEE)}</button><button class="btn ghost" id="close">Takaisin kalaan</button>`);
      $('again').onclick = () => { if (S.money < NET_FEE - 1e-9) return toast(`Lupamaksu on ${fmt(NET_FEE)}. Raha ei riitä.`); Sfx.click(); closePanel(); netAim = true; ph = 'prep'; t = 0; hud(); prepHint(); }; taskEvent('net', sm); save(); } }
  function drawSets(tt) { const ks = clamp(W / 390, .9, 1.4); // vedessä olevat pyydykset: mehukattipullo katiskan merkkinä, verkon kohot ja lippukohot
    if (S.net && S.net.spot === S.spot) { const a = S.net.a, far = 3 + 10 * (haul ? 1 - haul.p : 1), near = haul ? 2.6 : 3; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(mX(a, near), mY(near)); g.lineTo(mX(a, far), mY(far)); g.stroke();
      for (let m = far; m >= near - .01; m -= .8) { const x = mX(a, m), y = mY(m) + Math.sin(tt * 2 + m) * .8, k = scl(m) * ks; g.fillStyle = '#e8842a'; g.strokeStyle = '#6a3206'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 5 * k, 2.8 * k, 0, 0, TAU); g.fill(); g.stroke(); }
      [near, far].forEach((m, i) => { if (haul && i === 0) return; const x = mX(a, m), y = mY(m), k = scl(m) * ks, sw = Math.sin(tt * 1.7 + i * 2) * 1.5 * k; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(x, y + 1, 9 * k, 2.6 * k, 0, 0, TAU); g.stroke(); g.strokeStyle = '#1b1208'; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sw, y - 30 * k); g.stroke(); g.fillStyle = '#e2452f'; g.beginPath(); g.moveTo(x + sw, y - 30 * k); g.lineTo(x + sw + 13 * k, y - 25 * k); g.lineTo(x + sw * .8, y - 20 * k); g.fill(); g.fillStyle = '#fbfbf6'; g.beginPath(); g.ellipse(x, y - 1, 4.5 * k, 3 * k, 0, 0, TAU); g.fill(); });
      if (haul) { const x = mX(a, near), y = mY(near); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(OX, H * .9); g.lineTo(x, y); g.stroke(); if (holding) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, 12 + Math.sin(tt * 9) * 3, 3.4, 0, 0, TAU); g.stroke(); } } }
    if (S.trap && S.trap.spot === S.spot) { const T = S.trap, x = mX(T.a, T.m), y = mY(T.m), k = scl(T.m) * 1.9 * ks, bob = Math.sin(tt * 2.1 + T.m) * 1.6;
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + 1, 11 * k, 3 * k, 0, 0, TAU); g.stroke(); g.save(); g.translate(x, y + bob); g.rotate(-.42 + Math.sin(tt * 1.5 + T.a) * .09);
      g.fillStyle = '#fbfbf6'; g.strokeStyle = '#3d4852'; g.lineWidth = 1.2; Art.rr(g, -6 * k, -18 * k, 12 * k, 21 * k, 3.5 * k); g.fill(); g.stroke(); g.fillStyle = '#f2a020'; g.fillRect(-6 * k, -11 * k, 12 * k, 5.5 * k); g.fillStyle = '#e2452f'; g.fillRect(-3.4 * k, -22.5 * k, 6.8 * k, 5 * k); g.restore(); } }
  const ring = (x, y, max, life) => rings.push({ x, y, r: 2, max, life, life0: life });
  function spray(x, y, n, pow) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2, s = pow * (.4 + Math.random() * .8); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + Math.random() * .4, r: 1 + Math.random() * 2.2, y0: y }); } }

  /* ---- ohjaus ---- */
  function down() {
    if (modalOpen) return; Sfx.init(); if (ph === 'haul') { holding = true; return; } if (ph === 'tlift') { if (lift.up) { $('msg').innerHTML = ''; trapResult(); } else if (lift.t > .4) lift.t = Math.max(lift.t, lift.t1 + lift.t2 - .25); return; } if (trapAim || netAim) return aimPlace(); if (isFly() && flyDown()) return;
    if (ph === 'prep') { if (!anyBait()) return toast('Syötit loppuivat. Kaiva matoja tai käy kaupassa.'); if (full()) return toast('Saalis ei mahdu enää mukaan. Myy se kaupassa.'); if (t < .2) return;
      ph = 'aim2'; t = 0; aimT = 0; Sfx.click(); hint('Napauta: heiton voima', 2); hud(); tip('power', 'Voimamittari ratkaisee, kuinka kauas koho lentää. Kohta pitää oppia kokeilemalla.'); }
    else if (ph === 'aim2') { if (t < .15) return; const m = clamp((.06 + .94 * pw) * (isLure() ? LURE_REACH : rod().reach) * (1 + (Math.random() - .5) * .06), .6, RANGE - .5);
      ph = 'fly'; t = 0; S.stats.casts++; F = { a: dir, m, pw, ld: .1, moving: 0, bite: null, dip: 0, dt: 0, tx: mX(dir, m), ty: mY(m) }; Sfx.cast(); hint(''); hud(); }
    else if (ph === 'float') { if (F.bite && F.bite.stage === 'dive') strike(); else holding = true; }
    else if (ph === 'fight') holding = true;
  }
  const up = () => { holding = false; if (isFly()) flyUp(); };
  function dig() { if (ph !== 'prep' || anyBait()) return; Sfx.init(); Sfx.dig(); ph = 'dig'; t = 0; digT = 2.4; hint(''); msg('Kaivetaan matoja…', 'pop', true); hud(); }

  /* ---- päivitys ---- */
  function update(dt) {
    t += dt; S.stats.secs += dt; S.clock += dt; if (RZ.length) risesUpdate(dt);
    birdT -= dt; if (birdT <= 0) { birdT = .3; const txt = Sfx.singing().slice(0, 2).map(n => '♪ ' + (SND_NAMES[n] || n)).join('\n'); if (txt !== birdS) { birdS = txt; $('birdLbl').textContent = txt; } }
    { const rdy = !!(S.net && S.clock - S.net.t0 >= NET_SOAK); if (rdy !== netReady) { netReady = rdy; if (rdy && ph !== 'haul') { if (S.net.spot === S.spot) toast('Verkot ovat olleet vedessä puoli vuorokautta: ne voi nyt kokea Pyydykset-napista.', 3600); hud(); } } }
    rings = rings.filter(r => { r.life -= dt; r.r += (r.max - r.r) * Math.min(1, dt * 3.5); return r.life > 0; });
    parts = parts.filter(p => { p.life -= dt; p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0 && p.y < p.y0 + 6; });
    if (ph === 'prep') { aimT += dt; const q = (aimT * .42) % 2; dir = -1 + 2 * (q < 1 ? q : 2 - q); }
    else if (ph === 'fcast' || ph === 'fdrift') flyUpdate(dt);
    else if (ph === 'aim2') { aimT += dt; const q = (aimT * .62) % 2; pw = q < 1 ? q : 2 - q; }
    else if (ph === 'fly') { if (t >= .7) { ph = 'float'; t = 0; const x = mX(F.a, F.m), y = mY(F.m), s = scl(F.m), D = spot().bottom(F.a, F.m); Sfx.splash(false); ring(x, y, 40 * s, .8); spray(x, y, 8, 100 * s); S.bottomSeen[S.spot] = Math.round(D * 10) / 10;
        taskEvent('cast', { m: F.m, a: F.a, pw: F.pw, zone: spot().zone(F.a, F.m), D });
        if (isLure()) tip('lure', 'Uistin: kelaa pitämällä sormea ruudulla. Kala tarttuu itse, kun uistin liikkuu. Uistimen syvyys näkyy mittarissa.', 1); else if (S.depth >= D - .05) tip('lying', 'Koukku on pohjassa: koho makaa. Pohjakalat tykkäävät, muut eivät.'); if (S.own.kaiku) tip('kaiku', 'Kaikuluotain: kaaret syvyysmittarissa ovat kaloja. Kaari on vihreä, kun koukku tai uistin on sen korkeudella.');
        if (S.own.kaiku) hint(sonarHint()); else hint(isLure() ? (BAITS[S.bait].dive ? 'Kelaa: vaappu sukeltaa. Tauolla se nousee pintaan.' : 'Kelaa: uistin nousee. Tauolla se painuu pohjaa kohti.') : S.stats.fish < 4 ? 'Odota tärppiä. Sormi ruudulla vetää kohoa lähemmäs.' : '', 2); hud(); } }
    else if (ph === 'float') {
      F.dt = dt; F.dip = Math.max(0, F.dip - dt); const b = F.bite, sp = spot(), x = mX(F.a, F.m), y = mY(F.m), s = scl(F.m);
      const pulling = holding && !(b && b.stage === 'dive');
      if (sp.cur && !(b && b.stage === 'dive')) { F.a += sp.cur(F.m) * dt; gaugeDirty = true; if (mX(F.a, F.m) > W + 26 * scl(F.m)) { if (!isLure()) msg('Virta vei kohon<small>syötti säilyi</small>'); return toPrep(); } } // koho menetetään vasta, kun se ajautuu ruudun ulkopuolelle
      if (pulling) { F.m -= (isLure() ? REEL : PULL) * dt; F.moving = Math.min(1, F.moving + dt * 3); F.snd = (F.snd || 0) - dt; if (F.snd <= 0) { F.snd = .16; Sfx.ratchet(); } gaugeDirty = true;
        if (!isLure() && S.depth >= sp.bottom(F.a, F.m) - .05 && Math.random() < .05 * dt) { const lu = isLure(); useBait(); loseLure(); return later(lu ? 'Uistin jäi pohjaan<small>nosta uintisyvyyttä</small>' : 'Koukku tarttui pohjaan<small>syötti meni</small>', Sfx.lose); } }
      else F.moving = Math.max(sp.cur ? .25 : 0, F.moving - dt * .8);
      if (isLure()) { const Lr = BAITS[S.bait], Db = sp.bottom(F.a, F.m); // uistin ui omalla tavallaan: uppoavat painuvat ja nousevat kelatessa, vaaput kelluvat ja sukeltavat kelatessa
        if (Lr.dive) { const tg = pulling ? Lr.dive : .1, dd = tg - F.ld; F.ld += Math.sign(dd) * Math.min(Math.abs(dd), (pulling ? .9 : .5) * dt); } else F.ld += pulling ? -Lr.rise * dt : Lr.sink * dt;
        F.ld = clamp(F.ld, .1, Math.max(.1, Db - (Lr.dive ? .14 : .05))); gaugeDirty = true; } // vaappu kulkee juuri pohjan yläpuolella, uppoava uistin lepää pohjassa
      if (F.m <= .5) { if (!isLure()) msg(spot().boat ? 'Koho veneellä' : 'Koho rannassa'); return toPrep(); }
      if (!b) startBite();
      else if (b.stage === 'nibble') { if (pulling) b.mv = true; b.t += dt * (pulling && SP[b.key].chase ? 2 : 1); b.next -= dt; gaugeDirty = true;
        if (pulling && !SP[b.key].chase && Math.random() < .9 * dt) { F.bite = null; return; }                 // arka kala säikähti liikettä
        if (b.next <= 0) { b.next = .32 + Math.random() * .3; F.dip = .24; Sfx.nibble(); buzz(8); ring(x, y, 18 * s, .45); }
        if (b.t >= b.dur) { b.stage = 'dive'; b.t = 0; Sfx.bite(); buzz([50, 30, 50]); ring(x, y, 46 * s, .7); spray(x, y, 8, 120 * s); if (S.stats.fish < 6) hint('Koho sukelsi: napauta!', 4); } }
      else { b.t += dt; if (b.t > b.win) { useBait(); S.stats.lost++; taskEvent('lose'); later('Kala söi syötin', Sfx.lose); } }
    }
    else if (ph === 'lift') { if (t >= .75) caught(); }
    else if (ph === 'fight') {
      fightTick(fs, holding, dt); F.m = clamp(fs.d - 3, .6, RANGE); gaugeDirty = true;
      if (!fs.seen && (F.m <= 3.6 || fs.air > 0)) { fs.seen = true; $('tFish').textContent = fish.name.toLowerCase(); if (STYLE[fish.key]) tip('f_' + fish.key, STYLE[fish.key].tip); }
      const x = mX(F.a, F.m), y = mY(F.m), s = scl(F.m);
      if (fs.ev === 'run') { Sfx.splash(false); spray(x, y, 12, 200 * s); ring(x, y, 44 * s, .7); buzz(30); }
      else if (fs.ev === 'spike') { msg('Pudistaa päätään!', 'alert'); Sfx.strike(); spray(x, y, 16, 240 * s); buzz([30, 20, 30]); }
      else if (fs.ev === 'shake') { msg('Ravistaa koukkua!', 'alert'); buzz(40); }
      else if (fs.ev === 'jump') { msg('Hyppy! Vedä perään!', 'alert'); Sfx.splash(true); spray(x, y, 22, 300 * s); ring(x, y, 60 * s, .8); buzz(60); }
      if (fs.st.down) { if (F.a0 == null) F.a0 = F.a; let na = F.a0 + fs.ax; if (na < -.9) { na = -.9; fs.ax = na - F.a0; } F.a = na; if (fs.run) fs.dir = 1;
        if (F.a > 1.04 && !fs.done) fs.done = 'down'; else if (F.a > .72 && !F.warned) { F.warned = 1; msg('Lohi pääsee alavirtaan!<small>vedä, kun se pysähtyy</small>', 'alert'); buzz(40); } else if (F.a < .45) F.warned = 0; }
      else if (fs.run) F.a = clamp(F.a + fs.dir * (fs.st.rp > 1.1 ? .6 : .4) * dt, -.95, .95);
      F.snd -= dt; if (F.snd <= 0) { if (fs.T >= .97) { Sfx.warn(); F.snd = .13; buzz(15); } else if (holding) { Sfx.ratchet(); F.snd = fs.run ? .12 : .07; } else if (fs.lineOut) { Sfx.drag(); F.snd = .08; } else F.snd = .05; }
      $('needle').style.left = clamp(fs.T / 1.2, 0, 1) * 100 + '%'; $('tension').classList.toggle('danger', fs.T >= 1);
      $('tLabel').textContent = fs.T >= 1 ? 'Katkeaa!' : fs.T < .07 ? 'Löysällä!' : fs.T > .86 ? 'Tiukalla!' : 'Kiristys'; $('stamBar').style.transform = `scaleX(${fs.s})`;
      if (fs.done && fs.done !== 'landed' && fish.key === 'vanhin') grudge();
      if (fs.done === 'landed') { F.ft = t; $('fight').hidden = true; $('tension').classList.remove('danger'); hint('');
        if (!S.own.haavi && fish.w > .8 && Math.random() < .2) { if (fish.key === 'vanhin') grudge(); S.stats.lost++; taskEvent('lose'); return later('Karkasi rannassa!<small>haavi olisi auttanut</small>', Sfx.lose, 1.8); }
        ph = 'lift'; t = 0; F.from = [x, y]; Sfx.splash(true); spray(x, y, 24, 280); }
      else if (fs.done === 'snap') { S.stats.lost++; taskEvent('lose'); const lost = isLure(); loseLure(); later(`Siima poikki!<small>${fs.seen ? fish.name.toLowerCase() : 'kala'} oli liikaa ${line().toLocaleString('fi-FI')} kilon siimalle${lost ? ', ja uistin meni mukana' : ''}</small>`, () => { Sfx.snap(); buzz(200); }, 2); }
      else if (fs.done === 'off') { S.stats.lost++; taskEvent('lose'); later('Kala irtosi koukusta<small>siima oli liian löysällä</small>', Sfx.lose, 1.6); }
      else if (fs.done === 'tore') { S.stats.lost++; taskEvent('lose'); later(`Koukku repesi irti<small>${fs.seen ? fish.name.toLowerCase() + ' on' : 'kala oli'} pehmeäsuinen: pidä kiristys vihreällä</small>`, Sfx.lose, 2.2); }
      else if (fs.done === 'down') { S.stats.lost++; taskEvent('lose'); $('fight').hidden = true; later('Lohi karkasi alavirtaan<small>vedä aina, kun se pysähtyy: silloin se tulee takaisin ylävirtaan</small>', Sfx.lose, 2.6); }
      else if (fs.done === 'shook') { S.stats.lost++; taskEvent('lose'); later(`${fs.seen ? fish.name : 'Kala'} ravisti koukun irti<small>hypyn aikana siima pitää saada kireälle</small>`, Sfx.lose, 2.2); }
    }
    else if (ph === 'haul') haulUpdate(dt);
    else if (ph === 'tlift') liftUpdate(dt);
    else if (ph === 'pause') { if (t > pause) toPrep(); }
    else if (ph === 'dig') { if (t > digT) { S.inv.dug += DIG_N; msg(`${DIG_N} matoa löytyi`); Sfx.plop(); toPrep(); } }
    const tt = performance.now() / 1000; shadows.forEach(s => { s.a = s.a0 + Math.sin(tt * s.sp + s.ph) * s.ra; s.m = s.m0 + Math.cos(tt * s.sp * .7 + s.ph) * s.rm; s.dir = Math.cos(tt * s.sp + s.ph) >= 0 ? 1 : -1; });
  }

  /* ---- piirto ---- */
  function pole(tx, ty, upK, bend) {
    const tele = S.rod >= 2, bx = W * .98, by = H * 1.03; let tipx = W * (tele ? .6 : .63), tipy = H * (tele ? .34 : .4);
    if (tx != null) { tipx += (tx - W * .5) * .25; tipy += (ty - H * .6) * .12 + bend * H * .06; } else if (ph === 'prep' || ph === 'aim2') { tipx = W * (.78 + dir * .05); tipy = H * (tele ? .3 : .36) + Math.sin(performance.now() / 300) * 4; }
    tipx += upK * W * .1; tipy -= upK * H * .2;
    const cx = bx + (tipx - bx) * .5, cy = by + (tipy - by) * .5 - upK * H * .03 - bend * H * .085;
    g.lineCap = 'round'; const N = 18; let px = bx, py = by;
    for (let i = 1; i <= N; i++) { const q = i / N, u = 1 - q, x = u * u * bx + 2 * u * q * cx + q * q * tipx, y = u * u * by + 2 * u * q * cy + q * q * tipy, w = (tele ? 6 : 7) * u + 1.5;
      g.strokeStyle = tele ? '#06090b' : '#3a2408'; g.lineWidth = w + 2; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); g.strokeStyle = tele ? (i % 4 === 0 ? '#f2c14e' : '#33414b') : (i % 3 === 0 ? '#b8862a' : '#e8c56a'); g.lineWidth = w; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y; }
    return [tipx, tipy];
  }
  function drawKoho(x, y, size, tilt, sink) {
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, size * .42, size * .1, 0, 0, TAU); g.stroke();
    g.save(); g.beginPath(); g.rect(x - size * 1.3, y - size * 1.6, size * 2.6, size * 1.6 + 1); g.clip(); g.translate(x, y + sink * size * .95); g.rotate(tilt); const s = size / 50;
    g.strokeStyle = '#ff7a2e'; g.lineWidth = 2.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -30 * s); g.lineTo(0, -46 * s); g.stroke(); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(0, -47 * s, 3 * s, 0, TAU); g.fill();
    g.fillStyle = '#1b1208'; g.beginPath(); g.ellipse(0, -14 * s, 9 * s, 19 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -14 * s, 7.4 * s, 17.4 * s, 0, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.rect(-10 * s, -34 * s, 20 * s, 16 * s); g.clip(); g.fillStyle = '#e8301c'; g.beginPath(); g.ellipse(0, -14 * s, 7.4 * s, 17.4 * s, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = '#ffe14a'; g.fillRect(-7 * s, -18 * s, 14 * s, 3.4 * s); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-2.6 * s, -18 * s, 1.6 * s, 11 * s, 0, 0, TAU); g.fill(); g.restore();
  }
  function fishAt(x, y, key, len, rot, alpha, flip) { const sp = spr[key] || (spr[key] = Art.fishSprite(key, Math.round(260 * d))); g.save(); g.translate(x, y); g.scale(flip || 1, 1); g.rotate(rot); g.globalAlpha = alpha; g.drawImage(sp, -len / 2, -len * .31, len, len * .62); g.restore(); }
  function draw(now) {
    const tt = now / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(SC.canvas, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); Art.animateScene(g, SC, tt);
    if (spot().cur) { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.4; g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const m = 2 + (i * 53 % 110) / 10, sp = spot().cur(m) * 6, a = (((tt * sp + i * .37) % 2) - 1), x = mX(a, m), y = mY(m), l = 26 * scl(m) * (.5 + sp * 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); } }
    shadows.forEach(s => { const x = mX(s.a, s.m), y = mY(s.m), k = scl(s.m) * s.size / 11; g.fillStyle = 'rgba(8,40,52,.32)'; g.beginPath(); g.ellipse(x, y, 13 * k, 3.4 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - s.dir * 12 * k, y); g.lineTo(x - s.dir * 19 * k, y - 4 * k); g.lineTo(x - s.dir * 19 * k, y + 4 * k); g.fill(); });
    rings.forEach(r => { g.strokeStyle = `rgba(255,255,255,${r.life / r.life0 * .75})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * .28, 0, 0, TAU); g.stroke(); });
    drawSets(tt);
    let target = null, upK = 0, sag = H * .03, bend = 0;
    if ((ph === 'prep' && ((anyBait() && !full()) || trapAim || netAim)) || ph === 'aim2') { // suuntaviiva: näyttää vain suunnan, ei sitä mihin koho putoaa
      const er = trapAim ? TRAP_REACH : netAim ? 13 : RANGE * .9, ex = mX(dir, er), ey = mY(er); g.save(); g.lineCap = 'round'; g.setLineDash([3, 9]); g.strokeStyle = 'rgba(4,16,22,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(OX, OY); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = ph === 'prep' ? '#ffd95a' : 'rgba(255,244,220,.75)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(OX, OY); g.lineTo(ex, ey); g.stroke(); g.restore();
      if (ph === 'aim2') { const bw = Math.min(230, W - 150), bx = 122 + (W - 134 - bw) / 2, by = H * .9, { lg } = Art; // voimamittari
        g.fillStyle = 'rgba(8,36,46,.85)'; Art.rr(g, bx - 8, by - 24, bw + 16, 44, 12); g.fill(); g.strokeStyle = 'rgba(242,193,78,.8)'; g.lineWidth = 1.5; g.stroke();
        g.font = '700 10px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,244,220,.75)'; g.fillText(trapAim ? 'KATISKAN HEITTO' : 'HEITON VOIMA', bx, by - 14);
        g.fillStyle = lg(g, bx, 0, bx + bw, 0, [[0, '#5f8fb0'], [.45, '#4cc35c'], [.8, '#f2c14e'], [1, '#e2452f']]); Art.rr(g, bx, by - 5, bw, 16, 8); g.fill(); g.strokeStyle = '#1a0f06'; g.lineWidth = 1.5; g.stroke();
        const mx = bx + bw * pw; g.fillStyle = '#fff'; g.strokeStyle = '#1a0f06'; g.lineWidth = 2; Art.rr(g, mx - 4, by - 10, 8, 26, 4); g.fill(); g.stroke(); } }
    if (ph === 'fly') { const p = Math.min(1, t / .7), tip = [W * .63, H * .4], x = tip[0] + (F.tx - tip[0]) * p, y = tip[1] + (F.ty - tip[1]) * p - Math.sin(p * Math.PI) * H * .13; drawKoho(x, y + 20, 50 * scl(F.m), .3, 0); target = [x, y]; sag = 0; }
    else if (ph === 'fcast' || ph === 'fdrift') { const r = flyDraw(tt); target = r.target; sag = r.sag; bend = r.bend; }
    else if (ph === 'float') { const b = F.bite, x = mX(F.a, F.m), y = mY(F.m), size = 58 * scl(F.m), lying = S.depth >= spot().bottom(F.a, F.m) - .05, dive = b && b.stage === 'dive';
      const sink = dive ? Math.min(1, b.t * 5) : (F.dip > 0 ? Math.sin(F.dip / .24 * Math.PI) * .22 : 0), bob = Math.sin(tt * 3.2) * 1.2;
      if (isLure()) { const k = scl(F.m); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.4; g.lineCap = 'round'; if (holding) { g.beginPath(); g.moveTo(x - 16 * k, y - 7 * k); g.lineTo(x, y); g.lineTo(x + 16 * k, y - 7 * k); g.stroke(); } g.beginPath(); g.ellipse(x, y, 7 * k, 2.2 * k, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, 1.8 * k + 1, 0, TAU); g.fill(); target = [x, y]; }
      else { drawKoho(x + (dive ? Math.sin(tt * 40) * 1.4 : 0), y + bob, size, lying && !dive ? 1.35 : .12 + (holding ? .25 : 0) + (spot().cur ? .2 : 0), sink); target = [x, y - (dive ? 0 : size * .5)]; } sag = holding ? 0 : H * .03; bend = holding ? .25 : 0; }
    else if (ph === 'fight') { const x = mX(F.a, F.m), y = mY(F.m), k = scl(F.m), len = clamp(60 + Math.sqrt(fish.w) * 130, 60, 240) * k, air = fs.air > 0 ? Math.sin((1 - fs.air / .7) * Math.PI) : 0;
      const rev = air > 0 ? 1 : clamp((4.8 - F.m) / 2.4, 0, 1), wK = clamp(Math.sqrt(fish.w) / 1.9, .22, 1.5); // kaukana näkyy vain siima ja vana, lähellä hahmo alkaa paistaa veden läpi
      if (air <= 0) { g.strokeStyle = `rgba(255,255,255,${.8 - rev * .45})`; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, (8 + wK * 5) * k, (2.4 + wK) * k, 0, 0, TAU); g.stroke();
        if (fs.run) { const vl = (16 + wK * 16) * k; g.beginPath(); g.moveTo(x - fs.dir * vl, y - vl * .32); g.lineTo(x, y); g.lineTo(x - fs.dir * vl, y + vl * .32); g.stroke(); } }
      if (rev > 0) { g.fillStyle = `rgba(4,30,40,${.34 * rev})`; g.beginPath(); g.ellipse(x, y + len * .1, len * .5, len * .12, 0, 0, TAU); g.fill();
        fishAt(x, y - air * len * .9, fish.key, len, Math.sin(tt * 14) * (fs.run ? .18 : .07) - air * .5, air > 0 ? 1 : .62 * rev * rev, fs.dir); }
      target = [x + fs.dir * len * .4 * rev, y - air * len * .9]; sag = (1 - Math.min(1, fs.T)) * H * .05; bend = clamp((.3 + fs.T) * wK * 1.25, 0, 2.1); }
    else if (ph === 'lift') { const p = Math.min(1, t / .75), q = 1 - Math.pow(1 - p, 2), bx = W * .19, by = H * .87, x = F.from[0] + (bx - F.from[0]) * q, y = F.from[1] + (by - F.from[1]) * q - Math.sin(q * Math.PI) * H * .28, len = clamp(54 + Math.sqrt(fish.w * 1000) * 4.2, 60, 250);
      upK = p < .5 ? p * 2 : 2 - p * 2; fishAt(x, y, fish.key, len, -1.2 + q * 2.6, 1, 1); target = [x, y - len * .2]; sag = -H * .02; }
    haulFx.forEach(f => { const q = Math.min(1, f.t / .7), e = 1 - Math.pow(1 - q, 2), bx = W * .19, by = H * .87, x = f.from[0] + (bx - f.from[0]) * e, y = f.from[1] + (by - f.from[1]) * e - Math.sin(e * Math.PI) * H * .2; fishAt(x, y, f.key, clamp(54 + Math.sqrt(f.w * 1000) * 4.2, 60, 230), -1.2 + e * 2.6, 1, 1); });
    g.drawImage(bucketSpr, W * .19 - 44, H * .87 - 46, 88, 88);
    if (!spot().boat && S.spot !== 'koski') { Art.reeds(g, -14, W * .1, H * .885, S.spot === 'kaisla' ? 16 : 10, tt, 13); Art.reeds(g, W * .92, W + 14, H * .885, S.spot === 'kaisla' ? 12 : 8, tt, 14); }
    if (ph === 'tlift') drawLift(tt);
    const tip = ph === 'haul' || ph === 'tlift' ? null : pole(target && target[0], target && target[1], upK, bend);
    if (target && tip) { const fl = ph === 'fcast' || ph === 'fdrift'; g.strokeStyle = fl ? '#e6f56a' : 'rgba(255,255,255,.85)'; g.lineWidth = fl ? 2.2 : 1.1; g.beginPath(); g.moveTo(tip[0], tip[1]); g.quadraticCurveTo((tip[0] + target[0]) / 2, (tip[1] + target[1]) / 2 + sag, target[0], target[1]); g.stroke(); }
    g.fillStyle = 'rgba(240,250,255,.92)'; parts.forEach(p => { g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); });
    if (ph === 'fight' && fs.T >= 1) { g.fillStyle = `rgba(226,69,47,${.12 + .1 * Math.sin(tt * 30)})`; g.fillRect(0, 0, W, H); }
    if (ph === 'dig') { const p = Math.min(1, t / digT), bw = Math.min(260, W * .6); g.fillStyle = 'rgba(4,18,24,.7)'; Art.rr(g, W / 2 - bw / 2, H * .3, bw, 14, 7); g.fill(); g.fillStyle = '#f2c14e'; Art.rr(g, W / 2 - bw / 2 + 2, H * .3 + 2, Math.max(8, (bw - 4) * p), 10, 5); g.fill(); }
    if (gaugeDirty || (F && (F.bite || (S.own.kaiku && ph === 'float')))) drawGauge(now);
  }
  function loop(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!modalOpen) update(dt); draw(now); requestAnimationFrame(loop); }

  /* ---- kalatehtävät: neljä kerrallaan joka paikalla ---- */
  const START = { laituri: ['l1', 'l6', 'l4', 'l2'], kivikko: ['k3', 'k1', 'k6'], kaisla: ['a18', 'a2', 'a4'], joki: ['j1', 'j4', 'j8'], selka: ['s4', 's3', 's2'], karikot: ['c2', 'c1', 'c3'], syvanne: ['d5', 'd4', 'd2'], luodot: ['u1', 'u5', 'u3'], suvanto: ['sv1', 'sv4', 'sv5'], koski: ['ko1', 'ko3', 'ko5'], tunturi: ['tj1', 'tj4', 'tj3'], lohijoki: ['lo1', 'lo2', 'lo4'] };
  const tdef = id => TASKS.find(x => x.id === id), gearCtx = () => ({ reach: rod().reach, maxDepth: maxD(), line: line(), own: S.own });
  const fits = (x, sp, act, skip) => x && x.spot === sp && !act.includes(x.id) && x.id !== skip && !(x.once && S.once[x.id]) && (!x.ok || x.ok(gearCtx()));
  function pickTask(sp, skip) { const act = (S.tasks[sp] || []).map(x => x.id), el = TASKS.filter(x => fits(x, sp, act, skip)); return el.length ? el[Math.floor(Math.random() * el.length)] : null; }
  function fillTasks(sp) { const fresh = !S.tasks[sp], l = S.tasks[sp] = (S.tasks[sp] || []).filter(x => tdef(x.id));
    if (fresh) (START[sp] || []).forEach(id => { if (l.length < 4 && fits(tdef(id), sp, l.map(x => x.id))) l.push({ id, p: 0 }); });
    while (l.length < 4) { const x = pickTask(sp); if (!x) break; l.push({ id: x.id, p: 0 }); } }
  const match = n => S.bucket.filter(f => !f.t && (n[0] === '*' || f.key === n[0]) && f.w >= (n[2] || 0) && f.w <= (n[3] || 99));
  const kindsHave = () => { const m = {}; S.bucket.forEach(f => { if (!f.t && (!m[f.key] || f.v < m[f.key].v)) m[f.key] = f; }); return Object.values(m).sort((a, b) => a.v - b.v); };
  function prog(x) { // tehtävän tilanne: valmis vai ei, ja teksti
    const t = tdef(x.id);
    if (t.give) return { done: t.give.every(n => match(n).length >= n[1]), text: t.give.map(n => `${Math.min(match(n).length, n[1])}/${n[1]} ${n[0] === '*' ? 'kalaa' : SP[n[0]].name.toLowerCase()}${n[2] && n[3] ? ` ${Math.round(n[2] * 1000)}–${fmtG(n[3])}` : n[2] ? ' yli ' + fmtG(n[2]) : n[3] ? ' alle ' + fmtG(n[3]) : ''}`).join(', ') };
    if (t.kg) { const w = match(t.kg.slice(0, 1)).reduce((a, f) => a + f.w, 0); return { done: w >= t.kg[1] - 1e-9, text: `${Math.min(w, t.kg[1]).toLocaleString('fi-FI', { maximumFractionDigits: 2 })}/${t.kg[1]} kg ${t.kg[0] === '*' ? 'kalaa' : SP[t.kg[0]].part}` }; }
    if (t.kinds) { const n = kindsHave().length; return { done: n >= t.kinds, text: `${Math.min(n, t.kinds)}/${t.kinds} eri lajia, yksi kala kutakin` }; }
    if (t.add) return { done: x.p >= t.n - 1e-9, text: `${Math.min(x.p, t.n).toLocaleString('fi-FI', { maximumFractionDigits: 1 })}/${t.n} ${t.unit || ''}` };
    return { done: x.p >= t.n, text: t.n > 1 ? `${Math.min(x.p, t.n)}/${t.n}${t.streak ? ' peräkkäin' : ''}` : (x.p >= t.n ? 'tehty' : 'tekemättä') };
  }
  const readyIds = () => (S.tasks[S.spot] || []).filter(x => tdef(x.id) && prog(x).done).map(x => x.id), readyCount = () => readyIds().length;
  function taskEvent(type, e, extra) { // heitto, saalis, karkuutus tai myynti vie laskuritehtäviä eteenpäin
    const out = extra || []; let done = out.length > 0;
    (S.tasks[S.spot] || []).forEach(x => { const t = tdef(x.id); if (!t || !t.on || x.p >= t.n) return;
      if (type === 'lose') { if (t.on === 'catch' && t.streak && x.p > 0) { x.p = 0; out.push(`${t.t}: sarja katkesi`); } return; }
      if (t.on !== type) return;
      if (t.if(e)) { if (!t.cnt || t.cnt(e)) { if (t.uniq) { const u = String(t.uniq(e)); x.u = x.u || []; if (x.u.includes(u)) return; x.u.push(u); x.p = x.u.length; } else if (t.add) x.p = Math.round((x.p + t.add(e)) * 100) / 100; else x.p++;
        if (x.p >= t.n - 1e-9) { done = true; out.push('Tehtävä valmis: ' + t.t); } else if (!t.add) out.push(`${t.t}: ${x.p}/${t.n}`); } }
      else if (t.streak && x.p > 0) { x.p = 0; out.push(`${t.t}: sarja katkesi`); } });
    if (out.length) { toast(out.join(' · '), 3000); if (done) { Sfx.cash(); buzz([30, 40, 30]); } hud(); }
  }
  function claim(i) { // lunastaa valmiin tehtävän: kalat lähtevät, palkkio tulee, tilalle uusi tehtävä
    const l = S.tasks[S.spot], x = l[i], t = tdef(x.id); if (!prog(x).done) return null;
    const take = f => S.bucket.splice(S.bucket.indexOf(f), 1);
    if (t.give) t.give.forEach(n => match(n).sort((a, b) => a.w - b.w).slice(0, n[1]).forEach(take));
    else if (t.kg) { let w = 0; match(t.kg.slice(0, 1)).sort((a, b) => a.v / a.w - b.v / b.w || a.w - b.w).forEach(f => { if (w < t.kg[1] - 1e-9) { w += f.w; take(f); } }); }
    else if (t.kinds) kindsHave().slice(0, t.kinds).forEach(take);
    let gift = null, pay = t.pay || 0;
    if (t.gift) { const k = t.gift; gift = { text: t.gt };
      if (k === 'line') { if (S.line < LINES.length - 1) { S.line++; gift.icon = 'line'; gift.got = `${lineName(S.line)} kestää ${line().toLocaleString('fi-FI')} kg.`; } else pay += 60; }
      else if (k === 'rod') { if (S.rod < RODS.length - 1) { S.rod++; gift.icon = 'rod'; gift.got = `${rod().name}: heitto ${rod().reach.toLocaleString('fi-FI')} m ja koukku ${fmtM(rod().maxDepth)} asti.`; } else pay += 80; }
      else if (k === 'finale') { gift.finale = true; gift.icon = 'vanhin'; S.done = true; giveFlyKit(); }
      else if (k === 'finale2') { gift.finale2 = true; gift.icon = 'lohi'; S.done2 = true; pay += 500; }
      else if (GEAR.some(q => q.id === k)) { const G = GEAR.find(q => q.id === k); if (!S.own[k]) { S.own[k] = true; gift.icon = G.icon; gift.got = G.ds; if (k === 'virveli') { S.inv.lippa += 2; gift.got = 'Uistinta kelataan pitämällä sormea ruudulla, ja kala tarttuu itse. Sait myös kaksi lippaa. Uistin valitaan syöttinapista.'; } } else pay += 50; }
      else { S.inv[k] += BAITS[k].box; gift.icon = k; gift.got = `${BAITS[k].box} kpl: ${BAITS[k].name.toLowerCase()}.`; }
      if (!gift.icon) { gift.icon = 'coin'; gift.text = `${t.who} huomasi, että sinulla on jo paremmat välineet.`; gift.got = `Sait sen sijaan ${fmt(pay)}.`; } else if (pay) gift.got += ` Lisäksi ${fmt(pay)}.`; }
    S.money = r2(S.money + pay); S.stats.earned = r2(S.stats.earned + pay); S.stats.tasks++; if (t.once) S.once[t.id] = 1;
    const nx = pickTask(S.spot, t.id); if (nx) l[i] = { id: nx.id, p: 0 }; else { l.splice(i, 1); fillTasks(S.spot); }
    save(); return { t, pay, gift };
  }
  /* ---- Juhlakohtaukset: animaatio ensin, sitten tekstit ---- */
  let cutJ = null, cutT = 0;
  function cutscene(kind, weight, cap, done) { Sfx.init(); modalOpen = true; holding = false; $('toast').classList.remove('show'); $('msg').innerHTML = ''; Sfx.birdsQuiet(true); const el = $('cut'), au = Sfx.audio(); el.hidden = false; $('cutGo').hidden = true; $('cutCap').textContent = cap; $('cutCap').className = ''; void $('cutCap').offsetWidth; $('cutCap').className = 'show';
    if (cutJ) cutJ.stop(); cutJ = Juhla.play(kind, $('cutC'), { audio: au && au.ctx, dest: au && au.out, weight });
    clearTimeout(cutT); cutT = setTimeout(() => { $('cutGo').hidden = false; }, kind === 'train' ? 10000 : kind === 'trophy' ? 9000 : 5500);
    $('cutGo').onclick = () => { clearTimeout(cutT); if (cutJ) cutJ.stop(); cutJ = null; el.hidden = true; Sfx.birdsQuiet(false); modalOpen = false; Sfx.click(); done(); }; }
  const rec = key => (S.J[key] && S.J[key].w) || 0;
  function finale() { cutscene('feast', rec('vanhin') || 16.2, 'Sinä sait Järven vanhimman, ja koko kylä juhlii!', finalePanel); }
  function finale2() { cutscene('trophy', rec('lohi') || 11.4, 'Joen kuningas pääsi papan takan päälle.', finale2Panel); }
  function finalePanel() { Sfx.land(true); Fx.coins(60);
    panel(`<h2>Kyläjuhla!</h2><div class="giftbox">${ic('vanhin')}</div><p>Sinä sait Järven vanhimman. Pappa ei ollut uskoa silmiään, ja uutinen kiersi kylän ennen kuin vene oli rannassa.</p><p>Illalla torilla kiehui suurin kalasoppa, mitä kylässä on koskaan keitetty: mummon ahvenet, Sulon savusiiat, kokin kuhat ja sinun saaliisi. Sinut nimettiin järven mestarikalastajaksi.</p>${statsTable()}<p><b style="color:var(--kulta)">Pappa ojensi sinulle vanhan perhovapansa ja rasiallisen perhoja.</b> ”Lapin tunturipuroilla tätä tarvitaan”, hän sanoi. Yöjunalippu Lappiin löytyy nyt kyläkaupasta.</p><p>Martat kutsuivat sinut kylätalon lintuvisaan: sen pääpalkinnolla pääsisi pitkälle pohjoiseen. Lippuja saa kaupasta.</p><p>Järvi ei tyhjene: tehtäviä riittää, ennätyksiä voi parantaa ja päiväkirjan voi täyttää loppuun.</p><button class="btn" id="go">Jatka kalastusta</button>`);
    $('go').onclick = () => { Sfx.click(); closePanel(); }; }
  function finale2Panel() { Sfx.land(true); Fx.coins(70);
    panel(`<h2>Joen kuningas!</h2><div class="giftbox">${ic('lohi')}</div><p>Yli kymmenen kilon lohi perholla. Lohimestari Biret punnitsi kalan kahdesti ja kirjoitti nimesi kämpän seinään, suurten lohien joukkoon.</p><p>Illalla kodalla savustettiin lohta, ja Aslak, Niila, Máret ja Sammeli nostivat kuksansa: sinut nimettiin Lapin vesien mestariksi. Kyläläiset keräsivät sinulle 500 € matkakassaan.</p>${statsTable()}<p>Lapin vedet eivät tyhjene: tehtäviä riittää, ja päiväkirjan ennätyksiä voi yhä parantaa.</p><button class="btn" id="go">Jatka kalastusta</button>`);
    $('go').onclick = () => { Sfx.click(); closePanel(); }; }
  /* ---- Marttojen lintuvisa ---- */
  let quiz = null; const BIRDS_ALL = Object.keys(SND_NAMES), shuffle = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  function quizIntro() { Sfx.init(); const won = S.quiz.won;
    panel(`<h2>Marttojen lintuvisa</h2><div class="giftbox">${ic('bird')}</div><p>Kylätalolla Martat soittavat kymmenen linnun äänen. Jokaisesta saat neljä vaihtoehtoa, ja äänen saa kuunnella niin monta kertaa kuin haluaa.</p>
      <p>${won ? 'Olet jo voittanut pääpalkinnon. Saat osallistua ilmaiseksi, mutta palkintoja ei enää jaeta.' : `Yhdeksällä oikealla voitat <b style="color:var(--kulta)">${fmt(200)}</b> ja kymmenellä pääpalkinnon <b style="color:var(--kulta)">${fmt(1000)}</b>. Pääsylippu maksaa ${fmt(QUIZ_FEE)} joka kerta.`}</p>
      <p class="note">Visassa on ${BIRDS_ALL.length} lajia järveltä ja Lapista. Kalastaessa laulajan nimi näkyy syvyysmittarin alla, joten äänet voi opetella kalassa.${S.quiz.best ? ` Paras tuloksesi: ${S.quiz.best}/10.` : ''}</p>
      ${Sfx.muted ? '<p class="note" style="color:var(--kulta)">Äänet ovat nyt pois päältä. Visa kytkee ne päälle.</p>' : ''}
      <button class="btn" id="qgo">${won ? 'Aloita harjoituskierros' : `Osta lippu ja aloita · ${fmt(QUIZ_FEE)}`}</button><button class="btn ghost" id="close">Takaisin kalaan</button>`);
    $('qgo').onclick = () => { if (!won && S.money < QUIZ_FEE - 1e-9) return toast(`Lippu maksaa ${fmt(QUIZ_FEE)}. Vielä puuttuu ${fmt(QUIZ_FEE - S.money)}.`); if (!won) { S.money = r2(S.money - QUIZ_FEE); S.log.push([mins(), 'Lintuvisan lippu']); Sfx.cash(); } if (Sfx.muted) Sfx.setMuted(false);
      quiz = { free: won, i: 0, right: 0, q: shuffle(BIRDS_ALL.slice()).slice(0, 10).map(n => ({ name: n, clip: Math.floor(Math.random() * Math.max(1, Sfx.clips(n))), opts: shuffle([n].concat(shuffle(BIRDS_ALL.filter(x => x !== n)).slice(0, 3))) })) };
      S.quiz.plays = (S.quiz.plays || 0) + 1; save(); Sfx.birdsQuiet(true); quizQ(); }; }
  function quizQ() { const Q = quiz.q[quiz.i], qz = quiz;
    panel(`<h2>Marttojen lintuvisa</h2><p class="qtop">Ääni ${quiz.i + 1}/10 · oikein ${quiz.right}</p><button class="btn" id="qplay">▶ Soita ääni uudelleen</button><p class="qask">Mikä lintu laulaa?</p>
      <div class="qopts">${Q.opts.map(o => `<button data-o="${o}">${SND_NAMES[o]}</button>`).join('')}</div><p class="qfb" id="qfb">&nbsp;</p><button class="btn" id="qnext" hidden>${quiz.i === 9 ? 'Katso tulos' : 'Seuraava ääni'}</button><button class="btn ghost" id="qquit">Keskeytä visa</button>`);
    const play = () => { if (quiz === qz && quiz.q[quiz.i] === Q) Sfx.quizPlay(Q.name, Q.clip); }; setTimeout(play, 400); $('qplay').onclick = play;
    const opts = $('modalBody').querySelectorAll('[data-o]');
    opts.forEach(b => b.onclick = () => { if (Q.ans) return; Q.ans = b.dataset.o; const ok = Q.ans === Q.name, nm = SND_NAMES[Q.name].toLowerCase(); if (ok) quiz.right++; opts.forEach(x => { x.disabled = true; if (x.dataset.o === Q.name) x.classList.add('ok'); else if (x === b) x.classList.add('bad'); });
      $('qfb').innerHTML = ok ? `<b class="ok">Oikein!</b> Se on ${nm}.` : `<b class="bad">Väärin.</b> Oikea vastaus on ${nm}.`; $('modalBody').querySelector('.qtop').textContent = `Ääni ${quiz.i + 1}/10 · oikein ${quiz.right}`; if (ok) { Sfx.click(); buzz(20); } else buzz([40, 60, 40]); $('qnext').hidden = false; $('qquit').hidden = true; });
    $('qnext').onclick = () => { Sfx.quizStop(); Sfx.click(); quiz.i++; if (quiz.i >= 10) quizEnd(); else quizQ(); };
    $('qquit').onclick = () => { const b = $('qquit'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = quiz.free ? 'Keskeytä varmasti' : 'Keskeytä varmasti · lippu ei palaudu'; return; } closePanel(); }; }
  function quizEnd() { const n = quiz.right, free = quiz.free, miss = quiz.q.filter(q => q.ans !== q.name).map(q => SND_NAMES[q.name].toLowerCase()); let prize = 0; quiz = null; Sfx.quizStop(); Sfx.birdsQuiet(false); if (n > (S.quiz.best || 0)) S.quiz.best = n;
    if (!free) { if (n === 10) { prize = 1000; S.quiz.won = true; } else if (n === 9) prize = 200; if (prize) { S.money = r2(S.money + prize); S.stats.earned = r2(S.stats.earned + prize); S.log.push([mins(), 'Lintuvisan palkinto']); Sfx.land(true); Fx.coins(prize >= 1000 ? 80 : 40); } }
    panel(`<h2>${n === 10 ? 'Täydet pisteet!' : n === 9 ? 'Yhdeksän oikein!' : 'Visa on ohi'}</h2><div class="giftbox">${ic('bird')}</div><p style="text-align:center;font-size:22px"><b style="color:var(--kulta)">${n}/10</b> oikein</p>
      <p>${free ? (n === 10 ? 'Martat taputtavat: korvasi on yhä terävä.' : 'Harjoituskierros on ohi.') : prize === 1000 ? `Marttojen puheenjohtaja Helvi ojentaa sinulle pääpalkinnon: <b style="color:var(--kulta)">${fmt(1000)}</b>. Tästä lähtien pääset visaan ilmaiseksi, mutta palkintoja ei enää jaeta.` : prize ? `Hieno tulos! Martat ojentavat sinulle <b style="color:var(--kulta)">${fmt(200)}</b>. Kymmenellä oikealla saisit pääpalkinnon ${fmt(1000)}.` : `Palkintoon tarvitaan yhdeksän oikein. ${n >= 7 ? 'Läheltä piti!' : 'Kuuntele lintuja kalassa ja yritä uudelleen.'}`}</p>
      ${miss.length ? `<p class="note">Nämä menivät ohi: ${miss.join(', ')}.</p>` : ''}<button class="btn ghost" id="close">Takaisin kalaan</button>`); save(); }
  const taskIcon = t => t.ic || (t.give ? (t.give[0][0] === '*' ? 'salakka' : t.give[0][0]) : t.kg ? (t.kg[0] === '*' ? 'sarki' : t.kg[0]) : 'kiiski');
  function tasksPanel(keep) {
    Sfx.init(); if (!keep) Sfx.click(); fillTasks(S.spot); const l = S.tasks[S.spot], sc = keep ? $('modalBody').scrollTop : 0;
    panel(`<h2>Kalatehtävät</h2><p style="text-align:center">${spot().name}. Kaikki nämä voi tehdä tällä paikalla, ja jokaisella paikalla on omat tehtävänsä.</p>
      ${l.map((x, i) => { const t = tdef(x.id), pr = prog(x); return `<div class="item task ${pr.done ? 'ready' : ''}">${ic(taskIcon(t))}<div class="nm">${t.who}: ${t.t}</div><div class="ds">${t.ds ? t.ds + '<br>' : ''}<b>${pr.text}</b></div><div class="act"><button class="buy" data-d="${i}" ${pr.done ? '' : 'disabled'}>${t.gift ? 'Yllätys' : fmt(t.pay)}</button><button class="swap" data-s="${i}">vaihda</button></div></div>`; }).join('')}
      <p class="note">Valmis tehtävä lunastetaan palkkionapista. Tuotavat kalat lähtevät saaliistasi, mutta täkyksi merkittyihin ei kosketa. Laskuritehtävät etenevät vain tällä paikalla. ”Vaihda” tuo tilalle toisen tehtävän.</p>
      <button class="btn ghost" id="close">Takaisin kalaan</button>`);
    $('modalBody').scrollTop = sc;
    $('modalBody').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const r = claim(+b.dataset.d); if (!r) return; Sfx.land(true); Fx.coins(r.gift ? 40 : 24);
      if (r.gift && r.gift.finale) return finale(); if (r.gift && r.gift.finale2) return finale2();
      if (r.gift) { panel(`<h2>Yllätys!</h2><div class="giftbox">${ic(r.gift.icon)}</div><p style="text-align:center">${r.gift.text}</p><p style="text-align:center"><b style="color:var(--kulta)">${r.gift.got}</b></p><button class="btn" id="go">Hienoa!</button>`); $('go').onclick = () => { Sfx.click(); S.depth = clamp(S.depth, .3, maxD()); tasksPanel(true); }; }
      else { tasksPanel(true); toast(`${r.t.who} kiittää: +${fmt(r.pay)}`); } });
    $('modalBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = +b.dataset.s, nx = pickTask(S.spot, l[i].id); if (!nx) return toast('Tälle paikalle ei juuri nyt ole muita tehtäviä.'); l[i] = { id: nx.id, p: 0 }; Sfx.click(); save(); tasksPanel(true); });
  }

  /* ---- paneelit ---- */
  function panel(html) { $('toast').classList.remove('show'); modalOpen = true; holding = false; trapAim = netAim = false; $('modalBody').innerHTML = html; $('modal').hidden = false; $('modalBody').scrollTop = 0; paintIcons(); hud(); const c = $('close'); if (c) c.onclick = () => { Sfx.click(); closePanel(); }; }
  function closePanel() { modalOpen = false; $('modal').hidden = true; if (quiz) quiz = null; Sfx.quizStop(); Sfx.birdsQuiet(false); hud(); if (ph === 'prep') prepHint(); save(); }
  function byKind() { const m = {}; sellable().forEach(f => { const e = m[f.key] || (m[f.key] = { n: 0, w: 0, v: 0 }); e.n++; e.w += f.w; e.v += f.v; }); return m; }
  function buy(price, name, fn) { if (S.money < price - 1e-9) return toast(`${name} maksaa ${fmt(price)}. Vielä puuttuu ${fmt(price - S.money)}.`), false; S.money = r2(S.money - price); fn(); S.log.push([mins(), name]); Sfx.cash(); save(); return true; }
  function shop(keep) {
    Sfx.init(); if (!keep) Sfx.click(); const m = byKind(), val = sellVal(), keys = Object.keys(m), held = S.bucket.length - sellable().length, sc = keep ? $('modalBody').scrollTop : 0;
    const item = (i, nm, ds, btn, cls, id) => `<div class="item ${cls || ''}">${ic(i)}<div class="nm">${nm}</div><div class="ds">${ds}</div><button class="buy" ${id ? `data-b="${id}"` : 'disabled'}>${btn}</button></div>`;
    panel(`<h2>Kyläkauppa</h2>
      <h3>Saalis</h3>${keys.length ? `<table class="t"><tr><th>Kala</th><th>Kpl</th><th>Paino</th><th>Hinta</th></tr>${keys.map(k => `<tr><td>${SP[k].name}</td><td>${m[k].n}</td><td>${fmtG(m[k].w)}</td><td>${fmt(m[k].v)}</td></tr>`).join('')}</table>` : '<p>Ei myytävää saalista. Kauppias ostaa kaiken, mitä vedestä nousee.</p>'}${held ? `<p class="note">Pidät ${held} kalaa itselläsi (tehtäviin tai täkyiksi). Merkinnät voi muuttaa saalislistasta.</p>` : ''}
      <button class="btn" id="sell" ${keys.length ? '' : 'disabled'}>Myy saalis · ${fmt(val)}</button>
      <h3>Syötit</h3>${['moto', 'toukka', 'taikina'].map(b => item(b, BAITS[b].long, `${BAITS[b].box} kpl. ${BAITS[b].ds} Sinulla on ${S.inv[b]}.`, fmt(BAITS[b].price), '', 'bait:' + b)).join('')}
      <h3>Uistimet</h3>${S.own.virveli ? LURES.map(b => item(b, BAITS[b].long, `${BAITS[b].box} kpl. ${BAITS[b].ds} Sinulla on ${S.inv[b]}.`, fmt(BAITS[b].price), '', 'bait:' + b)).join('') : '<p class="note">Uistimiin tarvitaan virveli. Sen saa Välineistä tai yllätyksenä tehtävästä.</p>'}
      ${S.own.perho ? `<h3>Perhot</h3>${FLYS.map(b => item(b, BAITS[b].long, `${BAITS[b].box} kpl. ${BAITS[b].ds} Sinulla on ${S.inv[b]}.`, fmt(BAITS[b].price), '', 'bait:' + b)).join('')}<p class="note">Perhoja käytetään Lapissa. Perho ei kulu kalastaessa, mutta lähtee siiman katketessa.</p>` : ''}
      <h3>Välineet</h3>${S.rod < RODS.length - 1 ? item('rod', `Vapa: ${RODS[S.rod + 1].name}`, `Heitto ${RODS[S.rod + 1].reach.toLocaleString('fi-FI')} m (nyt ${rod().reach.toLocaleString('fi-FI')} m), koukku ${fmtM(RODS[S.rod + 1].maxDepth)} asti. Taso ${S.rod + 2}/${RODS.length}.`, fmt(RODS[S.rod + 1].price), '', 'rod:1') : item('rod', `Vapa: ${rod().name}`, 'Paras vapa: tätä pidemmälle ei rannalta heitetä.', 'Paras', 'done', '')}
      ${S.line < LINES.length - 1 ? item('line', `${lineName(S.line + 1)}`, `Kestää ${LINES[S.line + 1].kg.toLocaleString('fi-FI')} kg (nyt ${LINES[S.line].kg.toLocaleString('fi-FI')} kg). ${LINES[S.line + 1].ds ? LINES[S.line + 1].ds + ' ' : ''}Taso ${S.line + 2}/${LINES.length}.`, fmt(LINES[S.line + 1].price), '', 'line:1') : item('line', `${lineName(S.line)}`, `Vahvin siima: kestää ${LINES[S.line].kg} kg.`, 'Paras', 'done', '')}
      ${GEAR.map(x => { const lock = x.req && !S.own[x.req]; return item(x.icon, x.name, x.ds, S.own[x.id] ? 'Ostettu' : lock ? 'Vaatii veneen' : fmt(x.price), S.own[x.id] ? 'done' : lock ? 'wait' : '', S.own[x.id] || lock ? '' : 'gear:' + x.id); }).join('')}
      <h3>Kalaopas</h3>${(() => { if (!S.guide.laituri) return item('book', 'Kalaopas', 'Opaskirja kertoo, mistä, millä syötillä, miltä syvyydeltä ja mihin aikaan kunkin kalan saa. Mukana on Kotilaiturin sivu ja kartta. Muut sivut ostetaan yksi kerrallaan.', fmt(SPOTS.laituri.guide), '', 'guide:laituri');
        const have = SPOT_ORDER.filter(k => S.guide[k]).length, nx = SPOT_ORDER.find(k => !S.guide[k] && open(k)), lk = SPOT_ORDER.find(k => !S.guide[k]), note = '<p class="note">Sivut ostetaan yksi kerrallaan järjestyksessä. Opas luetaan saalisnapin Opas-välilehdeltä.</p>';
        if (!lk) return item('book', 'Kalaopas', 'Oppaassa on kaikki sivut.', 'Täysi', 'done', '') + note;
        return (nx ? item('book', `Oppaan sivu: ${SPOTS[nx].name}`, `Paikan kartta syvyyksineen ja joka kalalle paras kohta, syvyys, syötti ja aika. Sivu ${have + 1}/${SPOT_ORDER.length}.`, fmt(SPOTS[nx].guide), '', 'guide:' + nx) : item('book', `Oppaan sivu: ${SPOTS[lk].name}`, `Seuraava sivu tulee myyntiin, kun olet päässyt paikalle. Sivu ${have + 1}/${SPOT_ORDER.length}.`, 'Ei vielä', 'wait', '')) + note; })()}
      <h3>Kulkeminen</h3>${(() => { const nx = PASSES.find(x => !S.own[x.id]), got = PASSES.filter(x => S.own[x.id]), note = got.length ? `<p class="note">Hankittu: ${got.map(x => x.name.toLowerCase()).join(', ')}.</p>` : '';
        if (!nx) return item('boat', 'Kulkeminen', 'Kaikki luvat, liput ja kulkuvälineet on hankittu.', 'Kaikki', 'done', '') + note; const lock = nx.req === 'done' && !S.done;
        return item(nx.icon, nx.name, `${nx.ds} Vaihe ${got.length + 1}/${PASSES.length}.`, lock ? 'Kyläjuhlan jälkeen' : fmt(nx.price), lock ? 'wait' : '', lock ? '' : 'pass:' + nx.id) + note; })()}
      <h3>Kylätalo</h3>${item('bird', 'Marttojen lintuvisa', !S.done ? `Tunnista linnut äänestä. Pääpalkinto ${fmt(1000)}.` : S.quiz.won ? 'Pääpalkinto on jo voitettu. Harjoituskierros on ilmainen, mutta palkintoja ei enää jaeta.' : `Kymmenen linnun ääntä, neljä vaihtoehtoa. Yhdeksällä oikealla voitat ${fmt(200)}, kymmenellä ${fmt(1000)}. Lippu ostetaan joka kerta.`, !S.done ? 'Kyläjuhlan jälkeen' : S.quiz.won ? 'Ilmainen' : fmt(QUIZ_FEE), S.done ? '' : 'wait', S.done ? 'quiz:go' : '')}${S.done ? '' : '<p class="note">Martat järjestävät visan vasta kyläjuhlan jälkeen. Sitä ennen lintuja voi opetella kalassa: laulajan nimi näkyy syvyysmittarin alla.</p>'}
      <div class="sum"><span>Rahaa</span><b>${fmt(S.money)}</b></div>
      <button class="btn ghost" id="close">Takaisin kalaan</button>`);
    $('modalBody').scrollTop = sc;
    $('sell').onclick = () => { if (!keys.length) return; S.money = r2(S.money + val); S.stats.earned = r2(S.stats.earned + val); S.bucket = S.bucket.filter(f => f.k || f.t); Sfx.cash(); Fx.coins(Math.min(40, 8 + Math.round(val))); save(); shop(true); toast(`Saalis myyty: +${fmt(val)}`); taskEvent('sell', { v: val }); };
    $('modalBody').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const [kind, id] = b.dataset.b.split(':');
      if (kind === 'quiz') return S.done ? quizIntro() : toast('Lintuvisa alkaa vasta kyläjuhlan jälkeen.');
      if (kind === 'bait') { const B = BAITS[id]; if (buy(B.price, B.long, () => { S.inv[id] += B.box; S.bait = id; })) { shop(true); toast(`${B.box} kpl ostettu: ${B.name.toLowerCase()}`); } }
      else if (kind === 'rod') { const x = RODS[S.rod + 1]; if (buy(x.price, x.name, () => { S.rod++; })) { shop(true); toast(`${x.name}: heitto ${x.reach.toLocaleString('fi-FI')} m, koukku ${fmtM(x.maxDepth)} asti.`); } }
      else if (kind === 'line') { const x = LINES[S.line + 1]; if (buy(x.price, 'Siima ' + x.mm + ' mm', () => { S.line++; })) { shop(true); toast(`Siima kestää nyt ${x.kg.toLocaleString('fi-FI')} kg.`); } }
      else if (kind === 'guide') { const nm = id === 'laituri' ? 'Kalaopas' : 'Oppaan sivu: ' + SPOTS[id].name; if (buy(SPOTS[id].guide, nm, () => { S.guide[id] = true; })) { Sfx.land(false); bucketPanel('o', false, id); } }
      else if (kind === 'gear') { const x = GEAR.find(q => q.id === id); if (buy(x.price, x.name, () => { S.own[id] = true; })) { shop(true); toast(`${x.name} on nyt käytössä.`); } }
      else if (kind === 'pass') { const x = PASSES.find(q => q.id === id); if (buy(x.price, x.name, () => { S.own[id] = true; })) { const sp = SPOT_ORDER.find(k => SPOTS[k].need === id), all = SPOT_ORDER.filter(k => SPOTS[k].need === id); Sfx.land(true); Fx.coins(30);
        panel(`<h2>${all.map(k => SPOTS[k].name).join(' ja ')} ${all.length > 1 ? 'aukesivat' : 'aukesi'}!</h2>${all.map(k => `<p><b style="color:var(--kulta)">${SPOTS[k].name}.</b> ${SPOTS[k].ds}</p>`).join('')}<p>Paikkaa vaihdetaan Kartta-napista ruudun yläreunassa. Uudella paikalla odottavat myös omat kalatehtävät.</p><button class="btn" id="go">Lähde: ${SPOTS[sp].name}</button><button class="btn ghost" id="close">Jää tähän</button>`); $('go').onclick = () => { Sfx.click(); closePanel(); travel(sp); }; } } });
  }
  const statsTable = () => `<h3>Tilanne</h3><table class="t"><tr><td>Peliaikaa</td><td>${mins()} min</td></tr><tr><td>Heittoja</td><td>${S.stats.casts}</td></tr><tr><td>Kaloja</td><td>${S.stats.fish}</td></tr><tr><td>Karanneita ja syötyjä syöttejä</td><td>${S.stats.lost}</td></tr><tr><td>Tehtäviä tehty</td><td>${S.stats.tasks}</td></tr><tr><td>Tuloja yhteensä</td><td>${fmt(S.stats.earned)}</td></tr></table>${S.log.length ? `<h3>Ostot ja peliaika</h3><table class="t">${S.log.slice(-14).map(l => `<tr><td>${l[1]}</td><td>${l[0]} min</td></tr>`).join('')}</table>` : ''}`;
  function travel(id, now) { if (!open(id) || id === S.spot) return; if (SPOTS[id].lappi && !S.juna && !now) { S.juna = true; save(); return cutscene('train', 0, 'Yöjuna vie sinut Lappiin', () => travel(id, true)); } // ensimmäinen matka Lappiin: junamatka-animaatio
    S.spot = id; F = null; trapAim = netAim = false; { const fl = (SPOTS[id].flies || []).filter(b => S.inv[b] > 0); if (fl.length && !fl.includes(S.bait)) S.bait = fl[0]; } ph = 'prep'; t = 0; fillTasks(id); initRises(); buildScene(); initShadows(); msg(SPOTS[id].name); hud(); prepHint(); save(); if (SPOTS[id].flies && !SPOTS[id].flies.some(b => S.inv[b] > 0)) toast(`Tällä paikalla ottavat parhaiten: ${SPOTS[id].flies.map(b => BAITS[b].long.toLowerCase()).join(' ja ')}. Niitä saa kyläkaupasta.`, 4200); }
  function mapPanel() {
    if (!(ph === 'prep' || ph === 'aim2')) return toast('Paikkaa voi vaihtaa heittojen välissä.'); Sfx.init(); Sfx.click(); ph = 'prep';
    panel(`<h2>Kartta</h2><p style="text-align:center">Nyt on ${TOD[scTod].name}. Vuorokaudenaika vaihtuu noin neljän minuutin välein ja vaikuttaa siihen, mikä kala syö.</p>
      ${SPOT_ORDER.map(id => { const s = SPOTS[id], o = open(id), here = id === S.spot, need = PASSES.find(p => p.id === s.need), kinds = Object.keys(s.fish), set = [S.trap && S.trap.spot === id ? 'katiska' : '', S.net && S.net.spot === id ? 'verkot' : ''].filter(Boolean); return `${id === 'puro' ? '<h3>Lappi</h3>' : ''}<div class="item ${o ? '' : 'wait'}">${ic(kinds[kinds.length - 1])}<div class="nm">${s.name}</div><div class="ds">${s.ds}<br>${kinds.map(k => S.J[k] ? SP[k].name : '?').join(', ')}${(() => { const n = o ? (S.tasks[id] || []).filter(x => tdef(x.id) && prog(x).done).length : 0; return n ? `<br><b style="color:var(--kulta)">Tehtäviä valmiina: ${n}</b>` : ''; })()}${set.length ? `<br><b style="color:var(--kulta)">Vedessä: ${set.join(' ja ')}</b>` : ''}</div><button class="buy" ${o && !here ? `data-go="${id}"` : 'disabled'}>${here ? 'Olet täällä' : o ? 'Mene' : need.name}</button></div>`; }).join('')}
      <button class="btn ghost" id="close">Sulje kartta</button>`);
    $('modalBody').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { Sfx.click(); closePanel(); travel(b.dataset.go); });
  }
  /* ---- Kalaopas: neuvot lasketaan pelin omista luvuista, joten ne pitävät paikkansa ---- */
  const BN = { worm: 'mato (Motomato paras)', toukka: 'toukka', taikina: 'taikina', taky: 'täkykala', lippa: 'lippa', lusikka: 'lusikka', jigi: 'jigi', vaappu1: 'pintavaappu', vaappu: 'vaappu', vaappu5: 'syvävaappu' }, TN = { aamu: 'aamulla', paiva: 'päivällä', ilta: 'illalla', yo: 'yöllä' };
  function guideRows(id) { const sp = SPOTS[id]; return Object.keys(sp.fish).filter(k => k !== 'vanhin').map(k => { const f = SP[k], zt = sp.fish[k];
    const capOf = z => { const c = sp.cap[k]; return Math.min(f.max, c ? (c[z] != null ? c[z] : (c._ || f.max)) : f.max); }, val = z => (zt[z] || 0) * capOf(z); // paras kohta: paljon kalaa ja isoa
    let bz = '_'; for (const z in zt) if (z !== '_' && val(z) > val(bz) + 1e-9) bz = z; const zm = zt[bz] || 0;
    const zn = (sp.zn && sp.zn[bz]) || ['koko alueella', 0, 5, ''], D = sp.bottom(zn[1], zn[2]), cap = capOf(bz), lo = f.bottom ? 0 : Math.min(f.band[1], D - .1), hi = f.bottom ? 0 : Math.max(lo, Math.min(f.band[2], D - .1));
    const others = Object.keys(zt).filter(z => z !== bz && zt[z] >= zm * .55 && (z === '_' || (sp.zn && sp.zn[z] && sp.zn[z][3]))).map(z => z === '_' ? 'muuallakin' : sp.zn[z][3]);
    const list = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' ja ' + l[l.length - 1] : l[0];
    const depth = f.bottom ? `koukku pohjaan, noin ${fmtM(D)}` : `${hi - lo < .15 ? 'noin ' + fmtM(lo) : n1(lo) + '–' + fmtM(hi)}${f.nearBottom ? ', mieluiten läheltä pohjaa' : ''} (pohja ${fmtM(D)})`;
    const pull = f.chase ? 1 + f.chase : 1, sc = { worm: (WORM[k] != null ? WORM[k] : 1) * 1.3 * pull }; ['toukka', 'taikina', 'taky'].forEach(b => sc[b] = (BM[b][k] != null ? BM[b][k] : 1) * pull); LURES.forEach(b => sc[b] = (BM[b][k] || 0) * 1.2 * 2.2);
    if (k === 'salakka' || k === 'kiiski' || k === 'sarki') sc.taky = 0; const top = (keys, n) => { const m = Math.max(...keys.map(b => sc[b])); return m > 0 ? keys.filter(b => sc[b] >= m * .6).sort((a, b) => sc[b] - sc[a]).slice(0, n) : []; }, bl = top(['worm', 'toukka', 'taikina', 'taky'], 2), ll = top(LURES, 2);
    const tm = TOD.map(x => [x.id, x.m[k] != null ? x.m[k] : 1]), mx = Math.max(...tm.map(x => x[1])), good = tm.filter(x => x[1] >= mx - .06).map(x => TN[x[0]]), bad = tm.filter(x => x[1] <= .6).map(x => TN[x[0]]);
    const how = f.chase ? 'vedä kohoa hiljalleen, liike houkuttelee' : (f.shy || 0) >= .5 ? 'anna kohon olla paikallaan, liike säikyttää' : '';
    return { k, f, place: zn[0] + (others.length ? ` (myös: ${others.join(', ')})` : ''), depth, deep: (f.bottom ? D : Math.min(f.band[1], D)) > 4, baits: bl.map(b => BN[b]).join(', '), lures: ll.map(b => BN[b]).join(', '), time: bad.length >= 3 ? 'käytännössä vain ' + list(good) : mx > 1.05 || bad.length ? (mx > 1.05 ? 'parhaiten ' + list(good) : 'mihin aikaan vain') + (bad.length ? `, huonosti ${list(bad)}` : '') : 'mihin aikaan vain', how, cap, small: WORMSIZE[k] && WORMSIZE[k].max < cap ? WORMSIZE[k].max : 0 }; }); }
  function guidePage(id) { const sp = SPOTS[id];
    if (sp.fly) return `<h3>${sp.name}</h3><p>${sp.ds}</p><canvas class="gmap" data-map="${id}" width="640" height="400"></canvas><p class="note">Kartta ylhäältä: sinä olet alhaalla keskellä. Nuolet näyttävät virran suunnan.</p>
      ${(sp.ff || []).map(k => { const f = SP[k], best = FLYS.filter(b => (FM[b][k] || 0) >= .75).sort((a, b) => FM[b][k] - FM[a][k]).slice(0, 2), cap = Math.min(f.max, sp.cap[k]._ * Math.max(...sp.lies.map(l => l[2])));
        return `<div class="gfish">${ic(k)}<div><b>${f.name}</b> <i>jopa ${fmtG(cap)} · ${f.price.toLocaleString('fi-FI')} €/kg</i><span><em>Perho</em>${best.map(b => BAITS[b].long.toLowerCase()).join(', ')}</span><span><em>Väsytys</em>${STYLE[k].tip}</span></div></div>`; }).join('')}
      <div class="how">${(sp.tips || []).concat(FLYGUIDE).map(l => `<b>•</b><span>${l}</span>`).join('')}</div>`;
    return `<h3>${sp.name}</h3><p>${sp.ds}</p><canvas class="gmap" data-map="${id}" width="640" height="400"></canvas><p class="note">Kartta ylhäältä: sinä olet alhaalla keskellä, ylhäällä on kauimmainen vesi. Mitä tummempi, sitä syvempää.</p>
      ${guideRows(id).map(r => `<div class="gfish">${ic(r.k)}<div><b>${r.f.name}</b> <i>jopa ${fmtG(r.cap)} · ${r.f.price.toLocaleString('fi-FI')} €/kg</i>
        <span><em>Paikka</em>${r.place}</span><span><em>Syvyys</em>${r.depth}${r.deep ? '. Vaatii liukukohon' : ''}</span><span><em>Syötti</em>${r.baits}</span>${r.small ? `<span><em>Koko</em>Madolla jää pieneksi, enintään noin ${fmtG(r.small)}. Isot ottavat täkyyn tai uistimeen.</span>` : ''}${r.lures ? `<span><em>Uistin</em>${r.lures}${S.own.virveli ? '' : ' (vaatii virvelin)'}</span>` : ''}<span><em>Aika</em>${r.time}</span>${r.how ? `<span><em>Tapa</em>${r.how}</span>` : ''}${STYLE[r.k] ? `<span><em>Väsytys</em>${STYLE[r.k].tip}</span>` : ''}</div></div>`).join('')}`; }
  function paintMaps() { $('modalBody').querySelectorAll('canvas[data-map]').forEach(c => { const sp = SPOTS[c.dataset.map], q = c.getContext('2d'), w = c.width, h = c.height, pad = 8, X = a => pad + (a + 1) / 2 * (w - 2 * pad), Y = m => h - 34 - m / RANGE * (h - 44), n = 40, m2 = 32, cw = (w - 2 * pad) / n, ch = (h - 44) / m2;
    q.fillStyle = '#0a2f3b'; q.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) for (let j = 0; j < m2; j++) { const a = -1 + (i + .5) * 2 / n, m = (j + .5) * RANGE / m2, D = sp.bottom(a, m), u = clamp((D - .4) / (D > 4.5 ? 9 : 5.2), 0, 1); q.fillStyle = `rgb(${Math.round(150 - 138 * u)},${Math.round(214 - 150 * u)},${Math.round(222 - 112 * u)})`; q.fillRect(X(a) - cw / 2 - .5, Y(m) - ch / 2 - .5, cw + 1, ch + 1); }
    q.fillStyle = '#5a3820'; q.fillRect(0, h - 30, w, 30); q.fillStyle = '#fff4dc'; q.font = '700 22px "Barlow Semi Condensed", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(sp.boat ? 'VENE' : 'RANTA', w / 2, h - 14);
    q.font = '600 23px "Barlow Semi Condensed", Arial, sans-serif'; q.textAlign = 'left'; q.fillStyle = 'rgba(255,244,220,.85)'; [4, 8, 12].forEach(m => { q.fillRect(0, Y(m), 12, 3); q.fillText(m + ' m', 16, Y(m)); });
    q.textAlign = 'center'; q.font = '700 30px "Barlow Semi Condensed", Arial, sans-serif'; for (const z in sp.zn) { const zn = sp.zn[z]; if (!zn[3]) continue; const t = `${zn[3]} ${fmtM(sp.bottom(zn[1], zn[2]))}`, tw = q.measureText(t).width + 22, x = clamp(X(zn[1]), tw / 2 + 62, w - tw / 2 - 6), y = Y(zn[2]); q.fillStyle = 'rgba(4,18,24,.8)'; Art.rr(q, x - tw / 2, y - 21, tw, 42, 10); q.fill(); q.strokeStyle = '#f2c14e'; q.lineWidth = 1.5; q.stroke(); q.fillStyle = '#fff4dc'; q.fillText(t, x, y + 1); }
    if (sp.cur) { q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = 3; [6, 8, 10].forEach(m => { const y = Y(m); q.beginPath(); q.moveTo(w * .08, y); q.lineTo(w * .22, y); q.lineTo(w * .19, y - 6); q.moveTo(w * .22, y); q.lineTo(w * .19, y + 6); q.stroke(); }); } }); }
  function bucketPanel(tab, keep, gid) {
    Sfx.init(); if (!keep) Sfx.click(); const sc = keep ? $('modalBody').scrollTop : 0, list = S.bucket.slice().sort((a, b) => b.w - a.w), nk = S.bucket.filter(f => f.k).length, nt = takyList().length;
    const gsp = gid && S.guide[gid] ? gid : S.guide[S.spot] ? S.spot : SPOT_ORDER.find(k => S.guide[k]), owned = SPOT_ORDER.filter(k => S.guide[k]);
    const tabs = `<div class="tabs"><button data-tab="s" class="${tab !== 'j' && tab !== 'o' ? 'on' : ''}">Saalis</button><button data-tab="j" class="${tab === 'j' ? 'on' : ''}">Päiväkirja</button><button data-tab="o" class="${tab === 'o' ? 'on' : ''}">Opas</button></div>`;
    panel(`<h2>${tab === 'o' ? 'Kalaopas' : holdName() === 'Vene' ? 'Veneen saalis' : holdName()}</h2>${tabs}` + (tab === 'o' ? (gsp ? `${owned.length > 1 ? `<div class="tabs small wrap">${owned.map(k => `<button data-g="${k}" class="${k === gsp ? 'on' : ''}">${SPOTS[k].name}</button>`).join('')}</div>` : ''}${guidePage(gsp)}${S.guide[S.spot] ? '' : `<p class="note">Tämän paikan (${spot().name}) sivu puuttuu oppaasta. Sen saa kyläkaupasta.</p>`}` : `<p style="text-align:center">Sinulla ei vielä ole Kalaopasta. Sen saa kyläkaupasta: opas kertoo, mistä, millä ja milloin kunkin kalan saa.</p>`) : tab === 'j' ? `<h3>Kalapäiväkirja · ${SP_ORDER.filter(k => S.J[k]).length}/${SP_ORDER.length} lajia</h3><div class="jgrid">${SP_ORDER.map(k => { const j = S.J[k]; return j ? `<div class="j">${ic(k)}<b>${SP[k].name}</b><span>${fmtG(j.w)} · ${j.n} kpl</span><small>${SPOTS[j.spot] ? SPOTS[j.spot].name : ''}<br>${j.bait === 'katiska' || j.bait === 'verkot' ? j.bait : `${BAITS[j.bait] ? BAITS[j.bait].name.toLowerCase() : ''}, ${fmtM(j.depth || 1)}`}</small></div>` : `<div class="j no">${ic(k)}<b>?</b><span>ei vielä saatu</span></div>`; }).join('')}</div>

      <p class="note">Päiväkirja muistaa kunkin lajin ennätyksen: painon, paikan, syötin ja koukun syvyyden.</p>` :
      `<p style="text-align:center">${S.bucket.length} kalaa, ${fmtG(bucketKg())} / ${cap()} kg. Myytävää ${fmt(sellVal())}${nk ? `, pidät ${nk}` : ''}${nt ? `, täkyjä ${nt}` : ''}.</p>
      ${list.length ? `<div class="flist">${list.slice(0, 90).map(f => `<div class="frow"><span>${SP[f.key].name}</span><span>${fmtG(f.w)}</span><span>${fmt(f.v)}</span><button class="tg ${f.k ? 'on' : ''}" data-k="${S.bucket.indexOf(f)}">Pidä</button>${f.w <= TAKY_MAX ? `<button class="tg ${f.t ? 'on' : ''}" data-y="${S.bucket.indexOf(f)}">Täky</button>` : '<i></i>'}</div>`).join('')}</div>${list.length > 90 ? `<p class="note">ja ${list.length - 90} pienintä kalaa</p>` : ''}
      <div class="tabs small"><button data-all="1">Pidä kaikki</button><button data-all="0">Poista merkinnät</button></div>` : '<p style="text-align:center">Ei vielä saalista.</p>'}
      <p class="note"><b>Pidä</b>: kalaa ei myydä kaupassa, joten se säästyy vaikka tehtävään. <b>Täky</b>: alle ${fmtG(TAKY_MAX)} painava kala säästetään syötiksi hauelle ja isolle ahvenelle. Täky valitaan sitten syöttinapista.</p>`) +
      `<button class="btn" id="close">Takaisin kalaan</button>`);
    $('modalBody').scrollTop = sc; const q = sel => $('modalBody').querySelectorAll(sel), again = () => { Sfx.click(); save(); bucketPanel(tab, true); };
    paintMaps(); q('[data-tab]').forEach(b => b.onclick = () => { Sfx.click(); bucketPanel(b.dataset.tab, false); }); q('[data-g]').forEach(b => b.onclick = () => { Sfx.click(); bucketPanel('o', false, b.dataset.g); });
    q('[data-k]').forEach(b => b.onclick = () => { const f = S.bucket[+b.dataset.k]; f.k = f.k ? undefined : 1; delete f.t; again(); });
    q('[data-y]').forEach(b => b.onclick = () => { const f = S.bucket[+b.dataset.y]; f.t = f.t ? undefined : 1; delete f.k; again(); if (f.t) tip('taky2', 'Täky on merkitty. Vaihda se syötiksi syöttinapista ennen heittoa.'); });
    q('[data-all]').forEach(b => b.onclick = () => { S.bucket.forEach(f => { if (b.dataset.all === '1') { if (!f.t) f.k = 1; } else { delete f.k; delete f.t; } }); again(); });
  }
  const HOW = `<div class="how"><b>1</b><span>Säädä koukun syvyys vasemman alakulman mittarista. Eri kalat uivat eri syvyyksissä, ja pohjan syvyys näkyy mittarissa heiton jälkeen.</span>
    <b>2</b><span>Napauta kahdesti: ensin lukittuu suunta, sitten heiton voima. Mittari ei kerro metrejä, joten kantama pitää oppia kokeilemalla.</span>
    <b>3</b><span>Pidä sormea ruudulla, niin koho liikkuu hitaasti lähemmäs. Liike houkuttelee ahventa ja haukea, mutta arat kalat säikkyvät.</span>
    <b>4</b><span>Nykiminen on maistelua. Kun koho sukeltaa, napauta: vastaisku.</span>
    <b>5</b><span>Iso kala väsytetään: paina ja vedä, päästä ja löysää. Jokainen laji potkii omalla tavallaan.</span>
    <b>6</b><span>Tehtävät-napista löytyy neljä kalatehtävää tälle paikalle. Kartta-napista vaihdat kalapaikkaa.</span>
    <b>7</b><span>Kaupasta saa katiskan ja veneen omistaja myös verkot. Ne lasketaan ja koetaan Pyydykset-napista, joka ilmestyy Tehtävät-napin alle.</span></div>`;
  function intro() { // tarina ensin, ohjeet sen jälkeen
    panel(`<h2>Kalasoppa</h2><canvas id="introFish" width="440" height="273"></canvas><p>Sinä rakastat kalastusta, ja edessä on kokonainen kesä papan luona järven rannalla.</p><p>Eräänä iltana pappa kertoi tarinan. Ulkoluotojen takana lymyää <b style="color:var(--kulta)">Järven vanhin</b>, valtava hauki, jonka hän näki nuorena. Moni on saanut sen koukkuun, mutta kukaan ei ole saanut sitä ylös.</p><p>Sinä päätit saada sen satimeen. Matka ulkoluodoille on pitkä: aloitat kotilaiturilta mato-ongella ja tarvitset parempia välineitä, veneen ja paljon taitoa.</p><button class="btn" id="go">Jatka</button>`);
    try { $('introFish').getContext('2d').drawImage(Art.fishSprite('vanhin', 440), 0, 0); } catch (e) {}
    $('go').onclick = () => { Sfx.init(); Sfx.click(); intro2(); }; }
  function intro2() { panel(`<h2>Näin pääset alkuun</h2><p>Olet kotilaiturilla mato-onki kädessä. Taskussa on ${fmt(S.money)} ja purkissa ${S.inv.dug} kaivettua matoa. Kalat myydään kyläkaupassa, ja kyläläiset tilaavat aineksia soppiinsa.</p>${HOW}<button class="btn" id="go">Ongelle!</button>`); $('go').onclick = () => { Sfx.init(); Sfx.click(); S.intro = true; S.seen2 = true; S.seen3 = true; S.seen4 = true; S.seen5 = true; S.seen6 = true; S.seen7 = true; S.seen8 = true; S.seen9 = true; S.seen10 = true; closePanel(); }; }
  function menu() {
    Sfx.init(); Sfx.click();
    panel(`<h2>Ohjeet</h2>${HOW}<p>Välineet nyt: ${rod().name} (heitto ${rod().reach} m, koukku ${fmtM(maxD())}), ${lineName(S.line).toLowerCase()} kestää ${line().toLocaleString('fi-FI')} kg${GEAR.filter(x => S.own[x.id]).map(x => ', ' + x.name.toLowerCase()).join('')}.</p>
      ${statsTable()}<button class="btn" id="snd">Äänet: ${Sfx.muted ? 'pois' : 'päällä'}</button>
      ${S.juna ? '<button class="btn ghost" id="rw3">Katso junamatka uudelleen</button>' : ''}${S.done ? '<button class="btn ghost" id="rw1">Katso kyläjuhla uudelleen</button>' : ''}${S.done2 ? '<button class="btn ghost" id="rw2">Katso lohitrofee uudelleen</button>' : ''}
      ${IOSAPP ? `<button class="btn ghost" id="fullh">Koko näytön korkeus (kokeilu): ${FULLH() ? 'päällä' : 'pois'}</button><p class="note">Kokeilu poistaa alareunan tumman kaistan, jos puhelin sallii sen. Jos alareuna leikkautuu, kytke takaisin pois.</p>` : ''}
      ${typeof SND_CREDITS !== 'undefined' ? `<h3>Lintujen äänet</h3><p class="note">Aidot äänitykset: xeno-canto.org, lisenssi CC BY-NC-SA 4.0. ${SND_CREDITS.map(c => `${c[0]}: ${c[1]} (${c[2]})`).join(' · ')}. Äänityksistä on leikattu lyhyet pätkät.</p>` : ''}
      ${TEST ? `<div class="testi"><b>Testityökalut</b><div><button data-t="money">+50 €</button><button data-t="money2">+500 €</button><button data-t="baits">+20 jokaista syöttiä</button><button data-t="open">Avaa kaikki rannat</button><button data-t="time">Seuraava vuorokaudenaika</button><button data-t="soak">Puoli vuorokautta eteenpäin</button><button data-t="cut1">Näytä kyläjuhla</button><button data-t="cut2">Näytä lohitrofee</button><button data-t="cut3">Näytä junamatka</button><button data-t="story">Näytä alkutarina</button><button data-t="big">Seuraava kala iso</button><button data-t="tasks">Uudet tehtävät</button><button data-t="gear">Vapa ja siima +1</button><button data-t="allgear">Kaikki välineet, uistimet ja oppaan sivut</button><button data-t="nobait">Syötit nollaan</button><button data-t="reset">Aloita alusta</button></div></div>` : ''}
      <button class="btn ghost" id="close">Takaisin kalaan</button>`);
    if ($('rw3')) $('rw3').onclick = () => { closePanel(); cutscene('train', 0, 'Yöjuna Lappiin', () => prepHint()); };
    if ($('rw1')) $('rw1').onclick = () => { closePanel(); cutscene('feast', rec('vanhin') || 16.2, 'Kyläjuhla Järven vanhimman kunniaksi', () => prepHint()); };
    if ($('rw2')) $('rw2').onclick = () => { closePanel(); cutscene('trophy', rec('lohi') || 11.4, 'Joen kuningas papan takan päällä', () => prepHint()); };
    if ($('fullh')) $('fullh').onclick = () => { try { localStorage.setItem('kalasoppa.koko', FULLH() ? '0' : '1'); } catch (e) {} Sfx.click(); resize(); menu(); };
    $('snd').onclick = () => { Sfx.setMuted(!Sfx.muted); if (!Sfx.muted) Sfx.click(); save(); menu(); };
    $('modalBody').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; Sfx.click();
      if (k === 'money') S.money = r2(S.money + 50); else if (k === 'money2') S.money = r2(S.money + 500); else if (k === 'baits') { ['moto', 'toukka', 'taikina'].forEach(x => S.inv[x] += 20); }
      else if (k === 'open') { PASSES.forEach(p => S.own[p.id] = true); giveFlyKit(); } else if (k === 'tasks') { delete S.tasks[S.spot]; S.tasks[S.spot] = []; fillTasks(S.spot); } else if (k === 'allgear') { giveFlyKit(); SPOT_ORDER.forEach(x => S.guide[x] = true); GEAR.forEach(x => S.own[x.id] = true); LURES.forEach(x => S.inv[x] += 4); FLYS.forEach(x => S.inv[x] += 4); }
      else if (k === 'cut1') { closePanel(); return finale(); } else if (k === 'cut2') { closePanel(); return finale2(); } else if (k === 'cut3') { closePanel(); return cutscene('train', 0, 'Yöjuna vie sinut Lappiin', () => prepHint()); } else if (k === 'story') return intro();
      else if (k === 'soak') { S.clock += NET_SOAK; closePanel(); if (ph === 'prep') toPrep(); return toast('Puoli vuorokautta kului.'); } else if (k === 'gear') { S.rod = Math.min(RODS.length - 1, S.rod + 1); S.line = Math.min(LINES.length - 1, S.line + 1); } else if (k === 'time') { S.clock = (Math.floor(S.clock / TOD_SECS) + 1) * TOD_SECS; closePanel(); if (ph === 'prep') toPrep(); return; }
      else if (k === 'nobait') { for (const x in S.inv) S.inv[x] = 0; } else if (k === 'big') { forceBig = true; closePanel(); return toast('Seuraava tärppi on tämän paikan iso kala.'); }
      else if (k === 'reset') { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); return; } save(); hud(); menu(); });
  }

  function start() {
    load(); resize(); initShadows(); initRises(); hud();
    cv.addEventListener('pointerdown', e => { e.preventDefault(); down(); });
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('blur', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', e => { if (e.code === 'Space' && !modalOpen) { e.preventDefault(); if (!e.repeat) down(); } }); document.addEventListener('keyup', e => { if (e.code === 'Space') up(); });
    const gz = $('gauge'); let drag = false; const fromY = e => { const r = gz.getBoundingClientRect(); setDepth(((e.clientY - r.top) * (248 / r.height) - GZ.top) / GZ.pxm); };
    gz.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; try { gz.setPointerCapture(e.pointerId); } catch (x) {} fromY(e); }); gz.addEventListener('pointermove', e => { if (drag) fromY(e); }); gz.addEventListener('pointerup', () => { drag = false; save(); }); gz.addEventListener('pointercancel', () => { drag = false; });
    $('depthUp').onclick = () => setDepth(S.depth - (maxD() > 4 ? .5 : .1)); $('depthDown').onclick = () => setDepth(S.depth + (maxD() > 4 ? .5 : .1));
    const busy = () => ph === 'fight' || ph === 'lift' || ph === 'haul' || ph === 'tlift'; $('trapBtn').onclick = () => { if (!busy()) trapPanel(); };
    $('shopBtn').onclick = () => { if (!busy()) shop(); }; $('bucketBtn').onclick = () => { if (!busy()) bucketPanel(); }; $('menuBtn').onclick = () => { if (!busy()) menu(); }; $('mapBtn').onclick = () => { if (!busy()) mapPanel(); }; $('taskBtn').onclick = () => { if (!busy()) tasksPanel(); };
    $('baitBtn').onclick = () => { Sfx.init(); if (!(ph === 'prep' || ph === 'aim2')) return toast('Syötin voi vaihtaa ennen heittoa.'); const l = baits(); if (l.length > 1) { S.bait = l[(l.indexOf(S.bait) + 1) % l.length]; Sfx.click(); hud(); save(); if (S.bait === 'taky') tip('taky', 'Täky on pieni kala omasta saaliistasi. Hauki ja iso ahven ottavat siihen.'); } else toast(l.length ? 'Sinulla on vain yhtä syöttiä.' : 'Syötit loppuivat.'); };
    $('digBtn').onclick = dig;
    let rt = null; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });
    window.addEventListener('pagehide', save); setInterval(save, 15000);
    if (document.fonts && document.fonts.load) document.fonts.load('20px "Bowlby One"').then(() => { hud(); }).catch(() => {});
    prepHint(); if (!S.intro) intro();
    last = performance.now(); requestAnimationFrame(loop);
  }
  return { start, S, get phase() { return ph; }, get F() { return F; }, get fs() { return fs; }, get pw() { return pw; }, get dir() { return dir; },
    _t: { rates: () => rates(), rebuild: () => buildScene(), guideRows, fx: () => F && mX(F.a, F.m) / W, setF: f => { F = f; }, travel: id => travel(id, true), grudge, setAim: (a, p) => { aimT = ((a + 1) / 2) / .42; if (p != null) { ph = 'aim2'; t = 1; aimT = p / .62; } }, fightInit, fightTick, wcap, rollWeight, own: () => S.own, quiz: () => quiz, lift: () => lift, trapRoll, startHaul, trapPanel, haul: () => haul, aims: () => [trapAim, netAim], rz: () => RZ, flyMark: () => flyMark(), flyDown, flyUp, sonarHint: () => sonarHint(), taskEvent, fillTasks, prog, claim, tdef } };
})();
Soppa.start();

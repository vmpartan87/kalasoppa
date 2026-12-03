/* ===== Äänet: syntetisoidaan Web Audiolla, ei äänitiedostoja ===== */
const Sfx = (() => {
  let ctx = null, master = null, nbuf = null, muted = false, spinT = null, cuckooT = null, out = null, anticG = null, birdBus = null, scene = 'aamu';
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = muted ? 0 : .9;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nbuf.getChannelData(0); let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .04 * w) / 1.04; d[i] = w * .6 + last * 6; }
      ambient();
    } catch (e) { ctx = null; }
  }
  function tone(f, t, d, type, v, f2) {
    if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime + t;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v || .2, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g); g.connect(out || master); o.start(t0); o.stop(t0 + d + .05);
  }
  function noise(t, d, v, f, q, type, f2) {
    if (!ctx) return; const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t0 = ctx.currentTime + t;
    s.buffer = nbuf; s.loop = true; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + d); fl.Q.value = q || 1;
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    s.connect(fl); fl.connect(g); g.connect(out || master); s.start(t0, Math.random()); s.stop(t0 + d + .05);
  }
  function ambient() { // laineiden liplatus ja käki
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = nbuf; s.loop = true; fl.type = 'lowpass'; fl.frequency.value = 520; g.gain.value = .05; lfo.frequency.value = .17; lg.gain.value = .03;
    lfo.connect(lg); lg.connect(g.gain); s.connect(fl); fl.connect(g); g.connect(master); s.start(); lfo.start();
    // lintujen ääniväylä: hento kaiku tekee laulusta metsän takaa kuuluvaa
    birdBus = ctx.createGain(); const dl = ctx.createDelay(.6), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = .23; fb.gain.value = .26; wet.gain.value = .2;
    birdBus.connect(master); birdBus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
    { const cv = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.7), ir = ctx.createBuffer(2, n, ctx.sampleRate), rv = ctx.createGain(); // metsän ja järvenselän kaiku: vaimeneva kohinaheräte
      for (let c = 0; c < 2; c++) { const dta = ir.getChannelData(c); for (let i = 0; i < n; i++) dta[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4) * Math.min(1, i / 500); }
      cv.buffer = ir; rv.gain.value = .3; birdBus.connect(cv); cv.connect(rv); rv.connect(master); }
    loadSnd(); cuckooT = setTimeout(birdTick, 2500);
  }
  /* ---- Linnut: aamulla ja päivällä laulua, illalla käki, yöllä hiljaista ---- */
  const R = (x, y) => x + Math.random() * (y - x), pick = l => l[Math.floor(Math.random() * l.length)];
  const BIRDS = { // jokainen palauttaa laulun keston sekunteina
    tali(v) { const f = R(3900, 4500), n = 2 + (Math.random() * 3 | 0), three = Math.random() < .5, step = three ? .5 : .36; // talitiainen: ti-ti-tyy
      for (let i = 0; i < n; i++) { const t = i * step; tone(f, t, .1, 'sine', v); if (three) tone(f, t + .15, .1, 'sine', v); tone(f * .78, t + (three ? .3 : .16), .17, 'sine', v); } return n * step; },
    peippo(v) { let t = 0, f = R(4600, 5200); // peippo: kiihtyvä laskeva säe ja loppukiekaus
      for (let i = 0; i < 11; i++) { const d = .075 - i * .002; tone(f, t, d, 'sine', v, f * .86); t += d + .035 - i * .0015; f *= .955; }
      tone(f * 1.05, t, .09, 'sine', v, f * 1.5); tone(f * 1.5, t + .1, .13, 'sine', v, f * .9); return t + .3; },
    paju(v) { let t = 0, f = R(4800, 5400); // pajulintu: pehmeä, laskeva vihellyssarja
      for (let i = 0; i < 9; i++) { tone(f, t, .13, 'sine', v * (.55 + .45 * Math.sin(i / 8 * Math.PI)), f * .9); t += .17; f *= .93; } return t; },
    tiltaltti(v) { let t = 0; const f = R(4200, 4700), n = 5 + (Math.random() * 5 | 0); // tiltaltti: tilt-talt-tilt-talt
      for (let i = 0; i < n; i++) { const g = Math.random() < .5 ? f : f * .84; tone(g, t, .09, 'sine', v, g * .82); t += .21; } return t; },
    rastas(v) { let t = 0; const n = 3 + (Math.random() * 3 | 0); // mustarastas: matalia huilumaisia säkeitä
      for (let i = 0; i < n; i++) { const f = R(1700, 2700), d = R(.14, .3); tone(f, t, d, 'sine', v, f * R(.85, 1.25)); tone(f * 2, t, d * .8, 'sine', v * .15); t += d + R(.03, .12); } return t; },
    kaki(v) { const n = 3 + (Math.random() * 5 | 0); // käki: kuk-kuu, pieni terssi alaspäin
      for (let i = 0; i < n; i++) { const t = i * 1.15; tone(672, t, .24, 'sine', v); tone(1344, t, .18, 'sine', v * .14); tone(534, t + .36, .38, 'sine', v); tone(1068, t + .36, .26, 'sine', v * .14); } return n * 1.15; }
  };
  // Aidot äänitykset (SND) puretaan muistiin käynnistyksessä. Jos jokin ei ole vielä valmis, soi syntetisoitu varaääni.
  const BUF = {}, FALLBACK = { pajulintu: 'paju', mustarastas: 'rastas', laulurastas: 'rastas' };
  function loadSnd() { if (typeof SND === 'undefined') return; for (const k in SND) SND[k].forEach(b64 => { try { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); ctx.decodeAudioData(u.buffer, buf => { (BUF[k] = BUF[k] || []).push(buf); }, () => {}); } catch (e) {} }); }
  const LAST = {}; let live = [], quiet = false, qsrc = null; // live: parhaillaan soivat linnut, jotta nimen voi näyttää ruudulla
  function playSnd(name, vol, delay, pan) { const l = BUF[name]; if (!l || !l.length) return 0; const others = l.filter(b => b !== LAST[name]), buf = pick(others.length ? others : l); LAST[name] = buf; // ei samaa pätkää kahdesti peräkkäin
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.playbackRate.value = R(.98, 1.02); g.gain.value = vol; src.connect(g);
    if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = pan || 0; g.connect(pn); pn.connect(birdBus); } else g.connect(birdBus); // jokainen lintu laulaa omasta suunnastaan
    src.start(ctx.currentTime + (delay || 0)); live.push({ name, src, t0: ctx.currentTime + (delay || 0), t1: ctx.currentTime + (delay || 0) + buf.duration }); return buf.duration + (delay || 0); }
  const sing = (name, v) => { if (quiet) return 0; const pan = R(-.85, .85); let len = playSnd(name, v, 0, pan); if (len && name === 'tali') { const n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) len = playSnd(name, v, len + R(.5, 1.6), pan); } // talitiainen toistaa lyhyttä säettään
    else if (len && name === 'kapytikka' && Math.random() < .6) len = playSnd(name, v, len + R(3, 6), pan); // tikka rummuttaa uudestaan hetken päästä
    else if (len && name === 'jarripeippo' && Math.random() < .7) len = playSnd(name, v, len + R(2, 4), pan); // järripeipon rääkäisy toistuu harvakseltaan
    if (len) return len; const f = BIRDS[FALLBACK[name] || name]; if (!f) return 0; out = birdBus; len = f(v * .14); out = null; live.push({ name, t0: ctx.currentTime, t1: ctx.currentTime + len }); return len; };
  // Tausta: kun peli siirretään pois ruudulta (koti-näppäin, toinen sovellus, näytön lukitus), äänet pysäytetään kokonaan ja jatketaan palatessa.
  // Ilman tätä Android-sovelluksena asennettu peli jatkaa laineiden ja lintujen soittamista taustalla.
  const sleep = () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, wake = () => { if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else wake(); });
  window.addEventListener('pagehide', sleep); window.addEventListener('pageshow', wake); document.addEventListener('freeze', sleep); document.addEventListener('resume', wake);
  function birdTick() {
    let wait = 6;
    if (ctx && ctx.state === 'running' && !document.hidden && !muted && !quiet) {
      if (scene.slice(0, 2) === 'l_') { const sc0 = scene, tod = scene.slice(2), again = (l, lo, hi) => { if (Math.random() < .35) setTimeout(() => { if (ctx.state === 'running' && !muted && scene === sc0) sing(pick(l), R(lo, hi)); }, R(500, 2200)); }; // Lappi: tunturikoivikon ja jänkien linnut
        if (tod === 'aamu') { wait = sing(pick(['sinirinta', 'pajulintu', 'jarripeippo', 'punakylkirastas', 'liro', 'sinirinta', 'pajulintu', 'riekko']), R(.16, .32)) + R(.8, 3); again(['pajulintu', 'jarripeippo', 'liro'], .07, .15); }
        else if (tod === 'paiva') wait = sing(pick(['pajulintu', 'jarripeippo', 'kapustarinta', 'liro', 'pajulintu']), R(.12, .24)) + R(4, 9);
        else if (tod === 'ilta') { wait = sing(pick(['punakylkirastas', 'sinirinta', 'kapustarinta', 'kaki', 'punakylkirastas', 'sinirinta']), R(.15, .28)) + R(2.5, 7); again(['kapustarinta', 'pajulintu'], .06, .13); }
        else wait = sing(pick(['kapustarinta', 'punakylkirastas', 'riekko', 'kuikka', 'kapustarinta', 'sinirinta']), R(.14, .26)) + R(6, 14); } // yötön yö: linnut laulavat harvakseltaan läpi yön
      else { // järvi: rannalla kuuluu metsän linnut läheltä ja rantalinnut, veneessä (v_) lokit ja joutsenet ja metsä kauempaa
        const sc0 = scene, water = scene.slice(0, 2) === 'v_', tod = water ? scene.slice(2) : scene, fv = water ? .55 : 1;
        const forest = { aamu: ['tali', 'peippo', 'pajulintu', 'tiltaltti', 'mustarastas', 'laulurastas', 'peippo', 'pajulintu', 'punarinta', 'sinitiainen', 'sinitiainen', 'kapytikka'], paiva: ['peippo', 'pajulintu', 'tali', 'tiltaltti', 'peippo', 'sinitiainen', 'vastarakki', 'kapytikka'],
          ilta: ['kaki', 'kaki', 'kaki', 'laulurastas', 'mustarastas', 'laulurastas', 'punarinta', 'punarinta'], yo: ['lehtopollo'] }[tod] || ['peippo'];
        const wet = (water ? { aamu: ['naurulokki', 'joutsen', 'naurulokki', 'kuikka'], paiva: ['naurulokki', 'naurulokki', 'joutsen'], ilta: ['joutsen', 'naurulokki', 'kuikka'], yo: ['kuikka', 'kuikka', 'joutsen'] }
          : { aamu: ['sinisorsa', 'rantasipi', 'vastarakki', 'joutsen'], paiva: ['naurulokki', 'sinisorsa', 'rantasipi', 'vastarakki', 'sinisorsa'], ilta: ['rantasipi', 'joutsen', 'sinisorsa', 'naurulokki'], yo: ['kuikka', 'kuikka', 'joutsen'] })[tod] || ['sinisorsa'];
        const useW = Math.random() < (tod === 'yo' ? .6 : water ? .5 : .24), name = pick(useW ? wet : forest), far = name === 'naurulokki' || name === 'joutsen' ? .7 : 1;
        if (tod === 'yo' && Math.random() < .4) wait = R(10, 20); // yö on enimmäkseen hiljainen
        else wait = sing(name, (useW ? R(.15, .27) * far : name === 'kaki' ? R(.22, .36) : R(.14, .3) * fv)) + (tod === 'aamu' ? R(.6, 2.6) : tod === 'paiva' ? R(3.5, 8) : tod === 'ilta' ? R(3.5, 9) : R(9, 18));
        if (tod === 'aamu' && Math.random() < .4) setTimeout(() => { if (ctx.state === 'running' && !muted && scene === sc0) sing(pick(['tali', 'pajulintu', 'tiltaltti', 'peippo', 'laulurastas', 'sinitiainen']), R(.07, .16) * fv); }, R(400, 1800)); }
    }
    cuckooT = setTimeout(birdTick, wait * 1000);
  }
  const seq = (notes, step, d, type, v) => notes.forEach((n, i) => n && tone(n, i * step, d, type, v));
  return {
    init, get muted() { return muted; }, audio() { return ctx ? { ctx, out: master } : null; }, // juhlakohtausten musiikki soi saman äänenvoimakkuuden ja mykistyksen kautta
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .9; },
    setScene(id) { if (id === scene) return; scene = id; if (ctx) { clearTimeout(cuckooT); cuckooT = setTimeout(birdTick, 1800); } }, // vuorokaudenaika vaihtaa linnut
    birdTest(name) { if (ctx) return sing(name, .25); },
    singing() { if (!ctx || muted || quiet) return []; const now = ctx.currentTime; live = live.filter(l => l.t1 > now); const out = []; live.forEach(l => { if (l.t0 <= now + .05 && l.t1 - now > .25 && !out.includes(l.name)) out.push(l.name); }); return out; }, // lajit, jotka laulavat juuri nyt
    birdsQuiet(q) { quiet = !!q; if (quiet) { live.forEach(l => { try { if (l.src) l.src.stop(); } catch (e) {} }); live = []; } }, // lintuvisan ajaksi taustalinnut vaikenevat
    clips(name) { return (BUF[name] || []).length; },
    quizPlay(name, i) { if (!ctx) return 0; this.quizStop(); const l = BUF[name]; if (!l || !l.length) return 0; const buf = l[i % l.length], src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; g.gain.value = .55; src.connect(g); g.connect(birdBus); src.start(); qsrc = src; return buf.duration; },
    quizStop() { try { if (qsrc) qsrc.stop(); } catch (e) {} qsrc = null; }, birdsReady() { return Object.keys(BUF).map(k => k + ':' + BUF[k].length).join(' '); },
    click() { tone(880, 0, .05, 'triangle', .1); },
    bet(up) { tone(up ? 660 : 520, 0, .07, 'triangle', .12); tone(up ? 880 : 400, .05, .08, 'triangle', .1); },
    spinStart() { noise(0, .22, .1, 500, .8, 'bandpass', 1800); clearInterval(spinT); spinT = setInterval(() => noise(0, .028, .035, 2300, 3), 82); },
    spinEnd() { clearInterval(spinT); spinT = null; },
    reelStop() { tone(165, 0, .14, 'sine', .42, 72); noise(0, .045, .16, 950, 1); },
    scatter(n) { const f = [784, 988, 1175, 1319, 1568][Math.min(4, n - 1)]; tone(f, 0, .6, 'sine', .26); tone(f * 2, 0, .35, 'sine', .09); tone(f * 1.5, .04, .4, 'sine', .07); noise(0, .3, .12, 1400, .7, 'lowpass', 400); },
    anticipate(d) { if (!ctx) return; this.stopAnticipate(); anticG = ctx.createGain(); anticG.connect(master); out = anticG;
      tone(196, 0, d, 'sawtooth', .03, 660); tone(98, 0, d, 'triangle', .1, 330); tone(49, 0, d, 'sine', .12, 98);
      for (let i = 0; i < d / .5; i++) { tone(110, i * .5, .12, 'sine', .22, 55); tone(110, i * .5 + .16, .1, 'sine', .14, 55); } out = null; },
    stopAnticipate() { if (anticG && ctx) { anticG.gain.setTargetAtTime(0, ctx.currentTime, .04); anticG = null; } },
    tick(p) { tone(300 + p * 500, 0, .05, 'triangle', .2); noise(0, .03, .12, 1800, 2); },
    win(tier) { const s = [[523, 659, 784], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568], [392, 523, 659, 784, 1047, 1319, 1568, 2093]][Math.min(3, tier)]; seq(s, .085, .3, 'triangle', .2); seq(s.map(x => x / 2), .085, .3, 'sine', .14); },
    coin() { tone(1300 + Math.random() * 700, 0, .055, 'square', .028); },
    countEnd() { tone(1047, 0, .12, 'triangle', .2); tone(1568, .08, .3, 'triangle', .2); },
    bigWin() { seq([523, 523, 659, 784, 0, 659, 784, 1047, 0, 784, 1047, 1319, 1568], .12, .34, 'sawtooth', .07); seq([262, 0, 330, 0, 392, 0, 523, 0, 392, 0, 523, 0, 784], .12, .4, 'triangle', .16); },
    bonusStart() { seq([392, 494, 587, 784, 587, 784, 988, 1175], .11, .32, 'triangle', .2); seq([196, 0, 294, 0, 392, 0, 494, 587], .11, .4, 'sine', .2); noise(.1, .9, .16, 600, .6, 'lowpass', 2400); },
    gold() { seq([1319, 1568, 2093, 2637, 2093, 2637, 3136], .07, .3, 'sine', .11); seq([659, 0, 1047, 0, 1319], .14, .4, 'triangle', .08); },
    dig() { for (let i = 0; i < 5; i++) { noise(i * .42, .2, .16, 420, .8, 'lowpass', 180); tone(110, i * .42, .12, 'sine', .12, 70); } },
    plop() { tone(520, 0, .09, 'sine', .16, 180); noise(0, .16, .12, 1600, .8, 'lowpass', 400); },
    cash() { seq([1047, 1319, 1568, 2093], .07, .22, 'triangle', .16); for (let i = 0; i < 6; i++) tone(1500 + Math.random() * 900, .05 + i * .05, .05, 'square', .03); },
    cast() { noise(0, .42, .22, 500, .9, 'bandpass', 3400); tone(300, 0, .3, 'sine', .04, 900); },
    splash(big) { noise(0, big ? .7 : .4, big ? .4 : .26, 2200, .5, 'lowpass', 260); tone(big ? 110 : 180, 0, .18, 'sine', .25, 60); },
    nibble() { tone(540, 0, .05, 'sine', .09); noise(0, .08, .05, 1500, 2); },
    bite() { tone(988, 0, .1, 'square', .1); tone(1319, .1, .1, 'square', .1); tone(1568, .2, .2, 'square', .1); },
    strike() { noise(0, .12, .25, 1800, 1, 'bandpass', 600); tone(220, 0, .2, 'triangle', .22, 440); },
    ratchet() { noise(0, .014, .11, 3400, 5); tone(1900, 0, .012, 'square', .02); },
    drag() { noise(0, .05, .1, 4200, 6); },
    warn() { tone(1245, 0, .07, 'sine', .11); },
    snap() { tone(1500, 0, .2, 'sawtooth', .22, 120); noise(0, .15, .3, 3000, 1); tone(196, .2, .5, 'triangle', .16, 98); },
    lose() { tone(330, 0, .25, 'triangle', .16, 233); tone(233, .22, .4, 'triangle', .16, 147); },
    weigh() { tone(620 + Math.random() * 80, 0, .03, 'triangle', .06); },
    land(big) { seq(big ? [523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093] : [523, 659, 784, 1047], .09, .3, 'triangle', .2); seq(big ? [262, 330, 392, 523, 392, 523, 659, 784, 1047] : [262, 330, 392, 523], .09, .34, 'sine', .14); }
  };
})();

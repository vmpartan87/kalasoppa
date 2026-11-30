/* ===== Yhteiset apurit: satunnaisluvut ja väsytyksen tilakone (sama kuin Iltatärpissä) ===== */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function fightStep(st, reeling, dt, rnd){
  if(st.done) return st;
  st.timer -= dt; st.lineOut = false;
  if(st.timer <= 0){
    st.run = !st.run; st.dir = rnd() < .5 ? -1 : 1;
    st.timer = st.run ? (0.7 + rnd()*0.9) * Math.min(1.5, 0.7 + 0.5*st.k) * (0.45 + 0.55*st.s)
                      : (1.1 + rnd()*1.6) / Math.sqrt(st.k) * (1.3 - 0.3*st.s);
  }
  st.runAge = st.run ? (st.runAge || 0) + dt : 0;   // rynnistys voimistuu vähitellen, jotta siihen ehtii reagoida
  const pull = st.run ? (0.5 + 0.5*st.k) * (0.35 + 0.65*st.s) * Math.min(1, 0.25 + st.runAge / 0.45) : 0.1 * st.k;
  if(reeling){
    st.T += (0.48 + pull*0.85) * dt;
    st.d -= (7 / (0.7 + 0.5*st.k)) * (st.run ? 0.3 : 1) * (st.T > 1 ? 0.4 : 1) * dt;
  } else {
    const dT = pull*0.9 - 0.8;
    if(dT > 0 && st.T + dT*dt >= 0.92){ // jarru luistaa: siimaa lähtee, mutta se ei katkea
      st.T = st.T > 0.92 ? Math.max(0.92, st.T - 1.3*dt) : 0.92; st.d += pull*2.2*dt; st.lineOut = true;
    } else { st.T += dT*dt; if(st.run){ st.d += pull*1.1*dt; st.lineOut = true; } }
  }
  st.T = Math.max(0, Math.min(1.2, st.T)); st.d = Math.min(st.d, st.d0 + 6);
  st.s = Math.max(0, st.s - dt * (0.05 + 0.22*st.T) / (0.6 + 0.6*st.k));
  if(st.T >= 1) st.over += dt; else st.over = Math.max(0, st.over - dt*0.6);
  if(st.T < 0.06 && st.s > 0.15) st.slack += dt; else st.slack = Math.max(0, st.slack - dt);
  if(st.over > 0.85) st.done = 'snap';
  else if(st.slack > 2.4) st.done = 'off';
  else if(st.d <= 3) st.done = 'landed';
  return st;
}

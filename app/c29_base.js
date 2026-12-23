/* c29: выгрузка базы для смесей — combo8 + F75p, К (круглые пороги), Э1 (пороги по прошлому) из c26: по каждому старту (102) и сдвигу (0/1) дневной доход пая r[t] и взнос D[t],
   так что V[t] = V[t−1]·(1 + r[t]) + D[t] даёт ровно стоимость портфеля стенда. Плюс цены BTC. → scratchpad/c29/base.bin, base.json. Запуск: node c29_base.js */
const W = require('./c26_wf.js'), fs = require('fs'); const { P0, K_, HOLD, YRS, stitched, fixed, T, USER, SF, sim, at0, portOf, q } = W;
const O = JSON.parse(fs.readFileSync(W.D + 'sets.json', 'utf8')); const E1 = stitched(Object.fromEntries(YRS.map((Y) => [Y, O.E1[Y].P])));
const OUT = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c29/'; const T0 = T('2018-01-01'), T1 = Math.max(...USER.map(({ X }) => X.t[X.n - 1])), N = T1 - T0 + 1;
const B = { combo8: fixed(P0), K: fixed(K_), E1, DCA: fixed(HOLD) }, buf = [], meta = { T0, T1, N, starts: SF, bases: Object.keys(B), chk: {}, coins: USER.map(({ X, w }) => [X.name, X.t[0], X.t[X.n - 1], w]) };
for (const b in B) { const ref = portOf(B[b]); meta.chk[b] = { med: ref.med, p10: ref.p10, x: ref.x }; let mx = 0;
  for (let s = 0; s < SF.length; s++) { let worst = Infinity; for (const lag of [0, 1]) {
    const V = new Float64Array(N), D = new Float64Array(N), C = new Float64Array(N); const last = USER.map(() => 0);
    USER.forEach(({ X, w }) => { const a = at0(X, SF[s]); if (a >= X.n) return; const rec = { v: new Float64Array(X.n), c: new Float64Array(X.n) }; sim(X, B[b](X), a, X.n, lag, rec); let lv = 0, lc = 0, i = a; for (let t = X.t[a]; t <= T1; t++) { const k = t - T0; if (i < X.n && X.t[i] === t) { lv = rec.v[i]; lc = rec.c[i]; D[k] += w; i++; } V[k] += w * lv; C[k] += w * lc; } });
    const r = new Float64Array(N); for (let k = 1; k < N; k++) r[k] = V[k - 1] > 0 ? (V[k] - D[k]) / V[k - 1] - 1 : 0; if (D.length) { const k0 = D.findIndex((x) => x > 0); if (k0 >= 0) r[k0] = 0; }
    let v = 0, inv = 0; const k0 = D.findIndex((x) => x > 0); const f0 = V[k0] / D[k0]; for (let k = k0; k < N; k++) { v = k === k0 ? V[k0] : v * (1 + r[k]) + D[k]; inv += D[k]; } worst = Math.min(worst, Math.log(v / inv));
    buf.push(Buffer.from(r.buffer), Buffer.from(D.buffer), Buffer.from(C.map((c, k) => (V[k] > 0 ? c / V[k] : 1)).buffer)); }
    mx = Math.max(mx, Math.abs(worst - ref.x[s])); }
  console.log(b, 'медиана', ref.med.toFixed(3), 'p10', ref.p10.toFixed(3), 'макс. расхождение ряда', mx.toExponential(1)); }
fs.writeFileSync(OUT + 'base.bin', Buffer.concat(buf)); const btc = USER.map((u) => u.X).find((X) => /BTC/.test(X.name)); meta.btc = { t: Array.from(btc.t), c: Array.from(btc.c) }; fs.writeFileSync(OUT + 'base.json', JSON.stringify(meta)); console.log('готово', N, meta.coins.map((x) => x[0]).join(' '));

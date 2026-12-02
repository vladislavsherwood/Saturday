/* c10d круг 1: проверка сборки монеты из массивов (c10d_lib.build) против K.makeCoin на одном и том же файле (LIT; монеты стенда c9n с файлами ohlcv_*) — итог combo8 должен совпасть. */
const Z = require('./c10d_lib.js'); const { N, K, C, T } = Z; const fs = require('fs'); const P = N.P;
Z.tee('r0');
let mx = 0;
for (const f of ['ohlcv_LIT39125_USD.json']) {
  const A = K.makeCoin('LIT', f, 'alt'); const d = JSON.parse(fs.readFileSync(__dirname + '/cache/' + f, 'utf8'));
  const rows = []; d.t.forEach((s, k) => { const t = Math.round(s / 86400); if (t >= Z.B.t[0] && t <= Z.B.t[Z.B.n - 1] && d.c[k] > 0) rows.push([t, d.c[k], d.h[k], d.l[k], 0, 0]); });
  Z.build.noclip = true; const Bc = Z.build(-1, rows, 'alt'); Z.build.noclip = false;
  for (const lag of [0, 1]) { const a = P.edge(A, C.mini, lag, 'full', false, N.POLU).e, b = P.edge(Bc, C.mini, lag, 'full', false, N.POLU).e; console.log(f, lag, a.toFixed(4), b.toFixed(4)); mx = Math.max(mx, Math.abs(a - b)); }
}
console.log('наибольшее расхождение, % к DCA:', mx);

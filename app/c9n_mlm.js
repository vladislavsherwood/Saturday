/* c9n, круг 7: разметка дней сделок combo8 для «мета-модели» (c9n_ml.py meta): для каждой строки ml_feat.bin — код дня:
   0 — правило combo8 не сработало / взнос; 1 — продажа (семьи страх, фандинг, qt, вершина, памп, альтсезон, эйфория); 2 — покупка из резерва (семья «покупки»).
   Решение — по дню j (правило дня j исполняется на j+1), доля — после множителя основы (c7_act). Пишет scratchpad/c9n/ml_code.bin (Uint8). */
const fs = require('fs'); const N = require('./c9n_lib.js'), { L, C, K } = N; const PT = require('./c9n_port.js'); const M = require('./c9n_mll.js');
const meta = JSON.parse(fs.readFileSync(N.LOG + 'ml_meta.json', 'utf8'));
const BYN = {}; for (const g in L.G) for (const X of L.G[g]) BYN[X.name] = BYN[X.name] || X; BYN.LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt');
const code = new Uint8Array(meta.rows); const cnt = [0, 0, 0];
for (const cm of meta.coins) { const X = BYN[cm.name]; const R = PT.compile(X, C.mini.rules);
  for (let j = 0; j < X.n; j++) { const q = PT.decide(R, j); if (q < 0) continue; const r = R[q].r; const a = N.POLU.c7_act({ X, i: j + 1, j, a: r.act, q, r });
    const k = a < 0 && M.SELL.includes(r.f) ? 1 : a > 1 && r.f === 'buy' ? 2 : 0; code[cm.off + j] = k; cnt[k]++; } }
fs.writeFileSync(N.LOG + 'ml_code.bin', Buffer.from(code.buffer)); console.log('дней: без сделки', cnt[0], 'продаж', cnt[1], 'покупок', cnt[2]);

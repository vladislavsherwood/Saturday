/* c9n, круг 6: выгрузка признаков для модели walk-forward (c9n_ml.py). Признаки дня j — индикаторы стенда на закрытии дня j (только прошлое);
   цель — лог-рост монеты от закрытия дня j+1 (день исполнения) через H дней: y60, y90. Монеты: все 181 (группа: sel/ex/rnd — обучение, n100 — только проверка) + монеты пользователя.
   Пишет scratchpad/c9n/ml_feat.bin (Float32, строки × столбцы) и ml_meta.json. */
const fs = require('fs'); const N = require('./c9n_lib.js'), { L, C, K } = N;
const F = ['fng', 'fngd7', 'fngd30', 'usdt', 'usdtd', 'btcd', 'othd', 'oth90', 'btcr30', 'btcr90', 'btcath', 'mvrv', 'k4_mvmin180', 'oidd30', 'fund7', 'fund30', 'lsr', 'dly20_100f', 'qt', 'breadth',
  'rsi', 'ret30', 'ret90', 'dd365', 'up90', 'sma200', 'sma50', 'rel30', 'rel90', 'rel180', 'vol180', 'beta180', 'corr180', 'hvv', 'age', 'isbig', 'meme', 'hi90', 'lo90', 'pday',
  'op_dvp', 'op_rv30', 'op_vix', 'au_r30', 'agau30', 'c7_dxy90', 'c8_nbuy', 'botm', 'topm'];
const seen = new Set(), coins = [];
for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) if (!seen.has(X.name)) { seen.add(X.name); coins.push([g, X]); }
const LIT = K.makeCoin('LIT', 'ohlcv_LIT39125_USD.json', 'alt'); coins.push(['mine', LIT]);
let rows = 0; for (const [, X] of coins) rows += X.n;
const nc = F.length + 2, buf = new Float32Array(rows * nc), meta = { F, cols: [...F, 'y60', 'y90'], coins: [] };
let r = 0;
for (const [g, X] of coins) { const I = X.ind, c = X.c; meta.coins.push({ name: X.name, g, seg: X.seg, n: X.n, t0: X.t[0], off: r });
  for (let j = 0; j < X.n; j++, r++) { const o = r * nc; F.forEach((k, m) => { const v = I[k] ? I[k][j] : NaN; buf[o + m] = k === 'age' ? Math.log1p(v) : v; });
    buf[o + F.length] = j + 61 < X.n ? Math.log(c[j + 61] / c[j + 1]) : NaN; buf[o + F.length + 1] = j + 91 < X.n ? Math.log(c[j + 91] / c[j + 1]) : NaN; } }
meta.rows = rows; meta.t = []; for (const [, X] of coins) meta.t.push(Array.from(X.t));
fs.writeFileSync(N.LOG + 'ml_feat.bin', Buffer.from(buf.buffer)); fs.writeFileSync(N.LOG + 'ml_meta.json', JSON.stringify(meta));
console.log('строк', rows, 'признаков', F.length, 'монет', coins.length);

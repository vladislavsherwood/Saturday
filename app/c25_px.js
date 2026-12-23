/* c25: выгрузка дневных цен стенда (все группы + монеты пользователя) для проверки тикеров Binance → scratchpad/c25/px.json */
const Q = require('./c24_lib.js'), fs = require('fs'); const D = Q.D.replace('c24', 'c25'); const o = {}; const put = (g, X) => { const k = g + '/' + X.name; o[k] = { t: Array.from(X.t, Math.round), c: Array.from(X.c), l: Array.from(X.l), h: Array.from(X.h), seg: X.seg }; };
for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of Q.L.G[g]) put(g, X); for (const u of Q.PF.USER) put('user', u.X);
fs.writeFileSync(D + 'px.json', JSON.stringify(o)); console.log(Object.keys(o).length);

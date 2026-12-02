/* c10a круг 2б: покрытый колл вместо продажи с доделкой продажи спотом, если колл не исполнен (fill). */
const A = require('./c10a_lib.js'); A.tee('r2b'); require('./c10a_cal_apply.js')(A);
console.log('--- (а2) покрытый колл с доделкой продажи спотом при неисполнении (fill) — «исполнение продажи с премией»');
for (const phi of [0.25, 0.5, 1]) for (const [m, d] of [[0, 3], [0, 7], [0.03, 7], [0.05, 14]]) console.log(A.line(`cc+fill φ${phi} +${m * 100}% ${d}д`, A.delta(A.mkOpt({ cc: { phi, m, d, fill: 1 } }))));

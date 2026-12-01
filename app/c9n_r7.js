// c9n, круг 7: мета-модель (обучена только на днях сделок combo8) как множитель: продажи — по модели дней продаж (gbs/lins), покупки — по модели дней покупок (gbb/linb). Лог r7.txt
const N = require('./c9n_lib.js'); const M = require('./c9n_mll.js'); N.tee('r7');
for (const k of ['gbs_90', 'lins_90', 'gbb_90', 'linb_90']) console.log(k, M.load(k) ? 'загружен' : 'нет');
for (const k of ['gbs_90', 'lins_90']) for (const [hi, lo] of [[0.7, 0.3], [0.8, 0.2], [0.9, 0.1]]) {
  N.run(`${k} продажи ×0,5 при прогнозе > ${hi}`, N.pol(M.mult(k, { hi, lo, ms: 0.5 })));
  N.run(`${k} продажи ×1,5 при прогнозе < ${lo}`, N.pol(M.mult(k, { hi, lo, ml: 1.5 })));
  N.run(`${k} продажи ×0,5 / ×1,5 при ${hi} / ${lo}`, N.pol(M.mult(k, { hi, lo, ms: 0.5, ml: 1.5 })));
}
for (const k of ['gbb_90', 'linb_90']) for (const [hi, lo] of [[0.7, 0.3], [0.8, 0.2], [0.9, 0.1]]) {
  N.run(`${k} покупки ×1,5 при прогнозе > ${hi}`, N.pol(M.mult(k, { hi, lo, bh: 1.5 })));
  N.run(`${k} покупки ×0,5 при прогнозе < ${lo}`, N.pol(M.mult(k, { hi, lo, bl: 0.5 })));
}

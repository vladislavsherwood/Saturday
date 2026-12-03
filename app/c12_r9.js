/* c12 круг 9: цена соглашения «основная лесенка исполняется раньше доп.» — F75p с исполнением заявок дня по убыванию лимита (полная строка). */
const B = require('./c12_lib.js'); B.tee(process.argv[2] || 'r9'); const { scalp } = require('./c12_sc.js');
if (!process.argv[2]) { const c = B.scr('F75p, очередь по лимиту', scalp(B.F75p, []), { w: 28 });
console.log(B.mineTxt(B.mine(scalp(B.F75p, []))));
B.scr('combo8 без доп. (очередь = как есть)', B.POLU, { w: 28 }); }
// круг 9б: в очереди по лимиту доп. лесенки забирают резерв без долга раньше основной, и основная потом тратит долг паники. Основная тоже с protect:
const mp = (p) => ({ ...p, wick: { ...p.wick, pan: 'protect' } });
B.scr('F75p, основная protect', mp(B.F75p), { w: 28 });
B.scr('F75p, очередь, основная protect', scalp(mp(B.F75p), []), { w: 28 });

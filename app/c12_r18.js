/* c12 круг 18: полная проверка точки P18 (рамка Б): очередь, ear 0,5 ≥40%, s 0,75, основная ×1/1,5/1,5. */
const B = require('./c12_lib.js'); B.tee('r18'); const W0 = B.W0, CA = B.CA;
const O = (p, o = {}) => ({ ...p, ord: 1, ...o });
const mainM = (p, m) => ({ ...p, wick: { ...p.wick, lv: W0.lv.map(([k, f], q) => [k, +(f * m[q]).toFixed(6)]) } });
const P18 = O(mainM(CA.F(0.75), [1, 1.5, 1.5]), { ear: 0.5, earK: 0.4 });
const FO = O(B.F75p);
B.setBase(FO); B.scr('P18 к F75p-очередь (Б)', P18, { w: 30 }); console.log(B.mineTxt(B.mine(P18)));
B.setBase(B.F75p); B.scr('P18 к F75p движка c11 (А)', P18, { w: 30 });
B.setBase(B.POLU); B.scr('P18 к combo8', P18, { w: 30 });
module.exports = { P18 };

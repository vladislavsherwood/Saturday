/* c12 круг 0: стенд к F75p — F75p к себе = 0; combo8 к F75p (≈ −0,654 доход, −0,130 портфель); время. */
const B = require('./c12_lib.js'); B.tee('r0');
let t = Date.now(); B.scr('F75p (к себе)', B.F75p); console.log('с', (Date.now() - t) / 1000);
t = Date.now(); B.scr('combo8 (POLU)', B.POLU); console.log('с', (Date.now() - t) / 1000);
console.log(B.mineTxt(B.mine(B.POLU)));
const s = B.PF.summ(B.pfBase(B.F75p)); console.log('портфель F75p абс:', JSON.stringify(s));

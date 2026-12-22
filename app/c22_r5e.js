/* c22 круг 5д: полные строки силы dn 2 / 3 (по подбору dn 3 лучше) и dn 2 с H 60. */
const B = require('./c22_lib.js'); B.tee('r5e');
const { mk } = require('./c22_r5.js');
const P0 = { up: 1, dn: 1.5, side: 's' };
for (const [nm, g] of [['dn2', { dn: 2 }], ['dn3', { dn: 3 }], ['dn2 H60', { dn: 2, H: 60 }], ['dn1,5 H60 lo0,5', { H: 60, lo: 0.5 }]]) B.scr(nm, mk({ ...P0, ...g }), { w: 18 });

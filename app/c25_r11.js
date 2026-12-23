/* c25 круг 11: проверка П5–П8. */
const Q = require('./c25_lib.js'), { by, F, ma } = require('./c25_r9.js'), { P3 } = require('./c25_r10.js'), { mod } = require('./c25_r5.js'), { both } = require('./c25_r8.js');
const P2 = mod('вынос', 'p_oc7', '<', .2, .5), P6 = by(F, (c) => (ma(c, 'p_sqb') > .8 ? 1.5 : 1)), P7 = by([2], (c) => (ma(c, 'p_a_oc7') < .2 ? .5 : 1)); const clean = (o) => ({ act: o.act });
const P5 = clean(both(P3, P2, mod('фанд+эйф+альт', 'p_oivol', '>', .8, 1.5), mod('разворот', 'p_oivol', '>', .8, .5))), P8 = clean(both(P3, P7)); module.exports = { P2, P5, P6, P7, P8 };
if (require.main === module) Q.run('r11', [['П5 = П3 + П2 + OI/оборот > 80%', P5], ['П6 страх ×1,5 при выносе шортов у многих', P6], ['П7 вынос ×0,5 при падении OI монет', P7], ['П8 = П3 + П7', P8]].map(([nm, o]) => ({ nm, o, late: 1 })));

/* c25 круг 15: проверка П11–П13. */
const Q = require('./c25_lib.js'), { mk, f } = require('./c25_r14.js'); module.exports = { P11: mk(f([14, 22])), P12: mk(f([22])), P13: mk(f([14])) };
if (require.main === module) Q.run('r15', [{ nm: 'П11 ядро + фандинг и эйфория', o: module.exports.P11, late: 1 }, { nm: 'П12 ядро + эйфория', o: module.exports.P12, late: 1 }, { nm: 'П13 ядро + фандинг', o: module.exports.P13, late: 1 }, { nm: '  ядро П3+П2+П7', o: mk(), late: 1 }]);

/* c25 круг 14: из чего состоит Ф — только подбор; П3+П2+П7 плюс части Ф. */
const Q = require('./c25_lib.js'), { by, oi } = require('./c25_r9.js'), { parts } = require('./c25_r12.js'), { both } = require('./c25_r8.js');
const f = (ids, th = .8, m = 1.5) => by(ids, (c) => (oi(c) > th ? m : 1)), core = [parts.П3, parts.П2, parts.П7], mk = (...a) => ({ act: both(...core, ...a).act }); module.exports = { f, mk, core };
if (require.main === module) { const N = { фандинг: [14], альтсезон: [21], эйфория: [22], 'фандинг+альтсезон': [14, 21], 'фандинг+эйфория': [14, 22], 'все три': [14, 21, 22] }, L = [{ nm: 'ядро П3+П2+П7', o: mk(), m: 'cut' }];
  for (const k in N) { L.push({ nm: `ядро + ${k} ×1,5 > 0,8`, o: mk(f(N[k])), m: 'cut' }); for (const [t, m] of [[.7, 1.5], [.9, 1.5], [.8, 2], [.8, 1.25]]) L.push({ nm: `  ${k} ×${m} > ${t}`, o: mk(f(N[k], t, m)), m: 'cut' }); } Q.run('r14', L); }
